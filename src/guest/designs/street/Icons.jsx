import React from "react";
import {
  Flame,
  MenuSquare,
  ShoppingCart,
  Ticket,
  BellRing,
  GlassWater,
  Search,
  PlusSquare,
  MinusSquare,
  Star,
  Timer,
  Printer,
  CheckCheck,
  ArrowLeft,
  ArrowRight,
  X,
  ClipboardList,
} from "lucide-react";
// A locally owned mark, not a remote SVG loaded from the database.
export function StreetMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <path fill="currentColor" d="M4 8h28l-3 8H7L4 8Zm4 10h20v13H8V18Z" />
      <path d="M13 31V21h10v10" fill="#ffd77d" />
      <path stroke="currentColor" strokeWidth="2.5" d="M3 33h30M9 4h18" />
    </svg>
  );
}
const icons = {
  brand: StreetMark,
  home: Flame,
  cart: ShoppingCart,
  payment: Ticket,
  waiter: BellRing,
  water: GlassWater,
  search: Search,
  add: PlusSquare,
  remove: MinusSquare,
  rewards: Star,
  pending: Timer,
  print: Printer,
  done: CheckCheck,
  back: ArrowLeft,
  next: ArrowRight,
  close: X,
  order: ClipboardList,
  menu: MenuSquare,
};
export default function Icon({ name, size = 21 }) {
  const Glyph = icons[name] || Flame;
  return <Glyph size={size} strokeWidth={2.6} aria-hidden="true" />;
}
