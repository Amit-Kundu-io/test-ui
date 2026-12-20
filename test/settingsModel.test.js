import test from "node:test";
import assert from "node:assert/strict";
import { operationalSettings } from "../src/staff/settingsModel.js";
test("staff settings writes exclude all platform-owned design and tenant properties", () => {
  const operational = {
    name: "My restaurant",
    requireOrderCode: false,
    showFoodStatus: true,
    loyaltyEnabled: true,
    loyaltySpendPerPoint: 50,
    loyaltyMaxPoints: 10,
    loyaltyMaxPercent: 20,
  };
  const snapshot = {
    ...operational,
    themeStyle: "CUSTOM_ROYAL",
    themeColor: "#C5A059",
    restaurantId: "other",
    role: "SUPER_ADMIN",
    plan: "SCALE",
  };
  assert.deepEqual(operationalSettings(snapshot), operational);
  assert.equal(snapshot.themeStyle, "CUSTOM_ROYAL");
  assert.deepEqual(operationalSettings(operational), operational);
});
