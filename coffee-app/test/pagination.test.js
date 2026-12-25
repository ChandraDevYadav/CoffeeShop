import test from "node:test";
import assert from "node:assert/strict";
import { paginate, pageLinks } from "../src/utils/pagination.js";

test("pagination clamps pages and reports the visible range", () => {
  const items = Array.from({ length: 67 }, (_, i) => i + 1);
  const last = paginate(items, 9, 12);
  assert.equal(last.page, 6); assert.equal(last.totalPages, 6);
  assert.equal(last.start, 61); assert.equal(last.end, 67); assert.deepEqual(last.items, [61, 62, 63, 64, 65, 66, 67]);
  assert.deepEqual(paginate([], 2, 12), { page: 1, totalPages: 1, start: 0, end: 0, items: [] });
});

test("page links include endpoints and gaps without duplicates", () => {
  assert.deepEqual(pageLinks(4, 9), [1, "gap-3", 3, 4, 5, "gap-9", 9]);
  assert.deepEqual(pageLinks(1, 1), [1]);
});
