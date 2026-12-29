"use client";

import { useCallback, useEffect, useState } from "react";
import type { DatabaseState } from "@/lib/types";

export interface LiveWorkload {
  activeOrders: number;
  workloadLabel: string;
  estPrepMins: number;
  estDeliveryMins: number;
}

export interface LiveStateResponse extends DatabaseState {
  workload: LiveWorkload;
}

export function useZestoData() {
  const [data, setData] = useState<LiveStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as LiveStateResponse;
      setData(json);
      setConnected(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load live data");
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    let source: EventSource | null = null;
    try {
      source = new EventSource("/api/events");
      source.onopen = () => setConnected(true);
      source.onmessage = () => {
        refresh();
      };
      source.onerror = () => {
        setConnected(false);
      };
    } catch {
      setConnected(false);
    }

    // Polling fallback ensures updates stay fresh even if SSE drops
    const poll = setInterval(refresh, 15000);

    return () => {
      source?.close();
      clearInterval(poll);
    };
  }, [refresh]);

  return { data, loading, connected, error, refresh };
}
