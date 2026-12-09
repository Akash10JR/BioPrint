import React, { useState, useContext } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { AuthContext } from "../../context/AuthContext";
import { UserRole } from "../../types/donor";
import { Badge } from "./DonorUIComponents";
import AmbientBackground from "../AmbientBackground";

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  section?: string;
  badge?: string;
}

export default function DonorAppShell({
  activeTab,
  onSelectTab,
  onOpenPrediction,
  onLogout,
  children,
}: {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenPrediction: () => void;
  onLogout?: () => void;
  children: React.ReactNode;
}) {
  const { role, user, logout } = useContext(AuthContext);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const pageTitle = activeTab === "Scanner" ? "Blood Group Prediction" : activeTab;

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

  const handleNavClick = async (item: NavItem) => {
    setDrawerOpen(false);
    if (item.id === "Blood Group Prediction" || item.id === "My Prediction") {
      onOpenPrediction();
    } else if (item.id === "Logout") {
      if (onLogout) {
        onLogout();
      } else if (logout) {
        await logout();
      }
    } else {
      onSelectTab(item.id);
    }
  };

  const roleLabels: Record<UserRole, string> = {
    admin: "Admin",
    staff: "Staff",
    donor: "Donor",
    hospital: "Hospital",
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <AmbientBackground />

      {/* MOBILE TOP NAVBAR */}
      <View style={styles.navbar}>
        <View style={[styles.navLeft, { flex: 1, marginRight: 8 }]}>
          <TouchableOpacity
            style={styles.hamburgerBtn}
            onPress={() => setDrawerOpen(true)}
          >
            <Feather name="menu" size={22} color="#0F172A" />
          </TouchableOpacity>

          <View style={[styles.brandRow, { flex: 1 }]}>
            <Text style={{ fontSize: 19 }}>🩸</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandTitle} numberOfLines={1}>BioPrint</Text>
              <Text style={{ fontSize: 11, color: "#64748B", fontWeight: "500" }} numberOfLines={1}>
                {pageTitle}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.navRight}>
          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => onSelectTab("Notifications")}
          >
            <Feather name="bell" size={18} color="#0F172A" />
            <View style={styles.notifDot} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.avatar}
            onPress={() => onSelectTab("Profile")}
          >
            <Text style={styles.avatarText}>
              {(user?.displayName || user?.email || roleLabels[role as UserRole] || "U")
                .charAt(0)
                .toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MAIN CONTENT */}
      <View style={{ flex: 1, backgroundColor: "transparent" }}>{children}</View>

      {/* MOBILE DRAWER MODAL */}
      <Modal visible={drawerOpen} transparent animationType="fade">
        <View style={styles.drawerOverlay}>
          <View style={styles.drawerPanel}>
            <View style={styles.drawerHeader}>
              <View style={styles.brandRow}>
                <Text style={{ fontSize: 22 }}>🩸</Text>
                <Text style={styles.brandTitle}>BioPrint</Text>
              </View>
              <TouchableOpacity onPress={() => setDrawerOpen(false)} style={{ padding: 6 }}>
                <Feather name="x" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
              {(() => {
                let currentSection = "";
                return currentNav.map((item) => {
                  const isSelected = activeTab === item.id;
                  const showSectionHeader = item.section && item.section !== currentSection;
                  if (showSectionHeader) {
                    currentSection = item.section!;
                  }
                  return (
                    <View key={item.id}>
                      {showSectionHeader && (
                        <Text style={styles.sectionTitle}>{item.section}</Text>
                      )}
                      <TouchableOpacity
                        style={[styles.navItem, isSelected && styles.navItemActive]}
                        onPress={() => handleNavClick(item)}
                      >
                        <Feather
                          name={item.icon as any}
                          size={18}
                          color={isSelected ? "#FFFFFF" : "#475569"}
                        />
                        <Text style={[styles.navLabel, isSelected && styles.navLabelActive]}>
                          {item.label}
                        </Text>
                        {item.badge && (
                          <Badge label={item.badge} variant="danger" size="sm" />
                        )}
                      </TouchableOpacity>
                    </View>
                  );
                });
              })()}
            </ScrollView>
          </View>

          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setDrawerOpen(false)}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  navbar: {
    height: 60,
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(148, 163, 184, 0.2)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  navLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  hamburgerBtn: {
    padding: 6,
    borderRadius: 8,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.5,
  },
  navRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  notifBtn: {
    position: "relative",
    padding: 8,
  },
  notifDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#DC2626",
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  drawerPanel: {
    width: 280,
    backgroundColor: "#FFFFFF",
    paddingTop: 48,
    paddingHorizontal: 14,
    height: "100%",
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
    paddingHorizontal: 12,
    marginTop: 16,
    marginBottom: 6,
    letterSpacing: 0.8,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 3,
  },
  navItemActive: {
    backgroundColor: "#DC2626",
  },
  navLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: "#334155",
  },
  navLabelActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
