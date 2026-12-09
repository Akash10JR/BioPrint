import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { checkEligibility } from "../../../services/donorService";
import { Badge, MedicalTheme } from "../DonorUIComponents";

export default function EligibilityView({
  onScheduleClick,
}: {
  onScheduleClick?: () => void;
}) {
  const [age, setAge] = useState("26");
  const [weightKg, setWeightKg] = useState("65");
  const [hemoglobinGdl, setHemoglobinGdl] = useState("13.8");
  const [lastDonationDate, setLastDonationDate] = useState("2026-06-15");

  // Deferrals
  const [hasInfection, setHasInfection] = useState(false);
  const [hasTattoo, setHasTattoo] = useState(false);
  const [hasSurgery, setHasSurgery] = useState(false);
  const [onAntibiotics, setOnAntibiotics] = useState(false);

  const medicalConditions: string[] = [];
  if (hasInfection) medicalConditions.push("Active infection or fever");
  if (hasTattoo) medicalConditions.push("Tattoo/piercing within 6 months");
  if (hasSurgery) medicalConditions.push("Major surgery within 6 months");
  if (onAntibiotics) medicalConditions.push("Currently taking antibiotic course");

  const result = checkEligibility({
    age: parseInt(age) || 0,
    weightKg: parseFloat(weightKg) || 0,
    hemoglobinGdl: parseFloat(hemoglobinGdl) || 0,
    lastDonationDate: lastDonationDate || undefined,
    medicalConditions,
  });

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24, maxWidth: 900, alignSelf: "center", width: "100%" }}>
      <View>
        <Badge label="CLINICAL PROTOCOL" variant="info" />
        <Text style={styles.title}>Donor Eligibility Self-Assessment</Text>
        <Text style={styles.subtitle}>
          Standard regulatory blood donation criteria (WHO & National Blood Transfusion Council guidelines).
        </Text>
      </View>

      {/* Real-time Verdict Card */}
      <View
        style={[
          styles.verdictCard,
          {
            borderColor: result.isEligible ? "#10B981" : "#DC2626",
            backgroundColor: result.isEligible ? "#F0FDF4" : "#FEF2F2",
          },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Text style={{ fontSize: 36 }}>{result.isEligible ? "✅" : "⚠️"}</Text>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "500",
                color: result.isEligible ? "#15803D" : "#B91C1C",
              }}
            >
              {result.isEligible ? "Status: ELIGIBLE TO DONATE" : "Status: CURRENTLY DEFERRED"}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: result.isEligible ? "#166534" : "#991B1B",
                marginTop: 2,
              }}
            >
              {result.isEligible
                ? "You fulfill all biological and interval prerequisites to donate whole blood safely."
                : "You do not meet one or more required clinical thresholds at this time."}
            </Text>
          </View>
        </View>

        {!result.isEligible && result.reasons.length > 0 && (
          <View style={styles.reasonsList}>
            <Text style={{ fontSize: 13, fontWeight: "500", color: "#991B1B" }}>
              Identified Deferral Reasons:
            </Text>
            {result.reasons.map((r, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 4 }}>
                <Text style={{ color: "#DC2626", fontWeight: "500" }}>•</Text>
                <Text style={{ fontSize: 13, color: "#991B1B", flex: 1, lineHeight: 18 }}>{r}</Text>
              </View>
            ))}
          </View>
        )}

        {result.isEligible && onScheduleClick && (
          <TouchableOpacity style={styles.scheduleBtn} onPress={onScheduleClick}>
            <Feather name="calendar" size={16} color="#FFF" />
            <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>
              Schedule Donation Appointment Now
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Criteria Checklist Cards */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Biological Thresholds</Text>
        <View style={styles.grid}>
          {/* Age */}
          <View style={styles.inputBox}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={styles.label}>Age (Years) *</Text>
              <Text style={styles.rule}>Min 18 — Max 65</Text>
            </View>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={setAge}
              keyboardType="numeric"
            />
            <Text style={result.criteria.ageValid ? styles.passText : styles.failText}>
              {result.criteria.ageValid ? "✓ Meets age requirement" : "✗ Must be 18 to 65"}
            </Text>
          </View>

          {/* Weight */}
          <View style={styles.inputBox}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={styles.label}>Weight (kg) *</Text>
              <Text style={styles.rule}>Min 50 kg</Text>
            </View>
            <TextInput
              style={styles.input}
              value={weightKg}
              onChangeText={setWeightKg}
              keyboardType="numeric"
            />
            <Text style={result.criteria.weightValid ? styles.passText : styles.failText}>
              {result.criteria.weightValid ? "✓ Meets weight standard" : "✗ Must be at least 50 kg"}
            </Text>
          </View>

          {/* Hemoglobin */}
          <View style={styles.inputBox}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={styles.label}>Hemoglobin Level (g/dL) *</Text>
              <Text style={styles.rule}>Min 12.5 g/dL</Text>
            </View>
            <TextInput
              style={styles.input}
              value={hemoglobinGdl}
              onChangeText={setHemoglobinGdl}
              keyboardType="numeric"
            />
            <Text style={result.criteria.hemoglobinValid ? styles.passText : styles.failText}>
              {result.criteria.hemoglobinValid ? "✓ Adequate hemoglobin" : "✗ Minimum 12.5 g/dL"}
            </Text>
          </View>

          {/* Last Donation Date */}
          <View style={styles.inputBox}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={styles.label}>Date of Last Donation</Text>
              <Text style={styles.rule}>90-Day Cooldown</Text>
            </View>
            <TextInput
              style={styles.input}
              value={lastDonationDate}
              onChangeText={setLastDonationDate}
              placeholder="YYYY-MM-DD"
            />
            <Text style={result.criteria.cooldownValid ? styles.passText : styles.failText}>
              {result.criteria.cooldownValid
                ? "✓ 90-day cooldown satisfied"
                : `✗ Active cooldown (Next: ${result.nextEligibleDate})`}
            </Text>
          </View>
        </View>
      </View>

      {/* Health Questionnaire */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Medical & Temporary Deferrals</Text>
        <Text style={{ fontSize: 13, color: "#64748B", marginTop: 4 }}>
          Toggle any temporary condition that applies today:
        </Text>

        <View style={{ gap: 12, marginTop: 14 }}>
          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setHasInfection(!hasInfection)}
          >
            <Feather
              name={hasInfection ? "check-square" : "square"}
              size={20}
              color={hasInfection ? "#DC2626" : "#94A3B8"}
            />
            <Text style={styles.toggleText}>Active fever, flu, throat infection, or cough.</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setOnAntibiotics(!onAntibiotics)}
          >
            <Feather
              name={onAntibiotics ? "check-square" : "square"}
              size={20}
              color={onAntibiotics ? "#DC2626" : "#94A3B8"}
            />
            <Text style={styles.toggleText}>Currently completing a course of oral or IV antibiotics.</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setHasTattoo(!hasTattoo)}
          >
            <Feather
              name={hasTattoo ? "check-square" : "square"}
              size={20}
              color={hasTattoo ? "#DC2626" : "#94A3B8"}
            />
            <Text style={styles.toggleText}>Tattoo, ear/body piercing within the last 6 months.</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setHasSurgery(!hasSurgery)}
          >
            <Feather
              name={hasSurgery ? "check-square" : "square"}
              size={20}
              color={hasSurgery ? "#DC2626" : "#94A3B8"}
            />
            <Text style={styles.toggleText}>Underwent major dental or surgical operation within 6 months.</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: "500",
    color: "#0F172A",
    marginTop: 6,
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    marginTop: 4,
  },
  verdictCard: {
    borderRadius: 16,
    borderWidth: 2,
    padding: 22,
  },
  reasonsList: {
    marginTop: 16,
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    padding: 14,
    borderRadius: 10,
  },
  scheduleBtn: {
    backgroundColor: "#16A34A",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 16,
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginTop: 16,
  },
  inputBox: {
    flex: 1,
    minWidth: 240,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#334155",
  },
  rule: {
    fontSize: 11,
    fontWeight: "500",
    color: "#64748B",
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    fontWeight: "500",
    color: "#0F172A",
    marginTop: 8,
  },
  passText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#059669",
    marginTop: 6,
  },
  failText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#DC2626",
    marginTop: 6,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleText: {
    fontSize: 14.5,
    color: "#334155",
  },
});
