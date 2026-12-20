import React from "react";
import { useAction } from "../api";

export function Editor({ children, submit, label }) {
  const { busy, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const data = Object.fromEntries(new FormData(el));
        run(async () => {
          await submit(data);
          el.reset();
        });
      }}
    >
      {children}
      <button disabled={busy}>{busy ? "Saving…" : label}</button>
      <strong role="alert">{error}</strong>
    </form>
  );
}
export { Pager } from "./Paging";
