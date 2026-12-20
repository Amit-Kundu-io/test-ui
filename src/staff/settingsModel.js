// Explicit write contract. No theme or tenant identity travels in staff settings writes.
export function operationalSettings(data) {
  const {
    name,
    requireOrderCode,
    showFoodStatus,
    loyaltyEnabled,
    loyaltySpendPerPoint,
    loyaltyMaxPoints,
    loyaltyMaxPercent,
  } = data;
  return {
    name,
    requireOrderCode,
    showFoodStatus,
    loyaltyEnabled,
    loyaltySpendPerPoint,
    loyaltyMaxPoints,
    loyaltyMaxPercent,
  };
}
