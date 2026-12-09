import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { getDonors } from "../../../services/donorService";
import { DonorProfile, BloodGroup } from "../../../types/donor";
import { Badge, MedicalTheme } from "../DonorUIComponents";

export default function DonorsView({
  onSelectDonor,
  onRegisterClick,
}: {
  onSelectDonor: (donor: DonorProfile) => void;
  onRegisterClick: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("ALL");

  useEffect(() => {
    loadDonors();
  }, []);

  const loadDonors = async () => {
    setLoading(true);
    const data = await getDonors();
    setDonors(data);
    setLoading(false);
  };

  const bloodGroups = ["ALL", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const filteredDonors = donors.filter((d) => {
    const matchesSearch =
      d.fullName.toLowerCase().includes(search.toLowerCase()) ||
      d.city.toLowerCase().includes(search.toLowerCase()) ||
      d.phone.includes(search);
    const matchesGroup =
      selectedGroup === "ALL" ||
      d.confirmedBloodGroup === selectedGroup ||
      d.predictedBloodGroup === selectedGroup;
    return matchesSearch && matchesGroup;
  });

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Donor Directory</Text>
          <Text style={styles.subtitle}>
            Manage registered donors, verification status, and blood group profiles.
          </Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={onRegisterClick}>
          <Feather name="user-plus" size={16} color="#FFF" />
          <Text style={styles.addBtnText}>Register New Donor</Text>
        </TouchableOpacity>
      </View>

      {/* Filters & Search */}
      <View style={styles.filterCard}>
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color="#94A3B8" />
          <TextInput
            placeholder="Search by donor name, city, or phone number..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            style={styles.input}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 14 }}>
          {bloodGroups.map((group) => {
            const active = selectedGroup === group;
            return (
              <TouchableOpacity
                key={group}
                style={[styles.groupFilterPill, active && styles.groupFilterPillActive]}
                onPress={() => setSelectedGroup(group)}
              >
                <Text style={[styles.groupFilterText, active && styles.groupFilterTextActive]}>
                  {group}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Donors Table */}
      {loading ? (
        <ActivityIndicator size="large" color={MedicalTheme.primary} style={{ marginTop: 40 }} />
      ) : filteredDonors.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={{ fontSize: 36 }}>🔍</Text>
          <Text style={styles.emptyTitle}>No matching donors found</Text>
          <Text style={styles.emptyDesc}>Try adjusting your search criteria or register a new donor.</Text>
        </View>
      ) : (
        <View style={styles.tableCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
            <View style={{ minWidth: 760, flex: 1 }}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.th, { flex: 2 }]}>DONOR NAME / ID</Text>
            <Text style={[styles.th, { flex: 1.5 }]}>BLOOD GROUPS</Text>
            <Text style={[styles.th, { flex: 1.5 }]}>LOCATION</Text>
            <Text style={[styles.th, { flex: 1.2 }]}>ELIGIBILITY</Text>
            <Text style={[styles.th, { flex: 1 }]}>DONATIONS</Text>
            <Text style={[styles.th, { flex: 1, textAlign: "right" }]}>ACTION</Text>
          </View>

          {filteredDonors.map((donor) => {
            const isEligible = donor.eligibilityStatus === "ELIGIBLE";
            return (
              <View key={donor.id} style={styles.tableRow}>
                {/* Donor Name & Contact */}
                <View style={{ flex: 2 }}>
                  <Text style={styles.donorName}>{donor.fullName}</Text>
                  <Text style={styles.donorMeta}>
                    {donor.id} · {donor.age} yrs · {donor.gender}
                  </Text>
                  <Text style={styles.donorPhone}>{donor.phone}</Text>
                </View>

                {/* Dual Blood Group Badges */}
                <View style={{ flex: 1.5, gap: 4 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={{ fontSize: 11, color: "#64748B", fontWeight: "500" }}>Predicted:</Text>
                    <Badge label={donor.predictedBloodGroup || "N/A"} variant="warning" size="sm" />
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={{ fontSize: 11, color: "#059669", fontWeight: "500" }}>Confirmed:</Text>
                    <Badge
                      label={donor.confirmedBloodGroup || "Pending"}
                      variant={donor.confirmedBloodGroup ? "success" : "default"}
                      size="sm"
                    />
                  </View>
                </View>

                {/* Location */}
                <View style={{ flex: 1.5 }}>
                  <Text style={styles.donorCity}>{donor.city}</Text>
                  <Text style={styles.donorState}>{donor.state || "Karnataka"}</Text>
                </View>

                {/* Eligibility */}
                <View style={{ flex: 1.2 }}>
                  <Badge
                    label={isEligible ? "ELIGIBLE" : "DEFERRED"}
                    variant={isEligible ? "success" : "danger"}
                  />
                  {donor.nextEligibleDate && !isEligible && (
                    <Text style={{ fontSize: 11, color: "#DC2626", marginTop: 4, fontWeight: "600" }}>
                      Eligible: {donor.nextEligibleDate}
                    </Text>
                  )}
                </View>

                {/* Donations count */}
                <View style={{ flex: 1 }}>
                  <Text style={styles.donationsCount}>{donor.totalDonations || 0} units</Text>
                  <Text style={styles.donorMeta}>
                    {donor.lastDonationDate ? `Last: ${donor.lastDonationDate}` : "Never"}
                  </Text>
                </View>

                {/* Action button */}
                <View style={{ flex: 1, alignItems: "flex-end" }}>
                  <TouchableOpacity
                    style={styles.viewBtn}
                    onPress={() => onSelectDonor(donor)}
                  >
                    <Text style={styles.viewBtnText}>View Profile</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
            </View>
          </ScrollView>
        </View>
      )}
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
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    marginTop: 4,
  },
  addBtn: {
    backgroundColor: "#DC2626",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addBtnText: {
    color: "#FFF",
    fontWeight: "500",
    fontSize: 13,
  },
  filterCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    color: "#0F172A",
    outlineWidth: 0 as any,
  },
  groupFilterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  groupFilterPillActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  groupFilterText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#475569",
  },
  groupFilterTextActive: {
    color: "#FFFFFF",
  },
  tableCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    overflow: "hidden",
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  th: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  donorName: {
    fontSize: 15.5,
    fontWeight: "500",
    color: "#0F172A",
  },
  donorMeta: {
    fontSize: 13.5,
    color: "#64748B",
    marginTop: 2,
  },
  donorPhone: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0284C7",
    marginTop: 2,
  },
  donorCity: {
    fontSize: 14,
    fontWeight: "500",
    color: "#0F172A",
  },
  donorState: {
    fontSize: 13.5,
    color: "#64748B",
  },
  donationsCount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#0F172A",
  },
  viewBtn: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  viewBtnText: {
    color: "#DC2626",
    fontWeight: "500",
    fontSize: 12,
  },
  emptyState: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 40,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "500",
    color: "#0F172A",
    marginTop: 12,
  },
  emptyDesc: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
  },
});
