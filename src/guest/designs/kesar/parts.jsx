import React, { useState } from "react";
import { mediaUrl } from "../../../api";
import Icon from "./Icons";
import { DIET } from "./format";

export function DietMark({ diet }) {
  return (
    <i
      className={"k-diet " + (diet || "VEG")}
      role="img"
      aria-label={DIET[diet] || "Vegetarian"}
    />
  );
}
// Photo with a graceful, same-size placeholder so cards never jump or leave holes.
export function Photo({ item, className = "" }) {
  const [failed, setFailed] = useState("");
  const url = mediaUrl(item.imageUrl);
  return (
    <div className={"k-photo " + className}>
      {url && failed !== url ? (
        <img
          src={url}
          alt={item.name}
          width="320"
          height="240"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(url)}
        />
      ) : (
        <span aria-hidden="true">{item.name.trim().charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}
export function Stepper({ vm, dish, size = "" }) {
  const n = vm.cart[dish.id] || 0;
  if (n === 0)
    return (
      <button
        type="button"
        className={"k-add " + size}
        aria-label={"Add " + dish.name}
        disabled={vm.disabled}
        onClick={() => vm.adjust(dish.id, 1)}
      >
        ADD <Icon name="add" size={15} strokeWidth={2.2} />
      </button>
    );
  return (
    <div className={"k-step " + size} role="group" aria-label={dish.name + " quantity"}>
      <button
        type="button"
        aria-label={"Remove " + dish.name}
        disabled={vm.disabled}
        onClick={() => vm.adjust(dish.id, -1)}
      >
        <Icon name="remove" size={16} strokeWidth={2.2} />
      </button>
      <output aria-live="polite">{n}</output>
      <button
        type="button"
        aria-label={"Add " + dish.name}
        disabled={vm.disabled || n >= 20}
        onClick={() => vm.adjust(dish.id, 1)}
      >
        <Icon name="add" size={16} strokeWidth={2.2} />
      </button>
    </div>
  );
}
