import React, { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { getBackground } from "@/constants/backgrounds";

const SCREEN = Dimensions.get("window");
const MIN_SCALE = 1.0;
const MAX_SCALE = 4.0;

function clampOffset(val: number, s: number, dim: number): number {
  const maxOff = ((s - 1) / 2) * dim;
  return Math.max(-maxOff, Math.min(maxOff, val));
}

export function BackgroundAdjuster() {
  const colors = useColors();
  const { settings, updateSettings } = useApp();
  const bg = getBackground(settings.backgroundImage);

  const [previewWidth, setPreviewWidth] = useState(0);

  const ratio = previewWidth > 0 ? previewWidth / SCREEN.width : 1;
  const previewHeight = previewWidth * (SCREEN.height / SCREEN.width);

  const scale = useSharedValue(settings.backgroundScale);
  const offsetX = useSharedValue(settings.backgroundOffsetX);
  const offsetY = useSharedValue(settings.backgroundOffsetY);
  const baseScale = useSharedValue(settings.backgroundScale);
  const baseOffsetX = useSharedValue(settings.backgroundOffsetX);
  const baseOffsetY = useSharedValue(settings.backgroundOffsetY);

  useEffect(() => {
    scale.value = settings.backgroundScale;
    offsetX.value = settings.backgroundOffsetX;
    offsetY.value = settings.backgroundOffsetY;
  }, [settings.backgroundImage]);

  const saveScale = useCallback(
    (v: number) => updateSettings({ backgroundScale: v }),
    [updateSettings]
  );
  const saveOffset = useCallback(
    (x: number, y: number) =>
      updateSettings({ backgroundOffsetX: x, backgroundOffsetY: y }),
    [updateSettings]
  );

  const pinch = Gesture.Pinch()
    .onStart(() => {
      baseScale.value = scale.value;
    })
    .onUpdate((e) => {
      const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, baseScale.value * e.scale));
      scale.value = next;
      offsetX.value = clampOffset(offsetX.value, next, SCREEN.width);
      offsetY.value = clampOffset(offsetY.value, next, SCREEN.height);
    })
    .onEnd(() => {
      runOnJS(saveScale)(scale.value);
      runOnJS(saveOffset)(offsetX.value, offsetY.value);
    });

  const pan = Gesture.Pan()
    .minDistance(4)
    .onStart(() => {
      baseOffsetX.value = offsetX.value;
      baseOffsetY.value = offsetY.value;
    })
    .onUpdate((e) => {
      const s = scale.value;
      const newX = baseOffsetX.value + e.translationX / ratio;
      const newY = baseOffsetY.value + e.translationY / ratio;
      offsetX.value = clampOffset(newX, s, SCREEN.width);
      offsetY.value = clampOffset(newY, s, SCREEN.height);
    })
    .onEnd(() => {
      runOnJS(saveOffset)(offsetX.value, offsetY.value);
    });

  const composed = Gesture.Simultaneous(pinch, pan);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.value * ratio },
      { translateY: offsetY.value * ratio },
      { scale: scale.value },
    ],
  }));

  const onReset = () => {
    scale.value = 1.0;
    offsetX.value = 0;
    offsetY.value = 0;
    updateSettings({ backgroundScale: 1.0, backgroundOffsetX: 0, backgroundOffsetY: 0 });
  };

  if (!bg.source) return null;

  return (
    <View>
      <View
        style={[
          styles.adjusterCard,
          { borderColor: colors.glassBorder, backgroundColor: colors.card },
        ]}
      >
        <GestureDetector gesture={composed}>
          <View
            style={[
              styles.preview,
              { height: previewWidth > 0 ? previewHeight : 200 },
            ]}
            onLayout={(e) => setPreviewWidth(e.nativeEvent.layout.width)}
          >
            <Animated.Image
              source={bg.source}
              style={[StyleSheet.absoluteFill, imageStyle]}
              resizeMode="cover"
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: `rgba(0,0,0,${settings.backgroundShade})` },
              ]}
            />
            <View style={styles.crosshair} pointerEvents="none">
              <View style={[styles.crosshairH, { backgroundColor: "rgba(255,255,255,0.35)" }]} />
              <View style={[styles.crosshairV, { backgroundColor: "rgba(255,255,255,0.35)" }]} />
            </View>
            <View style={styles.hintWrap} pointerEvents="none">
              <View style={[styles.hintPill, { backgroundColor: "rgba(0,0,0,0.55)" }]}>
                <Ionicons name="move-outline" size={12} color="rgba(255,255,255,0.7)" />
                <Text style={styles.hintText}>Drag to pan  •  Pinch to zoom</Text>
              </View>
            </View>
          </View>
        </GestureDetector>

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Text style={[styles.scaleLabel, { color: colors.mutedForeground }]}>
            Zoom
          </Text>
          <Animated.Text
            style={[styles.scaleValue, { color: colors.foreground }]}
          >
            {`${Math.round(settings.backgroundScale * 100)}%`}
          </Animated.Text>
          <TouchableOpacity
            style={[styles.resetBtn, { borderColor: colors.border }]}
            onPress={onReset}
          >
            <Ionicons name="refresh-outline" size={14} color={colors.mutedForeground} />
            <Text style={[styles.resetText, { color: colors.mutedForeground }]}>Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  adjusterCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  preview: {
    width: "100%",
    overflow: "hidden",
    position: "relative",
  },
  crosshair: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  crosshairH: {
    position: "absolute",
    left: "20%",
    right: "20%",
    height: StyleSheet.hairlineWidth,
  },
  crosshairV: {
    position: "absolute",
    top: "20%",
    bottom: "20%",
    width: StyleSheet.hairlineWidth,
  },
  hintWrap: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  hintPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  hintText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  scaleLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  scaleValue: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontVariant: ["tabular-nums"],
    flex: 1,
  },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  resetText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
