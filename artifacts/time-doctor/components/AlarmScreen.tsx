import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  FlatList,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useApp, AlarmItem } from "@/context/AppContext";
import { GlassCard } from "@/components/GlassCard";
import { ScrollPicker } from "@/components/ScrollPicker";
import { SwipeableCard } from "@/components/SwipeableCard";

const HOURS_12 = Array.from({ length: 12 }, (_, i) =>
  String(i + 1).padStart(2, "0")
);
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const AMPM = ["AM", "PM"];

function getNextFireLabel(alarm: AlarmItem) {
  const now = new Date();
  let hour24 = alarm.hour % 12;
  if (alarm.ampm === "PM") hour24 += 12;
  const fire = new Date(now);
  fire.setHours(hour24, alarm.minute, 0, 0);
  if (fire <= now) fire.setDate(fire.getDate() + 1);
  const diffMs = fire.getTime() - now.getTime();
  const diffMin = Math.max(1, Math.round(diffMs / 60000));
  const hours = Math.floor(diffMin / 60);
  const minutes = diffMin % 60;
  return `in ${hours} hour${hours === 1 ? "" : "s"}${minutes ? ` ${minutes} min` : ""}`;
}

function AlarmCard({ alarm }: { alarm: AlarmItem }) {
  const colors = useColors();
  const { deleteAlarm, toggleAlarm } = useApp();
  const nextFireLabel = getNextFireLabel(alarm);

  const h = String(alarm.hour).padStart(2, "0");
  const m = String(alarm.minute).padStart(2, "0");

  return (
    <SwipeableCard
      rightAction={{
        label: "Delete",
        color: colors.swipeDelete,
        icon: <Ionicons name="trash-outline" size={18} color="#fff" />,
        onPress: () => deleteAlarm(alarm.id),
      }}
    >
      <View style={styles.alarmRow}>
        <View>
          <Text
            style={[
              styles.alarmTime,
              { color: alarm.enabled ? colors.foreground : colors.mutedForeground },
            ]}
            allowFontScaling={false}
          >
            {h}:{m}
            <Text style={styles.alarmAmpm}> {alarm.ampm}</Text>
          </Text>
          {alarm.label ? (
            <Text style={[styles.alarmLabel, { color: colors.mutedForeground }]}>
              {alarm.label}
            </Text>
          ) : null}
        </View>
        <View style={styles.rightCol}>
          <Text style={[styles.fireNote, { color: colors.mutedForeground }]}>
            {nextFireLabel}
          </Text>
          <Switch
            value={alarm.enabled}
            onValueChange={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleAlarm(alarm.id);
            }}
            trackColor={{ false: colors.alarmOff, true: colors.alarmOn }}
            thumbColor="#ffffff"
            testID={`alarm-toggle-${alarm.id}`}
          />
        </View>
      </View>
    </SwipeableCard>
  );
}

export function AlarmScreen() {
  const colors = useColors();
  const { alarms, addAlarm } = useApp();

  const [hIdx, setHIdx] = useState(6);
  const [mIdx, setMIdx] = useState(0);
  const [ampmIdx, setAmpmIdx] = useState(0);

  const handleAdd = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const hour = hIdx + 1;
    const minute = mIdx;
    const ampm = AMPM[ampmIdx] as "AM" | "PM";
    addAlarm(hour, minute, ampm);
  };

  return (
    <View style={styles.container}>
      <GlassCard style={styles.pickerCard} noPadding>
        <View style={styles.pickerInner}>
          <View style={styles.pickerRow}>
            <ScrollPicker
              values={HOURS_12}
              selectedIndex={hIdx}
              onSelect={setHIdx}
              width={72}
              itemHeight={48}
            />
            <Text style={[styles.colon, { color: colors.mutedForeground }]}>:</Text>
            <ScrollPicker
              values={MINUTES}
              selectedIndex={mIdx}
              onSelect={setMIdx}
              width={72}
              itemHeight={48}
            />
            <View style={styles.ampmSpacer} />
            <ScrollPicker
              values={AMPM}
              selectedIndex={ampmIdx}
              onSelect={setAmpmIdx}
              width={64}
              itemHeight={48}
            />
          </View>
          <View style={styles.pickerLabels}>
            <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>HR</Text>
            <View style={{ width: 28 }} />
            <Text style={[styles.pickerLabel, { color: colors.mutedForeground }]}>MIN</Text>
            <View style={{ width: 48 }} />
            <Text style={[styles.pickerLabel, { color: colors.mutedForeground, width: 64 }]}></Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={handleAdd}
            testID="add-alarm"
          >
            <Ionicons name="alarm-outline" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Add Alarm</Text>
          </TouchableOpacity>
        </View>
      </GlassCard>

      <FlatList
        data={alarms}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={alarms.length > 0}
        renderItem={({ item }) => <AlarmCard alarm={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="alarm-outline" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}> 
              Add an alarm above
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
  colon: {
    fontSize: 28,
    fontFamily: "Inter_300Light",
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  ampmSpacer: {
    width: 16,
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
  alarmRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rightCol: {
    alignItems: "flex-end",
    gap: 4,
  },
  alarmTime: {
    fontSize: 38,
    fontFamily: "Inter_700Bold",
    fontVariant: ["tabular-nums"],
    letterSpacing: -1,
  },
  alarmAmpm: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0,
  },
  fireNote: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
  },
  alarmLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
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
