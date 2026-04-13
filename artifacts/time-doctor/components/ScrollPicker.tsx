import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

type Props = {
  values: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onReset?: () => void;
  width?: number;
  itemHeight?: number;
  visibleCount?: number;
};

export function ScrollPicker({
  values,
  selectedIndex,
  onSelect,
  onReset,
  width = 72,
  itemHeight = 48,
  visibleCount = 3,
}: Props) {
  const colors = useColors();
  const flatRef = useRef<FlatList>(null);
  const paddingItems = Math.floor(visibleCount / 2);
  const containerHeight = itemHeight * visibleCount;
  const onSelectRef = useRef(onSelect);
  const onResetRef = useRef(onReset);

  useEffect(() => {
    onSelectRef.current = onSelect;
    onResetRef.current = onReset;
  });

  const padded = [
    ...Array(paddingItems).fill(""),
    ...values,
    ...Array(paddingItems).fill(""),
  ];

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / itemHeight);
    if (idx >= 0 && idx < values.length) {
      onSelectRef.current(idx);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      flatRef.current?.scrollToOffset({
        offset: selectedIndex * itemHeight,
        animated: false,
      });
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onResetRef.current?.();
    flatRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(300)
    .onEnd(() => {
      "worklet";
      if (onResetRef.current) {
        runOnJS(handleReset)();
      }
    });

  return (
    <GestureDetector gesture={doubleTap}>
      <View style={[styles.container, { width, height: containerHeight }]}>
        <View
          style={[
            styles.selector,
            {
              top: itemHeight * paddingItems,
              height: itemHeight,
              backgroundColor: colors.secondary,
              borderRadius: 10,
            },
          ]}
          pointerEvents="none"
        />
        <FlatList
          ref={flatRef}
          data={padded}
          keyExtractor={(_, i) => String(i)}
          showsVerticalScrollIndicator={false}
          snapToInterval={itemHeight}
          decelerationRate="fast"
          bounces={false}
          getItemLayout={(_, index) => ({
            length: itemHeight,
            offset: itemHeight * index,
            index,
          })}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          renderItem={({ item, index }) => {
            const realIdx = index - paddingItems;
            const isSelected = realIdx === selectedIndex;
            const isEmpty = item === "";
            return (
              <View style={[styles.item, { height: itemHeight, width }]}>
                {!isEmpty && (
                  <Text
                    style={[
                      styles.itemText,
                      {
                        color: isSelected ? colors.primary : colors.mutedForeground,
                        fontSize: isSelected ? 26 : 20,
                        fontFamily: isSelected ? "Inter_700Bold" : "Inter_400Regular",
                        opacity: isSelected ? 1 : 0.5,
                      },
                    ]}
                    allowFontScaling={false}
                  >
                    {item}
                  </Text>
                )}
              </View>
            );
          }}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    position: "relative",
  },
  selector: {
    position: "absolute",
    left: 4,
    right: 4,
    zIndex: 0,
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
  },
  itemText: {
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.5,
  },
});
