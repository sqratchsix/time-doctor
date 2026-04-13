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
  rightAction?: ActionButton;
  leftActions?: ActionButton[];
  style?: ViewStyle;
};

const ACTION_WIDTH = 70;
const THRESHOLD = 50;

export function SwipeableCard({ children, rightAction, leftActions, style }: Props) {
  const colors = useColors();
  const translateX = useSharedValue(0);

  const rightPanelWidth = leftActions ? leftActions.length * ACTION_WIDTH : 0;
  const leftPanelWidth = rightAction ? ACTION_WIDTH : 0;

  const resetPosition = useCallback(() => {
    translateX.value = withSpring(0, { damping: 18, stiffness: 200 });
  }, [translateX]);

  const triggerHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      "worklet";
      if (e.translationX < 0 && leftPanelWidth > 0) {
        translateX.value = Math.max(e.translationX, -(leftPanelWidth + 20));
      } else if (e.translationX > 0 && rightPanelWidth > 0) {
        translateX.value = Math.min(e.translationX, rightPanelWidth + 20);
      }
    })
    .onEnd((e) => {
      "worklet";
      const dx = e.translationX;
      const vx = e.velocityX;

      if (dx < 0 && leftPanelWidth > 0) {
        if (dx < -THRESHOLD || vx < -300) {
          translateX.value = withSpring(-leftPanelWidth, { damping: 18, stiffness: 200 });
        } else {
          translateX.value = withSpring(0, { damping: 18, stiffness: 200 });
        }
      } else if (dx > 0 && rightPanelWidth > 0) {
        if (dx > THRESHOLD || vx > 300) {
          translateX.value = withSpring(rightPanelWidth, { damping: 18, stiffness: 200 });
        } else {
          translateX.value = withSpring(0, { damping: 18, stiffness: 200 });
        }
      } else {
        translateX.value = withSpring(0, { damping: 18, stiffness: 200 });
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleLeftAction = useCallback(
    (action: ActionButton) => {
      triggerHaptic();
      action.onPress();
      resetPosition();
    },
    [triggerHaptic, resetPosition]
  );

  const handleRightAction = useCallback(
    (action: ActionButton) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      action.onPress();
      resetPosition();
    },
    [resetPosition]
  );

  return (
    <View style={[styles.outer, style]}>
      {rightAction && (
        <View style={[styles.leftReveal, { width: leftPanelWidth }]}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: rightAction.color }]}
            onPress={() => handleRightAction(rightAction)}
          >
            {rightAction.icon}
            <Text style={styles.actionText}>{rightAction.label}</Text>
          </TouchableOpacity>
        </View>
      )}
      {leftActions && (
        <View style={[styles.rightReveal, { width: rightPanelWidth }]}>
          {leftActions.map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.actionBtn, { backgroundColor: action.color, width: ACTION_WIDTH }]}
              onPress={() => handleLeftAction(action)}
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
  leftReveal: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 1,
    borderRadius: 18,
    overflow: "hidden",
  },
  rightReveal: {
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
