import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { getBackground } from "@/constants/backgrounds";
import { BackgroundImage } from "@/components/BackgroundImage";
import { CountdownScreen } from "@/components/CountdownScreen";
import { StopwatchScreen } from "@/components/StopwatchScreen";
import { AlarmScreen } from "@/components/AlarmScreen";

const TABS = [
  { key: "countdown", label: "Countdown", icon: "timer-outline" as const },
  { key: "alarm", label: "Alarm", icon: "alarm-outline" as const },
  { key: "stopwatch", label: "Stopwatch", icon: "stopwatch-outline" as const },
];

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type SwipePageProps = {
  children: React.ReactNode;
  activeTab: number;
  total: number;
  goToTab: (i: number) => void;
};

function SwipePage({ children, activeTab, total, goToTab }: SwipePageProps) {
  const pan = Gesture.Pan()
    .activeOffsetX([-22, 22])
    .failOffsetY([-12, 12])
    .onEnd((e) => {
      "worklet";
      if (e.translationX < -40 || e.velocityX < -400) {
        runOnJS(goToTab)(Math.min(activeTab + 1, total - 1));
      } else if (e.translationX > 40 || e.velocityX > 400) {
        runOnJS(goToTab)(Math.max(activeTab - 1, 0));
      }
    });
  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1 }}>{children}</View>
    </GestureDetector>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const indicatorX = useRef(new Animated.Value(0)).current;
  const { activeAlarmId, alarms, dismissAlarm, doneCountdownId, dismissCountdownAlarm, settings } = useApp();

  const firingAlarm = alarms.find((a) => a.id === activeAlarmId) ?? null;
  const isCountdownDone = doneCountdownId !== null;
  const showModal = firingAlarm !== null || isCountdownDone;
  const modalCardBg = colorScheme === "dark"
    ? "rgba(15,17,30,0.70)"
    : "rgba(240,242,247,0.70)";
  const bg = getBackground(settings.backgroundImage);
  const hasBackground = bg.source !== null;

  const tabWidth = (SCREEN_WIDTH - 48) / TABS.length;

  const goToTab = (index: number, animated = true) => {
    setActiveTab(index);
    scrollRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated });
    Animated.spring(indicatorX, {
      toValue: index * tabWidth,
      useNativeDriver: true,
      tension: 100,
      friction: 15,
    }).start();
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (page !== activeTab) {
      setActiveTab(page);
      Animated.spring(indicatorX, {
        toValue: page * tabWidth,
        useNativeDriver: true,
        tension: 100,
        friction: 15,
      }).start();
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const headerBg = hasBackground
    ? `rgba(0,0,0,${Math.max(0, settings.backgroundShade - 0.1)})`
    : colors.headerBackground;

  const content = (
    <View style={styles.inner}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: headerBg }]}>
        <Text style={[styles.appTitle, { color: hasBackground ? "#fff" : colors.foreground }]}>
          Time Doctor
        </Text>
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/settings");
          }}
          style={styles.settingsBtn}
          testID="settings-btn"
        >
          <Ionicons
            name="settings-outline"
            size={22}
            color={hasBackground ? "#fff" : colors.foreground}
          />
        </TouchableOpacity>
      </View>

      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: headerBg,
            borderBottomColor: hasBackground
              ? "rgba(255,255,255,0.12)"
              : colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.tabInner,
            {
              backgroundColor: hasBackground
                ? "rgba(255,255,255,0.10)"
                : colors.muted,
              borderRadius: 14,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                width: tabWidth - 8,
                backgroundColor: hasBackground
                  ? "rgba(255,255,255,0.18)"
                  : colors.card,
                borderColor: hasBackground
                  ? "rgba(255,255,255,0.25)"
                  : colors.glassBorder,
                transform: [{ translateX: Animated.add(indicatorX, new Animated.Value(4)) }],
              },
            ]}
          />
          {TABS.map((tab, i) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, { width: tabWidth }]}
              onPress={() => {
                Haptics.selectionAsync();
                goToTab(i);
              }}
              testID={`tab-${tab.key}`}
            >
              <Ionicons
                name={tab.icon}
                size={16}
                color={
                  activeTab === i
                    ? hasBackground
                      ? "#60A5FA"
                      : colors.primary
                    : hasBackground
                    ? "rgba(255,255,255,0.5)"
                    : colors.mutedForeground
                }
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color:
                      activeTab === i
                        ? hasBackground
                          ? "#60A5FA"
                          : colors.primary
                        : hasBackground
                        ? "rgba(255,255,255,0.5)"
                        : colors.mutedForeground,
                    fontFamily:
                      activeTab === i ? "Inter_700Bold" : "Inter_400Regular",
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        scrollEventThrottle={16}
        style={styles.pager}
        contentContainerStyle={{ width: SCREEN_WIDTH * TABS.length }}
        bounces={false}
      >
        <SwipePage activeTab={activeTab} total={TABS.length} goToTab={goToTab}>
          <View style={styles.page}>
            <CountdownScreen />
          </View>
        </SwipePage>
        <SwipePage activeTab={activeTab} total={TABS.length} goToTab={goToTab}>
          <View style={styles.page}>
            <AlarmScreen />
          </View>
        </SwipePage>
        <SwipePage activeTab={activeTab} total={TABS.length} goToTab={goToTab}>
          <View style={styles.page}>
            <StopwatchScreen />
          </View>
        </SwipePage>
      </ScrollView>

      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        testID="alarm-modal"
      >
        <View style={styles.alarmOverlay}>
          <View
            style={[
              styles.alarmModalCard,
              { backgroundColor: modalCardBg, borderColor: colors.glassBorder },
            ]}
          >
            <View
              style={[
                styles.alarmIconCircle,
                { backgroundColor: colors.primary + "33" },
              ]}
            >
              <Ionicons
                name={isCountdownDone ? "timer-outline" : "alarm"}
                size={48}
                color={colors.primary}
              />
            </View>
            <Text style={[styles.alarmModalTitle, { color: colors.foreground }]}>
              {isCountdownDone ? "Time's Up!" : "Alarm"}
            </Text>
            {firingAlarm && !isCountdownDone && (
              <Text style={[styles.alarmModalTime, { color: colors.foreground }]}>
                {String(firingAlarm.hour).padStart(2, "0")}:
                {String(firingAlarm.minute).padStart(2, "0")}{" "}
                {firingAlarm.ampm}
              </Text>
            )}
            <TouchableOpacity
              style={[styles.dismissBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                if (isCountdownDone) {
                  dismissCountdownAlarm();
                } else {
                  dismissAlarm();
                }
              }}
              testID="dismiss-alarm"
            >
              <Text style={styles.dismissBtnText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );

  if (hasBackground && bg.source) {
    return (
      <View style={styles.root}>
        <BackgroundImage
          source={bg.source}
          shade={settings.backgroundShade}
          scale={settings.backgroundScale}
          offsetX={settings.backgroundOffsetX}
          offsetY={settings.backgroundOffsetY}
          imgWidth={bg.width}
          imgHeight={bg.height}
        />
        {content}
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  inner: {
    flex: 1,
    zIndex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  appTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.8,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
  },
  tabBar: {
    paddingHorizontal: 24,
    paddingBottom: 12,
    paddingTop: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabInner: {
    flexDirection: "row",
    padding: 4,
    position: "relative",
  },
  tabIndicator: {
    position: "absolute",
    top: 4,
    bottom: 4,
    borderRadius: 10,
    borderWidth: 1,
    zIndex: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 10,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 13,
    letterSpacing: 0.1,
  },
  pager: {
    flex: 1,
  },
  page: {
    width: SCREEN_WIDTH,
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: Platform.OS === "web" ? 34 : 0,
  },
  alarmOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  alarmModalCard: {
    width: "100%",
    borderRadius: 24,
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 10,
  },
  alarmIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  alarmModalTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  alarmModalTime: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    fontVariant: ["tabular-nums"],
    letterSpacing: -2,
    marginVertical: 4,
  },
  dismissBtn: {
    marginTop: 16,
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 16,
  },
  dismissBtnText: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
});
