import test from "node:test";
import assert from "node:assert/strict";
import { coffeeFilterGroups, filterCoffees } from "../src/utils/coffeeFilters.js";

const coffees = [
  { name: "Latte", types: ["Latte", "Hot"], newPrice: 200 },
  { name: "Reserve", types: ["Whole beans", "Dark roast", "Single origin"], newPrice: 800 },
  { name: "Iced Latte", types: ["Latte", "Iced"], newPrice: 230 },
];

test("coffee tags are grouped by filter type", () => {
  const groups = Object.fromEntries(coffeeFilterGroups(coffees).map(group => [group.id, group.options]));
  assert.deepEqual(groups.style, ["Latte"]);
  assert.deepEqual(groups.temperature, ["Hot", "Iced"]);
  assert.ok(groups.roast.includes("Single origin"));
  assert.deepEqual(groups.format, ["Whole beans"]);
});

test("filters combine with search and sorting without mutating the catalog", () => {
  assert.deepEqual(filterCoffees(coffees, "latte", { temperature: "Iced" }).map(item => item.name), ["Iced Latte"]);
  assert.deepEqual(filterCoffees(coffees, "", {}, "price-high").map(item => item.name), ["Reserve", "Iced Latte", "Latte"]);
  assert.equal(coffees[0].name, "Latte");
});
