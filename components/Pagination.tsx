interface Props {
  page:         number;
  totalPages:   number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null;

  // show at most 5 page buttons around the current page
  const start = Math.max(1, page - 2);
  const end   = Math.min(totalPages, page + 2);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div className="flex items-center justify-center gap-1.5 mt-8">
      <PageButton
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        label="← prev"
      />

      {start > 1 && (
        <>
          <PageButton onClick={() => onPageChange(1)} label="1" />
          {start > 2 && <span className="text-gray-400 text-sm px-1">...</span>}
        </>
      )}

      {pages.map((p) => (
        <PageButton
          key={p}
          onClick={() => onPageChange(p)}
          label={String(p)}
          active={p === page}
        />
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="text-gray-400 text-sm px-1">...</span>}
          <PageButton onClick={() => onPageChange(totalPages)} label={String(totalPages)} />
        </>
      )}

      <PageButton
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        label="next →"
      />
    </div>
  );
}

function PageButton({
  onClick,
  label,
  disabled = false,
  active = false,
}: {
  onClick:   () => void;
  label:     string;
  disabled?: boolean;
  active?:   boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
        active
          ? "bg-indigo-600 text-white font-medium"
          : disabled
          ? "text-gray-300 cursor-not-allowed"
          : "text-gray-600 hover:bg-indigo-50 hover:text-indigo-600"
      }`}
    >
      {label}
    </button>
  );
}
