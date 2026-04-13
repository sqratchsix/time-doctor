import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

export type CountdownTimer = {
  id: string;
  totalSeconds: number;
  remainingSeconds: number;
  status: "idle" | "running" | "paused" | "done";
  label?: string;
};

export type StopwatchRecord = {
  id: string;
  durationMs: number;
  createdAt: number;
};

export type AlarmItem = {
  id: string;
  hour: number;
  minute: number;
  ampm: "AM" | "PM";
  enabled: boolean;
  label?: string;
};

export type AlarmTone =
  | "Default"
  | "Bell"
  | "Chime"
  | "Digital"
  | "Radar";

export type AppSettings = {
  alarmTone: AlarmTone;
  volume: number;
  vibration: boolean;
};

type AppContextType = {
  countdownTimers: CountdownTimer[];
  addCountdownTimer: (totalSeconds: number) => void;
  deleteCountdownTimer: (id: string) => void;
  startCountdown: (id: string) => void;
  pauseCountdown: (id: string) => void;
  resetCountdown: (id: string) => void;
  addTimeToCountdown: (id: string, seconds: number) => void;

  stopwatchMs: number;
  stopwatchStatus: "idle" | "running" | "paused";
  startStopwatch: () => void;
  pauseStopwatch: () => void;
  resetStopwatch: () => void;
  stopwatchRecords: StopwatchRecord[];
  deleteStopwatchRecord: (id: string) => void;

  alarms: AlarmItem[];
  addAlarm: (hour: number, minute: number, ampm: "AM" | "PM") => void;
  deleteAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;

  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
};

const defaultSettings: AppSettings = {
  alarmTone: "Default",
  volume: 0.8,
  vibration: true,
};

const AppContext = createContext<AppContextType | null>(null);

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

