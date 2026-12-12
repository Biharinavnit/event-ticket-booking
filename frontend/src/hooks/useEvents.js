import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { searchEvents } from "../services/eventService";
import { extractApiErrorMessage } from "../utils/error";

export const INITIAL_EVENT_FILTERS = Object.freeze({
  q: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
});

/**
 * Manages upcoming events loading, search/filter state, and request cancellation.
 */
export function useEvents({ autoLoad = true } = {}) {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_EVENT_FILTERS);
  const [isLoading, setIsLoading] = useState(autoLoad);
  const [error, setError] = useState("");
  const abortControllerRef = useRef(null);
  const activeFiltersRef = useRef(INITIAL_EVENT_FILTERS);

  const runSearch = useCallback(async (nextFilters) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const results = await searchEvents(nextFilters, {
        signal: controller.signal,
      });
      setEvents(Array.isArray(results) ? results : []);
      setError("");
    } catch (err) {
      if (axios.isCancel(err) || err?.name === "CanceledError") {
        return;
      }
      setError(extractApiErrorMessage(err, "Failed to load upcoming events."));
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, []);

  const fetchEvents = useCallback(
    async (nextFilters = activeFiltersRef.current) => {
      setIsLoading(true);
      setError("");
      return runSearch(nextFilters);
    },
    [runSearch]
  );

  useEffect(() => {
    if (!autoLoad) return undefined;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    searchEvents(INITIAL_EVENT_FILTERS, { signal: controller.signal })
      .then((results) => {
        setEvents(Array.isArray(results) ? results : []);
        setError("");
      })
      .catch((err) => {
        if (axios.isCancel(err) || err?.name === "CanceledError") {
          return;
        }
        setError(
          extractApiErrorMessage(err, "Failed to load upcoming events.")
        );
      })
      .finally(() => {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [autoLoad]);

  const applyFilters = useCallback(
    (nextFilters) => {
      activeFiltersRef.current = nextFilters;
      setFilters(nextFilters);
      return fetchEvents(nextFilters);
    },
    [fetchEvents]
  );

  const resetFilters = useCallback(() => {
    activeFiltersRef.current = INITIAL_EVENT_FILTERS;
    setFilters(INITIAL_EVENT_FILTERS);
    return fetchEvents(INITIAL_EVENT_FILTERS);
  }, [fetchEvents]);

  const refresh = useCallback(() => {
    return fetchEvents(activeFiltersRef.current);
  }, [fetchEvents]);

  return {
    events,
    filters,
    isLoading,
    error,
    applyFilters,
    resetFilters,
    refresh,
  };
}
