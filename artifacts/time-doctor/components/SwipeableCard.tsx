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
  const addActionsRevealWidth = leftActions ? leftActions.length * ACTION_WIDTH : 0;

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
              <View
                key={i}
                style={[
                  styles.btnWrap,
                  { paddingRight: i === leftActions.length - 1 ? BTN_GAP : BTN_GAP / 2 },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    { backgroundColor: action.color, width: BTN_WIDTH },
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
              </View>
            ))}
          </View>
        )}

        <GestureDetector gesture={pan}>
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
        </GestureDetector>

        {rightAction && (
          <View style={[styles.rightPanel, { width: deleteRevealWidth }]}>
            <View style={[styles.btnWrap, { paddingLeft: BTN_GAP }]}>
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  { backgroundColor: rightAction.color, width: BTN_WIDTH },
                ]}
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
          </View>
        )}
      </Animated.View>
    </View>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  rightPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  btnWrap: {
    alignSelf: "stretch",
    justifyContent: "center",
  },
  actionBtn: {
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 16,
    paddingHorizontal: 6,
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