const STORAGE_KEYS = {
  countdownTimers: "td_countdown",
  stopwatchRecords: "td_sw_records",
  alarms: "td_alarms",
  settings: "td_settings",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [countdownTimers, setCountdownTimers] = useState<CountdownTimer[]>([]);
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const [stopwatchStatus, setStopwatchStatus] = useState<"idle" | "running" | "paused">("idle");
  const [stopwatchRecords, setStopwatchRecords] = useState<StopwatchRecord[]>([]);
  const [alarms, setAlarms] = useState<AlarmItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);

  const stopwatchRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopwatchStartRef = useRef<number>(0);
  const stopwatchAccumulatedRef = useRef<number>(0);

  const countdownRefs = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  useEffect(() => {
    (async () => {
      try {
        const [ct, swr, al, st] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.countdownTimers),
          AsyncStorage.getItem(STORAGE_KEYS.stopwatchRecords),
          AsyncStorage.getItem(STORAGE_KEYS.alarms),
          AsyncStorage.getItem(STORAGE_KEYS.settings),
        ]);
        if (ct) {
          const parsed: CountdownTimer[] = JSON.parse(ct);
          setCountdownTimers(parsed.map(t => ({ ...t, status: t.status === "running" ? "paused" : t.status })));
        }
        if (swr) setStopwatchRecords(JSON.parse(swr));
        if (al) setAlarms(JSON.parse(al));
        if (st) setSettings({ ...defaultSettings, ...JSON.parse(st) });
      } catch {}
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.countdownTimers, JSON.stringify(countdownTimers)).catch(() => {});
  }, [countdownTimers]);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.stopwatchRecords, JSON.stringify(stopwatchRecords)).catch(() => {});
  }, [stopwatchRecords]);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms)).catch(() => {});
  }, [alarms]);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings)).catch(() => {});
  }, [settings]);

  const addCountdownTimer = useCallback((totalSeconds: number) => {
    setCountdownTimers(prev => [
      ...prev,
      { id: genId(), totalSeconds, remainingSeconds: totalSeconds, status: "idle" },
    ]);
  }, []);

  const deleteCountdownTimer = useCallback((id: string) => {
    countdownRefs.current.get(id) && clearInterval(countdownRefs.current.get(id)!);
    countdownRefs.current.delete(id);
    setCountdownTimers(prev => prev.filter(t => t.id !== id));
  }, []);

  const startCountdown = useCallback((id: string) => {
    if (countdownRefs.current.has(id)) return;
    const interval = setInterval(() => {
      setCountdownTimers(prev =>
        prev.map(t => {
          if (t.id !== id) return t;
          if (t.remainingSeconds <= 1) {
            clearInterval(interval);
            countdownRefs.current.delete(id);
            return { ...t, remainingSeconds: 0, status: "done" };
          }
          return { ...t, remainingSeconds: t.remainingSeconds - 1, status: "running" };
        })
      );
    }, 1000);
    countdownRefs.current.set(id, interval);
    setCountdownTimers(prev =>
      prev.map(t => (t.id === id ? { ...t, status: "running" } : t))
    );
  }, []);

  const pauseCountdown = useCallback((id: string) => {
    const interval = countdownRefs.current.get(id);
    if (interval) {
      clearInterval(interval);
      countdownRefs.current.delete(id);
    }
    setCountdownTimers(prev =>
      prev.map(t => (t.id === id ? { ...t, status: "paused" } : t))
    );
  }, []);

  const resetCountdown = useCallback((id: string) => {
    const interval = countdownRefs.current.get(id);
    if (interval) {
      clearInterval(interval);
      countdownRefs.current.delete(id);
    }
    setCountdownTimers(prev =>
      prev.map(t => (t.id === id ? { ...t, remainingSeconds: t.totalSeconds, status: "idle" } : t))
    );
  }, []);

  const addTimeToCountdown = useCallback((id: string, seconds: number) => {
    setCountdownTimers(prev =>
      prev.map(t => {
        if (t.id !== id) return t;
        const newRemaining = t.remainingSeconds + seconds;
        const newTotal = Math.max(t.totalSeconds, newRemaining);
        return { ...t, remainingSeconds: newRemaining, totalSeconds: newTotal, status: t.status === "done" ? "paused" : t.status };
      })
    );
  }, []);

  const startStopwatch = useCallback(() => {
    stopwatchStartRef.current = Date.now();
    setStopwatchStatus("running");
    stopwatchRef.current = setInterval(() => {
      setStopwatchMs(stopwatchAccumulatedRef.current + (Date.now() - stopwatchStartRef.current));
    }, 30);
  }, []);

  const pauseStopwatch = useCallback(() => {
    if (stopwatchRef.current) {
      clearInterval(stopwatchRef.current);
      stopwatchRef.current = null;
    }
    stopwatchAccumulatedRef.current += Date.now() - stopwatchStartRef.current;
    setStopwatchStatus("paused");
  }, []);

  const resetStopwatch = useCallback(() => {
    if (stopwatchRef.current) {
      clearInterval(stopwatchRef.current);
      stopwatchRef.current = null;
    }
    const finalMs = stopwatchAccumulatedRef.current + (stopwatchStatus === "running" ? Date.now() - stopwatchStartRef.current : 0);
    if (finalMs > 100) {
      const record: StopwatchRecord = { id: genId(), durationMs: finalMs, createdAt: Date.now() };
      setStopwatchRecords(prev => [record, ...prev]);
    }
    stopwatchAccumulatedRef.current = 0;
    setStopwatchMs(0);
    setStopwatchStatus("idle");
  }, [stopwatchStatus]);

  const deleteStopwatchRecord = useCallback((id: string) => {
    setStopwatchRecords(prev => prev.filter(r => r.id !== id));
  }, []);

  const addAlarm = useCallback((hour: number, minute: number, ampm: "AM" | "PM") => {
    setAlarms(prev => [
      ...prev,
      { id: genId(), hour, minute, ampm, enabled: true },
    ]);
  }, []);

  const deleteAlarm = useCallback((id: string) => {
    setAlarms(prev => prev.filter(a => a.id !== id));
  }, []);

  const toggleAlarm = useCallback((id: string) => {
    setAlarms(prev => prev.map(a => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
  }, []);

  const updateSettings = useCallback((s: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...s }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        countdownTimers,
        addCountdownTimer,
        deleteCountdownTimer,
        startCountdown,
        pauseCountdown,
        resetCountdown,
        addTimeToCountdown,
        stopwatchMs,
        stopwatchStatus,
        startStopwatch,
        pauseStopwatch,
        resetStopwatch,
        stopwatchRecords,
        deleteStopwatchRecord,
        alarms,
        addAlarm,
        deleteAlarm,
        toggleAlarm,
        settings,
        updateSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
