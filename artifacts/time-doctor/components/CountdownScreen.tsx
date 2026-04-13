import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useApp, CountdownTimer } from "@/context/AppContext";
import { GlassCard } from "@/components/GlassCard";
import { ScrollPicker } from "@/components/ScrollPicker";
import { SwipeableCard } from "@/components/SwipeableCard";
import { TimeDisplay } from "@/components/TimeDisplay";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const SECS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function TimerCard({ timer }: { timer: CountdownTimer }) {
  const colors = useColors();
  const { startCountdown, pauseCountdown, resetCountdown, deleteCountdownTimer, addTimeToCountdown } = useApp();

  const h = Math.floor(timer.remainingSeconds / 3600);
  const m = Math.floor((timer.remainingSeconds % 3600) / 60);
  const s = timer.remainingSeconds % 60;

  const elapsedSeconds = timer.totalSeconds - timer.remainingSeconds;
  const eh = Math.floor(elapsedSeconds / 3600);
  const em = Math.floor((elapsedSeconds % 3600) / 60);
  const es = elapsedSeconds % 60;

  const progress = timer.totalSeconds > 0 ? timer.remainingSeconds / timer.totalSeconds : 0;

  const statusLabel = timer.status === "running"
    ? "Running"
    : timer.status === "paused"
    ? "Paused"
    : timer.status === "done"
    ? "Done"
    : "Ready";

  const statusColor =
    timer.status === "running"
      ? colors.timerActive
      : timer.status === "done"
      ? colors.success
      : colors.timerPaused;

  return (
    <SwipeableCard
      rightAction={{
        label: "Delete",
        color: colors.swipeDelete,
        icon: <Ionicons name="trash-outline" size={18} color="#fff" />,
        onPress: () => deleteCountdownTimer(timer.id),
      }}
      leftActions={[
        {
          label: "+30s",
          color: colors.swipeAdd,
          icon: <Ionicons name="add" size={18} color="#fff" />,
          onPress: () => addTimeToCountdown(timer.id, 30),
        },
        {
          label: "+1m",
          color: colors.primary,
          icon: <Ionicons name="add" size={18} color="#fff" />,
          onPress: () => addTimeToCountdown(timer.id, 60),
        },
      ]}
    >
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text style={[styles.statusLabel, { color: statusColor }]}>{statusLabel}</Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(progress * 100)}%`,
                  backgroundColor: statusColor,
                },
              ]}
            />
          </View>
        </View>
        <View style={styles.cardTimeRow}>
          <View style={styles.timeColumn}>
            <TimeDisplay hours={h} minutes={m} seconds={s} size="medium" showHours={true} />
            {elapsedSeconds > 0 && (
              <View style={styles.elapsedRow}>
                <Ionicons name="time-outline" size={11} color={colors.mutedForeground} />
                <Text style={[styles.elapsedLabel, { color: colors.mutedForeground }]}>
                  +{eh > 0 ? `${String(eh).padStart(2,"0")}:` : ""}
                  {String(em).padStart(2,"0")}:{String(es).padStart(2,"0")} elapsed
                </Text>
              </View>
            )}
          </View>
          <View style={styles.cardControls}>
            <TouchableOpacity
              style={[styles.controlBtn, { backgroundColor: colors.secondary }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                resetCountdown(timer.id);
              }}
              testID={`reset-countdown-${timer.id}`}
            >
              <Ionicons name="refresh" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.controlBtn,
                {
                  backgroundColor:
                    timer.status === "running" ? colors.secondary : colors.primary,
                  minWidth: 72,
                },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                if (timer.status === "running") pauseCountdown(timer.id);
                else startCountdown(timer.id);
              }}
              testID={`start-pause-countdown-${timer.id}`}
            >
              <Ionicons
                name={timer.status === "running" ? "pause" : "play"}
                size={16}
                color={timer.status === "running" ? colors.mutedForeground : "#fff"}
              />
              <Text
                style={[
                  styles.controlBtnText,
                  { color: timer.status === "running" ? colors.mutedForeground : "#fff" },
                ]}
              >
                {timer.status === "running" ? "Pause" : "Start"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SwipeableCard>
  );
}

export function CountdownScreen() {
  const colors = useColors();
  const { countdownTimers, addCountdownTimer } = useApp();
  const [hIdx, setHIdx] = useState(0);
  const [mIdx, setMIdx] = useState(5);
  const [sIdx, setSIdx] = useState(0);

  const handleAdd = () => {
    const total = hIdx * 3600 + mIdx * 60 + sIdx;
    if (total === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addCountdownTimer(total);
  };

  return (
    <View style={styles.container}>
      <GlassCard style={styles.pickerCard} noPadding>
        <View style={styles.pickerInner}>
          <View style={styles.pickerRow}>
            <ScrollPicker
              values={HOURS}
              selectedIndex={hIdx}
              onSelect={setHIdx}
              width={72}
              itemHeight={48}
            />
            <Text style={[styles.pickerColon, { color: colors.mutedForeground }]}>:</Text>
            <ScrollPicker
              values={MINS}
              selectedIndex={mIdx}
              onSelect={setMIdx}
              width={72}
              itemHeight={48}
            />
            <Text style={[styles.pickerColon, { color: colors.mutedForeground }]}>:</Text>
            <ScrollPicker
              values={SECS}
              selectedIndex={sIdx}
              onSelect={setSIdx}
              width={72}
              itemHeight={48}
            />
          </View>
          <View style={styles.pickerLabels}>
            <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>HRS</Text>
            <View style={{ width: 24 }} />
            <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>MIN</Text>
            <View style={{ width: 24 }} />
            <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>SEC</Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={handleAdd}
            testID="add-countdown"
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Add Timer</Text>
          </TouchableOpacity>
        </View>
      </GlassCard>

      <FlatList
        data={countdownTimers}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={countdownTimers.length > 0}
        renderItem={({ item }) => <TimerCard timer={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="timer-outline" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Add a timer above
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pickerCard: {
    marginBottom: 16,
  },
  pickerInner: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 240,
  },
  pickerColon: {
    fontSize: 28,
    fontFamily: "Inter_300Light",
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  pickerLabels: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 12,
  },
  pickerLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
    width: 72,
    textAlign: "center",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
  cardContent: {},
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  statusLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
    minWidth: 48,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    backgroundColor: "rgba(128,128,128,0.2)",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: 3,
    borderRadius: 2,
  },
  cardTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeColumn: {
    flexShrink: 1,
  },
  elapsedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  elapsedLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    fontVariant: ["tabular-nums"],
  },
  cardControls: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  controlBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  controlBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  empty: {
    alignItems: "center",
    paddingTop: 32,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
