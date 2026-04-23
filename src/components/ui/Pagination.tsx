interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage: number;
  onItemsPerPageChange: (count: number) => void;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export function Pagination({
  currentPage: cp,
  totalPages: tp,
  onPageChange,
  itemsPerPage: ipp,
  onItemsPerPageChange,
}: PaginationProps) {
  const isFirst = cp === 1;
  const isLast = cp === tp || tp === 0;

  const pageNumbers = Array.from({ length: Math.min(5, tp) }, (_, i) => {
    if (tp <= 5) return i + 1;
    if (cp <= 3) return i + 1;
    if (cp >= tp - 2) return tp - 4 + i;
    return cp - 2 + i;
  }).filter((p) => p >= 1 && p <= tp);

  return (
    <div id="pagination-controls" className="pagination">
      <div className="pagination__info">
        Page {cp} / {Math.max(tp, 1)}
      </div>
      <div className="pagination__controls">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={isFirst}
          className="pagination__btn"
          aria-label="First page"
        >
          «
        </button>
        <button
          type="button"
          onClick={() => onPageChange(cp - 1)}
          disabled={isFirst}
          className="pagination__btn"
          aria-label="Previous page"
        >
          ‹
        </button>
        {pageNumbers.map((p) => (
          <button
            type="button"
            key={p}
            onClick={() => onPageChange(p)}
            className={`pagination__page ${cp === p ? 'pagination__page--current' : ''}`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(cp + 1)}
          disabled={isLast}
          className="pagination__btn"
          aria-label="Next page"
        >
          ›
        </button>
        <button
          type="button"
          onClick={() => onPageChange(tp)}
          disabled={isLast}
          className="pagination__btn"
          aria-label="Last page"
        >
          »
        </button>
      </div>

      <div className="pagination__size">
        <span>Rows</span>
        <select
          value={ipp}
          onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
        >
          {PAGE_SIZE_OPTIONS.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <span>Go</span>
        <input
          type="number"
          min={1}
          max={tp}
          value={cp}
          onChange={(e) => {
            const page = Number(e.target.value);
            if (page >= 1 && page <= tp) onPageChange(page);
          }}
        />
      </div>
    </div>
  );
}
