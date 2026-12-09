import React, { useContext, useEffect, useRef, useState } from "react";
import { Animated, View, Platform } from "react-native";
import {
  BottomTabBar,
  BottomTabBarProps,
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";

import { ThemeContext } from "../context/ThemeContext";
import { AuthContext } from "../context/AuthContext";
import { emitTabBarAction, subscribeTabBarAction } from "../utils/tabBarEvents";

import BDMSScreen from "../screens/donor/BDMSScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";

const Tab = createBottomTabNavigator();
const IDLE_HIDE_MS = 1200;

function InventoryHubScreen({ navigation }: any) {
  const { role } = useContext(AuthContext);
  const initialTab = role === "donor" ? "Appointments" : "Blood Inventory";
  return (
    <BDMSScreen
      navigation={navigation}
      route={{ params: { initialTab } }}
    />
  );
}

function RequestsHubScreen({ navigation }: any) {
  return (
    <BDMSScreen
      navigation={navigation}
      route={{ params: { initialTab: "Blood Requests" } }}
    />
  );
}

function NotificationsHubScreen({ navigation }: any) {
  return (
    <BDMSScreen
      navigation={navigation}
      route={{ params: { initialTab: "Notifications" } }}
    />
  );
}

function AutoHidingTabBar(props: BottomTabBarProps) {
  const [visible, setVisible] = useState(true);
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const animateBar = (show: boolean) => {
    setVisible(show);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: show ? 0 : 110,
        duration: show ? 180 : 140,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: show ? 1 : 0,
        duration: show ? 160 : 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const resetIdleTimer = () => {
    if (idleTimer.current) {
      clearTimeout(idleTimer.current);
    }
    idleTimer.current = setTimeout(() => {
      animateBar(false);
    }, IDLE_HIDE_MS);
  };

  useEffect(() => {
    resetIdleTimer();

    const unsubscribe = subscribeTabBarAction((action) => {
      if (action === "hide") {
        if (idleTimer.current) clearTimeout(idleTimer.current);
        animateBar(false);
      } else {
        animateBar(true);
        resetIdleTimer();
      }
    });

    return () => {
      unsubscribe();
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, []);

  return (
    <Animated.View
      pointerEvents={visible ? "box-none" : "none"}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        opacity,
        transform: [{ translateY }],
      }}
    >
      <BottomTabBar {...props} />
    </Animated.View>
  );
}

export default function BottomTabs() {
  const { theme } = useContext(ThemeContext);
  const { role } = useContext(AuthContext);

  const secondTabLabel = role === "donor" ? "Donate" : "Inventory";

  return (
    <View
      style={{ flex: 1 }}
      onStartShouldSetResponderCapture={() => {
        emitTabBarAction("activity");
        return false;
      }}
    >
      <Tab.Navigator
        tabBar={(props) => <AutoHidingTabBar {...props} />}
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarShowLabel: true,
          tabBarStyle: {
            position: "absolute",
            bottom: 20,
            left: Platform.OS === "web" ? undefined : "5%",
            right: Platform.OS === "web" ? undefined : "5%",
            alignSelf: "center",
            width: Platform.OS === "web" ? "90%" : undefined,
            maxWidth: 600,
            height: 70,
            borderRadius: 35,
            backgroundColor: theme.card,
            borderTopWidth: 0,
            elevation: 10,
            shadowColor: "#000",
            shadowOpacity: 0.15,
            shadowRadius: 10,
            shadowOffset: {
              width: 0,
              height: 4,
            },
            paddingTop: 8,
            paddingBottom: 8,
            paddingHorizontal: 10,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.05)",
          },
          tabBarItemStyle: {
            flex: 1,
            marginHorizontal: 1,
            borderRadius: 18,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600",
            marginTop: 1,
          },
          tabBarActiveTintColor: "#DC2626",
          tabBarInactiveTintColor: theme.subText,
          tabBarIcon: ({ focused }) => {
            let iconName = "grid";

            if (route.name === secondTabLabel) {
              iconName = role === "donor" ? "calendar" : "box";
            } else if (route.name === "Requests") {
              iconName = "heart";
            } else if (route.name === "Alerts") {
              iconName = "bell";
            } else if (route.name === "Settings") {
              iconName = "settings";
            }

            return (
              <View
                style={{
                  width: focused ? 54 : 40,
                  height: 32,
                  borderRadius: 16,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: focused ? `${theme.primary}33` : "transparent",
                }}
              >
                <Feather
                  name={iconName as any}
                  size={20}
                  color={focused ? "#DC2626" : theme.subText}
                />
              </View>
            );
          },
        })}
      >
        <Tab.Screen name="Dashboard" component={BDMSScreen} />
        <Tab.Screen name={secondTabLabel} component={InventoryHubScreen} />
        <Tab.Screen name="Requests" component={RequestsHubScreen} />
        <Tab.Screen name="Alerts" component={NotificationsHubScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </View>
  );
}
