import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  getDonations,
  getInventory,
  getBloodRequests,
  getDonors,
} from "../../../services/donorService";
import { Badge, MedicalTheme } from "../DonorUIComponents";

export default function ReportsView() {
  const [activeTab, setActiveTab] = useState<"donations" | "inventory" | "requests" | "donors">("donations");
  const [donations, setDonations] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [donors, setDonors] = useState<any[]>([]);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    const [don, inv, req, dnr] = await Promise.all([
      getDonations(),
      getInventory(),
      getBloodRequests(),
      getDonors(),
    ]);
    setDonations(don);
    setInventory(inv);
    setRequests(req);
    setDonors(dnr);
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      Alert.alert("Empty Dataset", "There are no records to export.");
      return;
    }

    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(",")];

    for (const row of data) {
      const values = headers.map((header) => {
        const val = row[header];
        if (typeof val === "object" && val !== null) {
          return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
        }
        return `"${String(val ?? "").replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(","));
    }

    const csvContent = csvRows.join("\n");

    if (Platform.OS === "web") {
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      Alert.alert("Export Completed! 📊", `Downloaded ${filename}.csv.`);
    } else {
      Alert.alert("CSV Export Generated", `Generated ${csvRows.length - 1} rows for ${filename}.`);
    }
  };

  const tabs = [
    { id: "donations", label: "Donations Ledger", icon: "droplet", count: donations.length },
    { id: "inventory", label: "Blood Inventory Stock", icon: "box", count: inventory.length },
    { id: "requests", label: "Hospital Requisitions", icon: "activity", count: requests.length },
    { id: "donors", label: "Registered Donors", icon: "users", count: donors.length },
  ] as const;

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
      {/* Title */}
      <View style={styles.headerRow}>
        <View>
          <Badge label="AUDIT & COMPLIANCE" variant="info" />
          <Text style={styles.title}>Clinical Reports & Data Export</Text>
          <Text style={styles.subtitle}>
            Official telemetric summaries, ledger audits, and one-click regulatory CSV download.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.exportBtn}
          onPress={() => {
            if (activeTab === "donations") exportCSV(donations, "BioPrint_Donations_Report");
            else if (activeTab === "inventory") exportCSV(inventory, "BioPrint_Inventory_Report");
            else if (activeTab === "requests") exportCSV(requests, "BioPrint_Hospital_Requests");
            else exportCSV(donors, "BioPrint_Donor_Directory");
          }}
        >
          <Feather name="download" size={16} color="#FFF" />
          <Text style={styles.exportBtnText}>Export Active Tab to CSV</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabButton, active && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Feather
                name={tab.icon as any}
                size={18}
                color={active ? "#DC2626" : "#64748B"}
              />
              <Text style={[styles.tabButtonText, active && styles.tabButtonTextActive]}>
                {tab.label}
              </Text>
              <Badge label={`${tab.count}`} variant={active ? "primary" : "default"} size="sm" />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Active Tab Preview */}
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <Text style={styles.previewTitle}>
            Previewing: {tabs.find((t) => t.id === activeTab)?.label}
          </Text>
          <Text style={styles.previewSubtitle}>
            Showing live verified records currently in system database
          </Text>
        </View>

        {activeTab === "donations" && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={[styles.table, { minWidth: 660, flex: 1 }]}>
            <View style={styles.thRow}>
              <Text style={[styles.th, { flex: 1.5 }]}>DONATION ID</Text>
              <Text style={[styles.th, { flex: 2 }]}>DONOR NAME</Text>
              <Text style={[styles.th, { flex: 1 }]}>GROUP</Text>
              <Text style={[styles.th, { flex: 1.5 }]}>DATE</Text>
              <Text style={[styles.th, { flex: 1.5 }]}>STAFF</Text>
            </View>
            {donations.map((d) => (
              <View key={d.id} style={styles.tr}>
                <Text style={[styles.td, { flex: 1.5, fontWeight: "500" }]}>{d.donationId}</Text>
                <Text style={[styles.td, { flex: 2 }]}>{d.donorName}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{d.bloodGroup}</Text>
                <Text style={[styles.td, { flex: 1.5 }]}>{d.donationDate}</Text>
                <Text style={[styles.td, { flex: 1.5 }]}>{d.staffName}</Text>
              </View>
            ))}
          </View>
          </ScrollView>
        )}

        {activeTab === "inventory" && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={[styles.table, { minWidth: 660, flex: 1 }]}>
            <View style={styles.thRow}>
              <Text style={[styles.th, { flex: 1.5 }]}>UNIT ID</Text>
              <Text style={[styles.th, { flex: 1 }]}>GROUP</Text>
              <Text style={[styles.th, { flex: 2 }]}>COMPONENT</Text>
              <Text style={[styles.th, { flex: 2 }]}>LOCATION</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>STATUS</Text>
            </View>
            {inventory.map((i) => (
              <View key={i.id} style={styles.tr}>
                <Text style={[styles.td, { flex: 1.5, fontWeight: "500" }]}>{i.unitId}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{i.bloodGroup}</Text>
                <Text style={[styles.td, { flex: 2 }]}>{i.componentType}</Text>
                <Text style={[styles.td, { flex: 2 }]}>{i.storageLocation}</Text>
                <Text style={[styles.td, { flex: 1.2 }]}>{i.status.toUpperCase()}</Text>
              </View>
            ))}
          </View>
          </ScrollView>
        )}

        {activeTab === "requests" && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={[styles.table, { minWidth: 680, flex: 1 }]}>
            <View style={styles.thRow}>
              <Text style={[styles.th, { flex: 1.5 }]}>REQ ID</Text>
              <Text style={[styles.th, { flex: 2 }]}>HOSPITAL</Text>
              <Text style={[styles.th, { flex: 1 }]}>GROUP</Text>
              <Text style={[styles.th, { flex: 1 }]}>UNITS</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>URGENCY</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>STATUS</Text>
            </View>
            {requests.map((r) => (
              <View key={r.id} style={styles.tr}>
                <Text style={[styles.td, { flex: 1.5, fontWeight: "500" }]}>{r.requestId}</Text>
                <Text style={[styles.td, { flex: 2 }]}>{r.hospitalName}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{r.requiredBloodGroup}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{r.unitsRequired}</Text>
                <Text style={[styles.td, { flex: 1.2, color: r.urgency === "EMERGENCY" ? "#DC2626" : "#0F172A" }]}>
                  {r.urgency}
                </Text>
                <Text style={[styles.td, { flex: 1.2 }]}>{r.status.toUpperCase()}</Text>
              </View>
            ))}
          </View>
          </ScrollView>
        )}

        {activeTab === "donors" && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={[styles.table, { minWidth: 680, flex: 1 }]}>
            <View style={styles.thRow}>
              <Text style={[styles.th, { flex: 1.2 }]}>DONOR ID</Text>
              <Text style={[styles.th, { flex: 2 }]}>FULL NAME</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>PREDICTED</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>CONFIRMED</Text>
              <Text style={[styles.th, { flex: 1.5 }]}>CITY</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>STATUS</Text>
            </View>
            {donors.map((d) => (
              <View key={d.id} style={styles.tr}>
                <Text style={[styles.td, { flex: 1.2, fontWeight: "500" }]}>{d.id}</Text>
                <Text style={[styles.td, { flex: 2 }]}>{d.fullName}</Text>
                <Text style={[styles.td, { flex: 1.2, color: "#D97706" }]}>{d.predictedBloodGroup || "N/A"}</Text>
                <Text style={[styles.td, { flex: 1.2, color: "#16A34A", fontWeight: "500" }]}>
                  {d.confirmedBloodGroup || "Pending"}
                </Text>
                <Text style={[styles.td, { flex: 1.5 }]}>{d.city}</Text>
                <Text style={[styles.td, { flex: 1.2 }]}>{d.eligibilityStatus}</Text>
              </View>
            ))}
          </View>
          </ScrollView>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "500",
    color: "#0F172A",
    marginTop: 4,
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    marginTop: 4,
  },
  exportBtn: {
    backgroundColor: "#16A34A",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  exportBtnText: {
    color: "#FFF",
    fontWeight: "500",
    fontSize: 13,
  },
  tabButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderWidth: 1.5,
    borderColor: "rgba(148, 163, 184, 0.14)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tabButtonActive: {
    borderColor: "#DC2626",
    backgroundColor: "#FEF2F2",
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#475569",
  },
  tabButtonTextActive: {
    color: "#DC2626",
    fontWeight: "500",
  },
  previewCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    overflow: "hidden",
  },
  previewHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    backgroundColor: "rgba(255, 255, 255, 0.42)",
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#0F172A",
  },
  previewSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  table: {},
  thRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  th: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
  tr: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    alignItems: "center",
  },
  td: {
    fontSize: 15.5,
    color: "#0F172A",
  },
});
