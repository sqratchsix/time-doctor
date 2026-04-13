import * as Haptics from "expo-haptics";
import React, { useCallback } from "react";
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

type ActionButton = {
  label: string;
  color: string;
  onPress: () => void;
  icon?: React.ReactNode;
};

type Props = {
  children: React.ReactNode;
  /**
   * Delete/single action revealed by RIGHT-SWIPE (card moves right, left panel appears).
   */
  rightAction?: ActionButton;
  /**
   * Add-time/multi actions revealed by LEFT-SWIPE (card moves left, right panel appears).
   */
  leftActions?: ActionButton[];
  style?: ViewStyle;
};

const ACTION_WIDTH = 70;
const THRESHOLD = 50;
const SPRING = { damping: 18, stiffness: 200 };

export function SwipeableCard({ children, rightAction, leftActions, style }: Props) {
  const colors = useColors();
  const translateX = useSharedValue(0);

  const deleteRevealWidth = rightAction ? ACTION_WIDTH : 0;
  const addTimeRevealWidth = leftActions ? leftActions.length * ACTION_WIDTH : 0;

  const resetPosition = useCallback(() => {
    translateX.value = withSpring(0, SPRING);
  }, [translateX]);

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      "worklet";
      const dx = e.translationX;
      if (dx > 0 && deleteRevealWidth > 0) {
        translateX.value = Math.min(dx, deleteRevealWidth + 20);
      } else if (dx < 0 && addTimeRevealWidth > 0) {
        translateX.value = Math.max(dx, -(addTimeRevealWidth + 20));
      }
    })
    .onEnd((e) => {
      "worklet";
      const dx = e.translationX;
      const vx = e.velocityX;

      if (dx > 0 && deleteRevealWidth > 0) {
        if (dx > THRESHOLD || vx > 300) {
          translateX.value = withSpring(deleteRevealWidth, SPRING);
        } else {
          translateX.value = withSpring(0, SPRING);
        }
      } else if (dx < 0 && addTimeRevealWidth > 0) {
        if (dx < -THRESHOLD || vx < -300) {
          translateX.value = withSpring(-addTimeRevealWidth, SPRING);
        } else {
          translateX.value = withSpring(0, SPRING);
        }
      } else {
        translateX.value = withSpring(0, SPRING);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={[styles.outer, style]}>
      {rightAction && (
        <View style={[styles.deletePanel, { width: deleteRevealWidth }]}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: rightAction.color }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              rightAction.onPress();
              resetPosition();
            }}
          >
            {rightAction.icon}
            <Text style={styles.actionText}>{rightAction.label}</Text>
          </TouchableOpacity>
        </View>
      )}
      {leftActions && (
        <View style={[styles.addTimePanel, { width: addTimeRevealWidth }]}>
          {leftActions.map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.actionBtn, { backgroundColor: action.color, width: ACTION_WIDTH }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                action.onPress();
                resetPosition();
              }}
            >
              {action.icon}
              <Text style={styles.actionText}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.card, cardStyle]}>
          <View
            style={[
              styles.cardInner,
              { backgroundColor: colors.glassBackground, borderColor: colors.glassBorder },
            ]}
          >
            {children}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "relative",
    marginBottom: 12,
  },
  card: {
    zIndex: 2,
  },
  cardInner: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    padding: 16,
  },
  deletePanel: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 1,
    borderRadius: 18,
    overflow: "hidden",
  },
  addTimePanel: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: "row",
    zIndex: 1,
    borderRadius: 18,
    overflow: "hidden",
  },
  actionBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 8,
  },
  actionText: {
    color: "#ffffff",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});
