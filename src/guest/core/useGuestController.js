import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api";
import { useVisit } from "../useVisit";
import { readGuestCart, writeGuestData } from "../persistence";
import { cartLines, cartSubtotal } from "./cartModel.js";
import { releasedExpiredVisit } from "./checkoutModel.js";
export function useGuestController(qr) {
  const session = useVisit(qr);
  const q = useQuery({
    queryKey: ["menu", qr],
    queryFn: () => api("/public/tables/" + qr + "/menu"),
    staleTime: 60000,
    refetchInterval:
      session.feed.live || session.pendingQuery.live || session.feed.data?.bill
        ? false
        : 180000,
    refetchIntervalInBackground: false,
  });
  const [tab, setTab] = useState(() =>
    session.pending || session.active ? "payment" : "home",
  );
  const [cart, setCart] = useState(() => readGuestCart(qr));
  const [notice, setNotice] = useState("");
  const previousVisit = useRef(session.visit);
  const checkedExpired = useRef(null);
  const currentVisit = useRef(session.visit);
  currentVisit.current = session.visit;
  const startNewVisit = useCallback(() => {
    session.save(null);
    setCart({});
    setTab("home");
    setNotice("You can start a new order.");
  }, [session.save]);
  // A paid/closed session is not a credential for the next customer.
  // Confirm public table availability from the server before clearing expired credentials.
  useEffect(() => {
    const token = session.visit?.token;
    const status =
      session.feed.error?.status || session.pendingQuery.error?.status;
    if (
      !token ||
      ![401, 404].includes(status) ||
      checkedExpired.current === token
    )
      return;
    checkedExpired.current = token;
    let cancelled = false;
    q.refetch().then(({ data, isSuccess }) => {
      if (
        !cancelled &&
        releasedExpiredVisit(status, data?.tableAvailable, isSuccess) &&
        currentVisit.current?.token === token
      )
        startNewVisit();
      else if (!cancelled) checkedExpired.current = null;
    });
    return () => {
      cancelled = true;
      checkedExpired.current = null;
    };
  }, [
    session.visit?.token,
    session.feed.error?.status,
    session.pendingQuery.error?.status,
    q.refetch,
    startNewVisit,
  ]);
  useEffect(() => {
    const status =
      session.feed.error?.status || session.pendingQuery.error?.status;
    // A successful menu refresh newer than the rejected credential can release it.
    const failedAt = Math.max(
      session.feed.errorUpdatedAt || 0,
      session.pendingQuery.errorUpdatedAt || 0,
    );
    if (
      session.visit &&
      releasedExpiredVisit(
        status,
        q.data?.tableAvailable,
        q.isSuccess && q.dataUpdatedAt > failedAt,
      )
    )
      startNewVisit();
  }, [
    session.visit,
    session.feed.error?.status,
    session.pendingQuery.error?.status,
    session.feed.errorUpdatedAt,
    session.pendingQuery.errorUpdatedAt,
    q.isSuccess,
    q.dataUpdatedAt,
    q.data?.tableAvailable,
    startNewVisit,
  ]);
  useEffect(() => {
    if (previousVisit.current && !session.visit) setCart({});
    previousVisit.current = session.visit;
  }, [session.visit]);
  useEffect(() => {
    if (session.recovered) {
      setCart({});
      setTab("payment");
    }
  }, [session.recovered]);
  const wasPending = useRef(session.pending);
  useEffect(() => {
    if (
      wasPending.current &&
      session.active &&
      q.data?.showFoodStatus === false
    ) {
      setTab("payment");
      window.scrollTo({ top: 0 });
    }
    wasPending.current = session.pending;
  }, [session.pending, session.active, q.data?.showFoodStatus]);
  useEffect(() => {
    writeGuestData("cart", qr, cart);
  }, [qr, cart]);
  const adjust = useCallback(
    (key, delta) =>
      setCart((c) => ({
        ...c,
        [key]: Math.max(0, Math.min(20, (c[key] || 0) + delta)),
      })),
    [],
  );
  const go = (t) => {
    setTab(t);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  // Refresh only when an older menu omitted a newly required field.
  useEffect(() => {
    if (!q.data?.requireGuestContact && session.error === "Enter your name and a valid mobile number to place this order.")
      void q.refetch();
  }, [session.error, q.data?.requireGuestContact, q.refetch]);
  const menu = q.data;
  const lines = menu ? cartLines(menu, cart) : [];
  const count = lines.reduce((n, x) => n + cart[x.id], 0);
  const total = cartSubtotal(lines, cart);
  const bill = session.feed.data?.bill;
  // Open a newly settled receipt once. The guest can still navigate afterwards.
  useEffect(() => {
    if (bill?.paid) {
      setTab("payment");
      window.scrollTo({top:0});
    }
  }, [bill?.paid, bill?.billNumber]);
  const requests = session.feed.data?.requests || [];
  const blocked =
    session.pending ||
    session.recovering ||
    !!bill ||
    (session.active && (!session.feed.data || !!session.feed.error));
  function submit(draft, done) {
    if (blocked || session.busy) return;
    return session.submit(draft, () => {
      writeGuestData("cart", qr, {});
      setCart({});
      done?.();
      go("payment");
    });
  }
  const waiterDisabled =
    session.busy || requests.some((x) => x.type === "CALL_WAITER");
  const waterDisabled =
    session.busy || requests.some((x) => x.type === "WATER_BOTTLE");
  return {
    menu,
    query: q,
    tab,
    go,
    cart,
    adjust,
    count,
    total,
    blocked,
    bill,
    startNewVisit,
    requests,
    session,
    notice,
    notify: setNotice,
    clearNotice: () => setNotice(""),
    submit,
    waiterDisabled,
    waterDisabled,
    canRequestWater: session.active && !bill,
    callWaiter: () => {
      if (!waiterDisabled)
        return session.callWaiter(() =>
          setNotice("Waiter requested. Someone will be with you shortly."),
        );
    },
    callWater: () => {
      if (session.active && !bill && !waterDisabled)
        return session.send("requests", { type: "WATER_BOTTLE" }, () =>
          setNotice("Water requested."),
        );
    },
    disabled: blocked || session.busy,
  };
}
