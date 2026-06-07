"use client";

import { useState, useCallback, useEffect } from "react";
import type { ProductSummary, AiInterpretation } from "@/lib/types";
import { CATEGORIES, ROOMS, COLORS, AVAILABILITY_VALUES } from "@/lib/enums";
import ProductCard from "@/components/ProductCard";
import FilterSidebar from "@/components/FilterSidebar";
import Pagination from "@/components/Pagination";
import AiChip from "@/components/AiChip";
import SearchBar from "@/components/SearchBar";

interface SearchState {
  results:          ProductSummary[];
  total:            number;
  totalPages:       number;
  aiUsed:           boolean;
  aiInterpretation: AiInterpretation | undefined;
  responseTimeMs:   number;
}

interface Filters {
  category:      string;
  subcategory:   string;
  brand:         string;
  color:         string;
  room:          string;
  priceMin:      string;
  priceMax:      string;
  ratingMin:     string;
  availability:  string;
  catalogStatus: string;
}

const EMPTY_FILTERS: Filters = {
  category: "", subcategory: "", brand: "", color: "",
  room: "", priceMin: "", priceMax: "", ratingMin: "",
  availability: "", catalogStatus: "",
};

const SORT_OPTIONS = [
  { value: "relevance",  label: "Most Relevant" },
  { value: "rating",     label: "Top Rated" },
  { value: "price_asc",  label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "newest",     label: "Newest" },
];

export default function Home() {
  const [query,    setQuery]    = useState("");
  const [mode,     setMode]     = useState<"keyword" | "natural">("natural");
  const [filters,  setFilters]  = useState<Filters>(EMPTY_FILTERS);
  const [sort,     setSort]     = useState("relevance");
  const [page,     setPage]     = useState(1);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [state,    setState]    = useState<SearchState | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // overrideFilters lets callers pass fresh filter values directly,
  // bypassing the stale-closure problem when called right after setFilters()
  const search = useCallback(async (searchPage = 1, overrideFilters?: Filters) => {
    const f = overrideFilters ?? filters;
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          mode,
          sort,
          page: searchPage,
          limit: 20,
          filters: {
            category:      f.category      || undefined,
            subcategory:   f.subcategory   || undefined,
            brand:         f.brand         || undefined,
            color:         f.color         || undefined,
            room:          f.room          || undefined,
            priceMin:      f.priceMin      ? parseFloat(f.priceMin)  : undefined,
            priceMax:      f.priceMax      ? parseFloat(f.priceMax)  : undefined,
            ratingMin:     f.ratingMin     ? parseFloat(f.ratingMin) : undefined,
            availability:  f.availability  || undefined,
            catalogStatus: f.catalogStatus || undefined,
          },
        }),
      });

      if (!res.ok) throw new Error(`request failed with status ${res.status}`);
      const data = await res.json();
      setState(data);
      setPage(searchPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "something went wrong");
    } finally {
      setLoading(false);
    }
  }, [query, mode, sort, filters]);

  // run search when sort changes (keep current page context)
  useEffect(() => {
    if (hasSearched) search(1);
    // we only want to re-run on sort change, not every dep change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    search(1);
  }

  // these are dropdowns — auto-search the moment the value changes
  // text/number inputs (price, brand) still need the Apply button
  const INSTANT_FIELDS = new Set<keyof Filters>([
    "category", "subcategory", "room", "color",
    "availability", "catalogStatus", "ratingMin",
  ]);

  function handleFilterChange(key: keyof Filters, value: string) {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    // pass newFilters directly so search doesn't read stale state
    if (INSTANT_FIELDS.has(key) && hasSearched) {
      search(1, newFilters);
    }
  }

  function handleClearFilters() {
    setFilters(EMPTY_FILTERS);
    if (hasSearched) search(1, EMPTY_FILTERS);
  }

  function handlePageChange(newPage: number) {
    search(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* search bar */}
      <SearchBar
        query={query}
        mode={mode}
        onQueryChange={setQuery}
        onModeChange={setMode}
        onSubmit={handleSubmit}
        loading={loading}
      />

      <div className="flex gap-6 items-start">
        {/* left: filters */}
        <FilterSidebar
          filters={filters}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
          onSearch={() => search(1)}
        />

        {/* right: results */}
        <div className="flex-1 min-w-0">
          {/* ai interpretation chip */}
          {state?.aiUsed && state.aiInterpretation && (
            <AiChip interpretation={state.aiInterpretation} />
          )}

          {/* results header */}
          {state && !loading && (
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-500">
                {state.total === 0
                  ? "no products found"
                  : `${state.total} product${state.total !== 1 ? "s" : ""} found`}
                {state.responseTimeMs > 0 && (
                  <span className="ml-2 text-gray-400">({state.responseTimeMs}ms)</span>
                )}
              </p>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          )}

          {/* loading state */}
          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 animate-pulse">
                  <div className="h-4 bg-gray-100 rounded w-3/4 mb-3" />
                  <div className="h-3 bg-gray-100 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-gray-100 rounded w-full mb-2" />
                  <div className="h-6 bg-gray-100 rounded w-1/3 mt-4" />
                </div>
              ))}
            </div>
          )}

          {/* error state */}
          {error && !loading && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
              {error}
            </div>
          )}

          {/* empty state */}
          {!loading && !error && hasSearched && state?.total === 0 && (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">🔍</p>
              <p className="text-lg font-medium text-gray-600">no products found</p>
              <p className="text-sm mt-1">try different keywords or fewer filters</p>
            </div>
          )}

          {/* initial empty state before any search */}
          {!loading && !error && !hasSearched && (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">🛋️</p>
              <p className="text-lg font-medium text-gray-600">search for home decor products</p>
              <p className="text-sm mt-1">try "comfortable sofa for living room" or use the filters</p>
            </div>
          )}

          {/* product grid */}
          {!loading && !error && state && state.total > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {state.results.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={state.totalPages}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
