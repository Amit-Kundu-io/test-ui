export function contactError(name, phone) {
  const n = name.trim();
  if (!n || !phone.trim()) return "Enter both details to place your order.";
  if (n.length > 80 || !/^[\p{L}\p{M} .’'-]+$/u.test(n) || !/\p{L}/u.test(n))
    return "Enter your name using letters.";
  const digits = phone.replace(/[ ()-]/g, "");
  if (phone.length > 32 || !/^(?:[6-9]\d{9}|\+91[6-9]\d{9}|\+(?!91)[1-9]\d{7,14})$/.test(digits))
    return "Use a 10-digit Indian mobile number or include your country code with +.";
  return "";
}
