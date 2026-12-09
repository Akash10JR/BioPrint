import React, { useContext, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  StyleSheet,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemeContext } from "../context/ThemeContext";
import { AuthContext } from "../context/AuthContext";
import { UserRole } from "../types/donor";
import { seedDemoData } from "../services/donorService";

// Views
import HomeScreen from "../screens/home/HomeScreen";
import ScannerScreen from "../screens/scanner/ScannerScreen";
import HistoryScreen from "../screens/history/HistoryScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";
import AmbientBackground from "../components/AmbientBackground";

import DashboardView from "../components/donor/views/DashboardView";
import DonorsView from "../components/donor/views/DonorsView";
import RegisterDonorView from "../components/donor/views/RegisterDonorView";
import DonorProfileView from "../components/donor/views/DonorProfileView";
import DonationHistoryView from "../components/donor/views/DonationHistoryView";
import EligibilityView from "../components/donor/views/EligibilityView";
import AppointmentsView from "../components/donor/views/AppointmentsView";
import InventoryView from "../components/donor/views/InventoryView";
import RequestsView from "../components/donor/views/RequestsView";
import DonorMatchingView from "../components/donor/views/DonorMatchingView";
import ReportsView from "../components/donor/views/ReportsView";
import NotificationsView from "../components/donor/views/NotificationsView";

interface NavItem {
  id: string;
  label: string;
  icon: string;
  section?: string;
  badge?: string;
}

