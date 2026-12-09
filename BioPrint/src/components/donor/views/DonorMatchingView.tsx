import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { getDonors, CAN_RECEIVE_FROM, BLOOD_COMPATIBILITY } from "../../../services/donorService";
import { DonorProfile, BloodGroup } from "../../../types/donor";
import { MedicalTheme, Badge } from "../DonorUIComponents";

export default function DonorMatchingView() {
  const [targetGroup, setTargetGroup] = useState<BloodGroup>("O-");
  const [cityFilter, setCityFilter] = useState("Bengaluru");
  const [onlyEligible, setOnlyEligible] = useState(true);
  const [donors, setDonors] = useState<DonorProfile[]>([]);

  useEffect(() => {
    loadDonors();
  }, []);

  const loadDonors = async () => {
    const data = await getDonors();
    setDonors(data);
  };

  const compatibleDonorGroups = CAN_RECEIVE_FROM[targetGroup] || [targetGroup];

  const matchedDonors = donors.filter((d) => {
    const donorGroup = (d.confirmedBloodGroup || d.predictedBloodGroup) as BloodGroup;
    const isCompatible = compatibleDonorGroups.includes(donorGroup);
    const matchesCity = !cityFilter.trim() || d.city.toLowerCase().includes(cityFilter.trim().toLowerCase());
    const matchesEligibility = !onlyEligible || d.eligibilityStatus === "ELIGIBLE";
    return isCompatible && matchesCity && matchesEligibility;
  });

  const bloodGroups: BloodGroup[] = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
      {/* Title */}
      <View>
        <Badge label="COMPATIBILITY ENGINE" variant="primary" />
        <Text style={styles.title}>Intelligent Donor Matching</Text>
        <Text style={styles.subtitle}>
          Scientific ABO & Rh compatibility matching for emergency transfusions and recipient requests.
        </Text>
      </View>

      {/* Recipient Blood Group Selector */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>1. Select Recipient / Patient Blood Group</Text>
        <Text style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>
          Identify all safe compatible donor blood groups based on antigen-antibody profile:
        </Text>

        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
          {bloodGroups.map((bg) => {
            const active = targetGroup === bg;
            return (
              <TouchableOpacity
                key={bg}
                style={[styles.groupSelectPill, active && styles.groupSelectPillActive]}
                onPress={() => setTargetGroup(bg)}
              >
                <Text style={[styles.groupSelectText, active && styles.groupSelectTextActive]}>
                  {bg}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Compatibility Matrix Visualizer */}
        <View style={styles.matrixBox}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text style={{ fontSize: 24 }}>🩸</Text>
            <View>
              <Text style={{ fontSize: 15, fontWeight: "500", color: "#0F172A" }}>
                Patient: {targetGroup}
              </Text>
              <Text style={{ fontSize: 12, color: "#64748B" }}>
                {targetGroup === "AB+"
                  ? "Universal Recipient — Can safely receive red blood cells from any blood group."
                  : targetGroup === "O-"
                  ? "Strict Recipient — Can only safely receive pure O- negative blood."
                  : `Can safely receive blood from: ${compatibleDonorGroups.join(", ")}`}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <Text style={{ fontSize: 12, fontWeight: "500", color: "#334155", alignSelf: "center" }}>
              COMPATIBLE DONOR GROUPS:
            </Text>
            {compatibleDonorGroups.map((cg) => (
              <Badge key={cg} label={cg} variant="success" />
            ))}
          </View>
        </View>
      </View>

      {/* 2. City & Filter Controls */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>2. Location & Availability Filters</Text>
        <View style={{ flexDirection: "row", gap: 16, marginTop: 12, flexWrap: "wrap" }}>
          <View style={{ flex: 1, minWidth: 240 }}>
            <Text style={styles.label}>City Proximity Filter</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Bengaluru, Mumbai, Delhi..."
              value={cityFilter}
              onChangeText={setCityFilter}
            />
          </View>

          <View style={{ flex: 1, minWidth: 240, justifyContent: "center" }}>
            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setOnlyEligible(!onlyEligible)}
            >
              <Feather
                name={onlyEligible ? "check-square" : "square"}
                size={22}
                color={onlyEligible ? "#16A34A" : "#94A3B8"}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "500", color: "#0F172A" }}>
                  Only Show Currently Eligible Donors
                </Text>
                <Text style={{ fontSize: 12, color: "#64748B" }}>
                  Hides donors currently on 90-day cooldown or temporary deferral
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 3. Matching Donors Results */}
      <View style={styles.tableCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={{ minWidth: 700, flex: 1 }}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { flex: 2 }]}>MATCHED DONOR</Text>
          <Text style={[styles.th, { flex: 1.2 }]}>BLOOD GROUP</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>CITY / LOCATION</Text>
          <Text style={[styles.th, { flex: 1.2 }]}>STATUS</Text>
          <Text style={[styles.th, { flex: 1.5, textAlign: "right" }]}>DIRECT CONTACT</Text>
        </View>

        {matchedDonors.length === 0 ? (
          <View style={{ padding: 40, alignItems: "center" }}>
            <Text style={{ fontSize: 32 }}>🔍</Text>
            <Text style={{ fontSize: 16, fontWeight: "500", color: "#0F172A", marginTop: 8 }}>
              No compatible donors found
            </Text>
            <Text style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>
              Try clearing the city filter or toggle eligible status.
            </Text>
          </View>
        ) : (
          matchedDonors.map((d) => {
            const isEligible = d.eligibilityStatus === "ELIGIBLE";
            return (
              <View key={d.id} style={styles.tableRow}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.rowTitle}>{d.fullName}</Text>
                  <Text style={styles.rowSub}>
                    ID: {d.id} · {d.age} yrs · {d.gender}
                  </Text>
                </View>

                <View style={{ flex: 1.2, gap: 2 }}>
                  <Badge label={d.confirmedBloodGroup || d.predictedBloodGroup || "O+"} variant="success" />
                  <Text style={{ fontSize: 10, color: "#64748B" }}>
                    {d.isLabVerified ? "Lab Confirmed" : "AI Predicted"}
                  </Text>
                </View>

                <View style={{ flex: 1.5 }}>
                  <Text style={styles.rowTitle}>{d.city}</Text>
                  <Text style={styles.rowSub}>{d.state || "Karnataka"}</Text>
                </View>

                <View style={{ flex: 1.2 }}>
                  <Badge
                    label={isEligible ? "ELIGIBLE" : "DEFERRED"}
                    variant={isEligible ? "success" : "danger"}
                    size="sm"
                  />
                </View>

                <View style={{ flex: 1.5, alignItems: "flex-end" }}>
                  <TouchableOpacity
                    style={styles.contactBtn}
                    onPress={() => alert(`Connecting to donor coordinator for ${d.fullName} (${d.phone})`)}
                  >
                    <Feather name="phone-call" size={14} color="#0284C7" />
                    <Text style={styles.contactBtnText}>Contact Donor</Text>
                  </TouchableOpacity>
                  <Text style={{ fontSize: 10, color: "#94A3B8", marginTop: 2 }}>
                    Privacy protected
                  </Text>
                </View>
              </View>
            );
          })
        )}
          </View>
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "500",
    color: "#0F172A",
  },
  groupSelectPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
  },
  groupSelectPillActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  groupSelectText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#334155",
  },
  groupSelectTextActive: {
    color: "#FFF",
  },
  matrixBox: {
    marginTop: 18,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#334155",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15.5,
    color: "#0F172A",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
  },
  tableCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    overflow: "hidden",
  },
  tableHeader: {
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
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  rowTitle: {
    fontSize: 15.5,
    fontWeight: "500",
    color: "#0F172A",
  },
  rowSub: {
    fontSize: 13.5,
    color: "#64748B",
    marginTop: 2,
  },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F0F9FF",
    borderWidth: 1,
    borderColor: "#BAE6FD",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#0284C7",
  },
});
