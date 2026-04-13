import * as Haptics from "expo-haptics";
import React, { useCallback, useState } from "react";
import {
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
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
   * Delete action — revealed on the RIGHT by LEFT-swipe (card slides left).
   */
  rightAction?: ActionButton;
  /**
   * Add-time/multi actions — revealed on the LEFT by RIGHT-swipe (card slides right).
   */
  leftActions?: ActionButton[];
  style?: ViewStyle;
};

const BTN_WIDTH = 64;
const BTN_GAP = 8;
const ACTION_WIDTH = BTN_WIDTH + BTN_GAP;
const THRESHOLD = 48;
const SPRING = { damping: 20, stiffness: 220 };

export function SwipeableCard({ children, rightAction, leftActions, style }: Props) {
  const colors = useColors();
  const [cardWidth, setCardWidth] = useState(0);

  const deleteRevealWidth = rightAction ? ACTION_WIDTH : 0;
  // Left actions stack vertically, so they only need one button-width of reveal space
  const addActionsRevealWidth = leftActions && leftActions.length > 0 ? ACTION_WIDTH : 0;

  // Row layout: [leftActions | card | rightAction]
  // At rest: row is offset so only the card is visible
  const restX = -addActionsRevealWidth;
  const leftRevealX = 0;
  const rightRevealX = -(addActionsRevealWidth + deleteRevealWidth);

  const position = useSharedValue(restX);
  const startPosition = useSharedValue(restX);

  const snapToRest = useCallback(() => {
    position.value = withSpring(-addActionsRevealWidth, SPRING);
  }, [position, addActionsRevealWidth]);

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-15, 15])
    .onStart(() => {
      "worklet";
      startPosition.value = position.value;
    })
    .onUpdate((e) => {
      "worklet";
      const raw = startPosition.value + e.translationX;
      position.value = Math.max(rightRevealX - 16, Math.min(leftRevealX + 16, raw));
    })
    .onEnd((e) => {
      "worklet";
      const dx = e.translationX;
      const vx = e.velocityX;
      if ((dx > THRESHOLD || vx > 400) && addActionsRevealWidth > 0) {
        position.value = withSpring(leftRevealX, SPRING);
      } else if ((dx < -THRESHOLD || vx < -400) && deleteRevealWidth > 0) {
        position.value = withSpring(rightRevealX, SPRING);
      } else {
        position.value = withSpring(restX, SPRING);
      }
    });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value }],
  }));

  const onOuterLayout = (e: LayoutChangeEvent) => {
    setCardWidth(e.nativeEvent.layout.width);
  };

  const rowWidth =
    cardWidth > 0
      ? cardWidth + addActionsRevealWidth + deleteRevealWidth
      : undefined;

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.outer, style]}
        onLayout={onOuterLayout}
      >
        <Animated.View
          style={[
            styles.row,
            rowStyle,
            rowWidth ? { width: rowWidth } : undefined,
          ]}
        >
          {leftActions && leftActions.length > 0 && (
            <View style={[styles.leftPanel, { width: addActionsRevealWidth }]}>
              {leftActions.map((action, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.leftActionBtn,
                    { backgroundColor: action.color },
                    i < leftActions.length - 1 && styles.leftActionBtnGap,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    action.onPress();
                    snapToRest();
                  }}
                >
                  {action.icon}
                  <Text style={styles.actionText}>{action.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View
            style={[
              styles.card,
              cardWidth > 0 ? { width: cardWidth } : { flex: 1 },
            ]}
          >
            <View
              style={[
                styles.cardInner,
                {
                  backgroundColor: colors.glassBackground,
                  borderColor: colors.glassBorder,
                },
              ]}
            >
              {children}
            </View>
          </View>

          {rightAction && (
            <View style={[styles.rightPanel, { width: deleteRevealWidth }]}>
              <TouchableOpacity
                style={[styles.rightActionBtn, { backgroundColor: rightAction.color }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  rightAction.onPress();
                  snapToRest();
                }}
              >
                {rightAction.icon}
                <Text style={styles.actionText}>{rightAction.label}</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: "hidden",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  leftPanel: {
    flexDirection: "column",
    alignSelf: "stretch",
    paddingRight: BTN_GAP,
  },
  leftActionBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 14,
  },
  leftActionBtnGap: {
    marginBottom: 2,
  },
  rightPanel: {
    alignSelf: "stretch",
    paddingLeft: BTN_GAP,
  },
  rightActionBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 14,
  },
  actionText: {
    color: "#ffffff",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  card: {
    minHeight: 1,
  },
  cardInner: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    padding: 16,
    flex: 1,
  },
});
