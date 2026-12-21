import { useLocalPage } from "./useLocalPage";
import { useState } from "react";
import { paymentStage } from "./checkoutModel.js";
import { useCheckout } from "./useCheckout.js";
export function usePaymentScreen(vm) {
  const { menu, session, go } = vm;
  const stage = paymentStage(session);
  const [activation, setActivation] = useState("");
  const {
    orders = [],
    summary = null,
    requests = [],
    bill,
  } = session.feed.data || {};
  const orderPage = useLocalPage(orders, 10);
  const checkout = useCheckout(
    menu,
    session,
    requests.some((x) => x.type === "REQUEST_BILL"),
  );
  const latest = session.pendingQuery?.data || session.visit;
  const unavailable = [401, 404].includes(session.pendingQuery?.error?.status);
  const ended = unavailable || ["REJECTED", "EXPIRED"].includes(latest?.state);
  const end = () => {
    session.save(null);
    go("home");
  };
  return {
    stage,
    loyaltyBalance: session.feed.data?.loyaltyBalance,
    reviewLinks: session.feed.data?.reviewLinks,
    checkout,
    menu,
    orders: orderPage.items,
    orderPage,
    summary,
    bill,
    latest,
    ended,
    unavailable,
    pendingError: session.pendingQuery?.error?.message,
    pendingLive: session.pendingQuery?.live,
    retryPending: () => {
      session.pendingQuery.refetch();
      session.pendingQuery.reconnect();
    },
    activation,
    setActivation,
    busy: session.busy,
    error: session.feed.error,
    live: session.feed.live,
    onMenu: () => go("home"),
    end,
    clear: () => session.save(null),
    retry: () => {
      session.feed.refetch();
      session.feed.reconnect();
    },
    claim: (e) => {
      e.preventDefault();
      if (!session.busy && /^[A-Za-z0-9_-]{22}$/.test(activation.trim()))
        session.claim(activation.trim());
    },
    print: () => window.print(),
  };
}
