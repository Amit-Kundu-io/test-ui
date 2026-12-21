import { billPayment } from "./billPayment";
import React, { useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { Printer, X } from "lucide-react";
import { Prices } from "../components/Prices";
import { useAction, money } from "../api";
import "./bill-dialog.css";

export default function BillDialog({ t, call, refresh, onBill, close }) {
  const dialog = useRef(null);
  const { run, busy, error } = useAction();
  const [shared, setShared] = useState(false);
  const [verified, setVerified] = useState(false);
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const preview = useQuery({
    queryKey: ["billing-preview", t.id, t.sessionId],
    queryFn: () => call("/staff/sessions/" + t.sessionId + "/loyalty"),
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const billInfo = preview.data;
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  const share = () =>
    run(async () => {
      await call("/staff/sessions/" + t.sessionId + "/loyalty/share", "POST", {
        verifiedPhone: billInfo.phone,
      });
      setShared(true);
    });
  const generate = () =>
    run(async () => {
      const path = "/staff/sessions/" + t.sessionId + "/bill";
      const body = billPayment(
        t.sessionId,
        billInfo,
        method,
        reference,
        verified,
      );
      const issued = await call(path + "/checkout", "POST", body);
      if (!issued.paid)
        throw new Error("Bill is unpaid. Check history before retrying.");
      close();
      onBill(issued, t.sessionId);
      await refresh();
    });

  return createPortal(
    <dialog
      className="bill-review"
      aria-labelledby="bill-title"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <h2 id="bill-title">{t.name} · Review payment</h2>
        <button
          className="light"
          aria-label="Close bill"
          disabled={busy}
          onClick={close}
        >
          <X size={18} />
        </button>
      </header>
      {preview.isFetching ? (
        <p role="status">Calculating the bill…</p>
      ) : preview.isError ? (
        <div>
          <p role="alert">{preview.error.message}</p>
          <button onClick={() => preview.refetch()}>Retry</button>
        </div>
      ) : (
        billInfo && (
          <fieldset disabled={busy}>
            <div className="billing-panel">
              <div className="loyalty-preview">
                <Prices full value={{ ...billInfo, ...billInfo.breakdown }} />
                <p>
                  Bill total:{" "}
                  <b>{money(billInfo.total ?? 0, billInfo.currency)}</b>
                </p>
                {billInfo.redeemRequested && billInfo.redeemablePoints > 0 && (
                  <p>
                    Eligible discount:{" "}
                    <b>{money(billInfo.redeemablePoints, billInfo.currency)}</b>
                  </p>
                )}
                <p>
                  Amount due:{" "}
                  <b>
                    {money(
                      verified ? billInfo.discountedTotal : billInfo.total,
                      billInfo.currency,
                    )}
                  </b>
                </p>
                {billInfo.phone && (
                  <p>
                    Points earned after full payment:{" "}
                    <b>
                      {verified
                        ? billInfo.earnedWithDiscount
                        : billInfo.earnedWithoutDiscount}
                    </b>
                  </p>
                )}
                <small>
                  Final amounts are recalculated when the bill is issued.
                </small>
              </div>
              {billInfo.phone && (
                <>
                  <p>
                    {billInfo.name} · {billInfo.phone}
                    <br />
                    Available points: {billInfo.points}
                  </p>
                  {shared ? (
                    <p role="status">Points shared with this guest.</p>
                  ) : (
                    <div>
                      <small>
                        Verify the guest’s identity in person before showing
                        their balance. Sharing does not spend points.
                      </small>
                      <button
                        type="button"
                        className="light"
                        onClick={share}
                        disabled={busy}
                      >
                        Identity checked · Show points to guest
                      </button>
                    </div>
                  )}
                  {billInfo.redeemRequested &&
                    billInfo.redeemablePoints > 0 && (
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={verified}
                          onChange={(e) => {
                            setVerified(e.target.checked);
                          }}
                        />
                        I verified the customer's identity and approved the
                        requested points discount.
                      </label>
                    )}
                </>
              )}
              <label>
                Payment method
                <select
                  value={method}
                  onChange={(e) => {
                    setMethod(e.target.value);
                    setReference("");
                  }}
                >
                  <option value="CASH">Cash received</option>
                  <option value="UPI">UPI received</option>
                  <option value="CARD">Card received</option>
                </select>
              </label>
              {["UPI", "CARD"].includes(method) && (
                <label>
                  Payment reference
                  <input
                    maxLength={80}
                    value={reference}
                    onChange={(e) => {
                      setReference(e.target.value);
                    }}
                  />
                </label>
              )}
              <p>
                Only generate after collecting{" "}
                {money(
                  verified ? billInfo.discountedTotal : billInfo.total,
                  billInfo.currency,
                )}
                . This saves a paid receipt and frees the table.
              </p>
              {error && <p role="alert">{error}</p>}
              <div className="row">
                <button
                  disabled={
                    busy ||
                    (["UPI", "CARD"].includes(method) && !reference.trim())
                  }
                  onClick={generate}
                >
                  <Printer size={17} /> Mark paid &amp; view receipt
                </button>
                <button className="light" disabled={busy} onClick={close}>
                  Cancel
                </button>
              </div>
            </div>
          </fieldset>
        )
      )}
      {busy && <p role="status">Updating checkout…</p>}
    </dialog>,
    document.body,
  );
}
