import React, { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
  Image as RNImage,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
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

/**
 * Computes half the image's display width / height when shown with resizeMode="cover"
 * on the full screen. These values drive the pan clamp — at scale `s` the image
 * extends `maxBase * s` from its center, so the maximum safe translation before
 * an edge is exposed is `maxBase * s − halfScreenDim`.
 */
function getCoverHalfDims(source: ImageSourcePropType | null): { halfW: number; halfH: number } {
  if (!source) return { halfW: SCREEN.width / 2, halfH: SCREEN.height / 2 };
  const asset = RNImage.resolveAssetSource(source as number);
  if (!asset?.width || !asset?.height) {
    return { halfW: SCREEN.width / 2, halfH: SCREEN.height / 2 };
  }
  const imageAspect = asset.width / asset.height;
  const screenAspect = SCREEN.width / SCREEN.height;
  let coverW: number;
  let coverH: number;
  if (imageAspect > screenAspect) {
    // Landscape image → fill by height
    coverH = SCREEN.height;
    coverW = SCREEN.height * imageAspect;
  } else {
    // Portrait / square image → fill by width
    coverW = SCREEN.width;
    coverH = SCREEN.width / imageAspect;
  }
  return { halfW: coverW / 2, halfH: coverH / 2 };
}

/**
 * Clamp a translation value so that the image edge never passes the container edge.
 *
 * maxBase   — half the image's natural cover-mode display size (e.g. halfW or halfH)
 * s         — current scale multiplier
 * halfDim   — half the container size in the same axis (SCREEN.width/2 or height/2)
 *
 * derivation:
 *   image spans [center + tx - maxBase*s, center + tx + maxBase*s]
 *   container spans [0, 2*halfDim]
 *   require left edge ≤ 0  →  tx ≤ maxBase*s − halfDim
 *   require right edge ≥ 2*halfDim  →  tx ≥ −(maxBase*s − halfDim)
 */
function clampOffset(val: number, s: number, maxBase: number, halfDim: number): number {
  "worklet";
  const maxOff = maxBase * s - halfDim;
  if (maxOff <= 0) return 0; // image is smaller than container in this axis
  return Math.max(-maxOff, Math.min(maxOff, val));
}

type Props = {
  collapsed: boolean;
};

export function BackgroundAdjuster({ collapsed }: Props) {
  const colors = useColors();
  const { settings, updateSettings } = useApp();
  const bg = getBackground(settings.backgroundImage);

  const [previewWidth, setPreviewWidth] = useState(0);

  const ratioSV = useSharedValue(1);
  const previewHeight = previewWidth > 0
    ? previewWidth * (SCREEN.height / SCREEN.width)
    : 200;

  const scale = useSharedValue(settings.backgroundScale);
  const offsetX = useSharedValue(settings.backgroundOffsetX);
  const offsetY = useSharedValue(settings.backgroundOffsetY);
  const baseScale = useSharedValue(settings.backgroundScale);
  const baseOffsetX = useSharedValue(settings.backgroundOffsetX);
  const baseOffsetY = useSharedValue(settings.backgroundOffsetY);

  // Shared values for the clamp formula — updated when the image changes
  const halfCoverW = useSharedValue(SCREEN.width / 2);
  const halfCoverH = useSharedValue(SCREEN.height / 2);

  // Compute cover dimensions from image metadata
  const applyImageDims = useCallback((src: ImageSourcePropType | null) => {
    const { halfW, halfH } = getCoverHalfDims(src);
    halfCoverW.value = halfW;
    halfCoverH.value = halfH;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    applyImageDims(bg.source as ImageSourcePropType | null);
  }, [settings.backgroundImage]);

  useEffect(() => {
    if (previewWidth > 0) {
      ratioSV.value = previewWidth / SCREEN.width;
    }
  }, [previewWidth]);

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
      "worklet";
      baseScale.value = scale.value;
    })
    .onUpdate((e) => {
      "worklet";
      const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, baseScale.value * e.scale));
      scale.value = next;
      offsetX.value = clampOffset(offsetX.value, next, halfCoverW.value, SCREEN.width / 2);
      offsetY.value = clampOffset(offsetY.value, next, halfCoverH.value, SCREEN.height / 2);
    })
    .onEnd(() => {
      "worklet";
      runOnJS(saveScale)(scale.value);
      runOnJS(saveOffset)(offsetX.value, offsetY.value);
    });

  const pan = Gesture.Pan()
    .minDistance(4)
    .onStart(() => {
      "worklet";
      baseOffsetX.value = offsetX.value;
      baseOffsetY.value = offsetY.value;
    })
    .onUpdate((e) => {
      "worklet";
      const r = ratioSV.value;
      const s = scale.value;
      const newX = baseOffsetX.value + (r > 0 ? e.translationX / r : 0);
      const newY = baseOffsetY.value + (r > 0 ? e.translationY / r : 0);
      offsetX.value = clampOffset(newX, s, halfCoverW.value, SCREEN.width / 2);
      offsetY.value = clampOffset(newY, s, halfCoverH.value, SCREEN.height / 2);
    })
    .onEnd(() => {
      "worklet";
      runOnJS(saveOffset)(offsetX.value, offsetY.value);
    });

  const composed = Gesture.Simultaneous(pinch, pan);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.value * ratioSV.value },
      { translateY: offsetY.value * ratioSV.value },
      { scale: scale.value },
    ],
  }));

  const collapseAnim = useSharedValue(collapsed ? 0 : 1);

  useEffect(() => {
    collapseAnim.value = withSpring(collapsed ? 0 : 1, {
      damping: 20,
      stiffness: 200,
    });
  }, [collapsed]);

  const collapseStyle = useAnimatedStyle(() => ({
    opacity: collapseAnim.value,
    transform: [{ scaleY: 0.7 + collapseAnim.value * 0.3 }],
    overflow: "hidden" as const,
  }));

  const onReset = () => {
    scale.value = 1.0;
    offsetX.value = 0;
    offsetY.value = 0;
    updateSettings({ backgroundScale: 1.0, backgroundOffsetX: 0, backgroundOffsetY: 0 });
  };

  if (!bg.source || collapsed) return null;

  return (
    <Animated.View style={collapseStyle}>
      <View
        style={[
          styles.adjusterCard,
          { borderColor: colors.glassBorder, backgroundColor: colors.card },
        ]}
      >
        <GestureDetector gesture={composed}>
          <View
            style={[styles.preview, { height: previewHeight }]}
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
              <View style={[styles.crosshairH, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
              <View style={[styles.crosshairV, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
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
          <Text style={[styles.scaleLabel, { color: colors.mutedForeground }]}>Zoom</Text>
          <Text style={[styles.scaleValue, { color: colors.foreground }]}>
            {Math.round(settings.backgroundScale * 100)}%
          </Text>
          <TouchableOpacity
            style={[styles.resetBtn, { borderColor: colors.border }]}
            onPress={onReset}
          >
            <Ionicons name="refresh-outline" size={14} color={colors.mutedForeground} />
            <Text style={[styles.resetText, { color: colors.mutedForeground }]}>Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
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
