import ReviewSettings from "./ReviewSettings";
import { Subscription } from "./Subscription";
import { ReceiptSettings } from "./Receipt";
import { ImageUpload } from "../components/Media";
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Settings2,
  ShieldCheck,
  Gift,
  Utensils,
  LockKeyhole,
} from "lucide-react";
import { cache, useAction, human } from "../api";
import Catalog from "./Catalog";
import { Loading } from "../components/Paging";
import AssignedDesign from "./AssignedDesign";
import { operationalSettings } from "./settingsModel";
import TeamAccounts from "./TeamAccounts";
import { TableEditor } from "./Tables";

function ConfigForm({ data, call, onSaved }) {
  const [prices, updatePrices] = useState(() => ({
    gst: (data.taxBasisPoints || 0) / 100,
    sale: (data.saleBasisPoints || 0) / 100,
    extraCharge: data.extraCharge || 0,
    chargeLabel: data.chargeLabel || "",
    upiId: data.upiId || "",
  }));
  const field = (key, label, props) => (
    <label>
      {label}
      <input
        {...props}
        value={prices[key]}
        onChange={(e) => {
          updatePrices({ ...prices, [key]: e.target.value });
          setSaved(false);
        }}
      />
    </label>
  );
  const [logoUrl, setLogo] = useState(data.logoUrl || "");
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(() => operationalSettings(data)),
    [saved, setSaved] = useState(false);
  const { run, busy, error } = useAction();
  const set = (name, value) => {
    setForm((x) => ({ ...x, [name]: value }));
    setSaved(false);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (uploading) return;
        run(async () => {
          const updated = await call("/staff/settings", "PUT", {
            ...operationalSettings(form),
            logoUrl: logoUrl.trim(),
            taxBasisPoints: Math.round(Number(prices.gst) * 100),
            saleBasisPoints: Math.round(Number(prices.sale) * 100),
            extraCharge: Number(prices.extraCharge),
            chargeLabel: prices.chargeLabel.trim(),
            upiId: prices.upiId.trim(),
          });
          setForm(operationalSettings(updated));
          setSaved(true);
          onSaved(updated);
        });
      }}
    >
      <article>
        <div className="row">
          <Settings2 size={23} />
          <h3>Restaurant profile</h3>
        </div>
        <label>
          Restaurant name
          <input
            required
            maxLength={120}
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </label>
        <ImageUpload
          kind="LOGO"
          imageUrl={logoUrl}
          onSaved={(url) => {
            setLogo(url);
            setSaved(false);
          }}
          onBusy={setUploading}
          call={call}
        />
        <AssignedDesign design={data.themeStyle} />
      </article>
      <article>
        <div className="row">
          <ShieldCheck size={23} />
          <h3>Ordering & security</h3>
        </div>
        <label className="switch-line">
          <span>
            <b>Require guest name and mobile</b>
            <small>
              Ask before every order. Numbers are checked for format only. No
              OTP is sent.
            </small>
          </span>
          <input
            type="checkbox"
            checked={!!form.requireGuestContact}
            onChange={(e) => set("requireGuestContact", e.target.checked)}
          />
        </label>
        <label className="switch-line">
          <span>
            <b>Require confirmation code</b>
            <small>Staff approval still applies when disabled.</small>
          </span>
          <input
            type="checkbox"
            checked={form.requireOrderCode}
            onChange={(e) => set("requireOrderCode", e.target.checked)}
          />
        </label>
        <label className="switch-line">
          <span>
            <b>Show food status</b>
            <small>
              When off, staff use Complete order without preparation stages.
              First-order approval still applies.
            </small>
          </span>
          <input
            type="checkbox"
            checked={form.showFoodStatus}
            onChange={(e) => set("showFoodStatus", e.target.checked)}
          />
        </label>
      </article>
      <article>
        <h3>Billing & online payments</h3>
        <div className="form-grid">
          {field("gst", "GST / tax (%)", {
            type: "number",
            min: 0,
            max: 100,
            step: 0.01,
            required: true,
          })}
          {field("sale", "Sale discount (%)", {
            type: "number",
            min: 0,
            max: 99,
            step: 0.01,
            required: true,
          })}
          {field("chargeLabel", "Additional charge name", {
            maxLength: 60,
            placeholder: "Packaging",
            required: Number(prices.extraCharge) > 0,
          })}
          {field("extraCharge", "Fixed charge per bill", {
            type: "number",
            min: 0,
            max: 999999.99,
            step: 0.01,
            required: true,
          })}
        </div>
        <p>
          Sale applies to food. The fixed charge is added before GST. Loyalty is
          applied last.
        </p>
        {field("upiId", "Merchant UPI ID (INR only)", {
          placeholder: "merchant@bank",
          maxLength: 100,
        })}
        <small>
          Leave blank to disable online payments. Verify the payee before using
          it with customers.
        </small>
      </article>
      <ReviewSettings
        links={form.reviewLinks}
        change={(links) => set("reviewLinks", links)}
      />
      <article>
        <div className="row">
          <Gift size={23} />
          <h3>Loyalty rewards</h3>
        </div>
        <label className="switch-line">
          <span>
            <b>Enable loyalty program</b>
            <small>
              Guests can use their order details when joining rewards.
            </small>
          </span>
          <input
            type="checkbox"
            checked={form.loyaltyEnabled}
            onChange={(e) => set("loyaltyEnabled", e.target.checked)}
          />
        </label>
        <div className="form-grid">
          <label>
            Amount paid per earned point
            <input
              type="number"
              min="1"
              max="1000000"
              required
              value={form.loyaltySpendPerPoint}
              onChange={(e) =>
                set("loyaltySpendPerPoint", Number(e.target.value))
              }
            />
          </label>
          <label>
            Maximum discount points per bill
            <input
              type="number"
              min="0"
              max="1000000"
              required
              value={form.loyaltyMaxPoints}
              onChange={(e) => set("loyaltyMaxPoints", Number(e.target.value))}
            />
          </label>
          <label>
            Maximum discount (% of total)
            <input
              type="number"
              min="0"
              max="90"
              required
              value={form.loyaltyMaxPercent}
              onChange={(e) => set("loyaltyMaxPercent", Number(e.target.value))}
            />
          </label>
        </div>
        <p>
          1 point = 1 currency unit. Points are calculated on the amount
          actually paid, rounded down. Discounts require staff confirmation.
        </p>
      </article>
      <button disabled={busy || uploading}>Save settings</button>
      {saved && <p className="success-message">Settings saved.</p>}
      <p role="alert">{error}</p>
    </form>
  );
}
function Password({ call, user, onSignout }) {
  const { run, busy, error } = useAction();
  return (
    <article>
      <div className="row">
        <LockKeyhole />
        <h3>Account security</h3>
      </div>
      <p>{user.email}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(e.currentTarget));
          run(async () => {
            await call("/auth/password", "POST", d);
            onSignout?.();
          });
        }}
      >
        <label>
          Current password
          <input
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <label>
          New password
          <input
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
          />
        </label>
        <button disabled={busy}>Change password & sign out</button>
        <p role="alert">{error}</p>
      </form>
    </article>
  );
}
export default function Settings({
  sound,
  call,
  user,
  tables,
  refresh,
  onSignout,
  subscription,
  live,
}) {
  const [tab, setTab] = useState("Preferences");
  const q = useQuery({
    queryKey: ["settings", user.restaurantId],
    queryFn: () => call("/staff/settings"),
    enabled: tab === "Preferences",
  });
  return (
    <section>
      <h2>Settings</h2>
      {sound && (
        <article>
          <label className="switch-line">
            <span>
              <b>Notification sound</b>
              <small>Play a short chime for new tasks on this device.</small>
            </span>
            <input
              type="checkbox"
              checked={sound.enabled}
              onChange={(e) => sound.toggle(e.target.checked)}
            />
          </label>
          {sound.error && <p role="alert">{sound.error}</p>}
        </article>
      )}
      <nav aria-label="Settings sections">
        {["Preferences", "Tables", "Menu", "Receipts", "Staff", "Account"].map(
          (t) => (
            <button
              key={t}
              className={tab === t ? "active" : "light"}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ),
        )}
      </nav>
      {tab === "Preferences" && subscription && (
        <Subscription data={subscription} />
      )}
      {tab === "Preferences" &&
        (q.data ? (
          <>
            <ConfigForm
              data={q.data}
              call={call}
              onSaved={(updated) => {
                cache.setQueryData(["settings", user.restaurantId], updated);
                refresh();
                cache.invalidateQueries({ queryKey: ["menu"] });
              }}
            />
          </>
        ) : q.error ? (
          <p role="alert">{q.error.message}</p>
        ) : (
          <Loading label="Loading settings…" rows={1} />
        ))}
      {tab === "Tables" && (
        <TableEditor
          tenant={user.restaurantId}
          call={call}
          refresh={refresh}
          live={live}
        />
      )}
      {tab === "Receipts" && (
        <ReceiptSettings
          tenant={user.restaurantId}
          name={subscription?.restaurantName}
          call={call}
        />
      )}
      {tab === "Menu" && <Catalog call={call} tenant={user.restaurantId} />}
      {tab === "Staff" && (
        <TeamAccounts call={call} tenant={user.restaurantId} />
      )}
      {tab === "Account" && (
        <Password call={call} user={user} onSignout={onSignout} />
      )}
    </section>
  );
}
