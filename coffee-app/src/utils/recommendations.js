export function recommendCoffees(coffees, seedIds, excluded = []) {
  const seeds = coffees.filter(coffee => seedIds.includes(coffee._id));
  const tags = new Set(seeds.flatMap(coffee => coffee.types || []).map(tag => tag.toLowerCase()));
  return coffees.filter(coffee => !excluded.includes(coffee._id) && coffee.available !== false && coffee.stock !== 0)
    .map(coffee => ({ coffee, score: (coffee.types || []).filter(tag => tags.has(tag.toLowerCase())).length }))
    .sort((a, b) => b.score - a.score || (b.coffee.reviewSummary?.average || 0) - (a.coffee.reviewSummary?.average || 0))
    .slice(0, 4).map(item => item.coffee);
}
