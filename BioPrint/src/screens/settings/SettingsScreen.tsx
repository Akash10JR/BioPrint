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

export default function SettingsScreen({ navigation }: any) {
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
          padding: 18,
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 14,
          borderWidth: 1,
          borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
          elevation: 3,
          shadowColor: "#000",
          shadowOpacity: 0.05,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 16,
            backgroundColor: iconBgColor || (isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)"),
            justifyContent: "center",
            alignItems: "center",
            marginRight: 16,
          }}
        >
          <Feather name={icon} size={22} color={iconColor || theme.primary} />
        </View>

        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={{ color: textColor, fontSize: 17, fontWeight: "700" }}>{title}</Text>
          <Text style={{ color: subTextColor, fontSize: 13, marginTop: 5, lineHeight: 18 }}>
            {subtitle}
          </Text>
        </View>

        {rightElement ? (
          <View style={{ marginLeft: 10 }}>{rightElement}</View>
        ) : (
          <Feather name="chevron-right" size={20} color={subTextColor} style={{ opacity: 0.6 }} />
        )}
      </TouchableOpacity>
    );
  }

  const renderSectionHeader = (title: string) => (
    <Text
      style={{
        color: subTextColor,
        fontSize: 12.5,
        fontWeight: "800",
        textTransform: "uppercase",
        letterSpacing: 1.5,
        marginTop: 24,
        marginBottom: 14,
        marginLeft: 6,
      }}
    >
      {title}
    </Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={{ padding: 24, paddingTop: 60, paddingBottom: 150 }}
        showsVerticalScrollIndicator={false}
      >
      <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>
      <View style={{ marginBottom: 10, marginLeft: 4 }}>
        <Text style={{ fontSize: 36, fontWeight: "900", color: textColor, letterSpacing: -0.5 }}>
          Settings
        </Text>
        <Text style={{ color: textColor, marginTop: 6, fontSize: 16, fontWeight: "600" }}>
          Customize your experience
        </Text>
      </View>

      {renderSectionHeader("Preferences")}

      {renderSettingItem(
        darkMode ? "moon" : "sun",
        "Dark Mode",
        "Switch between light and dark themes",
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
        "Cloud Sync",
        "Your scan history is synced securely",
        undefined,
        <Feather name="check-circle" size={22} color={theme.primary} />,
        theme.primary,
        isDark ? "rgba(0, 229, 255, 0.15)" : "rgba(0, 229, 255, 0.1)"
      )}

      {renderSectionHeader("Support & Info")}

      {renderSettingItem(
        "book-open",
        "How to Use",
        "Learn how to scan and read predictions",
        () => navigation.navigate("HowToUse"),
        undefined,
        "#34d399",
        "rgba(52, 211, 153, 0.15)"
      )}

      {renderSettingItem(
        "help-circle",
        "FAQ",
        "Common questions about BioPrint AI",
        () => navigation.navigate("FAQ"),
        undefined,
        "#f472b6",
        "rgba(244, 114, 182, 0.15)"
      )}

      {renderSectionHeader("Legal")}

      {renderSettingItem(
        "shield",
        "Privacy Policy",
        "Manage privacy and secure scan information",
        () => navigation.navigate("Privacy"),
        undefined,
        "#60a5fa",
        "rgba(96, 165, 250, 0.15)"
      )}

      {renderSettingItem(
        "info",
        "About BioPrint",
        "AI fingerprint blood group prediction system",
        () => navigation.navigate("About"),
        undefined,
        "#a78bfa",
        "rgba(167, 139, 250, 0.15)"
      )}

        </View>
      </ScrollView>
    </View>
  );
}