export default function BottomTabsWeb({ navigation }: any) {
  const { theme } = useContext(ThemeContext);
  const { role, user, donorId, hospitalName, logout } = useContext(AuthContext);
  const { width } = useWindowDimensions();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("Dashboard");
  const [selectedDonor, setSelectedDonor] = useState<any>(null);

  // ADMIN NAV (Full Administration)
  const adminNav: NavItem[] = [
    { id: "Dashboard", label: "Dashboard", icon: "grid", section: "MAIN" },
    { id: "Blood Group Prediction", label: "Blood Group Prediction", icon: "aperture", section: "MAIN" },
    { id: "Donors", label: "Donors", icon: "users", section: "DONOR MANAGEMENT" },
    { id: "Register Donor", label: "Register Donor", icon: "user-plus", section: "DONOR MANAGEMENT" },
    { id: "Donation History", label: "Donation History", icon: "droplet", section: "DONOR MANAGEMENT" },
    { id: "Eligibility Check", label: "Eligibility Check", icon: "check-circle", section: "DONOR MANAGEMENT" },
    { id: "Appointments", label: "Appointments", icon: "calendar", section: "DONOR MANAGEMENT" },
    { id: "Blood Inventory", label: "Blood Inventory", icon: "box", section: "BLOOD BANK" },
    { id: "Blood Requests", label: "Blood Requests", icon: "clipboard", section: "BLOOD BANK" },
    { id: "Emergency Requests", label: "Emergency Requests", icon: "alert-triangle", section: "BLOOD BANK", badge: "SOS" },
    { id: "Donor Matching", label: "Donor Matching", icon: "git-merge", section: "BLOOD BANK" },
    { id: "Reports", label: "Reports", icon: "file-text", section: "ADMIN" },
    { id: "Notifications", label: "Notifications", icon: "bell", section: "ADMIN" },
    { id: "Settings", label: "Settings", icon: "settings", section: "ADMIN" },
    { id: "Logout", label: "Logout", icon: "log-out", section: "ADMIN" },
  ];

  // BLOOD BANK STAFF NAV (Operations without Admin Reports)
  const staffNav: NavItem[] = [
    { id: "Dashboard", label: "Dashboard", icon: "grid", section: "MAIN" },
    { id: "Blood Group Prediction", label: "Blood Group Prediction", icon: "aperture", section: "MAIN" },
    { id: "Donors", label: "Donors", icon: "users", section: "DONOR MANAGEMENT" },
    { id: "Register Donor", label: "Register Donor", icon: "user-plus", section: "DONOR MANAGEMENT" },
    { id: "Donation History", label: "Donation History", icon: "droplet", section: "DONOR MANAGEMENT" },
    { id: "Eligibility Check", label: "Eligibility Check", icon: "check-circle", section: "DONOR MANAGEMENT" },
    { id: "Appointments", label: "Appointments", icon: "calendar", section: "DONOR MANAGEMENT" },
    { id: "Blood Inventory", label: "Blood Inventory", icon: "box", section: "BLOOD BANK" },
    { id: "Blood Requests", label: "Blood Requests", icon: "clipboard", section: "BLOOD BANK" },
    { id: "Emergency Requests", label: "Emergency Requests", icon: "alert-triangle", section: "BLOOD BANK", badge: "SOS" },
    { id: "Donor Matching", label: "Donor Matching", icon: "git-merge", section: "BLOOD BANK" },
    { id: "Notifications", label: "Notifications", icon: "bell", section: "STAFF" },
    { id: "Settings", label: "Settings", icon: "settings", section: "STAFF" },
    { id: "Logout", label: "Logout", icon: "log-out", section: "STAFF" },
  ];

  // DONOR NAV
  const donorNav: NavItem[] = [
    { id: "Dashboard", label: "Dashboard", icon: "grid" },
    { id: "My Profile", label: "My Profile", icon: "user" },
    { id: "Register as Donor", label: "Register as Donor", icon: "user-plus" },
    { id: "My Prediction", label: "My Prediction", icon: "aperture" },
    { id: "Donate Blood", label: "Donate Blood", icon: "calendar" },
    { id: "My Donations", label: "My Donations", icon: "award" },
    { id: "Eligibility Status", label: "Eligibility Status", icon: "check-circle" },
    { id: "Appointments", label: "Appointments", icon: "clock" },
    { id: "Blood Requests", label: "Blood Requests", icon: "heart", badge: "SOS" },
    { id: "Notifications", label: "Notifications", icon: "bell" },
    { id: "Settings", label: "Settings", icon: "settings" },
    { id: "Logout", label: "Logout", icon: "log-out" },
  ];

  // HOSPITAL NAV
  const hospitalNav: NavItem[] = [
    { id: "Dashboard", label: "Dashboard", icon: "grid" },
    { id: "New Blood Request", label: "New Blood Request", icon: "plus-circle" },
    { id: "My Requests", label: "My Requests", icon: "clipboard" },
    { id: "Blood Availability", label: "Blood Availability", icon: "box" },
    { id: "Request History", label: "Request History", icon: "clock" },
    { id: "Notifications", label: "Notifications", icon: "bell" },
    { id: "Settings", label: "Settings", icon: "settings" },
    { id: "Logout", label: "Logout", icon: "log-out" },
  ];

  const currentNav =
    role === "donor"
      ? donorNav
      : role === "hospital"
      ? hospitalNav
      : role === "staff"
      ? staffNav
      : adminNav;

  const handleSelectTab = async (tabId: string) => {
    if (tabId === "Blood Group Prediction" || tabId === "My Prediction") {
      setActiveTab("Scanner");
    } else if (tabId === "Logout") {
      if (logout) {
        await logout();
      }
      navigation.reset({
        index: 0,
        routes: [{ name: "Login" }],
      });
    } else {
      setActiveTab(tabId);
    }
  };

  const renderContent = () => {
    const isAdminOrStaff = role === "admin" || role === "staff";
    const isAdmin = role === "admin";

    switch (activeTab) {
      case "Home":
        return <HomeScreen navigation={navigation} />;
      case "Scanner":
        return <ScannerScreen navigation={navigation} />;
      case "History":
        return <HistoryScreen navigation={navigation} />;
      case "Dashboard":
        return (
          <DashboardView
            role={role}
            onNavigate={(tab) => handleSelectTab(tab)}
            onOpenPrediction={() => setActiveTab("Scanner")}
          />
        );
      case "Donors":
        if (!isAdminOrStaff) break;
        return (
          <DonorsView
            onSelectDonor={(donor) => {
              setSelectedDonor(donor);
              setActiveTab("Donor Profile");
            }}
            onRegisterClick={() => setActiveTab("Register Donor")}
          />
        );
      case "Register Donor":
      case "Register as Donor":
        if (!isAdminOrStaff && role !== "donor") break;
        return (
          <RegisterDonorView
            initialName={role === "donor" ? (user?.displayName || user?.email?.split("@")[0]) : undefined}
            initialEmail={role === "donor" ? (user?.email || undefined) : undefined}
            userId={role === "donor" ? user?.uid : undefined}
            onSuccess={(newId) => {
              if (role === "donor") {
                setSelectedDonor({ id: newId });
                setActiveTab("My Profile");
              } else {
                setActiveTab("Donors");
              }
            }}
          />
        );
      case "Donor Profile":
      case "My Profile":
        return (
          <DonorProfileView
            donorId={selectedDonor?.id || donorId || "DNR-1001"}
            onBack={isAdminOrStaff ? () => {
              setSelectedDonor(null);
              setActiveTab("Donors");
            } : undefined}
            onScheduleClick={() => setActiveTab("Appointments")}
            onRegisterClick={() => setActiveTab(role === "donor" ? "Register as Donor" : "Register Donor")}
          />
        );
      case "Donation History":
      case "My Donations":
        return <DonationHistoryView role={role} />;
      case "Eligibility Check":
      case "Eligibility Status":
        return <EligibilityView onScheduleClick={() => setActiveTab("Appointments")} />;
      case "Appointments":
      case "Donate Blood":
        return <AppointmentsView role={role} donorId={donorId} />;
      case "Blood Inventory":
      case "Blood Availability":
        return <InventoryView role={role} />;
      case "Blood Requests":
      case "My Requests":
      case "New Blood Request":
      case "Request History":
        return <RequestsView role={role} emergencyOnly={false} hospitalName={hospitalName} />;
      case "Emergency Requests":
        if (!isAdminOrStaff) break;
        return <RequestsView role={role} emergencyOnly={true} hospitalName={hospitalName} />;
      case "Donor Matching":
        if (!isAdminOrStaff) break;
        return <DonorMatchingView />;
      case "Reports":
        if (!isAdmin) break;
        return <ReportsView />;
      case "Notifications":
        return <NotificationsView role={role} />;
      case "Settings":
        return <SettingsScreen navigation={navigation} />;
      case "Profile":
        return <ProfileScreen navigation={navigation} />;
      default:
        break;
    }

    return (
      <DashboardView
        role={role}
        onNavigate={(tab) => handleSelectTab(tab)}
        onOpenPrediction={() => setActiveTab("Scanner")}
      />
    );
  };

  const roleLabels: Record<UserRole, string> = {
    admin: "Admin",
    staff: "Staff",
    donor: "Donor",
    hospital: "Hospital",
  };

  return (
    <View style={{ flex: 1, backgroundColor: "transparent" }}>
      <AmbientBackground />
      {/* ─────────────────────────────────────────────────────────────
          SINGLE LEFT EXISTING SIDEBAR
      ────────────────────────────────────────────────────────────── */}
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: isCollapsed ? 88 : 280,
          backgroundColor: theme.background === "#0F172A" ? "rgba(15, 23, 42, 0.55)" : "rgba(255, 255, 255, 0.35)",
          // @ts-ignore
          backdropFilter: "blur(14px)",
          paddingTop: 36,
          paddingHorizontal: isCollapsed ? 12 : 18,
          borderRightWidth: 1,
          borderRightColor: theme.background === "#0F172A" ? "rgba(255,255,255,0.06)" : "rgba(148, 163, 184, 0.16)",
          zIndex: 100,
        }}
      >
        {/* BioPrint Brand Header + Collapse Button */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "space-between",
            marginBottom: 20,
            paddingHorizontal: isCollapsed ? 0 : 8,
          }}
        >
          {!isCollapsed && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ fontSize: 24 }}>🩸</Text>
              <Text
                style={{
                  fontSize: 26,
                  fontWeight: "500",
                  color: theme.text,
                  letterSpacing: -1,
                }}
              >
                BioPrint
              </Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => setIsCollapsed(!isCollapsed)}
            style={{ padding: 6, borderRadius: 8 }}
          >
            <Feather
              name={isCollapsed ? "chevron-right" : "chevron-left"}
              size={24}
              color={theme.text}
            />
          </TouchableOpacity>
        </View>

        {/* Navigation Items for Current Role */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 60 }}
        >
          {(() => {
            let currentSection = "";
            return currentNav.map((item) => {
              const isFocused =
                activeTab === item.id ||
                (activeTab === "Scanner" &&
                  (item.id === "Blood Group Prediction" || item.id === "My Prediction"));
              const showSection = item.section && item.section !== currentSection;
              if (showSection) {
                currentSection = item.section!;
              }

              return (
                <View key={item.id}>
                  {showSection && !isCollapsed && (
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "500",
                        color: theme.subText,
                        letterSpacing: 0.8,
                        textTransform: "uppercase",
                        marginTop: 14,
                        marginBottom: 6,
                        paddingHorizontal: 8,
                      }}
                    >
                      {item.section}
                    </Text>
                  )}
                  <TouchableOpacity
                    onPress={() => handleSelectTab(item.id)}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: isCollapsed ? "center" : "flex-start",
                      paddingVertical: 12,
                      paddingHorizontal: isCollapsed ? 0 : 14,
                      backgroundColor: isFocused ? "#DC2626" : "transparent",
                      borderRadius: 14,
                      marginBottom: 4,
                    }}
                  >
                    <View
                      style={{
                        width: 24,
                        alignItems: "center",
                        marginRight: isCollapsed ? 0 : 12,
                      }}
                    >
                      <Feather
                        name={item.icon as any}
                        size={18}
                        color={isFocused ? "#FFFFFF" : theme.text}
                      />
                    </View>
                    {!isCollapsed && (
                      <View
                        style={{
                          flex: 1,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Text
                          style={{
                            color: isFocused ? "#FFFFFF" : theme.text,
                            fontSize: 15.5,
                            fontWeight: isFocused ? "bold" : "600",
                          }}
                        >
                          {item.label}
                        </Text>
                        {item.badge && (
                          <View
                            style={{
                              backgroundColor: isFocused ? "#FFF" : "#DC2626",
                              paddingHorizontal: 6,
                              paddingVertical: 2,
                              borderRadius: 8,
                            }}
                          >
                            <Text
                              style={{
                                color: isFocused ? "#DC2626" : "#FFF",
                                fontSize: 10,
                                fontWeight: "500",
                              }}
                            >
                              {item.badge}
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              );
            });
          })()}
        </ScrollView>

        {/* Footer */}
        {!isCollapsed && (
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 14,
              borderTopWidth: 1,
              borderTopColor: "rgba(255,255,255,0.06)",
            }}
          >
            <Text style={{ color: theme.subText, fontSize: 12 }}>© 2026 BioPrint Platform</Text>
          </View>
        )}
      </View>

      {/* ─────────────────────────────────────────────────────────────
          MAIN VIEWPORT (NO SECOND SIDEBAR!)
      ────────────────────────────────────────────────────────────── */}
      <View
        style={{
          flex: 1,
          paddingLeft: isCollapsed ? 88 : 280,
          backgroundColor: "transparent",
        }}
      >
        {/* Top Header Bar */}
        <View style={styles.topHeader}>
          <View>
            <Text style={styles.topTitle}>{activeTab}</Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            {/* Notifications */}
            <TouchableOpacity
              style={styles.iconCircle}
              onPress={() => setActiveTab("Notifications")}
            >
              <Feather name="bell" size={18} color="#0F172A" />
              <View style={styles.badgeDot} />
            </TouchableOpacity>

            {/* User Chip (clickable -> opens Profile) */}
            <TouchableOpacity
              style={styles.userChip}
              activeOpacity={0.75}
              onPress={() => setActiveTab(role === "donor" ? "My Profile" : "Profile")}
            >
              <View style={styles.avatarCircle}>
                <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>
                  {(user?.displayName || user?.email || roleLabels[role as UserRole] || "U").charAt(0).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={styles.userName}>
                  {user?.displayName || user?.email?.split("@")[0] || (role === "hospital" ? hospitalName : roleLabels[role as UserRole])}
                </Text>
                {user?.email && (
                  <Text style={{ fontSize: 11, color: "#64748B" }}>{user.email}</Text>
                )}
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Active Content Area */}
        <View style={{ flex: 1 }}>{renderContent()}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    height: 64,
    backgroundColor: "rgba(255, 255, 255, 0.28)",
    // @ts-ignore
    backdropFilter: "blur(10px)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(148, 163, 184, 0.16)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
  },
  topTitle: {
    fontSize: 22,
    fontWeight: "500",
    color: "#0F172A",
  },
  topSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  headerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  headerBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#475569",
  },
  iconCircle: {
    position: "relative",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#DC2626",
  },
  userChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },
  userName: {
    fontSize: 13,
    fontWeight: "500",
    color: "#0F172A",
  },
});
