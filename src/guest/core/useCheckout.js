import { useState } from "react";
import { checkoutDetails } from "./checkoutModel.js";
export function useCheckout(menu, session, alreadyRequested) {
  const [join, setJoin] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", redeem: false });
  const [sent, setSent] = useState(false);
  const reuse = Boolean(session.feed.data?.orderContactAvailable);
  const { phoneValid, joining, valid, body } = checkoutDetails(
    menu.loyaltyEnabled,
    join,
    form,
    reuse,
  );
  const requested = Boolean(alreadyRequested || sent);
  const data = session.feed.data;
  const payable =
    data?.summary?.estimatedTotal != null
      ? Number(data.summary.estimatedTotal) > 0
      : (data?.orders || []).some(
          (o) => o.status !== "CANCELLED" && Number(o.subtotal) > 0,
        );
  const disabled = session.busy || !valid || !payable;
  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  function submit(e) {
    e?.preventDefault();
    if (
      !disabled &&
      session.active &&
      session.feed.data &&
      !session.feed.data.bill &&
      !session.feed.error
    )
      return session.send("checkout", body, () => setSent(true));
  }
  return {
    reuse,
    join,
    setJoin,
    form,
    update,
    phoneValid,
    joining,
    requested,
    linked: Boolean(data?.loyaltyLinked),
    redeemRequested: Boolean(data?.loyaltyRedeemRequested),
    clearLoyalty: () =>
      session.send("checkout", { clearLoyalty: true }, () => {
        setJoin(false);
        setForm({ name: "", phone: "", redeem: false });
        setSent(true);
      }),
    estimatedPoints: Math.max(
      0,
      Math.floor(
        Number(data?.summary?.estimatedTotal ?? 0) /
          (Number(menu.loyaltySpendPerPoint) || 1),
      ),
    ),
    disabled,
    payable,
    submit,
  };
}
