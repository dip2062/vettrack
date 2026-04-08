// src/hooks/useLogs.js
// Custom hook for all log-related API calls

import { useState, useCallback } from "react";
import api from "../utils/api";

export const useLogs = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const saveLog = useCallback(async (logData) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/api/logs", logData);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save log");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getTodayLog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/logs/today");
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load today's log");
    } finally {
      setLoading(false);
    }
  }, []);

  const getWeeklyStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/logs/stats/weekly");
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load weekly stats");
    } finally {
      setLoading(false);
    }
  }, []);

  const getStreaks = useCallback(async () => {
    try {
      const res = await api.get("/api/logs/stats/streaks");
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load streaks");
    }
  }, []);

  const exportData = useCallback(async () => {
    try {
      const res = await api.get("/api/logs/export/json");
      // Trigger browser download
      const blob = new Blob([JSON.stringify(res.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vettrack-export-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError("Export failed");
    }
  }, []);

  return { loading, error, saveLog, getTodayLog, getWeeklyStats, getStreaks, exportData };
};
