import test from "node:test";
import assert from "node:assert/strict";
import { recommendCoffees } from "../src/utils/recommendations.js";

test("recommendations favor matching tags and omit saved or unavailable coffees", () => {
  const coffees = [{ _id: "a", types: ["Latte", "Hot"] }, { _id: "b", types: ["Latte", "Hot"] },
    { _id: "c", types: ["Mocha"] }, { _id: "d", types: ["Latte", "Hot"], stock: 0 }];
  assert.deepEqual(recommendCoffees(coffees, ["a"], ["a"]).map(item => item._id), ["b", "c"]);
});
