"use client";

import { CATEGORIES, CATEGORY_SUBCATEGORY_MAP, ROOMS, COLORS, AVAILABILITY_VALUES } from "@/lib/enums";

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

interface Props {
  filters:   Filters;
  onChange:  (key: keyof Filters, value: string) => void;
  onClear:   () => void;
  onSearch:  () => void;
}

export default function FilterSidebar({ filters, onChange, onClear, onSearch }: Props) {
  const hasAnyFilter = Object.values(filters).some((v) => v !== "");

  return (
    <aside
      className="w-56 shrink-0 hidden md:block sticky top-[68px]"
      style={{ height: "calc(100vh - 80px)" }}
    >
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full overflow-hidden">
        <div className="flex flex-col gap-2 px-4 pt-4 pb-3 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm text-gray-700">Filters</h2>
            {hasAnyFilter && (
              <button
                onClick={onClear}
                className="text-xs text-indigo-500 hover:text-indigo-700"
              >
                clear all
              </button>
            )}
          </div>
          <button
            onClick={onSearch}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-1.5 rounded-lg text-sm font-medium transition-colors"
          >
            Apply
          </button>
        </div>

        {/* this div scrolls internally — min-h-0 is required so flex-1 actually shrinks */}
        <div className="flex flex-col gap-4 px-4 pb-3 overflow-y-auto flex-1 min-h-0">
          {/* category */}
          <FilterSelect
            label="Category"
            value={filters.category}
            onChange={(v) => {
              onChange("category", v);
              // clear subcategory whenever category changes so stale value doesn't linger
              onChange("subcategory", "");
            }}
            options={CATEGORIES as unknown as string[]}
          />

          {/* subcategory — only shows options valid for the selected category */}
          <FilterSelect
            label="Subcategory"
            value={filters.subcategory}
            onChange={(v) => onChange("subcategory", v)}
            options={
              filters.category
                ? (CATEGORY_SUBCATEGORY_MAP[filters.category] ?? [])
                : Object.values(CATEGORY_SUBCATEGORY_MAP).flat().sort()
            }
          />

          {/* room */}
          <FilterSelect
            label="Room"
            value={filters.room}
            onChange={(v) => onChange("room", v)}
            options={ROOMS as unknown as string[]}
          />

          {/* color */}
          <FilterSelect
            label="Color"
            value={filters.color}
            onChange={(v) => onChange("color", v)}
            options={COLORS as unknown as string[]}
          />

          {/* availability */}
          <FilterSelect
            label="Availability"
            value={filters.availability}
            onChange={(v) => onChange("availability", v)}
            options={AVAILABILITY_VALUES as unknown as string[]}
          />

          {/* catalog status */}
          <FilterSelect
            label="Status"
            value={filters.catalogStatus}
            onChange={(v) => onChange("catalogStatus", v)}
            options={["Current", "Non Current"]}
          />

          {/* price range */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Price (₹)</label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="min"
                value={filters.priceMin}
                onChange={(e) => onChange("priceMin", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <input
                type="number"
                placeholder="max"
                value={filters.priceMax}
                onChange={(e) => onChange("priceMax", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          {/* min rating */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Min Rating</label>
            <select
              value={filters.ratingMin}
              onChange={(e) => onChange("ratingMin", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="">any</option>
              <option value="4.5">4.5+</option>
              <option value="4.0">4.0+</option>
              <option value="3.5">3.5+</option>
            </select>
          </div>

          {/* brand */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Brand</label>
            <input
              type="text"
              placeholder="e.g. FFPL"
              value={filters.brand}
              onChange={(e) => onChange("brand", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </div>

      </div>
    </aside>
  );
}

interface FilterSelectProps {
  label:     string;
  value:     string;
  options:   string[];
  onChange:  (v: string) => void;
  disabled?: boolean;
}

function FilterSelect({ label, value, options, onChange, disabled }: FilterSelectProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || options.length === 0}
        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:text-gray-300"
      >
        <option value="">all</option>
        {options.map((o) => (
          <option key={o} value={o}>{o.replace(/_/g, " ")}</option>
        ))}
      </select>
    </div>
  );
}
