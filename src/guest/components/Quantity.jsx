import React, { memo } from "react";
import { ThemeIcon } from "../themes/icons";
export const Quantity = memo(function Quantity({
  dish,
  qty,
  adjust,
  disabled,
}) {
  return (
    <div className="quantity">
      {qty > 0 && (
        <>
          <button
            type="button"
            className="light icon-button"
            disabled={disabled}
            aria-label={"Remove " + dish.name}
            onClick={() => adjust(dish.id, -1)}
          >
            <ThemeIcon name="remove" size={17} />
          </button>
          <b aria-live="polite">{qty}</b>
        </>
      )}
      <button
        type="button"
        disabled={disabled || qty >= 20}
        aria-label={"Add " + dish.name}
        onClick={() => adjust(dish.id, 1)}
      >
        <ThemeIcon name="add" size={18} />
        {qty === 0 && "Add"}
      </button>
    </div>
  );
});
