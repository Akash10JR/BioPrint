import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  getDonorById,
  updateDonor,
  getDonationsByDonor,
  getAppointments,
  computeDonorImpact,
} from "../../../services/donorService";
import { generateDonorCertificatePDF } from "../../../services/pdfService";
import { DonorProfile, DonationRecord, Appointment, BloodGroup } from "../../../types/donor";
import { MedicalTheme, Badge, StatCard, DonorQrPassCard } from "../DonorUIComponents";

export default function DonorProfileView({
  donorId,
  onBack,
  onScheduleClick,
  onRegisterClick,
}: {
  donorId: string;
  onBack?: () => void;
  onScheduleClick?: () => void;
  onRegisterClick?: () => void;
}) {
  const [donor, setDonor] = useState<DonorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Edit fields
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editGender, setEditGender] = useState<"Male" | "Female" | "Other">("Male");
  const [editCity, setEditCity] = useState("");
  const [editState, setEditState] = useState("");
  const [editPincode, setEditPincode] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editEmergencyName, setEditEmergencyName] = useState("");
  const [editEmergencyPhone, setEditEmergencyPhone] = useState("");
  const [editConfirmedGroup, setEditConfirmedGroup] = useState<BloodGroup | undefined>(undefined);

  useEffect(() => {
    loadDonorProfile();
  }, [donorId]);

  const loadDonorProfile = async () => {
    setLoading(true);
    const d = await getDonorById(donorId);
    if (d) {
      setDonor(d);
      setEditName(d.fullName || "");
      setEditPhone(d.phone || "");
      setEditDob(d.dob || "1998-05-15");
      setEditGender(d.gender || "Male");
      setEditCity(d.city || "");
      setEditState(d.state || "");
      setEditPincode(d.pincode || "");
      setEditAddress(d.address || "");
      setEditEmergencyName(d.emergencyContactName || "");
      setEditEmergencyPhone(d.emergencyContactPhone || "");
      setEditConfirmedGroup(d.confirmedBloodGroup);
    } else {
      setDonor(null);
    }
    const pastDonations = await getDonationsByDonor(donorId);
    setDonations(pastDonations);
    const allAppts = await getAppointments();
    setAppointments(allAppts.filter((a) => a.donorId === donorId));
    setLoading(false);
  };

  const handleSaveProfile = async () => {
    if (!donor) return;
    try {
      await updateDonor(donor.id, {
        fullName: editName.trim() || donor.fullName,
        phone: editPhone.trim(),
        dob: editDob.trim() || donor.dob,
        gender: editGender,
        city: editCity.trim(),
        state: editState.trim(),
        pincode: editPincode.trim(),
        address: editAddress.trim(),
        emergencyContactName: editEmergencyName.trim(),
        emergencyContactPhone: editEmergencyPhone.trim(),
        confirmedBloodGroup: editConfirmedGroup,
        isLabVerified: !!editConfirmedGroup,
      });
      setIsEditing(false);
      setSaveMessage("Profile updated successfully!");
      setTimeout(() => setSaveMessage(null), 3000);
      loadDonorProfile();
    } catch {
      setSaveMessage("Could not update profile.");
    }
  };

  if (loading) {
    return (
      <View style={{ padding: 40, alignItems: "center" }}>
        <Text style={{ fontSize: 16, color: "#64748B" }}>Loading donor profile...</Text>
      </View>
    );
  }

  if (!donor) {
    return (
      <View style={{ padding: 40, alignItems: "center", gap: 14 }}>
        <Text style={{ fontSize: 36 }}>🩸</Text>
        <Text style={{ fontSize: 20, fontWeight: "600", color: "#0F172A" }}>
          Donor Profile Not Registered Yet
        </Text>
        <Text style={{ fontSize: 14, color: "#64748B", textAlign: "center", maxWidth: 420 }}>
          Complete the donor registration form to create your blood donor profile, link predictions, and book donation appointments.
        </Text>
        {onRegisterClick && (
          <TouchableOpacity
            style={{ backgroundColor: "#DC2626", paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12, marginTop: 6 }}
            onPress={onRegisterClick}
          >
            <Text style={{ color: "#FFF", fontWeight: "600", fontSize: 14 }}>Complete Donor Registration</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const bloodGroups: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const isEligible = donor.eligibilityStatus === "ELIGIBLE";

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24, maxWidth: 1000, alignSelf: "center", width: "100%" }}>
      {/* Header with Back button */}
      <View style={styles.header}>
        {onBack && (
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Feather name="arrow-left" size={18} color="#0F172A" />
            <Text style={{ fontWeight: "500", color: "#0F172A" }}>Back to Directory</Text>
          </TouchableOpacity>
        )}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8, flexWrap: "wrap", gap: 12 }}>
          <View>
            <Text style={styles.donorName}>{donor.fullName}</Text>
            <Text style={styles.donorId}>
              Donor ID: {donor.id} · Registered: {new Date(donor.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            {saveMessage && (
              <Badge label={saveMessage} variant="success" />
            )}
            {isEditing && (
              <TouchableOpacity
                style={[styles.editBtn, { backgroundColor: "#64748B" }]}
                onPress={() => setIsEditing(false)}
              >
                <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.editBtn, isEditing && { backgroundColor: "#16A34A" }]}
              onPress={() => (isEditing ? handleSaveProfile() : setIsEditing(true))}
            >
              <Feather name={isEditing ? "check" : "edit-2"} size={16} color="#FFF" />
              <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>
                {isEditing ? "Save Changes" : "Edit Profile"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Blood Group Duality Banner */}
      <View style={styles.bloodCardContainer}>
        {/* Predicted Blood Group */}
        <View style={[styles.bloodPillCard, { borderColor: "#FCD34D", backgroundColor: "#FFFBEB" }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 11, fontWeight: "500", color: "#B45309", letterSpacing: 0.5 }}>
              PREDICTED BLOOD GROUP
            </Text>
            <Badge label="AI Vision" variant="warning" size="sm" />
          </View>
          <Text style={{ fontSize: 36, fontWeight: "500", color: "#D97706", marginVertical: 4 }}>
            {donor.predictedBloodGroup || "N/A"}
          </Text>
          <Badge
            label={donor.predictedConfidence ? `Confidence: ${donor.predictedConfidence}` : "Unverified"}
            variant="warning"
          />
          <Text style={{ fontSize: 11, color: "#DC2626", marginTop: 8, fontWeight: "600" }}>
            ⚠️ Unverified — Serological lab confirmation required before donation
          </Text>
        </View>

        {/* Confirmed Blood Group */}
        <View style={[styles.bloodPillCard, { borderColor: "#86EFAC", backgroundColor: "#F0FDF4" }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 11, fontWeight: "500", color: "#15803D", letterSpacing: 0.5 }}>
              CONFIRMED BLOOD GROUP
            </Text>
            <Badge label="Lab Certified" variant="success" size="sm" />
          </View>
          <Text style={{ fontSize: 36, fontWeight: "500", color: "#16A34A", marginVertical: 4 }}>
            {isEditing ? editConfirmedGroup || "Pending" : donor.confirmedBloodGroup || "Pending"}
          </Text>
          <Badge
            label={donor.confirmedBloodGroup ? "Authoritative Transfusion Grade" : "Pending Lab Test"}
            variant={donor.confirmedBloodGroup ? "success" : "default"}
          />
          {isEditing && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
              {bloodGroups.map((bg) => (
                <TouchableOpacity
                  key={bg}
                  style={[
                    styles.bgPill,
                    editConfirmedGroup === bg && styles.bgPillActive,
                  ]}
                  onPress={() => setEditConfirmedGroup(bg)}
                >
                  <Text style={[styles.bgPillText, editConfirmedGroup === bg && styles.bgPillTextActive]}>
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <Text style={{ fontSize: 11, color: "#059669", marginTop: 8, fontWeight: "600" }}>
            Used for clinical allocation, transfusion requests & inventory intake.
          </Text>
        </View>
      </View>

      {/* KPI Stats */}
      <View style={{ flexDirection: "row", gap: 16, flexWrap: "wrap" }}>
        <StatCard
          title="Eligibility Status"
          value={isEligible ? "ELIGIBLE" : "DEFERRED"}
          subtext={donor.nextEligibleDate ? `Next: ${donor.nextEligibleDate}` : "Can donate now"}
          icon={isEligible ? "✅" : "⏳"}
          badgeText={isEligible ? "Ready" : "90-Day Cooldown"}
          badgeVariant={isEligible ? "success" : "danger"}
        />
        <StatCard
          title="Total Lifetime Donations"
          value={`${donor.totalDonations || donations.length} Units`}
          subtext="~450ml per whole blood unit"
          icon="🩸"
          badgeText="Active Donor"
          badgeVariant="primary"
        />
        <StatCard
          title="Scheduled Appointments"
          value={appointments.length}
          subtext="Upcoming clinic visits"
          icon="🗓️"
          badgeText="Calendar"
          badgeVariant="info"
        />
      </View>

      {/* QR Digital Donor Pass */}
      <DonorQrPassCard donor={donor} />

      {/* Donor Impact & Milestones */}
      {(() => {
        const impact = computeDonorImpact(donor);
        return (
          <View style={styles.card}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <View>
                <Text style={styles.cardTitle}>Donor Impact & Milestones</Text>
                <Text style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>
                  1 blood donation can help save up to 3 lives across RBC, Plasma & Platelets
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => generateDonorCertificatePDF(donor)}
                style={{ backgroundColor: "#DC2626", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Feather name="award" size={14} color="#FFFFFF" />
                <Text style={{ color: "#FFFFFF", fontSize: 12.5, fontWeight: "600" }}>
                  Appreciation Certificate
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap", marginTop: 14 }}>
              <View style={{ flex: 1, minWidth: 130, backgroundColor: "rgba(254, 242, 242, 0.75)", borderRadius: 12, padding: 12 }}>
                <Text style={{ fontSize: 22, fontWeight: "700", color: "#DC2626" }}>{impact.litersDonated} L</Text>
                <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>Total Volume Donated</Text>
              </View>
              <View style={{ flex: 1, minWidth: 130, backgroundColor: "rgba(236, 253, 245, 0.85)", borderRadius: 12, padding: 12 }}>
                <Text style={{ fontSize: 22, fontWeight: "700", color: "#059669" }}>Up to {impact.livesImpacted}</Text>
                <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>Estimated Lives Impacted</Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {impact.badges.length === 0 ? (
                <Text style={{ fontSize: 12.5, color: "#64748B" }}>
                  Complete your first donation to unlock your "First Drop" milestone badge!
                </Text>
              ) : (
                impact.badges.map((b) => (
                  <Badge key={b} label={b} variant="primary" size="sm" />
                ))
              )}
            </View>
          </View>
        );
      })()}

      {/* Personal & Emergency Details */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Personal Demographics & Contact</Text>
        <View style={styles.infoGrid}>
          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>Full Name</Text>
            {isEditing ? (
              <TextInput style={styles.inlineInput} value={editName} onChangeText={setEditName} />
            ) : (
              <Text style={styles.infoValue}>{donor.fullName}</Text>
            )}
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>Date of Birth & Gender</Text>
            {isEditing ? (
              <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                <TextInput style={[styles.inlineInput, { flex: 1, marginTop: 0 }]} value={editDob} onChangeText={setEditDob} placeholder="YYYY-MM-DD" />
                <TouchableOpacity
                  style={[styles.inlineInput, { marginTop: 0, justifyContent: "center" }]}
                  onPress={() => setEditGender(editGender === "Male" ? "Female" : editGender === "Female" ? "Other" : "Male")}
                >
                  <Text style={{ fontSize: 14, color: "#0F172A" }}>{editGender}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.infoValue}>
                {donor.age} yrs · {donor.gender} (DOB: {donor.dob})
              </Text>
            )}
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{donor.email}</Text>
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>Phone Number</Text>
            {isEditing ? (
              <TextInput style={styles.inlineInput} value={editPhone} onChangeText={setEditPhone} placeholder="+91 98765 43210" />
            ) : (
              <Text style={styles.infoValue}>{donor.phone || "Not set"}</Text>
            )}
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>City, State & Pincode</Text>
            {isEditing ? (
              <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                <TextInput style={[styles.inlineInput, { flex: 1, marginTop: 0 }]} value={editCity} onChangeText={setEditCity} placeholder="City" />
                <TextInput style={[styles.inlineInput, { flex: 1, marginTop: 0 }]} value={editState} onChangeText={setEditState} placeholder="State" />
                <TextInput style={[styles.inlineInput, { width: 85, marginTop: 0 }]} value={editPincode} onChangeText={setEditPincode} placeholder="PIN" />
              </View>
            ) : (
              <Text style={styles.infoValue}>
                {donor.city}, {donor.state || "Karnataka"} (PIN: {donor.pincode || "N/A"})
              </Text>
            )}
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>Emergency Contact</Text>
            {isEditing ? (
              <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                <TextInput style={[styles.inlineInput, { flex: 1, marginTop: 0 }]} value={editEmergencyName} onChangeText={setEditEmergencyName} placeholder="Contact Name" />
                <TextInput style={[styles.inlineInput, { flex: 1, marginTop: 0 }]} value={editEmergencyPhone} onChangeText={setEditEmergencyPhone} placeholder="Phone" />
              </View>
            ) : (
              <Text style={styles.infoValue}>
                {donor.emergencyContactName || "Not set"} ({donor.emergencyContactPhone || "N/A"})
              </Text>
            )}
          </View>

          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>Address</Text>
            {isEditing ? (
              <TextInput style={styles.inlineInput} value={editAddress} onChangeText={setEditAddress} placeholder="Street address" />
            ) : (
              <Text style={styles.infoValue}>{donor.address || "Not set"}</Text>
            )}
          </View>
        </View>
      </View>

      {/* Donation History Table */}
      <View style={styles.card}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={styles.cardTitle}>Donation History Log</Text>
          <Badge label={`${donations.length} Records`} variant="default" size="sm" />
        </View>

        {donations.length === 0 ? (
          <Text style={{ marginTop: 12, color: "#64748B", fontSize: 13 }}>
            No completed donations recorded yet.
          </Text>
        ) : (
          <View style={{ marginTop: 14 }}>
            {donations.map((d) => (
              <View key={d.id} style={styles.historyRow}>
                <View>
                  <Text style={{ fontWeight: "500", color: "#0F172A", fontSize: 14 }}>
                    {d.donationId} · {d.quantityMl}ml {d.bloodGroup} Whole Blood
                  </Text>
                  <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                    Donated on {d.donationDate} · Attended by {d.staffName}
                  </Text>
                </View>
                <Badge label="Completed" variant="success" size="sm" />
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  donorName: {
    fontSize: 24,
    fontWeight: "500",
    color: "#0F172A",
  },
  donorId: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  editBtn: {
    backgroundColor: "#0284C7",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  bloodCardContainer: {
    flexDirection: "row",
    gap: 16,
    flexWrap: "wrap",
  },
  bloodPillCard: {
    flex: 1,
    minWidth: 280,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 20,
  },
  bgPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
  },
  bgPillActive: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  bgPillText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#334155",
  },
  bgPillTextActive: {
    color: "#FFFFFF",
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
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
    marginTop: 16,
  },
  infoCol: {
    width: "47%",
    minWidth: 200,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748B",
    textTransform: "uppercase",
  },
  infoValue: {
    fontSize: 15.5,
    fontWeight: "600",
    color: "#0F172A",
    marginTop: 4,
  },
  inlineInput: {
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    marginTop: 4,
    color: "#0F172A",
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
});
