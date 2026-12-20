import React from "react";
import {
  Coffee,
  Croissant,
  ShoppingBasket,
  Receipt,
  HandHeart,
  CupSoda,
  Search,
  Plus,
  Minus,
  Gift,
  Clock3,
  Printer,
  Check,
  ArrowLeft,
  ArrowRight,
  CircleX,
  NotebookPen,
} from "lucide-react";
// Original local cup mark. Replace with your own trusted SVG/component at any time.
export function CafeMark({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 13h19v6c0 6-4 9-9.5 9S5 25 5 19v-6Z"
        fill="currentColor"
        opacity=".2"
      />
      <path
        d="M5 13h19v6c0 6-4 9-9.5 9S5 25 5 19v-6Zm19 1h2.2c4 0 4 6 0 6H24M3 29h24M11 8c-3-3 3-3 0-6m7 6c-3-3 3-3 0-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
const icons = {
  brand: CafeMark,
  home: Croissant,
  cart: ShoppingBasket,
  payment: Receipt,
  waiter: HandHeart,
  water: CupSoda,
  search: Search,
  add: Plus,
  remove: Minus,
  rewards: Gift,
  pending: Clock3,
  print: Printer,
  done: Check,
  back: ArrowLeft,
  next: ArrowRight,
  close: CircleX,
  order: NotebookPen,
  menu: Coffee,
};
export default function Icon({ name, size = 20 }) {
  const Glyph = icons[name] || Coffee;
  return <Glyph size={size} strokeWidth={1.8} aria-hidden="true" />;
}
