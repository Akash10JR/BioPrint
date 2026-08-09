import React, {
  useContext,
} from "react";

import {
  View,
  Text,
  Platform,
} from "react-native";

import {
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";

import { ThemeContext } from "../context/ThemeContext";

import HomeScreen from "../screens/home/HomeScreen";
import ScannerScreen from "../screens/scanner/ScannerScreen";
import HistoryScreen from "../screens/history/HistoryScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";

const Tab =
  createBottomTabNavigator();

export default function BottomTabs() {
  const { theme } =
    useContext(ThemeContext);

  return (
    <Tab.Navigator
      screenOptions={({
        route,
      }) => ({
        headerShown: false,

        tabBarShowLabel: true,

        tabBarStyle: {
          position: "absolute",
          bottom: 20,
          left: Platform.OS === 'web' ? undefined : '5%',
          right: Platform.OS === 'web' ? undefined : '5%',
          alignSelf: "center",
          width: Platform.OS === 'web' ? "90%" : undefined,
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
          borderColor: "rgba(255,255,255,0.05)"
        },

        tabBarItemStyle: {
          flex: 1,

          marginHorizontal: 1,

          borderRadius: 18,
        },

        tabBarLabelStyle: {
          fontSize: 10,

          fontWeight:
            "800",

          marginTop: 1,
        },

        tabBarActiveTintColor:
          theme.primary,

        tabBarInactiveTintColor:
          theme.text,

        tabBarIcon: ({
          focused,
        }) => {
          let iconName = "grid";

          if (route.name === "Scanner") {
            iconName = "aperture";
          }

          if (route.name === "History") {
            iconName = "database";
          }

          if (route.name === "Settings") {
            iconName = "settings";
          }

          if (route.name === "Profile") {
            iconName = "user";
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
                color={focused ? theme.primary : theme.subText}
              />
            </View>
          );
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={
          HomeScreen
        }
      />

      <Tab.Screen
        name="Scanner"
        component={ScannerScreen}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
      />
    </Tab.Navigator>
  );
}