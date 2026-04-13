import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Image,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import { useColors } from "@/hooks/useColors";
import { useApp, AlarmTone, BackgroundImageId, ALARM_TONE_ASSETS } from "@/context/AppContext";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundImage } from "@/components/BackgroundImage";
import { BackgroundAdjuster } from "@/components/BackgroundAdjuster";
import { BACKGROUNDS, getBackground } from "@/constants/backgrounds";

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

  const [positionCollapsed, setPositionCollapsed] = useState(true);
  const [previewingTone, setPreviewingTone] = useState<AlarmTone | null>(null);
  const previewSoundRef = useRef<Audio.Sound | null>(null);

  const stopPreview = useCallback(async () => {
    try {
      if (previewSoundRef.current) {
        await previewSoundRef.current.stopAsync();
        await previewSoundRef.current.unloadAsync();
        previewSoundRef.current = null;
      }
    } catch {}
    setPreviewingTone(null);
  }, []);

  const handleTonePress = useCallback(async (tone: AlarmTone) => {
    Haptics.selectionAsync();
    updateSettings({ alarmTone: tone });
    if (previewingTone === tone) {
      await stopPreview();
      return;
    }
    try {
      if (previewSoundRef.current) {
        await previewSoundRef.current.stopAsync();
        await previewSoundRef.current.unloadAsync();
        previewSoundRef.current = null;
      }
      if (Platform.OS !== "web") {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: false,
          playThroughEarpieceAndroid: false,
        });
      }
      const { sound } = await Audio.Sound.createAsync(
        ALARM_TONE_ASSETS[tone],
        { isLooping: true, volume: 1.0 }
      );
      previewSoundRef.current = sound;
      await sound.setVolumeAsync(settings.volume);
      await sound.playAsync();
      setPreviewingTone(tone);
    } catch {}
  }, [previewingTone, settings.volume, stopPreview, updateSettings]);

  useEffect(() => {
    return () => {
      if (previewSoundRef.current) {
        previewSoundRef.current.stopAsync().then(() => {
          previewSoundRef.current?.unloadAsync();
        }).catch(() => {});
      }
    };
  }, []);

  const bg = getBackground(settings.backgroundImage);
  const hasBackground = bg.source !== null;

  const headerBg = hasBackground
    ? `rgba(0,0,0,${Math.max(0, settings.backgroundShade - 0.1)})`
    : colors.headerBackground;

  return (
    <View style={styles.root}>
      {hasBackground && bg.source && (
        <BackgroundImage
          source={bg.source}
          shade={settings.backgroundShade}
          scale={settings.backgroundScale}
          offsetX={settings.backgroundOffsetX}
          offsetY={settings.backgroundOffsetY}
          imgWidth={bg.width}
          imgHeight={bg.height}
        />
      )}

      <View style={[styles.inner, !hasBackground && { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: headerBg }]}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            testID="settings-back"
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color={hasBackground ? "#60A5FA" : colors.primary}
            />
          </TouchableOpacity>
          <Text
            style={[styles.title, { color: hasBackground ? "#fff" : colors.foreground }]}
          >
            Settings
          </Text>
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
          <SectionHeader label="BACKGROUND" />
          <View style={styles.bgGrid}>
            {BACKGROUNDS.map((option) => {
              const isSelected = settings.backgroundImage === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.bgThumb,
                    {
                      borderColor: isSelected ? colors.primary : colors.border,
                      borderWidth: isSelected ? 2.5 : 1,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    updateSettings({
                      backgroundImage: option.id as BackgroundImageId,
                      backgroundScale: 1.0,
                      backgroundOffsetX: 0,
                      backgroundOffsetY: 0,
                    });
                  }}
                  testID={`bg-${option.id}`}
                >
                  {option.source ? (
                    <Image
                      source={option.source}
                      style={styles.bgThumbImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.bgThumbNone, { backgroundColor: colors.muted }]}>
                      <Ionicons name="ban-outline" size={22} color={colors.mutedForeground} />
                    </View>
                  )}
                  {isSelected && (
                    <View style={styles.bgCheckBadge}>
                      <Ionicons name="checkmark" size={12} color="#fff" />
                    </View>
                  )}
                  <View style={[styles.bgThumbLabel, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
                    <Text style={styles.bgThumbLabelText} numberOfLines={1}>
                      {option.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {hasBackground && (
            <>
              <TouchableOpacity
                style={styles.collapsibleHeader}
                onPress={() => {
                  Haptics.selectionAsync();
                  setPositionCollapsed((v) => !v);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.sectionHeader, styles.sectionHeaderInline, { color: colors.mutedForeground }]}>
                  POSITION & ZOOM
                </Text>
                <Ionicons
                  name={positionCollapsed ? "chevron-down" : "chevron-up"}
                  size={14}
                  color={colors.mutedForeground}
                />
              </TouchableOpacity>
              <BackgroundAdjuster collapsed={positionCollapsed} />

              <SectionHeader label="SHADE" />
              <GlassCard>
                <View style={styles.shadeRow}>
                  <Ionicons name="sunny-outline" size={18} color={colors.mutedForeground} />
                  <View style={styles.sliderWrap}>
                    <Slider
                      value={settings.backgroundShade}
                      minimumValue={0}
                      maximumValue={0.92}
                      step={0.01}
                      onValueChange={(v) => updateSettings({ backgroundShade: v })}
                      minimumTrackTintColor={colors.primary}
                      maximumTrackTintColor={colors.border}
                      thumbTintColor={colors.primary}
                      style={styles.slider}
                    />
                  </View>
                  <Ionicons name="moon-outline" size={18} color={colors.mutedForeground} />
                </View>
                <Text style={[styles.shadeValue, { color: colors.mutedForeground }]}>
                  {Math.round(settings.backgroundShade * 100)}% shade
                </Text>
              </GlassCard>
            </>
          )}

          <SectionHeader label="ALARM TONE" />
          <GlassCard noPadding>
            {TONES.map((tone, i) => {
              const isSelected = settings.alarmTone === tone;
              const isPreviewing = previewingTone === tone;
              return (
                <TouchableOpacity
                  key={tone}
                  style={[
                    styles.toneRow,
                    i < TONES.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                  ]}
                  onPress={() => handleTonePress(tone)}
                  testID={`tone-${tone}`}
                >
                  <View style={styles.toneLeft}>
                    <Ionicons
                      name={isPreviewing ? "volume-high" : "musical-note-outline"}
                      size={18}
                      color={isSelected || isPreviewing ? colors.primary : colors.mutedForeground}
                    />
                    <Text
                      style={[
                        styles.toneLabel,
                        {
                          color: isSelected || isPreviewing ? colors.foreground : colors.mutedForeground,
                          fontFamily: isSelected ? "Inter_600SemiBold" : "Inter_400Regular",
                        },
                      ]}
                    >
                      {tone}
                    </Text>
                  </View>
                  {isPreviewing ? (
                    <Ionicons name="stop-circle" size={20} color={colors.primary} />
                  ) : isSelected ? (
                    <Ionicons name="checkmark" size={18} color={colors.primary} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  inner: {
    flex: 1,
    zIndex: 1,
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
  sectionHeaderInline: {
    marginTop: 0,
    marginBottom: 0,
    marginLeft: 0,
    flex: 1,
  },
  collapsibleHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 4,
    marginRight: 4,
    gap: 6,
  },
  bgGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  bgThumb: {
    width: 100,
    height: 72,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
  },
  bgThumbImage: {
    width: "100%",
    height: "100%",
  },
  bgThumbNone: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  bgCheckBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
  },
  bgThumbLabel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  bgThumbLabelText: {
    color: "#fff",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.2,
  },
  shadeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  shadeValue: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
    marginTop: 4,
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
