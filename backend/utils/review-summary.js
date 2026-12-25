import Review from "../models/review.model.js";

export const reviewSummaries = async (ids) => {
  if (!ids.length) return new Map();
  const rows = await Review.aggregate([
    { $match: { coffeeId: { $in: ids } } },
    { $group: { _id: { coffee: "$coffeeId", rating: "$rating" }, count: { $sum: 1 } } },
  ]);
  const summaries = new Map();
  for (const row of rows) {
    const key = String(row._id.coffee);
    const value = summaries.get(key) || { count: 0, average: 0, distribution: [0, 0, 0, 0, 0] };
    value.count += row.count;
    value.average += row._id.rating * row.count;
    value.distribution[row._id.rating - 1] = row.count;
    summaries.set(key, value);
  }
  for (const value of summaries.values()) value.average = Math.round(value.average / value.count * 10) / 10;
  return summaries;
};
export const emptySummary = () => ({ count: 0, average: 0, distribution: [0, 0, 0, 0, 0] });
export const blogRatingSummary = comments => {
  const value = emptySummary();
  let total = 0;
  for (const comment of comments || []) {
    if (comment.approved === false || !Number.isInteger(comment.rating) || comment.rating < 1 || comment.rating > 5) continue;
    value.count++; total += comment.rating; value.distribution[comment.rating - 1]++;
  }
  value.average = value.count ? Math.round(total / value.count * 10) / 10 : 0;
  return value;
};
