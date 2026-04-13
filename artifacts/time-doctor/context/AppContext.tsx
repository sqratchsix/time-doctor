import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import type { AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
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
  | "Delayme"
  | "Delicate 1"
  | "Delicate 2"
  | "Digitalquatro"
  | "Old Vibe"
  | "Waiting"
  | "Whatavibe";

export type BackgroundImageId = "none" | "bg1";

export type AppSettings = {
  alarmTone: AlarmTone;
  volume: number;
  vibration: boolean;
  backgroundImage: BackgroundImageId;
  backgroundShade: number;
  backgroundScale: number;
  backgroundOffsetX: number;
  backgroundOffsetY: number;
};

type AppContextType = {
  countdownTimers: CountdownTimer[];
  addCountdownTimer: (totalSeconds: number) => void;
  deleteCountdownTimer: (id: string) => void;
  clearAllCountdownTimers: () => void;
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
  clearAllStopwatchRecords: () => void;
  startCountdownFromRecord: (record: StopwatchRecord) => void;

  alarms: AlarmItem[];
  addAlarm: (hour: number, minute: number, ampm: "AM" | "PM") => void;
  deleteAlarm: (id: string) => void;
  clearAllAlarms: () => void;
  toggleAlarm: (id: string) => void;
  activeAlarmId: string | null;
  dismissAlarm: () => void;

  doneCountdownId: string | null;
  dismissCountdownAlarm: () => void;

  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
};

const defaultSettings: AppSettings = {
  alarmTone: "Delayme",
  volume: 0.8,
  vibration: true,
  backgroundImage: "bg1",
  backgroundShade: 0.55,
  backgroundScale: 1.0,
  backgroundOffsetX: 0,
  backgroundOffsetY: 0,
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

export const ALARM_TONE_ASSETS: Record<AlarmTone, number> = {
  "Delayme": require("../assets/sounds/delayme.mp3") as number,
  "Delicate 1": require("../assets/sounds/delicate1.mp3") as number,
  "Delicate 2": require("../assets/sounds/delicate2.mp3") as number,
  "Digitalquatro": require("../assets/sounds/digitalquatro.mp3") as number,
  "Old Vibe": require("../assets/sounds/old_vibe.mp3") as number,
  "Waiting": require("../assets/sounds/waiting.mp3") as number,
  "Whatavibe": require("../assets/sounds/whatavibe.mp3") as number,
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [countdownTimers, setCountdownTimers] = useState<CountdownTimer[]>([]);
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const [stopwatchStatus, setStopwatchStatus] = useState<
    "idle" | "running" | "paused"
  >("idle");
  const [stopwatchRecords, setStopwatchRecords] = useState<StopwatchRecord[]>(
    []
  );
  const [alarms, setAlarms] = useState<AlarmItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [activeAlarmId, setActiveAlarmId] = useState<string | null>(null);
  const [doneCountdownId, setDoneCountdownId] = useState<string | null>(null);
  const doneCountdownIdRef = useRef<string | null>(null);

  const stopwatchRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopwatchStartRef = useRef<number>(0);
  const stopwatchAccumulatedRef = useRef<number>(0);
  const stopwatchStatusRef = useRef<"idle" | "running" | "paused">("idle");

  const countdownRefs = useRef<Map<string, ReturnType<typeof setInterval>>>(
    new Map()
  );

  const soundRef = useRef<AudioPlayer | null>(null);
  const alarmCheckRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const settingsRef = useRef<AppSettings>(defaultSettings);
  const alarmsRef = useRef<AlarmItem[]>([]);
  const activeAlarmIdRef = useRef<string | null>(null);
  const lastFiredKeyRef = useRef<string | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    alarmsRef.current = alarms;
  }, [alarms]);

  useEffect(() => {
    activeAlarmIdRef.current = activeAlarmId;
  }, [activeAlarmId]);

  useEffect(() => {
    doneCountdownIdRef.current = doneCountdownId;
  }, [doneCountdownId]);

  useEffect(() => {
    stopwatchStatusRef.current = stopwatchStatus;
  }, [stopwatchStatus]);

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
          setCountdownTimers(
            parsed.map((t) => ({
              ...t,
              status: t.status === "running" ? "paused" : t.status,
            }))
          );
        }
        if (swr) setStopwatchRecords(JSON.parse(swr));
        if (al) setAlarms(JSON.parse(al));
        if (st) setSettings({ ...defaultSettings, ...JSON.parse(st) });
      } catch {}
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(
      STORAGE_KEYS.countdownTimers,
      JSON.stringify(countdownTimers)
    ).catch(() => {});
  }, [countdownTimers]);

  useEffect(() => {
    AsyncStorage.setItem(
      STORAGE_KEYS.stopwatchRecords,
      JSON.stringify(stopwatchRecords)
    ).catch(() => {});
  }, [stopwatchRecords]);

  useEffect(() => {
    AsyncStorage.setItem(
      STORAGE_KEYS.alarms,
      JSON.stringify(alarms)
    ).catch(() => {});
  }, [alarms]);

  useEffect(() => {
    AsyncStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify(settings)
    ).catch(() => {});
  }, [settings]);

  const playAlarmSound = useCallback(async () => {
    try {
      if (Platform.OS !== "web") {
        await setAudioModeAsync({
          playsInSilentMode: true,
          staysActiveInBackground: true,
        });
      }
      if (soundRef.current) {
        try { soundRef.current.pause(); } catch {}
        try { soundRef.current.remove(); } catch {}
        soundRef.current = null;
      }
      const tone = settingsRef.current.alarmTone;
      const asset = ALARM_TONE_ASSETS[tone];
      const player = createAudioPlayer(asset);
      player.loop = true;
      player.volume = settingsRef.current.volume;
      soundRef.current = player;
      player.play();

      if (settingsRef.current.vibration && Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    } catch {
    }
  }, []);

  const stopAlarmSound = useCallback(async () => {
    try {
      if (soundRef.current) {
        soundRef.current.pause();
        soundRef.current.remove();
        soundRef.current = null;
      }
    } catch {}
  }, []);

  useEffect(() => {
    alarmCheckRef.current = setInterval(() => {
      if (activeAlarmIdRef.current) return;
      const now = new Date();
      const currentHour24 = now.getHours();
      const currentMinute = now.getMinutes();

      for (const alarm of alarmsRef.current) {
        if (!alarm.enabled) continue;
        let alarmHour24 = alarm.hour;
        if (alarm.ampm === "AM") {
          if (alarm.hour === 12) alarmHour24 = 0;
        } else {
          if (alarm.hour !== 12) alarmHour24 = alarm.hour + 12;
        }
        if (
          alarmHour24 === currentHour24 &&
          alarm.minute === currentMinute &&
          now.getSeconds() < 30
        ) {
          const fireKey = `${alarm.id}:${currentHour24}:${currentMinute}`;
          if (lastFiredKeyRef.current === fireKey) break;
          lastFiredKeyRef.current = fireKey;
          setActiveAlarmId(alarm.id);
          playAlarmSound();
          break;
        }
      }
    }, 3000);

    return () => {
      if (alarmCheckRef.current) clearInterval(alarmCheckRef.current);
    };
  }, [playAlarmSound]);

  useEffect(() => {
    if (doneCountdownIdRef.current) return;
    const done = countdownTimers.find((t) => t.status === "done");
    if (done) {
      setDoneCountdownId(done.id);
      playAlarmSound();
    }
  }, [countdownTimers, playAlarmSound]);

  const addCountdownTimer = useCallback((totalSeconds: number) => {
    setCountdownTimers((prev) => [
      ...prev,
      {
        id: genId(),
        totalSeconds,
        remainingSeconds: totalSeconds,
        status: "idle",
      },
    ]);
  }, []);

  const deleteCountdownTimer = useCallback((id: string) => {
    const interval = countdownRefs.current.get(id);
    if (interval) clearInterval(interval);
    countdownRefs.current.delete(id);
    setCountdownTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearAllCountdownTimers = useCallback(() => {
    countdownRefs.current.forEach((interval) => clearInterval(interval));
    countdownRefs.current.clear();
    setCountdownTimers([]);
  }, []);

  const startCountdown = useCallback((id: string) => {
    if (countdownRefs.current.has(id)) return;
    const interval = setInterval(() => {
      setCountdownTimers((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          if (t.remainingSeconds <= 1) {
            clearInterval(interval);
            countdownRefs.current.delete(id);
            return { ...t, remainingSeconds: 0, status: "done" };
          }
          return {
            ...t,
            remainingSeconds: t.remainingSeconds - 1,
            status: "running",
          };
        })
      );
    }, 1000);
    countdownRefs.current.set(id, interval);
    setCountdownTimers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "running" } : t))
    );
  }, []);

  const pauseCountdown = useCallback((id: string) => {
    const interval = countdownRefs.current.get(id);
    if (interval) {
      clearInterval(interval);
      countdownRefs.current.delete(id);
    }
    setCountdownTimers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "paused" } : t))
    );
  }, []);

  const resetCountdown = useCallback((id: string) => {
    const interval = countdownRefs.current.get(id);
    if (interval) {
      clearInterval(interval);
      countdownRefs.current.delete(id);
    }
    setCountdownTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, remainingSeconds: t.totalSeconds, status: "idle" }
          : t
      )
    );
  }, []);

  const addTimeToCountdown = useCallback((id: string, seconds: number) => {
    setCountdownTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const newRemaining = t.remainingSeconds + seconds;
        const newTotal = Math.max(t.totalSeconds, newRemaining);
        return {
          ...t,
          remainingSeconds: newRemaining,
          totalSeconds: newTotal,
          status: t.status === "done" ? "paused" : t.status,
        };
      })
    );
  }, []);

  const startStopwatch = useCallback(() => {
    stopwatchStartRef.current = Date.now();
    setStopwatchStatus("running");
    stopwatchRef.current = setInterval(() => {
      setStopwatchMs(
        stopwatchAccumulatedRef.current +
          (Date.now() - stopwatchStartRef.current)
      );
    }, 30);
  }, []);

  const pauseStopwatch = useCallback(() => {
    if (stopwatchRef.current) {
      clearInterval(stopwatchRef.current);
      stopwatchRef.current = null;
    }
    const elapsed = Date.now() - stopwatchStartRef.current;
    stopwatchAccumulatedRef.current += elapsed;
    const totalMs = stopwatchAccumulatedRef.current;
    if (totalMs > 100) {
      const record: StopwatchRecord = {
        id: genId(),
        durationMs: totalMs,
        createdAt: Date.now(),
      };
      setStopwatchRecords((prev) => [record, ...prev]);
    }
    setStopwatchStatus("paused");
  }, []);

  const resetStopwatch = useCallback(() => {
    if (stopwatchRef.current) {
      clearInterval(stopwatchRef.current);
      stopwatchRef.current = null;
    }
    if (stopwatchStatusRef.current === "running") {
      const elapsed = Date.now() - stopwatchStartRef.current;
      stopwatchAccumulatedRef.current += elapsed;
      const totalMs = stopwatchAccumulatedRef.current;
      if (totalMs > 100) {
        const record: StopwatchRecord = {
          id: genId(),
          durationMs: totalMs,
          createdAt: Date.now(),
        };
        setStopwatchRecords((prev) => [record, ...prev]);
      }
    }
    stopwatchAccumulatedRef.current = 0;
    setStopwatchMs(0);
    setStopwatchStatus("idle");
  }, []);

  const deleteStopwatchRecord = useCallback((id: string) => {
    setStopwatchRecords((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const clearAllStopwatchRecords = useCallback(() => {
    setStopwatchRecords([]);
  }, []);

  const startCountdownFromRecord = useCallback(
    (record: StopwatchRecord) => {
      const totalSeconds = Math.ceil(record.durationMs / 1000);
      if (totalSeconds < 1) return;
      const id = genId();
      const newTimer: CountdownTimer = {
        id,
        totalSeconds,
        remainingSeconds: totalSeconds,
        status: "idle",
      };
      setCountdownTimers((prev) => [...prev, newTimer]);
      const interval = setInterval(() => {
        setCountdownTimers((prev) =>
          prev.map((t) => {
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
      setCountdownTimers((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: "running" } : t))
      );
    },
    []
  );

  const addAlarm = useCallback(
    (hour: number, minute: number, ampm: "AM" | "PM") => {
      setAlarms((prev) => [
        ...prev,
        { id: genId(), hour, minute, ampm, enabled: true },
      ]);
    },
    []
  );

  const deleteAlarm = useCallback((id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
    if (activeAlarmIdRef.current === id) {
      setActiveAlarmId(null);
      stopAlarmSound();
    }
  }, [stopAlarmSound]);

  const clearAllAlarms = useCallback(() => {
    setAlarms([]);
    setActiveAlarmId(null);
    stopAlarmSound();
  }, [stopAlarmSound]);

  const toggleAlarm = useCallback((id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  }, []);

  const dismissAlarm = useCallback(() => {
    setActiveAlarmId(null);
    stopAlarmSound();
  }, [stopAlarmSound]);

  const dismissCountdownAlarm = useCallback(() => {
    const id = doneCountdownIdRef.current;
    setDoneCountdownId(null);
    stopAlarmSound();
    if (id) {
      setCountdownTimers((prev) =>
        prev.map((t) => (t.id === id && t.status === "done" ? { ...t, status: "paused" } : t))
      );
    }
  }, [stopAlarmSound]);

  const updateSettings = useCallback((s: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...s }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        countdownTimers,
        addCountdownTimer,
        deleteCountdownTimer,
        clearAllCountdownTimers,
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
        clearAllStopwatchRecords,
        startCountdownFromRecord,
        alarms,
        addAlarm,
        deleteAlarm,
        clearAllAlarms,
        toggleAlarm,
        activeAlarmId,
        dismissAlarm,
        doneCountdownId,
        dismissCountdownAlarm,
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
