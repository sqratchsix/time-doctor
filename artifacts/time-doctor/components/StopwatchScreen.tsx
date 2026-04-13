import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useApp, StopwatchRecord } from "@/context/AppContext";
import { GlassCard } from "@/components/GlassCard";
import { SwipeableCard } from "@/components/SwipeableCard";
import { TimeDisplay } from "@/components/TimeDisplay";

const ITEM_HEIGHT = 48;

function PickerDisplay({
  value,
  max,
  width = 72,
}: {
  value: number;
  max: number;
  width?: number;
}) {
  const colors = useColors();
  const str = String(value).padStart(2, "0");
  const prev = String((value - 1 + max) % max).padStart(2, "0");
  const next = String((value + 1) % max).padStart(2, "0");

  return (
    <View
      style={{
        width,
        height: ITEM_HEIGHT * 3,
        overflow: "hidden",
        position: "relative",
      }}
    >
      <View
        style={{
          position: "absolute",
          top: ITEM_HEIGHT,
          left: 4,
          right: 4,
          height: ITEM_HEIGHT,
          backgroundColor: colors.secondary,
          borderRadius: 10,
        }}
        pointerEvents="none"
      />
      <View style={{ height: ITEM_HEIGHT, alignItems: "center", justifyContent: "center" }}>
        <Text style={[styles.dimText, { color: colors.mutedForeground }]}>{prev}</Text>
      </View>
      <View style={{ height: ITEM_HEIGHT, alignItems: "center", justifyContent: "center" }}>
        <Text style={[styles.selText, { color: colors.primary }]}>{str}</Text>
      </View>
      <View style={{ height: ITEM_HEIGHT, alignItems: "center", justifyContent: "center" }}>
        <Text style={[styles.dimText, { color: colors.mutedForeground }]}>{next}</Text>
      </View>
    </View>
  );
}

function formatMs(ms: number) {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return { h, m, s, cs };
}

function RecordCard({ record, index }: { record: StopwatchRecord; index: number }) {
  const colors = useColors();
  const { deleteStopwatchRecord, startCountdownFromRecord } = useApp();
  const { h, m, s, cs } = formatMs(record.durationMs);

  const date = new Date(record.createdAt);
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <SwipeableCard
      rightAction={{
        label: "Delete",
        color: colors.swipeDelete,
        icon: <Ionicons name="trash-outline" size={18} color="#fff" />,
        onPress: () => deleteStopwatchRecord(record.id),
      }}
    >
      <View style={styles.recordRow}>
        <View>
          <Text style={[styles.recordIndex, { color: colors.mutedForeground }]}>
            #{index + 1}
          </Text>
          <Text style={[styles.recordTime, { color: colors.mutedForeground }]}>{timeStr}</Text>
        </View>
        <View style={styles.recordTimeDisplay}>
          <TimeDisplay
            hours={h}
            minutes={m}
            seconds={s}
            ms={cs * 10}
            size="small"
            showHours={h > 0}
            showMs
          />
        </View>
        <TouchableOpacity
          style={[styles.startBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            startCountdownFromRecord(record);
          }}
          testID={`start-record-${record.id}`}
        >
          <Ionicons name="play" size={14} color="#fff" />
          <Text style={styles.startBtnText}>Start</Text>
        </TouchableOpacity>
      </View>
    </SwipeableCard>
  );
}

export function StopwatchScreen() {
  const colors = useColors();
  const {
    stopwatchMs,
    stopwatchStatus,
    startStopwatch,
    pauseStopwatch,
    resetStopwatch,
    stopwatchRecords,
  } = useApp();

  const { h, m, s } = formatMs(stopwatchMs);
  const isRunning = stopwatchStatus === "running";
  const isIdle = stopwatchStatus === "idle";

  const handleStartPause = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isRunning) pauseStopwatch();
    else startStopwatch();
  };

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    resetStopwatch();
  };

  return (
    <View style={styles.container}>
      <GlassCard style={styles.mainCard} noPadding>
        <View style={styles.pickerInner}>
          <View style={styles.pickerRow}>
            <PickerDisplay value={h} max={24} />
            <Text style={[styles.colon, { color: colors.mutedForeground }]}>:</Text>
            <PickerDisplay value={m} max={60} />
            <Text style={[styles.colon, { color: colors.mutedForeground }]}>:</Text>
            <PickerDisplay value={s} max={60} />
          </View>
          <View style={styles.pickerFooter}>
            <TouchableOpacity
              style={[
                styles.resetBtn,
                { opacity: isIdle ? 0.25 : 1 },
              ]}
              onPress={handleReset}
              disabled={isIdle}
              testID="stopwatch-reset"
            >
              <Ionicons name="refresh" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.fab,
                { backgroundColor: isRunning ? colors.secondary : colors.primary },
              ]}
              onPress={handleStartPause}
              testID="stopwatch-start-pause"
            >
              <Ionicons
                name={isRunning ? "pause" : "play"}
                size={22}
                color={isRunning ? colors.foreground : "#fff"}
              />
            </TouchableOpacity>
          </View>
        </View>
      </GlassCard>

      <FlatList
        data={stopwatchRecords}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={stopwatchRecords.length > 0}
        renderItem={({ item, index }) => (
          <RecordCard record={item} index={index} />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="stopwatch-outline" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Recorded sessions appear here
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
  mainCard: {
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
  colon: {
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
  resetBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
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
  selText: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.5,
  },
  dimText: {
    fontSize: 20,
    fontFamily: "Inter_400Regular",
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.5,
    opacity: 0.5,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
  recordRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  recordIndex: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  recordTime: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  recordTimeDisplay: {
    flex: 1,
    alignItems: "center",
  },
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  startBtnText: {
    color: "#fff",
    fontSize: 13,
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
