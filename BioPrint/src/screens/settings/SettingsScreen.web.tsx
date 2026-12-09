import React, { useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  StyleSheet,
  Platform,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemeContext } from "../../context/ThemeContext";
import { AuthContext } from "../../context/AuthContext";
import AmbientBackground from "../../components/AmbientBackground";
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

export default function SettingsScreenWeb({ navigation }: any) {
  const { theme, darkMode, setDarkMode } = useContext(ThemeContext);
  const { user, role, logout } = useContext(AuthContext);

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
  const cardBg = isDark ? "rgba(30, 41, 59, 0.38)" : "rgba(255, 255, 255, 0.28)";
  const borderCol = isDark ? "rgba(255,255,255,0.06)" : "transparent";
  const textCol = theme.text;
  const subCol = theme.subText;

  return (
    <View style={{ flex: 1, backgroundColor: "transparent" }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={{ padding: 28, alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: "100%", maxWidth: 1120, gap: 24 }}>
          {/* Page Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.pageTitle, { color: textCol }]}>Settings & Alert Channels</Text>
              <Text style={[styles.pageSub, { color: subCol }]}>
                Configure Email, WhatsApp, and SMS notifications, appearance, and clinical standards.
              </Text>
            </View>
            {savedBanner && (
              <View style={styles.savedPill}>
                <Feather name="check-circle" size={14} color="#059669" />
                <Text style={{ color: "#059669", fontSize: 12, fontWeight: "500" }}>
                  {savedBanner}
                </Text>
              </View>
            )}
          </View>

          {/* Account Summary Banner */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View style={styles.avatar}>
                <Text style={{ color: "#FFF", fontSize: 20, fontWeight: "500" }}>
                  {(user?.displayName || user?.email || "B").charAt(0).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 17, fontWeight: "500", color: textCol }}>
                  {user?.displayName || user?.email?.split("@")[0] || "BioPrint User"}
                </Text>
                <Text style={{ fontSize: 13, color: subCol, marginTop: 2 }}>
                  {user?.email || "Signed in session"} · Role:{" "}
                  <Text style={{ color: "#DC2626", fontWeight: "500" }}>
                    {String(role || "donor").toUpperCase()}
                  </Text>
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
              <Text style={{ color: "#DC2626", fontWeight: "500", fontSize: 13 }}>Sign Out</Text>
            </TouchableOpacity>
          </View>

          {/* Two-Column Grid */}
          <View style={styles.grid}>
            {/* LEFT COLUMN: Notification Channels (Email, WhatsApp, SMS) */}
            <View style={styles.col}>
              <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 18 }]}>
                <View style={styles.cardHeader}>
                  <Feather name="send" size={18} color="#DC2626" />
                  <Text style={[styles.cardTitle, { color: textCol }]}>
                    Registration & Blood Request Alerts
                  </Text>
                </View>

                <View style={styles.toggleItem}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.itemTitle, { color: textCol }]}>📧 Email Confirmations</Text>
                    <Text style={[styles.itemSub, { color: subCol }]}>
                      Send email receipts on donor registration and blood request creation.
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
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.itemTitle, { color: textCol }]}>💬 WhatsApp Alerts</Text>
                    <Text style={[styles.itemSub, { color: subCol }]}>
                      Dispatch donor cards and urgent blood requests via WhatsApp.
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
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.itemTitle, { color: textCol }]}>📱 SMS Notifications</Text>
                    <Text style={[styles.itemSub, { color: subCol }]}>
                      Send concise text alerts for donor onboarding and emergency SOS.
                    </Text>
                  </View>
                  <Switch
                    value={prefs.smsEnabled}
                    onValueChange={(v) => updatePref({ smsEnabled: v })}
                    trackColor={{ false: "#CBD5E1", true: "#7C3AED" }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={{ height: 1, backgroundColor: borderCol }} />

                {/* Default Contact Fields */}
                <View style={{ gap: 10 }}>
                  <Text style={[styles.inputLabel, { color: textCol }]}>Default Alert Email</Text>
                  <TextInput
                    style={[styles.input, { color: textCol, borderColor: borderCol, backgroundColor: isDark ? "#0F172A" : "#F8FAFC" }]}
                    placeholder="alerts@example.com"
                    placeholderTextColor="#94A3B8"
                    value={prefs.defaultEmail}
                    onChangeText={(val) => updatePref({ defaultEmail: val })}
                  />

                  <Text style={[styles.inputLabel, { color: textCol, marginTop: 4 }]}>
                    Default WhatsApp / SMS Phone (with country code)
                  </Text>
                  <TextInput
                    style={[styles.input, { color: textCol, borderColor: borderCol, backgroundColor: isDark ? "#0F172A" : "#F8FAFC" }]}
                    placeholder="+91 98765 43210"
                    placeholderTextColor="#94A3B8"
                    value={prefs.defaultPhone}
                    onChangeText={(val) => updatePref({ defaultPhone: val })}
                  />
                </View>

                {/* Test Dispatch Buttons */}
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <TouchableOpacity
                    style={[styles.testBtn, { backgroundColor: "#0284C7" }]}
                    onPress={() =>
                      dispatchEmailMessage(
                        prefs.defaultEmail || user?.email || "",
                        "BioPrint Alert Test",
                        "This is a test Email confirmation from BioPrint Blood Donor Management System."
                      )
                    }
                  >
                    <Feather name="mail" size={14} color="#FFF" />
                    <Text style={styles.testBtnText}>Test Email</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.testBtn, { backgroundColor: "#16A34A" }]}
                    onPress={() =>
                      dispatchWhatsAppMessage(
                        prefs.defaultPhone,
                        "🩸 BioPrint Test Alert: WhatsApp notifications are active for donor registration & blood requests."
                      )
                    }
                  >
                    <Feather name="message-circle" size={14} color="#FFF" />
                    <Text style={styles.testBtnText}>Test WhatsApp</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.testBtn, { backgroundColor: "#7C3AED" }]}
                    onPress={() =>
                      dispatchSmsMessage(
                        prefs.defaultPhone,
                        "BioPrint Test SMS: Blood donor & request alerts enabled."
                      )
                    }
                  >
                    <Feather name="smartphone" size={14} color="#FFF" />
                    <Text style={styles.testBtnText}>Test SMS</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* RIGHT COLUMN: System Preferences, Clinical Standards & Support */}
            <View style={[styles.col, { gap: 20 }]}>
              <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 16 }]}>
                <View style={styles.cardHeader}>
                  <Feather name="sliders" size={18} color="#0284C7" />
                  <Text style={[styles.cardTitle, { color: textCol }]}>System & Appearance</Text>
                </View>

                <View style={styles.toggleItem}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.itemTitle, { color: textCol }]}>
                      {isDark ? "🌙 Dark Mode" : "☀️ Light Mode"}
                    </Text>
                    <Text style={[styles.itemSub, { color: subCol }]}>
                      Switch between clinical light and dark themes.
                    </Text>
                  </View>
                  <Switch
                    value={isDark}
                    onValueChange={setDarkMode}
                    trackColor={{ false: "#CBD5E1", true: "#DC2626" }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.toggleItem}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.itemTitle, { color: textCol }]}>🔔 Browser / Push Alerts</Text>
                    <Text style={[styles.itemSub, { color: subCol }]}>
                      Instant alerts when fingerprint predictions or emergency requests arrive.
                    </Text>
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
              <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 10 }]}>
                <View style={styles.cardHeader}>
                  <Feather name="shield" size={18} color="#16A34A" />
                  <Text style={[styles.cardTitle, { color: textCol }]}>Clinical Safety Standards</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={{ color: subCol, fontSize: 13 }}>Donation Cooldown</Text>
                  <Text style={{ color: textCol, fontSize: 13, fontWeight: "500" }}>90 Days</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={{ color: subCol, fontSize: 13 }}>Minimum Donor Weight</Text>
                  <Text style={{ color: textCol, fontSize: 13, fontWeight: "500" }}>50.0 kg</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={{ color: subCol, fontSize: 13 }}>Minimum Hemoglobin</Text>
                  <Text style={{ color: textCol, fontSize: 13, fontWeight: "500" }}>12.5 g/dL</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={{ color: subCol, fontSize: 13 }}>Transfusion Typing</Text>
                  <Text style={{ color: "#DC2626", fontSize: 13, fontWeight: "500" }}>Lab Confirmed Only</Text>
                </View>
              </View>

              {/* Support & Documentation Links */}
              <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol, gap: 10 }]}>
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
                      <Text style={{ color: textCol, fontSize: 14, fontWeight: "600" }}>{link.label}</Text>
                    </View>
                    <Feather name="chevron-right" size={18} color={subCol} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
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
    flexWrap: "wrap",
    gap: 12,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: "500",
    letterSpacing: -0.5,
  },
  pageSub: {
    fontSize: 16,
    marginTop: 4,
  },
  savedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  card: {
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
  },
  col: {
    flex: 1,
    minWidth: 340,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "500",
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "500",
  },
  itemSub: {
    fontSize: 13.5,
    marginTop: 2,
    lineHeight: 19,
  },
  inputLabel: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  testBtn: {
    flex: 1,
    minWidth: 100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  testBtnText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "500",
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
