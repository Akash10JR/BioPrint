import React, { useContext, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";
import { requestNotificationPermissions, sendTestNotification } from "../../services/notificationService";

export default function SettingsScreenWeb({ navigation }: any) {
  const { theme, darkMode, setDarkMode } = useContext(ThemeContext);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const handleToggleNotifications = async (value: boolean) => {
    setNotificationsEnabled(value);
    if (value) {
      const granted = await requestNotificationPermissions();
      if (granted) {
        sendTestNotification();
      }
    }
  };

  const isDark = darkMode;
  const textColor = theme.text;
  const subTextColor = theme.subText;
  const cardColor = theme.card;

  const renderSettingItem = (
    icon: any,
    title: string,
    subtitle: string,
    onPress?: () => void,
    rightElement?: React.ReactNode,
    iconColor?: string,
    iconBgColor?: string
  ) => {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.75}
        disabled={!onPress}
        style={{
          backgroundColor: cardColor,
          borderRadius: 22,
          padding: 24,
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
          elevation: 2,
        }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            backgroundColor: iconBgColor || (isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)"),
            justifyContent: "center",
            alignItems: "center",
            marginRight: 20,
          }}
        >
          <Feather name={icon} size={26} color={iconColor || theme.primary} />
        </View>

        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={{ color: textColor, fontSize: 18, fontWeight: "800" }}>{title}</Text>
          <Text style={{ color: subTextColor, fontSize: 14, marginTop: 6, lineHeight: 22 }}>
            {subtitle}
          </Text>
        </View>

        {rightElement ? (
          <View style={{ marginLeft: 15 }}>{rightElement}</View>
        ) : (
          <Feather name="chevron-right" size={24} color={subTextColor} style={{ opacity: 0.6 }} />
        )}
      </TouchableOpacity>
    );
  }

  const renderSectionHeader = (title: string) => (
    <Text
      style={{
        color: textColor,
        fontSize: 22,
        fontWeight: "900",
        marginTop: 10,
        marginBottom: 20,
      }}
    >
      {title}
    </Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={{ padding: 40, alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
      <View style={{ width: '100%', maxWidth: 1200 }}>
        
        {/* Header */}
        <View style={{ marginBottom: 40 }}>
          <Text style={{ fontSize: 42, fontWeight: "900", color: textColor }}>
            Control Panel
          </Text>
          <Text style={{ color: subTextColor, marginTop: 12, fontSize: 18 }}>
            Customize your system experience and preferences.
          </Text>
        </View>

        {/* Dual Column Layout */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          
          {/* LEFT COLUMN: System Preferences */}
          <View style={{ width: '48%', minWidth: 400, marginBottom: 40 }}>
            {renderSectionHeader("System Preferences")}

            {renderSettingItem(
              darkMode ? "moon" : "sun",
              "Appearance",
              "Toggle between light and dark system themes globally",
              undefined,
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: "#E5E7EB", true: theme.primary }}
                thumbColor={"#FFFFFF"}
              />,
              darkMode ? "#818cf8" : "#fbbf24",
              darkMode ? "rgba(129, 140, 248, 0.15)" : "rgba(251, 191, 36, 0.15)"
            )}

            {renderSettingItem(
              "bell",
              "Push Notifications",
              "Receive alerts when AI scan predictions complete",
              undefined,
              <Switch
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: "#E5E7EB", true: theme.primary }}
                thumbColor={"#FFFFFF"}
              />,
              "#f59e0b",
              "rgba(245, 158, 11, 0.15)"
            )}

            {renderSettingItem(
              "cloud",
              "Cloud Database Sync",
              "Your scan history and predictions are securely synced across all your devices in real-time.",
              undefined,
              <View style={{ backgroundColor: isDark ? 'rgba(0, 229, 255, 0.2)' : 'rgba(0, 229, 255, 0.1)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 }}>
                 <Text style={{ color: theme.primary, fontWeight: 'bold' }}>Active</Text>
              </View>,
              theme.primary,
              isDark ? "rgba(0, 229, 255, 0.15)" : "rgba(0, 229, 255, 0.1)"
            )}

            {renderSectionHeader("Legal & Information")}

            {renderSettingItem(
              "shield",
              "Privacy & Security",
              "Manage data privacy and review how we secure your biometric information",
              () => navigation.navigate("Privacy"),
              undefined,
              "#60a5fa",
              "rgba(96, 165, 250, 0.15)"
            )}

            {renderSettingItem(
              "info",
              "About BioPrint Core",
              "View system version and AI model architecture details",
              () => navigation.navigate("About"),
              undefined,
              "#a78bfa",
              "rgba(167, 139, 250, 0.15)"
            )}
          </View>

          {/* RIGHT COLUMN: Support & Legal */}
          <View style={{ width: '48%', minWidth: 400 }}>
            
            {renderSectionHeader("Support")}

            {renderSettingItem(
              "book-open",
              "Knowledge Base",
              "Learn how to optimize fingerprint scans for the best AI accuracy",
              () => navigation.navigate("HowToUse"),
              undefined,
              "#34d399",
              "rgba(52, 211, 153, 0.15)"
            )}

            {renderSettingItem(
              "help-circle",
              "Frequently Asked Questions",
              "Common answers about the convolutional neural network predictions",
              () => navigation.navigate("FAQ"),
              undefined,
              "#f472b6",
              "rgba(244, 114, 182, 0.15)"
            )}

            {renderSectionHeader("Notifications")}

            {renderSettingItem(
              "bell",
              "Push Notifications",
              "Receive alerts for successful AI blood group predictions",
              undefined,
              <Switch
                value={true}
                onValueChange={() => {}}
                trackColor={{ false: "#E5E7EB", true: theme.primary }}
                thumbColor={"#FFFFFF"}
              />,
              "#f59e0b",
              "rgba(245, 158, 11, 0.15)"
            )}

            {renderSettingItem(
              "mail",
              "Email Reports",
              "Get weekly summaries of your scan history and accuracy",
              undefined,
              <Switch
                value={false}
                onValueChange={() => {}}
                trackColor={{ false: "#E5E7EB", true: theme.primary }}
                thumbColor={"#FFFFFF"}
              />,
              "#10b981",
              "rgba(16, 185, 129, 0.15)"
            )}
            
          </View>

        </View>
      </View>
      </ScrollView>
    </View>
  );
}
