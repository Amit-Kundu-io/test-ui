import React from "react";
import {
  Utensils,
  BookOpen,
  ShoppingBag,
  CircleDollarSign,
  BellRing,
  GlassWater,
  Search,
  Plus,
  Minus,
  Star,
  Timer,
  Printer,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  X,
  Send,
  Leaf,
} from "lucide-react";

const icons = {
  brand: Utensils,
  home: BookOpen,
  cart: ShoppingBag,
  payment: CircleDollarSign,
  waiter: BellRing,
  water: GlassWater,
  search: Search,
  add: Plus,
  remove: Minus,
  rewards: Star,
  pending: Timer,
  print: Printer,
  done: BadgeCheck,
  back: ChevronLeft,
  next: ChevronRight,
  close: X,
  order: Send,
  menu: Leaf,
};

export default function Icon({ name, size = 20 }) {
  const Glyph = icons[name] || Utensils;
  return <Glyph size={size} strokeWidth={1.7} aria-hidden="true" />;
}
