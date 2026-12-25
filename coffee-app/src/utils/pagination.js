export function paginate(items, requestedPage, pageSize) {
  const size = Math.max(1, Math.floor(pageSize) || 12);
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(totalPages, Math.max(1, Math.floor(requestedPage) || 1));
  const start = (page - 1) * size;
  return { page, totalPages, start: items.length ? start + 1 : 0, end: Math.min(start + size, items.length),
    items: items.slice(start, start + size) };
}

export function pageLinks(page, totalPages) {
  const pages = [...new Set([1, totalPages, page - 1, page, page + 1])]
    .filter(value => value >= 1 && value <= totalPages).sort((a, b) => a - b);
  return pages.flatMap((value, index) => index && value - pages[index - 1] > 1 ? ["gap-" + value, value] : [value]);
}
