import { useEffect, useState, useCallback, useRef } from "react";

import { Client, ReconnectionTimeMode } from "@stomp/stompjs";
import {
  backendOrigin,
  apiError,
  feedInterval,
  feedStaleTime,
} from "./core/network";
import { QueryClient, useQuery } from "@tanstack/react-query";
import { applyLive, parseLive } from "./core/liveCache";

// Backend configuration

let BASE_URL, configurationError;
try {
  BASE_URL = backendOrigin(
    import.meta.env.VITE_API_BASE_URL,
    location.protocol,
  );
} catch (error) {
  configurationError = error;
}
const API_URL = BASE_URL + "/api/v1";
const WS_URL = BASE_URL?.replace(/^http/, "ws") + "/ws";

// External images are loaded directly by the browser, never fetched by Spring.
export function mediaUrl(path) {
  if (typeof path === "string" && path.startsWith("https://")) {
    try {
      const u = new URL(path);
      return u.username || u.password ? null : u.href;
    } catch {
      return null;
    }
  }
  return !configurationError &&
    typeof path === "string" &&
    /^\/api\/v1\/public\/media\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/.test(path)
    ? BASE_URL + path
    : null;
}

// React Query configuration

export const cache = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: 30000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: true,
    },
  },
});

// Common API client

export async function api(path, method = "GET", body, token, scope) {
  if (configurationError) throw configurationError;
  const endpoint = path.startsWith("/") ? path : `/${path}`;

  const pathname = endpoint.split("?")[0];

  const isImage = pathname.endsWith(".png");
  const isReceipt = pathname.endsWith("/receipt");

  const headers = {
    Accept: isImage
      ? "image/png, application/json;q=0.9"
      : isReceipt
        ? "text/plain, application/json;q=0.9"
        : "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (scope) {
    headers["X-Restaurant-Id"] = scope;
  }

  const binary = body instanceof Blob;
  if (body != null) {
    headers["Content-Type"] = binary ? body.type : "application/json";
  }

  let response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      method,
      headers,
      body: binary ? body : body == null ? undefined : JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
      signal: AbortSignal.timeout(60000),
    });
  } catch (error) {
    throw new Error(
      error.name === "TimeoutError"
        ? "The server took too long. Please check the result before trying again."
        : "Unable to connect. Check your internet connection or contact the restaurant.",
      { cause: error },
    );
  }

  const contentType = response.headers.get("content-type") || "";

  // QR image response

  if (response.ok && isImage) {
    if (!contentType.includes("image/png")) {
      throw new Error("Server returned an invalid QR image.");
    }

    const blob = await response.blob();

    if (blob.size === 0) {
      throw new Error("QR image is empty.");
    }

    return blob;
  }

  // Empty response

  if (response.status === 204) {
    return null;
  }

  // JSON and text responses

  const raw = await response.text();

  let data = raw || null;

  if (raw && contentType.includes("json")) {
    try {
      data = JSON.parse(raw);
    } catch {
      throw Object.assign(new Error("Invalid JSON response"), {
        status: response.status,
      });
    }
  }

  if (!response.ok) throw apiError(response.status, data);
  if (raw && !isReceipt && !contentType.includes("json"))
    throw new Error(
      "Unexpected server response. Check the configured API URL.",
    );

  return data;
}

// Action hook

