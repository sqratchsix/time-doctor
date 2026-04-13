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

  const { h, m, s, cs } = formatMs(stopwatchMs);
  const isRunning = stopwatchStatus === "running";
  const isIdle = stopwatchStatus === "idle";

  const handleStartPause = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isRunning) {
      pauseStopwatch();
    } else {
      startStopwatch();
    }
  };

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    resetStopwatch();
  };

  return (
    <View style={styles.container}>
      <GlassCard style={styles.mainCard} noPadding>
        <View style={styles.mainInner}>
          <View style={styles.displayArea}>
            <TimeDisplay
              hours={h}
              minutes={m}
              seconds={s}
              ms={cs * 10}
              size="large"
              showHours
              showMs
            />
          </View>
          <View style={styles.controls}>
            <TouchableOpacity
              style={[
                styles.controlBtn,
                { backgroundColor: colors.secondary, opacity: isIdle ? 0.4 : 1 },
              ]}
              onPress={handleReset}
              disabled={isIdle}
              testID="stopwatch-reset"
            >
              <Ionicons name="refresh" size={20} color={colors.mutedForeground} />
              <Text style={[styles.controlText, { color: colors.mutedForeground }]}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.mainBtn,
                { backgroundColor: isRunning ? colors.secondary : colors.primary },
              ]}
              onPress={handleStartPause}
              testID="stopwatch-start-pause"
            >
              <Ionicons
                name={isRunning ? "pause" : "play"}
                size={24}
                color={isRunning ? colors.foreground : "#fff"}
              />
              <Text
                style={[
                  styles.mainBtnText,
                  { color: isRunning ? colors.foreground : "#fff" },
                ]}
              >
                {isRunning ? "Pause" : "Start"}
              </Text>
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
    height: 214,
  },
  mainInner: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "space-evenly",
  },
  displayArea: {
    alignItems: "center",
  },
  controls: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    paddingHorizontal: 8,
  },
  controlBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
  },
  controlText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  mainBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 2,
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
  },
  mainBtnText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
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
