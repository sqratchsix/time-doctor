import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

type Props = {
  hours?: number;
  minutes: number;
  seconds: number;
  ms?: number;
  size?: "large" | "medium" | "small";
  fontSize?: number;
  color?: string;
  showMs?: boolean;
  showMsPlaceholder?: boolean;
  showHours?: boolean;
};

export function TimeDisplay({
  hours = 0,
  minutes,
  seconds,
  ms,
  size = "large",
  fontSize: fontSizeProp,
  color,
  showMs = false,
  showMsPlaceholder = false,
  showHours = true,
}: Props) {
  const colors = useColors();
  const displayColor = color ?? colors.timeDisplay;

  const baseSize = size === "large" ? 46 : size === "medium" ? 32 : 22;
  const fontSize = fontSizeProp ?? baseSize;
  const colonSize = Math.round(fontSize * (size === "large" ? 40 / 46 : size === "medium" ? 28 / 32 : 19 / 22));
  const msSize = Math.round(fontSize * (size === "large" ? 26 / 46 : size === "medium" ? 18 / 32 : 14 / 22));

  const h = String(hours).padStart(2, "0");
  const m = String(minutes).padStart(2, "0");
  const s = String(seconds).padStart(2, "0");
  const msStr = ms !== undefined ? String(Math.floor(ms / 10)).padStart(2, "0") : "00";

  const showMsSection = showMs || showMsPlaceholder;

  return (
    <View style={styles.row}>
      {showHours && (
        <>
          <Text
            style={[styles.digit, { fontSize, color: displayColor }]}
            allowFontScaling={false}
          >
            {h}
          </Text>
          <Text
            style={[styles.colon, { fontSize: colonSize, color: displayColor }]}
            allowFontScaling={false}
          >
            :
          </Text>
        </>
      )}
      <Text
        style={[styles.digit, { fontSize, color: displayColor }]}
        allowFontScaling={false}
      >
        {m}
      </Text>
      <Text
        style={[styles.colon, { fontSize: colonSize, color: displayColor }]}
        allowFontScaling={false}
      >
        :
      </Text>
      <Text
        style={[styles.digit, { fontSize, color: displayColor }]}
        allowFontScaling={false}
      >
        {s}
      </Text>
      {showMsSection && (
        <>
          <Text
            style={[styles.colonSmall, { fontSize: msSize, color: displayColor }]}
            allowFontScaling={false}
          >
            .
          </Text>
          <Text
            style={[
              styles.ms,
              {
                fontSize: msSize,
                color: displayColor,
                opacity: showMs ? 0.7 : 0.2,
              },
            ]}
            allowFontScaling={false}
          >
            {showMs ? msStr : "--"}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  digit: {
    fontFamily: "Inter_700Bold",
    fontVariant: ["tabular-nums"],
    letterSpacing: -1,
    minWidth: 64,
    textAlign: "center",
  },
  colon: {
    fontFamily: "Inter_300Light",
    marginHorizontal: 2,
    opacity: 0.6,
    lineHeight: undefined,
    alignSelf: "center",
    paddingBottom: 4,
  },
  colonSmall: {
    fontFamily: "Inter_300Light",
    marginHorizontal: 1,
    opacity: 0.5,
    alignSelf: "center",
    paddingBottom: 2,
  },
  ms: {
    fontFamily: "Inter_600SemiBold",
    fontVariant: ["tabular-nums"],
    minWidth: 36,
  },
});
