import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  FlatList,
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

  const progress = timer.totalSeconds > 0 ? timer.remainingSeconds / timer.totalSeconds : 0;

  const statusColor =
    timer.status === "running"
      ? colors.timerActive
      : timer.status === "done"
      ? colors.success
      : colors.timerPaused;

  const isRunning = timer.status === "running";
  const isDone = timer.status === "done";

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
          icon: <Ionicons name="add" size={16} color="#fff" />,
          onPress: () => addTimeToCountdown(timer.id, 30),
        },
        {
          label: "+1m",
          color: colors.primary,
          icon: <Ionicons name="add" size={16} color="#fff" />,
          onPress: () => addTimeToCountdown(timer.id, 60),
        },
      ]}
    >
      <View style={styles.cardContent}>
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
        <View style={styles.cardBody}>
          <TimeDisplay
            hours={h}
            minutes={m}
            seconds={s}
            size="medium"
            showHours
            showMsPlaceholder
          />
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.secondary }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                resetCountdown(timer.id);
              }}
              testID={`reset-countdown-${timer.id}`}
            >
              <Ionicons name="refresh" size={15} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.playBtn,
                { backgroundColor: isRunning || isDone ? colors.secondary : colors.primary },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                if (isRunning) pauseCountdown(timer.id);
                else startCountdown(timer.id);
              }}
              testID={`start-pause-countdown-${timer.id}`}
            >
              <Ionicons
                name={isRunning ? "pause" : "play"}
                size={16}
                color={isRunning || isDone ? colors.mutedForeground : "#fff"}
              />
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
              visibleCount={3}
            />
            <Text style={[styles.pickerColon, { color: colors.mutedForeground }]}>:</Text>
            <ScrollPicker
              values={MINS}
              selectedIndex={mIdx}
              onSelect={setMIdx}
              width={72}
              itemHeight={48}
              visibleCount={3}
            />
            <Text style={[styles.pickerColon, { color: colors.mutedForeground }]}>:</Text>
            <ScrollPicker
              values={SECS}
              selectedIndex={sIdx}
              onSelect={setSIdx}
              width={72}
              itemHeight={48}
              visibleCount={3}
            />
          </View>
          <View style={styles.pickerFooter}>
            <View style={styles.pickerLabels}>
              <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>HRS</Text>
              <View style={{ width: 24 }} />
              <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>MIN</Text>
              <View style={{ width: 24 }} />
              <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>SEC</Text>
            </View>
            <TouchableOpacity
              style={[styles.fab, { backgroundColor: colors.primary }]}
              onPress={handleAdd}
              testID="add-countdown"
            >
              <Ionicons name="add" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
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
    paddingTop: 12,
    paddingBottom: 12,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  pickerColon: {
    fontSize: 26,
    fontFamily: "Inter_300Light",
    paddingHorizontal: 4,
    marginBottom: 2,
  },
  pickerFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  pickerLabels: {
    flexDirection: "row",
    alignItems: "center",
  },
  pickerLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
    width: 72,
    textAlign: "center",
  },
  fab: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
  cardContent: {
    gap: 10,
  },
  progressTrack: {
    height: 3,
    backgroundColor: "rgba(128,128,128,0.15)",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: 3,
    borderRadius: 2,
  },
  cardBody: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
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
