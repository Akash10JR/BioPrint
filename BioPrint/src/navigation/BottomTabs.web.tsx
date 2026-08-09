import React, { useContext, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { ThemeContext } from "../context/ThemeContext";

import HomeScreen from "../screens/home/HomeScreen";
import ScannerScreen from "../screens/scanner/ScannerScreen";
import HistoryScreen from "../screens/history/HistoryScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";

const Tab = createBottomTabNavigator();

function WebSidebar({ state, descriptors, navigation, theme, isCollapsed, setIsCollapsed }: any) {
  return (
    <View style={{
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: isCollapsed ? 88 : 280,
      backgroundColor: theme.card,
      paddingTop: 50,
      paddingHorizontal: isCollapsed ? 12 : 20,
      borderRightWidth: 1,
      borderRightColor: theme.background === "#0F172A" ? "#1E293B" : "#E5E7EB"
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: isCollapsed ? 'center' : 'space-between', marginBottom: 60, paddingHorizontal: isCollapsed ? 0 : 10 }}>
        {!isCollapsed && (
          <Text style={{ 
            fontSize: 28, 
            fontWeight: '900', 
            color: theme.text, 
            letterSpacing: -1
          }}>
            BioPrint
          </Text>
        )}
        <TouchableOpacity onPress={() => setIsCollapsed(!isCollapsed)}>
          <Feather name={isCollapsed ? "chevron-right" : "chevron-left"} size={28} color={theme.text} />
        </TouchableOpacity>
      </View>
      
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const label = route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        let iconName = "grid";
        if (route.name === "Scanner") iconName = "aperture";
        if (route.name === "History") iconName = "database";
        if (route.name === "Settings") iconName = "settings";

        return (
          <TouchableOpacity
            key={index}
            onPress={onPress}
            activeOpacity={0.8}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              paddingVertical: 18,
              paddingHorizontal: isCollapsed ? 0 : 20,
              backgroundColor: isFocused ? theme.primary : 'transparent',
              borderRadius: 20,
              marginBottom: 12
            }}
          >
            <View style={{ width: 26, alignItems: 'center', marginRight: isCollapsed ? 0 : 18 }}>
              <Feather name={iconName as any} size={22} color={isFocused ? '#FFFFFF' : theme.text} />
            </View>
            {!isCollapsed && (
              <Text style={{ 
                color: isFocused ? '#FFFFFF' : theme.text, 
                fontSize: 18, 
                fontWeight: isFocused ? 'bold' : '600' 
              }}>
                {label}
              </Text>
            )}
          </TouchableOpacity>
        );
      })}
      
      <View style={{ flex: 1 }} />

      <TouchableOpacity
        onPress={() => navigation.navigate("Profile")}
        activeOpacity={0.8}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'flex-start',
          paddingVertical: 18,
          paddingHorizontal: isCollapsed ? 0 : 20,
          backgroundColor: 'transparent',
          borderRadius: 20,
          marginBottom: 10
        }}
      >
        <View style={{ width: 26, alignItems: 'center', marginRight: isCollapsed ? 0 : 18 }}>
          <Feather name="user" size={22} color={theme.text} />
        </View>
        {!isCollapsed && (
          <Text style={{ 
            color: theme.text, 
            fontSize: 18, 
            fontWeight: '600' 
          }}>
            Profile
          </Text>
        )}
      </TouchableOpacity>

      {!isCollapsed && (
        <View style={{ paddingHorizontal: 20, paddingBottom: 20 }}>
            <Text style={{ color: theme.subText, fontSize: 14 }}>© 2026 BioPrint</Text>
        </View>
      )}
    </View>
  );
}

export default function BottomTabsWeb() {
  const { theme } = useContext(ThemeContext);
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Tab.Navigator
        tabBar={(props) => <WebSidebar {...props} theme={theme} isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tab.Screen name="Home">
          {(props: any) => (
            <View style={{ flex: 1, paddingLeft: isCollapsed ? 88 : 280 }}>
              <HomeScreen {...props} />
            </View>
          )}
        </Tab.Screen>
        <Tab.Screen name="Scanner">
          {(props: any) => (
            <View style={{ flex: 1, paddingLeft: isCollapsed ? 88 : 280 }}>
              <ScannerScreen {...props} />
            </View>
          )}
        </Tab.Screen>
        <Tab.Screen name="History">
          {(props: any) => (
            <View style={{ flex: 1, paddingLeft: isCollapsed ? 88 : 280 }}>
              <HistoryScreen {...props} />
            </View>
          )}
        </Tab.Screen>
        <Tab.Screen name="Settings">
          {(props: any) => (
            <View style={{ flex: 1, paddingLeft: isCollapsed ? 88 : 280 }}>
              <SettingsScreen {...props} />
            </View>
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </View>
  );
}
