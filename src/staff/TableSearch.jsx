import React, { useState, useEffect } from "react";
import { Search, X } from "lucide-react";

export default function TableSearch({ value, onChange, busy }) {
  const [input, set] = useState(value);
  const term = input.trim();
  useEffect(() => {
    set(value);
  }, [value]);
  useEffect(() => {
    if (term === value) return;
    const timer = setTimeout(() => onChange(term), 300);
    return () => clearTimeout(timer);
  }, [term, value, onChange]);
  function clear() {
    set("");
    onChange("");
  }
  return (
    <form
      role="search"
      className="row"
      style={{ marginBlock: "12px" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (term !== value) onChange(term);
      }}
    >
      <Search size={18} aria-hidden="true" />
      <input
        style={{ flex: "1 1 110px", minWidth: 0 }}
        type="search"
        maxLength={64}
        aria-label="Search tables by name or number"
        placeholder="Search table name or number"
        value={input}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            clear();
          }
        }}
      />
      {input && (
        <button
          type="button"
          className="light"
          onClick={clear}
          aria-label="Clear table search"
        >
          <X size={16} />
          Clear
        </button>
      )}
      <span role="status" style={{ fontSize: 12 }}>
        {busy && value ? "Searching…" : ""}
      </span>
    </form>
  );
}
