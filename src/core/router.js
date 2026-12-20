// Tiny History-API router. Real URLs (/bills/12) give back-button, refresh and share-link support.
import { useEffect, useState, useCallback } from "react";

const EVENT = "restova:navigate";

export function navigate(to, { replace = false } = {}) {
  if (to === location.pathname + location.search) return;
  history[replace ? "replaceState" : "pushState"]({}, "", to);
  window.dispatchEvent(new Event(EVENT));
  window.scrollTo({ top: 0 });
}

export function usePath() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const sync = () => setPath(location.pathname);
    window.addEventListener(EVENT, sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  return path;
}

// match("/bills/:id", "/bills/42") -> { id: "42" } | null
export function match(pattern, path) {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

// <Link> that navigates without a full reload but still works with ctrl/cmd-click.
export function useLinkProps() {
  return useCallback(
    (to) => ({
      href: to,
      onClick: (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        navigate(to);
      },
    }),
    [],
  );
}

// Staff routes. One place maps tab names <-> URLs so links, refresh and the back button all work.
export const TAB_PATHS = {
  Home: "/orders",
  Tables: "/tables",
  Requests: "/requests",
  Bills: "/bills",
  Settings: "/settings",
};

export function parseStaffRoute(path, { admin, kitchen, role }) {
  const seg = path.split("/").filter(Boolean);
  const fallback = role === "WAITER" ? "Tables" : "Home";
  let tab = Object.keys(TAB_PATHS).find((k) => TAB_PATHS[k] === "/" + (seg[0] || "")) || fallback;
  if (kitchen || (!admin && (tab === "Bills" || tab === "Settings"))) tab = kitchen ? "Home" : fallback;
  let billTab = "requests";
  let viewId = null;
  if (tab === "Bills") {
    if (seg[1] === "history") billTab = "history";
    else if (seg[1] === "view" && seg[2]) {
      billTab = "view";
      try { viewId = decodeURIComponent(seg[2]); } catch { billTab = "history"; }
    }
  }
  return { tab, billTab, viewId };
}
