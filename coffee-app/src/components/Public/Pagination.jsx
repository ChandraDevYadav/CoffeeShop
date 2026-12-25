import { FaChevronLeft, FaChevronRight } from "react-icons/fa6";
import { pageLinks } from "../../utils/pagination";

export default function Pagination({ page, totalPages, onPage, label = "Results pagination" }) {
  if (totalPages <= 1) return null;
  return <nav className="catalog-pagination" aria-label={label}>
    <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)}><FaChevronLeft /> <span>Previous</span></button>
    <div className="catalog-page-numbers">{pageLinks(page, totalPages).map(value => typeof value === "string"
      ? <span key={value} aria-hidden="true">…</span>
      : <button type="button" key={value} aria-label={`Page ${value}`} aria-current={value === page ? "page" : undefined}
        onClick={() => onPage(value)}>{value}</button>)}</div>
    <button type="button" disabled={page === totalPages} onClick={() => onPage(page + 1)}><span>Next</span> <FaChevronRight /></button>
  </nav>;
}
