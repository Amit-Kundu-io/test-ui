import React from "react";
import {
  ConciergeBell,
  SlidersHorizontal,
  Search,
  MapPin,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Plus,
  Minus,
  Check,
  X,
  Printer,
  ClipboardList,
  BellRing,
  ReceiptIndianRupee,
  Droplet,
  Sparkles,
  BadgeCheck,
  Hourglass,
  UtensilsCrossed,
  ChefHat,
  Clock,
} from "lucide-react";

// A simple saffron-crocus mark, drawn inline so no image request is needed.
export function KesarMark({ size = 44 }) {
  const petal = "M24 31C18.5 23.5 19 13 24 6c5 7 5.5 17.5 0 25Z";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {[-64, -32, 0, 32, 64].map((a) => (
        <path key={a} d={petal} transform={`rotate(${a} 24 31)`} />
      ))}
      <path d="M17 40c4 2 10 2 14 0M24 31v9" />
    </svg>
  );
}
const icons = {
  brand: KesarMark,
  search: Search,
  filter: SlidersHorizontal,
  pin: MapPin,
  waiter: ConciergeBell,
  bag: ShoppingBag,
  next: ArrowRight,
  back: ArrowLeft,
  add: Plus,
  remove: Minus,
  done: BadgeCheck,
  check: Check,
  print: Printer,
  order: ClipboardList,
  service: BellRing,
  bill: ReceiptIndianRupee,
  payment: ReceiptIndianRupee,
  water: Droplet,
  rewards: Sparkles,
  pending: Hourglass,
  menu: UtensilsCrossed,
  home: UtensilsCrossed,
  cart: ShoppingBag,
  chef: ChefHat,
  clock: Clock,
  close: X,
};
export default function Icon({ name, size = 20, strokeWidth = 1.7 }) {
  const Glyph = icons[name] || UtensilsCrossed;
  return <Glyph size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}
