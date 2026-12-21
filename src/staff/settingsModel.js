// Explicit write contract. No theme or tenant identity travels in staff settings writes.
export function operationalSettings(data) {
  const {
    name,
    requireGuestContact,
    requireOrderCode,
    showFoodStatus,
    loyaltyEnabled,
    loyaltySpendPerPoint,
    loyaltyMaxPoints,
    loyaltyMaxPercent,
  } = data;
  return {
    ...(data.reviewLinks == null ? {} : { reviewLinks: data.reviewLinks }),
    ...(requireGuestContact === undefined ? {} : { requireGuestContact }),
    name,
    requireOrderCode,
    showFoodStatus,
    loyaltyEnabled,
    loyaltySpendPerPoint,
    loyaltyMaxPoints,
    loyaltyMaxPercent,
  };
}
