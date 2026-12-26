import test from "node:test";
import assert from "node:assert/strict";
import { patchFeed } from "../src/core/liveCache.js";

const scope = ["feed", "staff:restaurant:RESTAURANT_ADMIN"];
const event = {
  kind: "floor", cause: "TABLE", tableId: "a",
  floor: { tables: [], requests: [], firstOrders: [], tableCalls: [], sessionActivity: {} },
};
for (const [field, key] of [
  ["tables", [...scope, "view", "/staff/floor/page", 0, {}]],
  ["items", [...scope, "table-editor", 0, { search: "" }]],
]) {
  test("remove only the retired row from " + field, () => {
    const rows = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
    const result = patchFeed(key, { [field]: rows, hasNext: false }, event);
    assert.deepEqual(result.data[field], [rows[1]]);
    assert.equal(rows.length, 2);
    assert.equal(patchFeed(key, { [field]: rows, size: 2, hasNext: true }, event).reload, true);
  });
}
