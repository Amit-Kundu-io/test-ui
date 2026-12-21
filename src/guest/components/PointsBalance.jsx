import React from "react";
import { Gift } from "lucide-react";

export function PointsBalance({ balance, linked, bill }) {
  if (bill && !bill.paid) return null;
  if (!Number.isSafeInteger(balance) || balance < 0) {
    return linked && !bill ? (
      <p className="points-help">
        Ask the restaurant admin to verify your details to see your points here.
      </p>
    ) : null;
  }
  const format = (n) => Number(n).toLocaleString("en-IN");
  return (
    <section
      className="guest-points"
      aria-label="Your rewards"
      aria-live="polite"
    >
      <div>
        <Gift size={19} aria-hidden="true" />{" "}
        {bill ? "Balance after payment" : "Available at this restaurant"}
      </div>
      <strong>
        {format(balance)} {balance === 1 ? "point" : "points"}
      </strong>
      {bill && (
        <div>
          {Number(bill.loyaltyDiscount) > 0 && (
            <span>Used −{format(bill.loyaltyDiscount)}</span>
          )}
          <span>Earned +{format(bill.loyaltyEarned || 0)}</span>
        </div>
      )}
    </section>
  );
}
