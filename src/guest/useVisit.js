import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useFeed, useAction, id } from "../api";
import {
  readGuestData,
  readGuestVisit,
  writeGuestData,
  clearGuestVisit,
  isFirstOrderRetry,
} from "./persistence";

function guestToken() {
  return (
    "g_" +
    btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "")
  );
}

export function useVisit(qr) {
  const base = "/public/tables/" + qr;
  const [visit, setVisit] = useState(() => readGuestVisit(qr));
  const retry = useRef(readGuestData("order-retry", qr));
  const [recovered, setRecovered] = useState(false);
  const [recoveryCandidate, setRecoveryCandidate] = useState(() =>
    isFirstOrderRetry(retry.current) ? retry.current : null,
  );
  const save = useCallback(
    (v) => {
      if (v) writeGuestData("visit", qr, v);
      else {
        clearGuestVisit(qr);
        retry.current = null;
        setRecoveryCandidate(null);
        setRecovered(false);
      }
      setVisit(v);
    },
    [qr],
  );
  useEffect(() => {
    const sync = (event) => {
      if (event.key !== "restova.guest.v1:visit:" + qr) return;
      if (!event.newValue) {
        try {
          const previousToken = JSON.parse(event.oldValue)?.token;
          if (previousToken)
            setVisit((current) =>
              current?.token === previousToken ? null : current,
            );
          retry.current = null;
          setRecoveryCandidate(null);
        } catch {}
        return;
      }
      const stored = readGuestVisit(qr);
      // Never let another tab's checkout replace an already active different visit.
      setVisit((current) =>
        stored &&
        (!current ||
          (current.token === stored.token &&
            !(current.sessionId && stored.state === "PENDING")))
          ? stored
          : current,
      );
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [qr]);
  // If the first checkout reached the server just before the browser closed,
  // recover by its original token instead of silently starting a new order.
  const recovery = useQuery({
    queryKey: ["guest-recovery", qr, recoveryCandidate?.idempotencyKey],
    queryFn: () =>
      api(base + "/first-order", "GET", null, recoveryCandidate.token),
    enabled: !visit && Boolean(recoveryCandidate) && !recovered,
  });
  useEffect(() => {
    if (!visit && !recovered && recovery.data) {
      save({ ...recovery.data, token: recoveryCandidate.token });
      writeGuestData("order-retry", qr, null);
      writeGuestData("cart", qr, {});
      retry.current = null;
      setRecovered(true);
    }
  }, [visit, recovered, recovery.data, recoveryCandidate, save, qr]);
  const pending = ["PENDING", "REJECTED", "EXPIRED"].includes(visit?.state);
  const active = Boolean(visit?.sessionId && !pending);
  const pendingId = visit?.state === "PENDING" ? visit.requestId : null;
  const pendingQuery = useFeed(
    "pending:" + (pendingId || qr),
    () => api(base + "/first-order", "GET", null, visit.token),
    pendingId ? visit.token : null,
    pendingId ? "/topic/pending/" + pendingId : null,
    undefined,
    0,
    Boolean(pendingId),
    { pendingId },
  );
  useEffect(() => {
    if (
      visit?.state === "PENDING" &&
      pendingQuery.data &&
      ["APPROVED", "REJECTED", "EXPIRED"].includes(pendingQuery.data.state)
    )
      save({ ...pendingQuery.data, token: visit.token });
  }, [pending, pendingQuery.data, visit?.token, save]);
  const deadline = pendingQuery.data?.expiresAt || visit?.expiresAt;
  useEffect(() => {
    if (!pendingId || !deadline) return;
    const delay = Date.parse(deadline) - Date.now();
    if (!Number.isFinite(delay)) return;
    const timer = setTimeout(
      () => pendingQuery.refetch(),
      Math.max(0, delay + 1000),
    );
    return () => clearTimeout(timer);
  }, [pendingId, deadline, pendingQuery.refetch]);
  const feed = useFeed(
    active ? "guest:" + visit.sessionId : "guest:no-session:" + qr,
    () => api("/guest/visit", "GET", null, visit.token),
    active ? visit.token : null,
    active ? "/topic/visit/" + visit.sessionId : null,
    undefined,
    0,
    active,
  );
  const action = useAction();

  const submit = (draft, done) =>
    action.run(async () => {
      const signature = JSON.stringify([
        active ? visit.sessionId : null,
        { note: draft.note, items: draft.items },
      ]);
      if (retry.current?.signature !== signature)
        retry.current = {
          signature,
          token: active ? visit.token : guestToken(),
          idempotencyKey: id(),
        };
      writeGuestData("order-retry", qr, retry.current);
      const { token, idempotencyKey } = retry.current;
      const result = await api(
        active ? "/guest/orders" : base + "/first-order",
        "POST",
        { ...draft, idempotencyKey },
        token,
      );
      if (!active) save({ ...result, token });
      retry.current = null;
      writeGuestData("order-retry", qr, null);
      done();
      if (active && !feed.live) await feed.refetch();
    });
  const send = (path, body, done) =>
    action.run(async () => {
      await api("/guest/" + path, "POST", body, visit.token);
      done?.();
      if (!feed.live) await feed.refetch();
    });
  const claim = (code) =>
    action.run(async () => {
      const result = await api(base + "/claim", "POST", {
        activationCode: code,
      });
      save({
        ...result,
        token: result.accessToken || result.guestToken || result.token,
      });
    });
  const callWaiter = (done) => {
    if (active && !feed.data?.bill)
      return send("requests", { type: "CALL_WAITER" }, done);
    return action.run(async () => {
      await api(base + "/call-waiter", "POST");
      done?.();
    });
  };
  return {
    visit,
    save,
    pending,
    active,
    pendingQuery,
    recovering: Boolean(
      recoveryCandidate &&
      !visit &&
      !recovered &&
      (recovery.isPending ||
        (recovery.error && ![401, 404].includes(recovery.error.status))),
    ),
    recoveryError:
      recovery.error && ![401, 404].includes(recovery.error.status)
        ? recovery.error
        : null,
    retryRecovery: recovery.refetch,
    recovered,
    feed,
    ...action,
    submit,
    send,
    claim,
    callWaiter,
  };
}
