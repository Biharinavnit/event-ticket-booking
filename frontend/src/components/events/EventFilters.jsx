import { useState } from "react";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { EVENT_CATEGORIES } from "../../constants/events";
import { INITIAL_EVENT_FILTERS } from "../../hooks/useEvents";
import { Button } from "../common";

/**
 * Search and multi-criteria filter panel for upcoming events.
 */
export function EventFilters({
  initialFilters = INITIAL_EVENT_FILTERS,
  onApply,
  onReset,
  isLoading = false,
}) {
  const [draft, setDraft] = useState(initialFilters);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters = Object.values(draft).some(
    (value) => String(value).trim() !== ""
  );

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onApply(draft);
  };

  const handleReset = () => {
    setDraft(INITIAL_EVENT_FILTERS);
    onReset();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Keyword Search */}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            value={draft.q}
            onChange={handleFieldChange}
            placeholder="Search by event name or venue..."
            aria-label="Search events by name or venue"
            className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
          />
        </div>

        {/* Category Filter */}
        <div className="w-full lg:w-48">
          <select
            name="category"
            value={draft.category}
            onChange={handleFieldChange}
            aria-label="Filter by category"
            className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
          </Button>

          <Button type="submit" isLoading={isLoading}>
            Search
          </Button>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              disabled={isLoading}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Advanced Date & Price Range Filters */}
      {showAdvanced && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="filter-startDate"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              From Date
            </label>
            <input
              id="filter-startDate"
              type="date"
              name="startDate"
              value={draft.startDate}
              onChange={handleFieldChange}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-endDate"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              To Date
            </label>
            <input
              id="filter-endDate"
              type="date"
              name="endDate"
              value={draft.endDate}
              onChange={handleFieldChange}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-minPrice"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Min Price (INR)
            </label>
            <input
              id="filter-minPrice"
              type="number"
              min="0"
              step="1"
              name="minPrice"
              value={draft.minPrice}
              onChange={handleFieldChange}
              placeholder="0"
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-maxPrice"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Max Price (INR)
            </label>
            <input
              id="filter-maxPrice"
              type="number"
              min="0"
              step="1"
              name="maxPrice"
              value={draft.maxPrice}
              onChange={handleFieldChange}
              placeholder="Any"
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>
        </div>
      )}
    </form>
  );
}
