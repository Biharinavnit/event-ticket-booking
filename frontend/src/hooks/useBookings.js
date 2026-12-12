import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { cancelBooking, getMyBookings } from "../services/bookingService";
import { extractApiErrorMessage } from "../utils/error";

/**
 * Manages the authenticated user's booking history and cancellation state.
 */
export function useBookings() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const abortControllerRef = useRef(null);

  const fetchBookings = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError("");

    try {
      const results = await getMyBookings({ signal: controller.signal });
      setBookings(Array.isArray(results) ? results : []);
    } catch (err) {
      if (axios.isCancel(err) || err?.name === "CanceledError") {
        return;
      }
      setError(extractApiErrorMessage(err, "Failed to load your bookings."));
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    getMyBookings({ signal: controller.signal })
      .then((results) => {
        setBookings(Array.isArray(results) ? results : []);
        setError("");
      })
      .catch((err) => {
        if (axios.isCancel(err) || err?.name === "CanceledError") {
          return;
        }
        setError(extractApiErrorMessage(err, "Failed to load your bookings."));
      })
      .finally(() => {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, []);

  const cancelUserBooking = useCallback(
    async (bookingId) => {
      setCancellingId(bookingId);
      try {
        const result = await cancelBooking(bookingId);
        await fetchBookings();
        return result;
      } finally {
        setCancellingId(null);
      }
    },
    [fetchBookings]
  );

  return {
    bookings,
    isLoading,
    error,
    cancellingId,
    refresh: fetchBookings,
    cancelUserBooking,
  };
}
