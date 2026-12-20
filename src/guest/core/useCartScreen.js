import { useState } from "react";
import { cartLines, cartSubtotal, orderDraft } from "./cartModel.js";
export function useCartScreen({ menu, cart, submit, busy, blocked }) {
  const [note, setNote] = useState("");
  const lines = cartLines(menu, cart);
  const subtotal = cartSubtotal(lines, cart);
  const canSubmit = lines.length > 0 && !busy && !blocked;
  function placeOrder() {
    if (canSubmit)
      return submit(orderDraft(lines, cart, note), () => setNote(""));
  }
  return { note, setNote, lines, subtotal, canSubmit, placeOrder };
}
