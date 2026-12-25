const definitions = [
  { id: "style", label: "Coffee style" },
  { id: "temperature", label: "Temperature" },
  { id: "roast", label: "Roast & origin" },
  { id: "format", label: "Brew & format" },
];

const known = new Map([
  ...["hot", "iced", "cold"].map(tag => [tag, "temperature"]),
  ...["light roast", "medium roast", "dark roast", "single origin", "blend"].map(tag => [tag, "roast"]),
  ...["whole beans", "ground", "filter", "instant", "capsules"].map(tag => [tag, "format"]),
]);

export function coffeeFilterGroups(coffees) {
  const groups = Object.fromEntries(definitions.map(({ id }) => [id, new Map()]));
  for (const coffee of coffees) for (const raw of coffee.types || []) {
    const tag = String(raw).trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    groups[known.get(key) || "style"].set(key, tag);
  }
  return definitions.map(group => ({ ...group, options: [...groups[group.id].values()].sort((a, b) => a.localeCompare(b)) }))
    .filter(group => group.options.length);
}

export function filterCoffees(coffees, query, filters, sort = "featured") {
  const search = query.trim().toLowerCase();
  const selected = Object.values(filters).filter(Boolean).map(value => value.toLowerCase());
  const result = coffees.filter(coffee => {
    const tags = (coffee.types || []).map(tag => String(tag).toLowerCase());
    return selected.every(tag => tags.includes(tag)) &&
      [coffee.name, coffee.description, ...tags].join(" ").toLowerCase().includes(search);
  });
  if (sort === "price-low") result.sort((a, b) => a.newPrice - b.newPrice);
  if (sort === "price-high") result.sort((a, b) => b.newPrice - a.newPrice);
  if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "rating") result.sort((a, b) => (b.reviewSummary?.average || 0) - (a.reviewSummary?.average || 0));
  return result;
}
