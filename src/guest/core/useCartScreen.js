import { contactError } from "./contact";
import { useState } from "react";
import { cartLines, cartSubtotal, orderDraft } from "./cartModel.js";
export function useCartScreen({ menu, cart, submit, busy, blocked }) {
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const contact = menu.requireGuestContact
    ? { name, phone, setName, setPhone, error: contactError(name, phone) }
    : null;
  const lines = cartLines(menu, cart);
  const subtotal = cartSubtotal(lines, cart);
  const canSubmit = lines.length > 0 && !busy && !blocked && !contact?.error;
  function placeOrder() {
    if (canSubmit)
      return submit({
        ...orderDraft(lines, cart, note),
        ...(contact ? { guestContact: {name:name.trim(),phone:phone.trim()} } : {}),
      }, () => {
        setNote("");
        setName("");
        setPhone("");
      });
  }
  return { contact, note, setNote, lines, subtotal, canSubmit, placeOrder };
}
