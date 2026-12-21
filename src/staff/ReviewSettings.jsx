import React from "react";
import { Star } from "lucide-react";
export default function ReviewSettings({ links = {}, change }) {
  const fields = [
    ["google", "Google review link", "https://g.page/r/…/review"],
    ["instagram", "Instagram profile", "https://www.instagram.com/…"],
    ["other", "Another feedback page", "https://example.com/feedback"],
  ];
  const set = (key, value) => change({ ...links, [key]: value });
  return (
    <article>
      <div className="row">
        <Star size={22} />
        <h3>Post-payment feedback</h3>
      </div>
      <label className="switch-line">
        <span>
          <b>Show links on paid receipts</b>
          <small>
            Guests choose whether to leave a review or visit your profile.
          </small>
        </span>
        <input
          type="checkbox"
          checked={!!links.enabled}
          onChange={(e) => set("enabled", e.target.checked)}
        />
      </label>
      {links.enabled && (
        <>
          <p>
            Add at least one HTTPS link. Leave a field blank to hide that
            button.
          </p>
          {fields.map(([key, label, hint]) => (
            <label key={key}>
              {label}
              <input
                type="url"
                value={links[key] || ""}
                maxLength={1024}
                placeholder={hint}
                pattern="https://.+"
                title="Enter an HTTPS link"
                onChange={(e) => set(key, e.target.value)}
              />
            </label>
          ))}
        </>
      )}
    </article>
  );
}
