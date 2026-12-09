import React, { useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemeContext } from "../../context/ThemeContext";
import { AuthContext } from "../../context/AuthContext";
import AmbientBackground from "../../components/AmbientBackground";
import { useFloatingTabBarScroll } from "../../utils/tabBarEvents";
import {
  requestNotificationPermissions,
  sendTestNotification,
} from "../../services/notificationService";
import {
  getNotificationPrefs,
  saveNotificationPrefs,
  dispatchEmailMessage,
  dispatchWhatsAppMessage,
  dispatchSmsMessage,
  NotificationChannelPrefs,
  DEFAULT_PREFS,
} from "../../services/alertDispatchService";

export default function SettingsScreen({ navigation }: any) {
  const { theme, darkMode, setDarkMode } = useContext(ThemeContext);
  const { user, role, logout } = useContext(AuthContext);
  const handleScroll = useFloatingTabBarScroll();

  const [prefs, setPrefs] = useState<NotificationChannelPrefs>(DEFAULT_PREFS);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    getNotificationPrefs().then((loaded) => {
      setPrefs({
        ...loaded,
        defaultEmail: loaded.defaultEmail || user?.email || "",
      });
    });
  }, [user?.email]);

  const updatePref = async (patch: Partial<NotificationChannelPrefs>) => {
    const next = await saveNotificationPrefs(patch);
    setPrefs(next);
    setSavedBanner("Preferences saved");
    setTimeout(() => setSavedBanner(null), 2200);
  };

  const handleTogglePush = async (value: boolean) => {
    await updatePref({ pushEnabled: value });
    if (value) {
      const granted = await requestNotificationPermissions();
      if (granted) {
        sendTestNotification();
      }
    }
  };

  const isDark = darkMode === true;
  const cardBg = isDark ? "rgba(30, 41, 59, 0.45)" : "rgba(255, 255, 255, 0.35)";
  const borderCol = isDark ? "rgba(255,255,255,0.08)" : "rgba(148, 163, 184, 0.2)";
  const textCol = theme.text;
  const subCol = theme.subText;

  return (
    <View style={{ flex: 1, backgroundColor: "transparent" }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={{ padding: 20, paddingTop: 48, paddingBottom: 130, gap: 18 }}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.pageTitle, { color: textCol }]}>Settings</Text>
            <Text style={[styles.pageSub, { color: subCol }]}>
              Alert channels, appearance, and clinical standards.
            </Text>
          </View>
          {savedBanner && (
            <View style={styles.savedPill}>
              <Feather name="check-circle" size={14} color="#059669" />
              <Text style={{ color: "#059669", fontSize: 12, fontWeight: "600" }}>
                {savedBanner}
              </Text>
            </View>
          )}
        </View>

        {/* Account Banner */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <View style={styles.avatar}>
              <Text style={{ color: "#FFF", fontSize: 18, fontWeight: "600" }}>
                {(user?.displayName || user?.email || "B").charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: "600", color: textCol }} numberOfLines={1}>
                {user?.displayName || user?.email?.split("@")[0] || "BioPrint User"}
              </Text>
              <Text style={{ fontSize: 12.5, color: subCol, marginTop: 2 }} numberOfLines={1}>
                {user?.email || "Signed in"} · {String(role || "donor").toUpperCase()}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={async () => {
              if (logout) await logout();
              navigation.reset({ index: 0, routes: [{ name: "Login" }] });
            }}
          >
            <Feather name="log-out" size={15} color="#DC2626" />
          </TouchableOpacity>
        </View>

        {/* Notification Channels */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 16 }]}>
          <View style={styles.cardHeader}>
            <Feather name="send" size={18} color="#DC2626" />
            <Text style={[styles.cardTitle, { color: textCol }]}>
              Registration & Blood Request Alerts
            </Text>
          </View>

          <View style={styles.toggleItem}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.itemTitle, { color: textCol }]}>📧 Email Confirmations</Text>
              <Text style={[styles.itemSub, { color: subCol }]}>
                Send email receipts on registration & requests.
              </Text>
            </View>
            <Switch
              value={prefs.emailEnabled}
              onValueChange={(v) => updatePref({ emailEnabled: v })}
              trackColor={{ false: "#CBD5E1", true: "#DC2626" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.toggleItem}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.itemTitle, { color: textCol }]}>💬 WhatsApp Alerts</Text>
              <Text style={[styles.itemSub, { color: subCol }]}>
                Dispatch donor cards & urgent blood requests.
              </Text>
            </View>
            <Switch
              value={prefs.whatsappEnabled}
              onValueChange={(v) => updatePref({ whatsappEnabled: v })}
              trackColor={{ false: "#CBD5E1", true: "#16A34A" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.toggleItem}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.itemTitle, { color: textCol }]}>📱 SMS Notifications</Text>
              <Text style={[styles.itemSub, { color: subCol }]}>
                Send SMS alerts for onboarding & emergency SOS.
              </Text>
            </View>
            <Switch
              value={prefs.smsEnabled}
              onValueChange={(v) => updatePref({ smsEnabled: v })}
              trackColor={{ false: "#CBD5E1", true: "#7C3AED" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.inputLabel, { color: textCol }]}>Default Alert Email</Text>
            <TextInput
              style={[styles.input, { color: textCol, borderColor: borderCol, backgroundColor: isDark ? "#0F172A" : "rgba(255,255,255,0.65)" }]}
              placeholder="alerts@example.com"
              placeholderTextColor="#94A3B8"
              value={prefs.defaultEmail}
              onChangeText={(val) => updatePref({ defaultEmail: val })}
            />

            <Text style={[styles.inputLabel, { color: textCol, marginTop: 4 }]}>
              Default Indian Phone (+91)
            </Text>
            <TextInput
              style={[styles.input, { color: textCol, borderColor: borderCol, backgroundColor: isDark ? "#0F172A" : "rgba(255,255,255,0.65)" }]}
              placeholder="+91 98765 43210"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              value={prefs.defaultPhone}
              onChangeText={(val) => updatePref({ defaultPhone: val })}
            />
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              style={[styles.testBtn, { backgroundColor: "#0284C7" }]}
              onPress={() =>
                dispatchEmailMessage(
                  prefs.defaultEmail || user?.email || "",
                  "BioPrint Alert Test",
                  "Test Email confirmation from BioPrint."
                )
              }
            >
              <Feather name="mail" size={14} color="#FFF" />
              <Text style={styles.testBtnText}>Email</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.testBtn, { backgroundColor: "#16A34A" }]}
              onPress={() =>
                dispatchWhatsAppMessage(
                  prefs.defaultPhone,
                  "🩸 BioPrint Test Alert: WhatsApp notifications active."
                )
              }
            >
              <Feather name="message-circle" size={14} color="#FFF" />
              <Text style={styles.testBtnText}>WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.testBtn, { backgroundColor: "#7C3AED" }]}
              onPress={() =>
                dispatchSmsMessage(prefs.defaultPhone, "BioPrint Test SMS: Alerts enabled.")
              }
            >
              <Feather name="smartphone" size={14} color="#FFF" />
              <Text style={styles.testBtnText}>SMS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Appearance & Push */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 16 }]}>
          <View style={styles.cardHeader}>
            <Feather name="sliders" size={18} color="#0284C7" />
            <Text style={[styles.cardTitle, { color: textCol }]}>Appearance & Push</Text>
          </View>

          <View style={styles.toggleItem}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.itemTitle, { color: textCol }]}>
                {isDark ? "🌙 Dark Mode" : "☀️ Light Mode"}
              </Text>
              <Text style={[styles.itemSub, { color: subCol }]}>Switch light/dark theme.</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={setDarkMode}
              trackColor={{ false: "#CBD5E1", true: "#DC2626" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.toggleItem}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.itemTitle, { color: textCol }]}>🔔 Push Notifications</Text>
              <Text style={[styles.itemSub, { color: subCol }]}>Receive scan & SOS alerts.</Text>
            </View>
            <Switch
              value={prefs.pushEnabled}
              onValueChange={handleTogglePush}
              trackColor={{ false: "#CBD5E1", true: "#F59E0B" }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Clinical Standards */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 8 }]}>
          <View style={styles.cardHeader}>
            <Feather name="shield" size={18} color="#16A34A" />
            <Text style={[styles.cardTitle, { color: textCol }]}>Clinical Safety Standards</Text>
          </View>
          <View style={styles.specRow}>
            <Text style={{ color: subCol, fontSize: 13.5 }}>Donation Cooldown</Text>
            <Text style={{ color: textCol, fontSize: 13.5, fontWeight: "600" }}>90 Days</Text>
          </View>
          <View style={styles.specRow}>
            <Text style={{ color: subCol, fontSize: 13.5 }}>Minimum Donor Weight</Text>
            <Text style={{ color: textCol, fontSize: 13.5, fontWeight: "600" }}>50.0 kg</Text>
          </View>
          <View style={styles.specRow}>
            <Text style={{ color: subCol, fontSize: 13.5 }}>Minimum Hemoglobin</Text>
            <Text style={{ color: textCol, fontSize: 13.5, fontWeight: "600" }}>12.5 g/dL</Text>
          </View>
          <View style={styles.specRow}>
            <Text style={{ color: subCol, fontSize: 13.5 }}>Transfusion Typing</Text>
            <Text style={{ color: "#DC2626", fontSize: 13.5, fontWeight: "600" }}>Lab Confirmed Only</Text>
          </View>
        </View>

        {/* Help & Legal */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 8 }]}>
          <View style={styles.cardHeader}>
            <Feather name="help-circle" size={18} color="#7C3AED" />
            <Text style={[styles.cardTitle, { color: textCol }]}>Help & Legal</Text>
          </View>
          {[
            { label: "How to Use BioPrint", route: "HowToUse", icon: "book-open" },
            { label: "Frequently Asked Questions", route: "FAQ", icon: "help-circle" },
            { label: "Privacy & Biometric Security", route: "Privacy", icon: "lock" },
            { label: "About BioPrint Platform", route: "About", icon: "info" },
          ].map((link) => (
            <TouchableOpacity
              key={link.route}
              style={[styles.linkRow, { borderColor: borderCol }]}
              onPress={() => navigation.navigate(link.route)}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Feather name={link.icon as any} size={16} color={subCol} />
                <Text style={{ color: textCol, fontSize: 14.5, fontWeight: "500" }}>{link.label}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={subCol} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  pageSub: {
    fontSize: 14,
    marginTop: 4,
  },
  savedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  card: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutBtn: {
    padding: 10,
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: "500",
  },
  itemSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
  },
  testBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  testBtnText: {
    color: "#FFF",
    fontSize: 12.5,
    fontWeight: "600",
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  linkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
});
