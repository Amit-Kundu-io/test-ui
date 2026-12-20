import React from "react";
import {
  BookOpen,
  Wine,
  Bell,
  Droplet,
  Search,
  CirclePlus,
  CircleMinus,
  Sparkles,
  Hourglass,
  Printer,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  X,
  ScrollText,
  ReceiptText,
  BriefcaseBusiness,
} from "lucide-react";
export function RoyalMark({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <path d="M18 3 32 12 29 29 18 34 7 29 4 12 18 3Z" stroke="currentColor" />
      <path
        d="m10 12 4 7 4-10 4 10 4-7-2 13H12l-2-13Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M12 28h12M18 3v3" stroke="currentColor" />
    </svg>
  );
}
const icons = {
  brand: RoyalMark,
  home: BookOpen,
  cart: BriefcaseBusiness,
  payment: ReceiptText,
  waiter: Bell,
  water: Droplet,
  search: Search,
  add: CirclePlus,
  remove: CircleMinus,
  rewards: Sparkles,
  pending: Hourglass,
  print: Printer,
  done: BadgeCheck,
  back: ChevronLeft,
  next: ChevronRight,
  close: X,
  order: ScrollText,
  menu: Wine,
};
export default function Icon({ name, size = 20 }) {
  const Glyph = icons[name] || Wine;
  return <Glyph size={size} strokeWidth={1.3} aria-hidden="true" />;
}
