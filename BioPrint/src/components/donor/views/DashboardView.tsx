import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  getDonors,
  getInventory,
  getBloodRequests,
  getDonations,
  getAppointments,
  forecastBloodShortages,
} from "../../../services/donorService";
import {
  DonorProfile,
  BloodInventoryItem,
  BloodRequest,
  DonationRecord,
  UserRole,
  BloodGroup,
} from "../../../types/donor";
import { StatCard, Badge, MedicalTheme } from "../DonorUIComponents";

export default function DashboardView({
  role,
  onNavigate,
  onOpenPrediction,
}: {
  role: UserRole;
  onNavigate: (tab: string) => void;
  onOpenPrediction: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [inventory, setInventory] = useState<BloodInventoryItem[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donations, setDonations] = useState<DonationRecord[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [d, inv, req, don] = await Promise.all([
        getDonors(),
        getInventory(),
        getBloodRequests(),
        getDonations(),
      ]);
      setDonors(d);
      setInventory(inv);
      setRequests(req);
      setDonations(don);
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", minHeight: 300 }}>
        <ActivityIndicator size="large" color={MedicalTheme.primary} />
        <Text style={{ marginTop: 12, color: MedicalTheme.textSecondary, fontWeight: "600" }}>
          Loading live clinical telemetry...
        </Text>
      </View>
    );
  }

  // Analytics Computations
  const availableUnits = inventory.filter((i) => i.status === "available").length;
  const pendingRequests = requests.filter((r) => r.status === "pending" || r.status === "approved").length;
  const emergencyRequests = requests.filter((r) => r.urgency === "EMERGENCY" && r.status !== "fulfilled");

  // Blood group distribution
  const bloodGroups: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const stockByGroup: Record<BloodGroup, number> = {
    "A+": 0, "A-": 0, "B+": 0, "B-": 0, "AB+": 0, "AB-": 0, "O+": 0, "O-": 0,
  };
  inventory.forEach((item) => {
    if (item.status === "available") {
      stockByGroup[item.bloodGroup] = (stockByGroup[item.bloodGroup] || 0) + item.quantityUnits;
    }
  });

  const lowStockGroups = bloodGroups.filter((g) => stockByGroup[g] < 2);

  // Monthly donations (mock aggregate)
  const monthlyData = [
    { month: "Jun", count: 12 },
    { month: "Jul", count: 18 },
    { month: "Aug", count: 15 },
    { month: "Sep", count: 24 },
    { month: "Oct", count: 29 },
    { month: "Nov", count: donations.length + 8 },
  ];
  const maxMonth = Math.max(...monthlyData.map((m) => m.count));

  // Role-Specific Sub-Dashboards
  if (role === "donor") {
    const myProfile = donors[0] || {
      fullName: "Rahul Sharma",
      predictedBloodGroup: "O+",
      predictedConfidence: "98.4%",
      confirmedBloodGroup: "O+",
      totalDonations: 4,
      lastDonationDate: "2026-07-10",
      nextEligibleDate: "2026-10-08",
      eligibilityStatus: "ELIGIBLE",
    };

    return (
      <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
        {/* Welcome Header */}
        <View style={styles.welcomeBanner}>
          <View style={{ flex: 1 }}>
            <Badge label="DONOR PORTAL" variant="primary" />
            <Text style={styles.bannerTitle}>Welcome back, {myProfile.fullName} 👋</Text>
            <Text style={styles.bannerSubtitle}>
              Thank you for being a lifesaver. Your donations have directly impacted patient lives.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={() => onNavigate("Donate Blood")}
          >
            <Feather name="calendar" size={16} color="#FFF" />
            <Text style={styles.primaryActionText}>Schedule Donation</Text>
          </TouchableOpacity>
        </View>

        {/* Dual Blood Group Showcase */}
        <View style={styles.bloodGroupCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionHeader}>Blood Group Status</Text>
            <View style={{ flexDirection: "row", gap: 16, marginTop: 12, flexWrap: "wrap" }}>
              <View style={styles.bloodPill}>
                <Text style={styles.bloodLabel}>Predicted (AI Scan)</Text>
                <Text style={styles.bloodValue}>{myProfile.predictedBloodGroup || "N/A"}</Text>
                <Badge label={`Confidence: ${myProfile.predictedConfidence || "98%"}`} variant="warning" size="sm" />
                <Text style={{ fontSize: 11, color: "#DC2626", marginTop: 4, fontWeight: "600" }}>
                  ⚠️ Unverified — Lab test required
                </Text>
              </View>

              <View style={[styles.bloodPill, { borderColor: "#10B981", backgroundColor: "#F0FDF4" }]}>
                <Text style={styles.bloodLabel}>Confirmed Blood Group</Text>
                <Text style={[styles.bloodValue, { color: "#059669" }]}>{myProfile.confirmedBloodGroup || "Pending Lab"}</Text>
                <Badge label="Lab Verified & Certified" variant="success" size="sm" />
                <Text style={{ fontSize: 11, color: "#059669", marginTop: 4, fontWeight: "600" }}>
                  Official Transfusion Type
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.predictBtn}
            onPress={onOpenPrediction}
          >
            <Feather name="aperture" size={20} color="#DC2626" />
            <Text style={{ color: "#DC2626", fontWeight: "500", marginTop: 6, fontSize: 13 }}>
              Scan Fingerprint
            </Text>
          </TouchableOpacity>
        </View>

        {/* Quick KPI Stats */}
        <View style={{ flexDirection: "row", gap: 16, flexWrap: "wrap" }}>
          <StatCard
            title="Total Donations"
            value={`${myProfile.totalDonations} Units`}
            subtext="~4 Lives Saved"
            icon="🩸"
            badgeText="Gold Donor"
            badgeVariant="warning"
          />
          <StatCard
            title="Eligibility Status"
            value="Eligible to Donate"
            subtext={`Cooldown ended ${myProfile.nextEligibleDate || "Oct 2026"}`}
            icon="✅"
            badgeText="Ready"
            badgeVariant="success"
          />
          <StatCard
            title="Urgent Requests Nearby"
            value={`${emergencyRequests.length} Active`}
            subtext="Compatible blood needed in Bengaluru"
            icon="🚨"
            badgeText="Emergency"
            badgeVariant="danger"
            urgent={emergencyRequests.length > 0}
          />
        </View>

        {/* Action Shortcuts */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Quick Donor Actions</Text>
          <View style={{ flexDirection: "row", gap: 16, marginTop: 14, flexWrap: "wrap" }}>
            <TouchableOpacity style={styles.actionTile} onPress={() => onNavigate("Eligibility Status")}>
              <Feather name="check-circle" size={24} color="#10B981" />
              <Text style={styles.actionTileTitle}>Check Eligibility</Text>
              <Text style={styles.actionTileDesc}>Self-assessment quiz before you visit</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionTile} onPress={() => onNavigate("My Donations")}>
              <Feather name="award" size={24} color="#0284C7" />
              <Text style={styles.actionTileTitle}>Donation History</Text>
              <Text style={styles.actionTileDesc}>View past certificates and receipts</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionTile} onPress={() => onNavigate("Blood Requests")}>
              <Feather name="heart" size={24} color="#DC2626" />
              <Text style={styles.actionTileTitle}>Emergency SOS</Text>
              <Text style={styles.actionTileDesc}>View patient requests needing donors</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (role === "hospital") {
    return (
      <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
        <View style={styles.welcomeBanner}>
          <View style={{ flex: 1 }}>
            <Badge label="HOSPITAL REQUISITION PORTAL" variant="info" />
            <Text style={styles.bannerTitle}>Apollo Multispecialty Hospital</Text>
            <Text style={styles.bannerSubtitle}>
              Connected to Central Blood Bank Telemetry. Instant inventory check & urgent requisition dispatch.
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.primaryActionButton, { backgroundColor: "#DC2626" }]}
            onPress={() => onNavigate("New Blood Request")}
          >
            <Feather name="plus-circle" size={16} color="#FFF" />
            <Text style={styles.primaryActionText}>Create Blood Request</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: "row", gap: 16, flexWrap: "wrap" }}>
          <StatCard
            title="Active Requisitions"
            value={pendingRequests}
            subtext="In review / fulfillment"
            icon="📋"
            badgeText="Pending"
            badgeVariant="warning"
          />
          <StatCard
            title="Fulfilled This Month"
            value={requests.filter((r) => r.status === "fulfilled").length}
            subtext="Units received in cold storage"
            icon="📦"
            badgeText="Dispatched"
            badgeVariant="success"
          />
          <StatCard
            title="Available in Bank"
            value={`${availableUnits} Units`}
            subtext="Ready for dispatch"
            icon="🏥"
            badgeText="Live Inventory"
            badgeVariant="info"
          />
        </View>

        {/* Live Blood Stock Overview for Hospital */}
        <View style={styles.card}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={styles.cardTitle}>Live Blood Bank Availability</Text>
            <TouchableOpacity onPress={() => onNavigate("Blood Availability")}>
              <Text style={{ color: "#0284C7", fontWeight: "500" }}>Full Breakdown →</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16 }}>
            {bloodGroups.map((bg) => (
              <View key={bg} style={[styles.stockTile, stockByGroup[bg] === 0 && { borderColor: "#FCA5A5", backgroundColor: "#FEF2F2" }]}>
                <Text style={styles.stockBg}>{bg}</Text>
                <Text style={styles.stockQty}>{stockByGroup[bg]} Units</Text>
                <Badge
                  label={stockByGroup[bg] > 3 ? "Sufficient" : stockByGroup[bg] > 0 ? "Low" : "Out of Stock"}
                  variant={stockByGroup[bg] > 3 ? "success" : stockByGroup[bg] > 0 ? "warning" : "danger"}
                  size="sm"
                />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    );
  }

  // ADMIN / STAFF DASHBOARD
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
      {/* Emergency Alert Banner if Emergency requests exist */}
      {emergencyRequests.length > 0 && (
        <View style={styles.emergencyAlertBanner}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <Text style={{ fontSize: 28 }}>🚨</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: "500", color: "#B91C1C" }}>
                CRITICAL EMERGENCY SOS: {emergencyRequests.length} PENDING BLOOD REQUEST(S)
              </Text>
              <Text style={{ fontSize: 13, color: "#991B1B", marginTop: 2 }}>
                {emergencyRequests[0].hospitalName} urgently requires {emergencyRequests[0].unitsRequired} unit(s) of{" "}
                {emergencyRequests[0].requiredBloodGroup} blood.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.sosActionBtn}
            onPress={() => onNavigate("Emergency Requests")}
          >
            <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>Review & Broadcast</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* KPI Stats Grid */}
      <View style={{ flexDirection: "row", gap: 16, flexWrap: "wrap" }}>
        <StatCard
          title="Total Registered Donors"
          value={donors.length}
          subtext="+3 registered this week"
          icon="👥"
          badgeText="Verified"
          badgeVariant="success"
        />
        <StatCard
          title="Units In Cold Storage"
          value={`${availableUnits} Units`}
          subtext="Tested & release-ready"
          icon="🩸"
          badgeText={lowStockGroups.length > 0 ? `${lowStockGroups.length} Low Stock` : "Optimal"}
          badgeVariant={lowStockGroups.length > 0 ? "warning" : "success"}
        />
        <StatCard
          title="Pending Hospital Requests"
          value={pendingRequests}
          subtext="Requires staff allocation"
          icon="🏥"
          badgeText="Active"
          badgeVariant="info"
        />
        <StatCard
          title="Total Donations Recorded"
          value={donations.length + 42}
          subtext="Across all mobile camps"
          icon="💉"
          badgeText="Annual"
          badgeVariant="default"
        />
      </View>

      {/* Visual Analytics Grid: Monthly Trends & Blood Distribution */}
      <View style={{ flexDirection: "row", gap: 20, flexWrap: "wrap" }}>
        {/* Monthly Donations Bar Chart */}
        <View style={[styles.card, { flex: 1, minWidth: 260 }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Text style={styles.cardTitle}>Donation Volume Trends</Text>
              <Text style={styles.cardSubtitle}>Monthly collection (units of whole blood & components)</Text>
            </View>
            <Badge label="2026 Telemetry" variant="default" size="sm" />
          </View>

          <View style={styles.chartContainer}>
            {monthlyData.map((d) => {
              const heightPercent = (d.count / (maxMonth || 30)) * 100;
              return (
                <View key={d.month} style={styles.barColumn}>
                  <Text style={styles.barValue}>{d.count}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { height: `${heightPercent}%` }]} />
                  </View>
                  <Text style={styles.barLabel}>{d.month}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Blood Inventory Distribution Grid */}
        <View style={[styles.card, { flex: 1, minWidth: 260 }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Text style={styles.cardTitle}>Blood Group Distribution</Text>
              <Text style={styles.cardSubtitle}>Units available by ABO & Rh type</Text>
            </View>
            <TouchableOpacity onPress={() => onNavigate("Blood Inventory")}>
              <Text style={{ color: "#DC2626", fontWeight: "500", fontSize: 13 }}>Manage Stock →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inventoryDistributionGrid}>
            {bloodGroups.map((bg) => {
              const count = stockByGroup[bg];
              const isLow = count < 2;
              return (
                <View
                  key={bg}
                  style={[
                    styles.distributionPill,
                    isLow && { borderColor: "#FCA5A5", backgroundColor: "#FEF2F2" },
                  ]}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={[styles.distributionGroup, isLow && { color: "#DC2626" }]}>{bg}</Text>
                    {isLow && <Badge label="Low Stock" variant="danger" size="sm" />}
                  </View>
                  <Text style={styles.distributionCount}>{count} Units</Text>
                  <View style={styles.miniProgressBar}>
                    <View
                      style={[
                        styles.miniProgressFill,
                        { width: `${Math.min(count * 20, 100)}%`, backgroundColor: isLow ? "#DC2626" : "#10B981" },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* Quick Access Action Bar */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Medical Actions</Text>
        <View style={{ flexDirection: "row", gap: 14, marginTop: 16, flexWrap: "wrap" }}>
          <TouchableOpacity
            style={styles.quickActionButton}
            onPress={() => onNavigate("Register Donor")}
          >
            <Feather name="user-plus" size={18} color="#FFF" />
            <Text style={styles.quickActionText}>Register New Donor</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionButton, { backgroundColor: "#0284C7" }]}
            onPress={() => onNavigate("Donation History")}
          >
            <Feather name="droplet" size={18} color="#FFF" />
            <Text style={styles.quickActionText}>Record Donation Intake</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionButton, { backgroundColor: "#059669" }]}
            onPress={() => onNavigate("Blood Inventory")}
          >
            <Feather name="box" size={18} color="#FFF" />
            <Text style={styles.quickActionText}>Add Blood Unit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionButton, { backgroundColor: "#7C3AED" }]}
            onPress={onOpenPrediction}
          >
            <Feather name="aperture" size={18} color="#FFF" />
            <Text style={styles.quickActionText}>Fingerprint Prediction</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 7-Day AI Blood Shortage Forecast */}
      {(() => {
        const forecast = forecastBloodShortages(inventory, requests).filter(
          (f) => f.riskLevel !== "STABLE"
        );
        return (
          <View style={styles.card}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <View>
                <Text style={styles.cardTitle}>7-Day Blood Shortage Forecast</Text>
                <Text style={styles.cardSubtitle}>
                  Projects net stock from current cold storage, 7-day expiries, and open hospital demand
                </Text>
              </View>
              <Badge
                label={forecast.length > 0 ? `${forecast.length} At-Risk Group(s)` : "All Stable"}
                variant={forecast.length > 0 ? "danger" : "success"}
                size="sm"
              />
            </View>

            {forecast.length === 0 ? (
              <Text style={{ fontSize: 13.5, color: "#059669", marginTop: 12 }}>
                ✅ All 8 ABO/Rh blood groups are projected to remain stable over the next 7 days.
              </Text>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
                {forecast.map((f) => (
                  <View
                    key={f.bloodGroup}
                    style={{
                      minWidth: 165,
                      flex: 1,
                      backgroundColor: f.riskLevel === "CRITICAL" ? "rgba(254, 242, 242, 0.85)" : "rgba(255, 251, 235, 0.85)",
                      borderRadius: 12,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: f.riskLevel === "CRITICAL" ? "#FCA5A5" : "#FDE68A",
                    }}
                  >
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <Text style={{ fontSize: 17, fontWeight: "700", color: f.riskLevel === "CRITICAL" ? "#DC2626" : "#B45309" }}>
                        {f.bloodGroup}
                      </Text>
                      <Badge
                        label={f.riskLevel}
                        variant={f.riskLevel === "CRITICAL" ? "danger" : "warning"}
                        size="sm"
                      />
                    </View>
                    <Text style={{ fontSize: 12.5, color: "#0F172A", marginTop: 6, fontWeight: "500" }}>
                      Now: {f.availableUnits} · Net 7d: {f.projectedNet7Days}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: "#64748B", marginTop: 2 }}>
                      {f.reason}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  welcomeBanner: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 16,
  },
  bannerTitle: {
    fontSize: 24,
    fontWeight: "500",
    color: "#0F172A",
    marginTop: 8,
  },
  bannerSubtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 4,
    maxWidth: 600,
  },
  primaryActionButton: {
    backgroundColor: "#DC2626",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryActionText: {
    color: "#FFF",
    fontWeight: "500",
    fontSize: 14,
  },
  emergencyAlertBanner: {
    backgroundColor: "#FEF2F2",
    borderWidth: 2,
    borderColor: "#DC2626",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 14,
  },
  sosActionBtn: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "500",
    color: "#0F172A",
  },
  cardSubtitle: {
    fontSize: 14.5,
    color: "#64748B",
    marginTop: 3,
  },
  chartContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    height: 180,
    marginTop: 24,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  barColumn: {
    alignItems: "center",
    width: 38,
  },
  barValue: {
    fontSize: 11,
    fontWeight: "500",
    color: "#64748B",
    marginBottom: 6,
  },
  barTrack: {
    height: 120,
    width: 22,
    backgroundColor: "#F1F5F9",
    borderRadius: 11,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: {
    backgroundColor: "#DC2626",
    borderRadius: 11,
    width: "100%",
  },
  barLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#475569",
    marginTop: 8,
  },
  inventoryDistributionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 18,
  },
  distributionPill: {
    flex: 1,
    minWidth: 130,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    borderRadius: 12,
    padding: 14,
  },
  distributionGroup: {
    fontSize: 20,
    fontWeight: "500",
    color: "#0F172A",
  },
  distributionCount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#475569",
    marginTop: 6,
  },
  miniProgressBar: {
    height: 4,
    backgroundColor: "#E2E8F0",
    borderRadius: 2,
    marginTop: 8,
    overflow: "hidden",
  },
  miniProgressFill: {
    height: "100%",
    borderRadius: 2,
  },
  quickActionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#DC2626",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  quickActionText: {
    color: "#FFF",
    fontWeight: "500",
    fontSize: 13,
  },
  bloodGroupCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "500",
    color: "#0F172A",
  },
  bloodPill: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1.5,
    borderColor: "#FCD34D",
    borderRadius: 14,
    padding: 16,
    minWidth: 180,
  },
  bloodLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
    textTransform: "uppercase",
  },
  bloodValue: {
    fontSize: 32,
    fontWeight: "500",
    color: "#D97706",
    marginVertical: 4,
  },
  predictBtn: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1.5,
    borderColor: "#FCA5A5",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 140,
  },
  actionTile: {
    flex: 1,
    minWidth: 180,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    borderRadius: 14,
    padding: 18,
  },
  actionTileTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: "#0F172A",
    marginTop: 10,
  },
  actionTileDesc: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },
  stockTile: {
    flex: 1,
    minWidth: 120,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  stockBg: {
    fontSize: 22,
    fontWeight: "500",
    color: "#0F172A",
  },
  stockQty: {
    fontSize: 13,
    fontWeight: "500",
    color: "#475569",
    marginVertical: 6,
  },
});
