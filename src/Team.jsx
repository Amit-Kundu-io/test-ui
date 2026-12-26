import BrandSplash from "./components/BrandSplash";
import { useLayoutEffect } from "react";
import { reusable, refreshDelay } from "./sessionTiming";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { ArrowRight, ScanLine, LogOut } from "lucide-react";
import { api, cache, useAction, id } from "./api";
import { browserDeviceStore, deviceTransport } from "./deviceSession";
import { createStaffSession } from "./staffSession";
import {
  readStaffCredential,
  saveStaffCredential,
  clearStaffCredential,
} from "./staffPersistence";
import Staff from "./Staff";
import { ToastProvider } from "./components/Toast";
import "./staff/shell.css";

function Login({ onLogin, notice }) {
  const { busy, error, run } = useAction();
  return (
    <main className="login">
      <section className="cover">
        <div className="mark">
          <img
            className="product-logo"
            src="/images/logo.png"
            width="42"
            height="42"
            alt=""
          />{" "}
          Beloxresto
        </div>
        <h1>
          Good food.
          <br />
          Great service.
        </h1>
        <div className="row">
          <ScanLine size={34} /> Dining here? Scan the QR on your table to
          order.
        </div>
      </section>
      <form
        className="signin"
        onSubmit={(e) => {
          e.preventDefault();
          const form = Object.fromEntries(new FormData(e.currentTarget));
          run(async () => {
            const pair = await api("/auth/login", "POST", form);
            if (pair.role === "SUPER_ADMIN") {
              await api(
                "/auth/logout",
                "POST",
                { refreshToken: pair.refreshToken },
                pair.accessToken,
              );
              throw new Error("Use the separate platform admin application.");
            }
            onLogin(pair);
          });
        }}
      >
        <small>BELOXRESTO / TEAM</small>
        <h2>Sign in</h2>
        <p>For restaurant staff, managers and kitchen teams</p>
        <label>
          Email
          <input
            required
            type="email"
            name="email"
            autoComplete="username"
            placeholder="you@restaurant.com"
          />
        </label>
        <label>
          Password
          <input
            required
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </label>
        <button disabled={busy}>
          Sign in <ArrowRight size={18} />
        </button>
        <strong role="alert">{error || notice}</strong>
      </form>
    </main>
  );
}
export default function Team() {
  const [user, setUser] = useState(null);
  const session = useRef(null);
  const deviceId = useRef(null);
  const [device] = useState(browserDeviceStore);
  const [notice, setNotice] = useState("");
  const [restoring, setRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState("");
  const login = useCallback(
    (pair, restore = false, record = null) => {
      session.current?.end();
      cache.clear();
      setNotice("");
      setRestoreError("");
      let transport = null;
      if (device) {
        try {
          const saved = record || { id: id(), pair };
          if (!record) device.write(saved);
          deviceId.current = saved.id;
          transport = deviceTransport(device, saved.id, api);
          clearStaffCredential();
        } catch {
          deviceId.current = null;
        }
      }
      const active = createStaffSession(
        pair,
        transport?.request || api,
        (next) => {
          if (session.current !== active) return;
          if (!transport) saveStaffCredential(next);
          setRestoreError("");
          setUser(next);
        },
        (message) => {
          if (session.current !== active) return;
          session.current = null;
          if (transport) transport.clear();
          deviceId.current = null;
          clearStaffCredential();
          setRestoreError("");
          setUser(null);
          setNotice(message);
          cache.clear();
        },
        Date.now,
        transport?.sync,
        true,
      );
      session.current = active;
      if (restore && !reusable(pair)) {
        return active
          .refresh()
          .catch(() => {
            if (session.current === active)
              setRestoreError(
                "Could not reach the server. Your saved login is retained.",
              );
          })
          .finally(() => setRestoring(false));
      }
      if (!transport) saveStaffCredential(pair);
      setUser(pair);
      setRestoring(false);
    },
    [device],
  );
  useLayoutEffect(() => {
    if (session.current) return;
    const record = device?.read();
    const saved = record?.pair || readStaffCredential();
    if (saved) void login(saved, true, record);
    else setRestoring(false);
  }, [login, device]);
  useEffect(() => {
    if (!device) return;
    const sync = (event) => {
      if (event.key !== device.key && event.key !== null) return;
      const current = session.current;
      const record = device.read();
      if (!current || !deviceId.current) return;
      if (record?.id !== deviceId.current)
        current.detach("Signed out or switched accounts in another tab.");
      else current.adopt(record.pair);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [device]);
  useEffect(() => {
    if (!user) return;
    const active = session.current;
    const lifetime = Number(user.accessTokenExpiresInSeconds) * 1000;
    const delay =
      refreshDelay(user) ||
      (Number.isFinite(lifetime) && lifetime > 0
        ? Math.max(1000, lifetime * 0.8)
        : 60000);
    const timer = setTimeout(() => active?.refresh().catch(() => {}), delay);
    return () => clearTimeout(timer);
  }, [user]);
  const call = useCallback((path, method, body) => {
    const active = session.current;
    if (!active) return Promise.reject(new Error("Sign in again"));
    return active.call(path, method, body);
  }, []);
  if (restoring) return <BrandSplash />;
  if (!user && restoreError)
    return (
      <main>
        <p role="alert">{restoreError}</p>
        <div className="row">
          <button
            onClick={() => {
              const active = session.current;
              if (!active) return;
              setRestoring(true);
              active
                .refresh()
                .catch(() => {})
                .finally(() => setRestoring(false));
            }}
          >
            Retry connection
          </button>
          <button className="light" onClick={() => session.current?.end()}>
            Sign out
          </button>
        </div>
      </main>
    );
  if (!user) return <Login onLogin={login} notice={notice} />;

  return (
    <ToastProvider>
      <div className="sx">
        <header className="sx-top">
          <div className="mark">
            <img
              className="product-logo"
              src="/images/logo.png"
              width="42"
              height="42"
              alt=""
            />
            Beloxresto
          </div>
          <span className="grow">{user.email}</span>
          <button className="light" onClick={() => session.current?.end()}>
            <LogOut size={17} /> <span className="sx-label">Sign out</span>
          </button>
        </header>
        <Staff
          key={user.userId + ":" + user.restaurantId + ":" + user.role}
          user={user}
          call={call}
          onSignout={() => session.current?.end()}
        />
      </div>
    </ToastProvider>
  );
}
