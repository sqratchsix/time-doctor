import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp, AlarmTone } from "@/context/AppContext";
import { GlassCard } from "@/components/GlassCard";

const TONES: AlarmTone[] = ["Default", "Bell", "Chime", "Digital", "Radar"];

function SectionHeader({ label }: { label: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>
      {label}
    </Text>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useApp();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.headerBackground }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          testID="settings-back"
        >
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 20) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader label="ALARM TONE" />
        <GlassCard noPadding>
          {TONES.map((tone, i) => (
            <TouchableOpacity
              key={tone}
              style={[
                styles.toneRow,
                i < TONES.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                updateSettings({ alarmTone: tone });
              }}
              testID={`tone-${tone}`}
            >
              <View style={styles.toneLeft}>
                <Ionicons
                  name="musical-note-outline"
                  size={18}
                  color={settings.alarmTone === tone ? colors.primary : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.toneLabel,
                    {
                      color: settings.alarmTone === tone ? colors.foreground : colors.mutedForeground,
                      fontFamily: settings.alarmTone === tone ? "Inter_600SemiBold" : "Inter_400Regular",
                    },
                  ]}
                >
                  {tone}
                </Text>
              </View>
              {settings.alarmTone === tone && (
                <Ionicons name="checkmark" size={18} color={colors.primary} />
              )}
            </TouchableOpacity>
          ))}
        </GlassCard>

        <SectionHeader label="VOLUME" />
        <GlassCard>
          <View style={styles.volumeRow}>
            <Ionicons name="volume-low-outline" size={18} color={colors.mutedForeground} />
            <View style={styles.sliderWrap}>
              <Slider
                value={settings.volume}
                minimumValue={0}
                maximumValue={1}
                step={0.01}
                onValueChange={(v) => updateSettings({ volume: v })}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.border}
                thumbTintColor={colors.primary}
                style={styles.slider}
              />
            </View>
            <Ionicons name="volume-high-outline" size={18} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.volumeValue, { color: colors.mutedForeground }]}>
            {Math.round(settings.volume * 100)}%
          </Text>
        </GlassCard>

        <SectionHeader label="VIBRATION" />
        <GlassCard>
          <View style={styles.vibRow}>
            <View style={styles.vibLeft}>
              <Ionicons
                name="phone-portrait-outline"
                size={18}
                color={settings.vibration ? colors.primary : colors.mutedForeground}
              />
              <Text style={[styles.vibLabel, { color: colors.foreground }]}>
                Vibrate on alarm
              </Text>
            </View>
            <Switch
              value={settings.vibration}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                updateSettings({ vibration: v });
              }}
              trackColor={{ false: colors.alarmOff, true: colors.primary }}
              thumbColor="#ffffff"
              testID="vibration-toggle"
            />
          </View>
        </GlassCard>

        <SectionHeader label="ABOUT" />
        <GlassCard>
          <View style={styles.aboutRow}>
            <Text style={[styles.aboutLabel, { color: colors.mutedForeground }]}>Version</Text>
            <Text style={[styles.aboutValue, { color: colors.foreground }]}>1.0.0</Text>
          </View>
        </GlassCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.4,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 0,
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 4,
  },
  toneRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  toneLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toneLabel: {
    fontSize: 16,
  },
  volumeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sliderWrap: {
    flex: 1,
  },
  slider: {
    height: 40,
  },
  volumeValue: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
    marginTop: 4,
  },
  vibRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  vibLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  vibLabel: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  aboutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  aboutLabel: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  aboutValue: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