export function useAction() {
  const lock = useRef(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(async (fn) => {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      await fn();
    } catch (error) {
      setError(error.message || "Something went wrong");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, []);

  return { run, busy, error };
}

// Live data and WebSocket hook

export function useFeed(
  key,
  load,
  token,
  topic,
  scope,
  page = 0,
  enabled = true,
  { pendingId, onEvent } = {},
) {
  const [live, setLive] = useState(false);
  const [readyKey, ready] = useState(null);
  const bootstrapped =
    readyKey === key || !token || !topic || !!configurationError;
  const [attempt, retrySocket] = useState(0);

  const query = useQuery({
    queryKey: ["feed", key, page],

    queryFn: load,

    enabled: enabled && bootstrapped,
    staleTime: feedStaleTime(live),

    refetchInterval: (query) => feedInterval(live, query.state.error?.status),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: !live,
    refetchOnReconnect: !live,
  });

  useEffect(() => {
    setLive(false);

    if (configurationError || !enabled || !token || !topic) return;

    let closed = false;
    // Subscribe before bootstrap. If the socket is slow, allow HTTP and reconcile at reconnect.
    let reconcile =
      readyKey === key ||
      cache
        .getQueryCache()
        .findAll({ queryKey: ["feed", key] })
        .some((q) => q.state.data !== undefined);
    const fallback = setTimeout(() => {
      if (!closed) {
        reconcile = true;
        ready(key);
      }
    }, 900);
    let timer;
    const targeted = new Map();

    function sync(queryKey) {
      const selector = queryKey || ["feed", key];
      targeted.set(JSON.stringify(selector), selector);
      if (timer) return;
      timer = setTimeout(() => {
        timer = undefined;
        if (closed) return;
        const requests = [...targeted.values()];
        targeted.clear();
        const full = requests.some((k) => k.length === 2);
        for (const queryKey of full ? [["feed", key]] : requests) {
          const exact = !full;
          // A stale response already in flight must not replace a newer event.
          void cache.cancelQueries({ queryKey, exact }).then(() => {
            if (!closed) void cache.invalidateQueries({ queryKey, exact });
          });
        }
      }, 150);
    }

    function receive(frame) {
      if (closed) return;
      if (frame.body === "menu" || frame.body.startsWith("menu:")) {
        const tenant = key.startsWith("staff:") ? key.split(":")[1] : null;
        if (tenant)
          void cache.invalidateQueries(
            {
              queryKey: ["catalog", tenant],
              predicate: (q) =>
                frame.body === "menu:DISHES"
                  ? q.queryKey[2] === "items"
                  : q.queryKey[2] !== "items",
            },
            { cancelRefetch: false },
          );
        else void cache.invalidateQueries({ queryKey: ["menu"] });
        return;
      }
      const event = parseLive(frame.body);
      if (event.kind === "sync") sync();
      else {
        applyLive(cache, ["feed", key], event, sync);
        onEvent?.(event);
      }
    }

    const client = new Client({
      brokerURL: WS_URL,

      connectHeaders: {
        Authorization: `Bearer ${token}`,

        ...(scope ? { "X-Restaurant-Id": scope } : {}),
        ...(pendingId ? { "X-Pending-Order": pendingId } : {}),
        ...(topic.startsWith("/topic/admin/")
          ? { "X-Admin-Feed": "true" }
          : {}),
      },

      reconnectDelay: 5000,
      reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
      maxReconnectDelay: 60000,
      connectionTimeout: 15000,

      heartbeatIncoming: 20000,
      heartbeatOutgoing: 20000,

      onConnect: () => {
        if (closed) return;

        client.subscribe(topic, receive);

        clearTimeout(fallback);
        ready(key);
        setLive(true);
        if (reconcile) {
          sync();
          if (key.startsWith("guest:") || key.startsWith("pending:"))
            void cache.invalidateQueries(
              { queryKey: ["menu"] },
              { cancelRefetch: false },
            );
        }
        reconcile = true;
      },

      onStompError: () => {
        clearTimeout(timer);
        timer = undefined;
        targeted.clear();

        if (!closed) {
          setLive(false);
        }

        void client.deactivate({ force: true });
      },

      onWebSocketClose: () => {
        if (!closed) {
          setLive(false);
        }
      },

      onWebSocketError: () => {
        if (!closed) {
          setLive(false);
        }
      },
    });

    client.activate();

    return () => {
      closed = true;
      clearTimeout(fallback);
      clearTimeout(timer);

      void client.deactivate({ force: true });
    };
  }, [key, token, topic, scope, enabled, attempt, pendingId, onEvent]);

  return {
    ...query,
    bootstrapped,
    live,
    reconnect: () => retrySocket((n) => n + 1),
  };
}

// UUID generator

export const id = () => {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16));

  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;

  const hex = [...bytes].map((n) => n.toString(16).padStart(2, "0")).join("");

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
};

// Currency formatter

export const money = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(amount);

// Human-readable text

export const human = (value) =>
  String(value ?? "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^./, (char) => char.toUpperCase());
