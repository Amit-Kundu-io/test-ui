import React from "react";
export function GuestDetails({ contact }) {
  if (!contact) return null;
  const { name, phone, setName, setPhone, error } = contact;
  const field = {
    display: "block",
    width: "100%",
    padding: 12,
    marginTop: 5,
    borderRadius: 10,
    border: "1px solid currentColor",
    fontSize: 16,
    background: "transparent",
    color: "inherit",
  };
  return (
    <fieldset
      style={{
        display: "grid",
        gap: 12,
        margin: "14px 0",
        padding: 14,
        minWidth: 0,
        border: "1px solid currentColor",
        borderRadius: 14,
      }}
    >
      <legend>Required for this order</legend>
      <label>
        Your name
        <input
          required
          autoComplete="name"
          maxLength={80}
          style={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Mobile number
        <input
          type="tel"
          required
          autoComplete="tel"
          maxLength={32}
          style={field}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      <small aria-live="polite">
        {error ||
          "Staff see your first name and last four digits for approval. You can use these details for optional rewards at checkout."}
      </small>
    </fieldset>
  );
}
