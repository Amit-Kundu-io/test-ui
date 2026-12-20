import React, { useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Printer, Download, X } from "lucide-react";
import {
  defaults,
  fields,
  templateKey,
  readTemplate,
  cleanTemplate,
} from "./template";
import "./thermal.css";
import styles from "./thermal.css?inline";
const shared = import.meta.env.VITE_RECEIPT_SYNC === "true";
const url = "/staff/settings/receipt";
const key = (t) => ["receipt-template", t];
function useTemplate(tenant, call) {
  return useQuery({
    queryKey: key(tenant),
    queryFn: async () =>
      shared ? cleanTemplate(await call(url)) : readTemplate(tenant),
    initialData: shared ? undefined : () => readTemplate(tenant),
    staleTime: shared ? 60000 : Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
const price = (n) => Number(n ?? 0).toFixed(2);
export function Slip({ b, p }) {
  const row = (name, value) => (
    <div className="tr-row">
      <span>{name}</span>
      <b>{value}</b>
    </div>
  );
  return (
    <div className={"thermal " + p.layout} data-paper={p.width}>
      <div className="tr-center">
        <strong>{b.restaurantName}</strong>
        {[p.heading, p.address, p.phone, p.taxId && "Tax ID: " + p.taxId].map(
          (s, i) => (s ? <div key={i}>{s}</div> : null),
        )}
      </div>
      <div className="tr-divider">
        Bill {b.billNumber}
        <br />
        {b.tableName} · {new Date(b.issuedAt).toLocaleString("en-IN")}
      </div>
      <div className="tr-divider">
        {(b.items || []).map((i, k) => (
          <div key={k} className="tr-item">
            {p.layout === "classic" ? (
              <>
                <b>{i.name}</b>
                {row(i.quantity + " × " + price(i.unitPrice), price(i.amount))}
              </>
            ) : (
              row(i.quantity + " × " + i.name, price(i.amount))
            )}
          </div>
        ))}
      </div>
      <div className="tr-divider">
        {row("Subtotal", price(b.subtotal))}
        {b.saleDiscount > 0 &&
          row(
            "Sale " + b.saleBasisPoints / 100 + "%",
            "-" + price(b.saleDiscount),
          )}
        {b.extraCharge > 0 &&
          row(b.chargeLabel || "Extra", price(b.extraCharge))}
        {row("GST / tax " + (b.taxBasisPoints || 0) / 100 + "%", price(b.tax))}
        {b.loyaltyDiscount > 0 &&
          row("Points discount", "-" + price(b.loyaltyDiscount))}
      </div>
      <div className="tr-divider tr-total">
        {row("Total " + b.currency, price(b.total))}
      </div>
      {row("Paid", price(b.paidAmount))}
      {row("Balance", price(b.balanceDue))}
      {b.loyaltyEarned > 0 && row("Points earned", b.loyaltyEarned)}
      <div className="tr-center tr-divider">
        <b>{b.paid ? "PAID" : b.paymentStatus}</b>
        <div>{p.footer}</div>
      </div>
    </div>
  );
}
export function ReceiptView({ tenant, call, bill, close }) {
  const q = useTemplate(tenant, call);
  const p = q.data || defaults;
  const sheet = useRef(null);
  function download() {
    const content =
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt</title><style>' +
      styles +
      "</style></head><body>" +
      sheet.current.firstElementChild.outerHTML +
      "</body></html>";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([content], { type: "text/html;charset=utf-8" }),
    );
    a.download =
      "Receipt-" +
      String(bill.billNumber).replace(/[^a-z0-9_-]/gi, "-") +
      ".html";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <div className="tr-view">
      <div className="row">
        <b className="grow">
          {bill.paid ? "Paid receipt" : "Receipt"} · {p.width} mm
        </b>
        {close && (
          <button
            type="button"
            className="light"
            onClick={close}
            aria-label="Close receipt"
          >
            <X size={17} />
          </button>
        )}
      </div>
      {q.isError && (
        <p role="alert">
          Template unavailable. Showing the standard receipt.{" "}
          <button onClick={() => q.refetch()}>Retry</button>
        </p>
      )}
      <div className="tr-scroll" ref={sheet} tabIndex={0}>
        <Slip b={bill} p={p} />
      </div>
      <div className="row">
        <button
          type="button"
          disabled={q.isPending}
          onClick={() => window.print()}
        >
          <Printer size={16} />
          Print / PDF
        </button>
        <button
          type="button"
          className="light"
          disabled={q.isPending}
          onClick={download}
        >
          <Download size={16} />
          E-bill
        </button>
        {close && (
          <button type="button" className="light" onClick={close}>
            Close
          </button>
        )}
      </div>
      {createPortal(
        <div className="tr-paper">
          <Slip b={bill} p={p} />
        </div>,
        document.body,
      )}
    </div>
  );
}
export function ReceiptPopup({ close, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="tr-modal"
      aria-label="Generated receipt"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <ReceiptView {...props} close={close} />
    </dialog>,
    document.body,
  );
}
export function ReceiptSettings({ tenant, name, call }) {
  const q = useTemplate(tenant, call);
  if (q.isPending) return <p>Loading receipt settings…</p>;
  if (q.isError)
    return <button onClick={() => q.refetch()}>Retry loading template</button>;
  return (
    <Editor
      key={tenant}
      initial={q.data}
      tenant={tenant}
      call={call}
      name={name}
    />
  );
}
function Editor({ initial, tenant, call, name }) {
  const [p, set] = useState(initial),
    [message, status] = useState(""),
    [busy, wait] = useState(false);
  const cache = useQueryClient();
  const change = (k, v) => {
    set({ ...p, [k]: v });
    status("");
  };
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    status("");
    try {
      const next = cleanTemplate(p);
      if (shared) await call(url, "PUT", next);
      else localStorage.setItem(templateKey(tenant), JSON.stringify(next));
      cache.setQueryData(key(tenant), next);
      set(next);
      status("Receipt settings saved.");
    } catch (e) {
      status(e.message || "Could not save receipt settings.");
    } finally {
      wait(false);
    }
  }
  return (
    <article>
      <h3>Receipt design</h3>
      <p>
        {shared
          ? "Shared across this restaurant’s devices."
          : "Saved for this restaurant in this browser."}{" "}
        Select the same roll size in your printer settings.
      </p>
      <div className="tr-grid">
        <form onSubmit={save}>
          <fieldset disabled={busy}>
            <label>
              Thermal paper
              <select
                value={p.width}
                onChange={(e) => change("width", +e.target.value)}
              >
                <option value="58">58 mm · mini</option>
                <option value="80">80 mm · standard</option>
              </select>
            </label>
            <label>
              Layout
              <select
                value={p.layout}
                onChange={(e) => change("layout", e.target.value)}
              >
                <option value="classic">Classic · show unit prices</option>
                <option value="compact">Compact · save paper</option>
              </select>
            </label>
            {fields.map(([k, label, max]) => (
              <label key={k}>
                {label}
                <input
                  maxLength={max}
                  value={p[k]}
                  onChange={(e) => change(k, e.target.value)}
                />
              </label>
            ))}
            <div className="row">
              <button>Save receipt</button>
              <button
                type="button"
                className="light"
                onClick={() => {
                  set(defaults);
                  status("Save to apply defaults.");
                }}
              >
                Reset
              </button>
            </div>
          </fieldset>
          <p role="status">{message}</p>
        </form>
        <div>
          <h4>Live preview · sample data</h4>
          <Slip
            p={p}
            b={{
              restaurantName: name || "Sample Café",
              tableName: "Table 2",
              billNumber: "DEMO",
              issuedAt: new Date(),
              items: [
                { quantity: 2, name: "Masala tea", unitPrice: 50, amount: 100 },
              ],
              currency: "INR",
              taxBasisPoints: 500,
              tax: 5,
              total: 105,
              subtotal: 100,
              paid: true,
              paidAmount: 105,
              balanceDue: 0,
            }}
          />
        </div>
      </div>
    </article>
  );
}
