import React, { useEffect, useRef, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

type Props = {
  values: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  width?: number;
  itemHeight?: number;
};

const PADDING_ITEMS = 2;

export function ScrollPicker({
  values,
  selectedIndex,
  onSelect,
  width = 72,
  itemHeight = 48,
}: Props) {
  const colors = useColors();
  const flatRef = useRef<FlatList>(null);
  const visibleCount = 5;
  const containerHeight = itemHeight * visibleCount;
  const onSelectRef = useRef(onSelect);
  const didInitRef = useRef(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  const padded = [
    ...Array(PADDING_ITEMS).fill(""),
    ...values,
    ...Array(PADDING_ITEMS).fill(""),
  ];

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / itemHeight);
    const realIdx = idx;
    if (realIdx >= 0 && realIdx < values.length) {
      onSelectRef.current(realIdx);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      flatRef.current?.scrollToOffset({
        offset: selectedIndex * itemHeight,
        animated: false,
      });
      didInitRef.current = true;
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={[styles.container, { width, height: containerHeight }]}>
      <View
        style={[
          styles.selector,
          {
            top: itemHeight * PADDING_ITEMS,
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
          const realIdx = index - PADDING_ITEMS;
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
