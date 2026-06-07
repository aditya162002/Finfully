"use client";

interface Props {
  query:          string;
  mode:           "keyword" | "natural";
  onQueryChange:  (v: string) => void;
  onModeChange:   (v: "keyword" | "natural") => void;
  onSubmit:       (e: React.FormEvent) => void;
  loading:        boolean;
}

const EXAMPLE_QUERIES = [
  "modern grey sofa for living room",
  "office chair under ₹10,000",
  "wooden dining table for 6 people",
  "blackout blinds for bedroom",
];

export default function SearchBar({ query, mode, onQueryChange, onModeChange, onSubmit, loading }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <div className="flex gap-2">
          {/* mode toggle */}
          <div className="flex bg-gray-100 rounded-lg p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onModeChange("natural")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                mode === "natural"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              AI
            </button>
            <button
              type="button"
              onClick={() => onModeChange("keyword")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                mode === "keyword"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Keyword
            </button>
          </div>

          {/* search input */}
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={
              mode === "natural"
                ? "describe what you're looking for..."
                : "search by name, brand, or keyword..."
            }
            className="flex-1 min-w-0 max-w-lg border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
          />

          <button
            type="submit"
            disabled={loading}
            className="ml-auto shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "searching..." : "Search"}
          </button>
        </div>

        {/* example queries — compact single line */}
        {mode === "natural" && (
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-xs text-gray-400">try:</span>
            {EXAMPLE_QUERIES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => onQueryChange(example)}
                className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition-colors"
              >
                {example}
              </button>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}
