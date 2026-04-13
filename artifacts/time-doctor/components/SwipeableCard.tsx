import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
import {
  Animated,
  Platform,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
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
const THRESHOLD = 60;

export function SwipeableCard({ children, rightAction, leftActions, style }: Props) {
  const colors = useColors();
  const translateX = useRef(new Animated.Value(0)).current;
  const swipeRef = useRef<"none" | "left" | "right">("none");

  const rightPanelWidth = rightAction ? ACTION_WIDTH : 0;
  const leftPanelWidth = leftActions ? leftActions.length * ACTION_WIDTH : 0;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        translateX.extractOffset();
      },
      onPanResponderMove: (_, g) => {
        if (g.dx < 0 && rightPanelWidth > 0) {
          swipeRef.current = "left";
          translateX.setValue(Math.max(g.dx, -rightPanelWidth - 20));
        } else if (g.dx > 0 && leftPanelWidth > 0) {
          swipeRef.current = "right";
          translateX.setValue(Math.min(g.dx, leftPanelWidth + 20));
        }
      },
      onPanResponderRelease: (_, g) => {
        translateX.flattenOffset();
        const dx = g.dx;
        const vx = g.vx;

        if (swipeRef.current === "left" && rightPanelWidth > 0) {
          if (dx < -THRESHOLD || vx < -0.5) {
            Animated.spring(translateX, {
              toValue: -rightPanelWidth,
              useNativeDriver: true,
              tension: 80,
              friction: 12,
            }).start();
          } else {
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
              tension: 80,
              friction: 12,
            }).start();
            swipeRef.current = "none";
          }
        } else if (swipeRef.current === "right" && leftPanelWidth > 0) {
          if (dx > THRESHOLD || vx > 0.5) {
            Animated.spring(translateX, {
              toValue: leftPanelWidth,
              useNativeDriver: true,
              tension: 80,
              friction: 12,
            }).start();
          } else {
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
              tension: 80,
              friction: 12,
            }).start();
            swipeRef.current = "none";
          }
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
          swipeRef.current = "none";
        }
      },
    })
  ).current;

  const resetPosition = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
    swipeRef.current = "none";
  };

  return (
    <View style={[styles.outer, style]}>
      {leftActions && (
        <View style={[styles.leftPanel, { width: leftPanelWidth }]}>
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
      {rightAction && (
        <View style={[styles.rightPanel, { width: rightPanelWidth }]}>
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
      <Animated.View
        style={[styles.card, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <View
          style={[
            styles.cardInner,
            { backgroundColor: colors.glassBackground, borderColor: colors.glassBorder },
          ]}
        >
          {children}
        </View>
      </Animated.View>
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
  leftPanel: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    flexDirection: "row",
    zIndex: 1,
    borderRadius: 18,
    overflow: "hidden",
  },
  rightPanel: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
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
