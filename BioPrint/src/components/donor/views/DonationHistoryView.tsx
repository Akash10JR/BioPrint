import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  getDonations,
  getDonors,
  recordDonation,
} from "../../../services/donorService";
import { DonationRecord, DonorProfile, BloodGroup, UserRole } from "../../../types/donor";
import { MedicalTheme, Badge } from "../DonorUIComponents";

export default function DonationHistoryView({ role }: { role: UserRole }) {
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  // Form states
  const [selectedDonorId, setSelectedDonorId] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [quantityMl, setQuantityMl] = useState("450");
  const [donationDate, setDonationDate] = useState(new Date().toISOString().split("T")[0]);
  const [staffName, setStaffName] = useState("Nurse Kavya S.");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [donList, donorList] = await Promise.all([getDonations(), getDonors()]);
    setDonations(donList);
    setDonors(donorList);
    if (donorList.length > 0) {
      setSelectedDonorId(donorList[0].id);
      setBloodGroup(donorList[0].confirmedBloodGroup || donorList[0].predictedBloodGroup || "O+");
    }
  };

  const handleSelectDonor = (donorId: string) => {
    setSelectedDonorId(donorId);
    const d = donors.find((x) => x.id === donorId);
    if (d && (d.confirmedBloodGroup || d.predictedBloodGroup)) {
      setBloodGroup((d.confirmedBloodGroup || d.predictedBloodGroup) as BloodGroup);
    }
  };

  const handleRecordDonation = async () => {
    if (!selectedDonorId) {
      Alert.alert("Missing Donor", "Please select a donor.");
      return;
    }
    const donor = donors.find((d) => d.id === selectedDonorId);
    if (!donor) return;

    setSaving(true);
    const res = await recordDonation({
      donorId: donor.id,
      donorName: donor.fullName,
      bloodGroup,
      quantityMl: parseInt(quantityMl) || 450,
      donationDate,
      staffName,
      status: "Completed",
      notes: notes.trim(),
    });

    setSaving(false);
    if (!res.success) {
      Alert.alert("90-Day Cooldown Violation", res.error);
      return;
    }

    Alert.alert(
      "Donation Recorded Successfully! 🩸",
      `1 unit of ${bloodGroup} blood has been added to inventory and linked to ${donor.fullName}. Next eligible donation date: ${res.donation?.nextEligibleDate}.`
    );
    setModalVisible(false);
    loadData();
  };

  const isStaffOrAdmin = role === "admin" || role === "staff";

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Donation Records Ledger</Text>
          <Text style={styles.subtitle}>
            Verified phlebotomy logs, collection quantities, and 90-day cooldown status.
          </Text>
        </View>
        {isStaffOrAdmin && (
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <Feather name="plus-circle" size={16} color="#FFF" />
            <Text style={styles.addBtnText}>Record Donation Intake</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Donations List */}
      <View style={styles.tableCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={{ minWidth: 740, flex: 1 }}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { flex: 1.5 }]}>DONATION ID / DATE</Text>
          <Text style={[styles.th, { flex: 2 }]}>DONOR NAME</Text>
          <Text style={[styles.th, { flex: 1 }]}>BLOOD GROUP</Text>
          <Text style={[styles.th, { flex: 1 }]}>QUANTITY</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>NEXT ELIGIBLE DATE</Text>
          <Text style={[styles.th, { flex: 1.2 }]}>PHLEBOTOMIST</Text>
        </View>

        {donations.map((d) => (
          <View key={d.id} style={styles.tableRow}>
            <View style={{ flex: 1.5 }}>
              <Text style={styles.rowTitle}>{d.donationId}</Text>
              <Text style={styles.rowSub}>{d.donationDate}</Text>
            </View>

            <View style={{ flex: 2 }}>
              <Text style={styles.rowTitle}>{d.donorName}</Text>
              <Text style={styles.rowSub}>ID: {d.donorId}</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Badge label={d.bloodGroup} variant="primary" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{d.quantityMl} ml</Text>
              <Text style={styles.rowSub}>Whole Blood</Text>
            </View>

            <View style={{ flex: 1.5 }}>
              <Text style={[styles.rowTitle, { color: "#059669" }]}>{d.nextEligibleDate}</Text>
              <Text style={styles.rowSub}>+90 Days interval</Text>
            </View>

            <View style={{ flex: 1.2 }}>
              <Text style={styles.rowTitle}>{d.staffName}</Text>
              <Badge label={d.status} variant="success" size="sm" />
            </View>
          </View>
        ))}
          </View>
        </ScrollView>
      </View>

      {/* RECORD DONATION MODAL */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Record Phlebotomy Collection</Text>
                <Text style={styles.modalSubtitle}>Intake verified blood unit with 90-day cooldown rule</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 450, marginTop: 14 }}>
              {/* Select Donor */}
              <Text style={styles.inputLabel}>Select Registered Donor *</Text>
              <View style={styles.donorSelectContainer}>
                {donors.map((d) => {
                  const selected = selectedDonorId === d.id;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[styles.donorOption, selected && styles.donorOptionActive]}
                      onPress={() => handleSelectDonor(d.id)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.donorOptName, selected && { color: "#DC2626" }]}>
                          {d.fullName} ({d.id})
                        </Text>
                        <Text style={styles.donorOptSub}>
                          Confirmed: {d.confirmedBloodGroup || "Pending"} · Last: {d.lastDonationDate || "None"}
                        </Text>
                      </View>
                      {selected && <Feather name="check" size={16} color="#DC2626" />}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Blood Group */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Blood Group *</Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as BloodGroup[]).map((bg) => (
                  <TouchableOpacity
                    key={bg}
                    style={[styles.bgPill, bloodGroup === bg && styles.bgPillActive]}
                    onPress={() => setBloodGroup(bg)}
                  >
                    <Text style={[styles.bgPillText, bloodGroup === bg && styles.bgPillTextActive]}>
                      {bg}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Quantity & Date */}
              <View style={{ flexDirection: "row", gap: 14, marginTop: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Quantity (ml)</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={quantityMl}
                    onChangeText={setQuantityMl}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Donation Date</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={donationDate}
                    onChangeText={setDonationDate}
                  />
                </View>
              </View>

              {/* Staff Name */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Phlebotomist / Attending Staff</Text>
              <TextInput
                style={styles.modalInput}
                value={staffName}
                onChangeText={setStaffName}
              />

              {/* Notes */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Clinical Notes</Text>
              <TextInput
                style={[styles.modalInput, { height: 60 }]}
                placeholder="Bag batch ID, hemoglobin reading, etc."
                value={notes}
                onChangeText={setNotes}
                multiline
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ fontWeight: "500", color: "#64748B" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleRecordDonation}
                disabled={saving}
              >
                <Text style={{ fontWeight: "500", color: "#FFF" }}>
                  {saving ? "Checking Cooldown..." : "Confirm & Save Donation"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtnText: {
    color: "#FFF",
    fontWeight: "500",
    fontSize: 13,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "100%",
    maxWidth: 580,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "500",
    color: "#0F172A",
  },
  modalSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 3,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#334155",
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15.5,
    color: "#0F172A",
  },
  donorSelectContainer: {
    maxHeight: 130,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    padding: 4,
  },
  donorOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    borderRadius: 6,
  },
  donorOptionActive: {
    backgroundColor: "#FEF2F2",
  },
  donorOptName: {
    fontSize: 13,
    fontWeight: "500",
    color: "#0F172A",
  },
  donorOptSub: {
    fontSize: 11,
    color: "#64748B",
  },
  bgPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  bgPillActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  bgPillText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#334155",
  },
  bgPillTextActive: {
    color: "#FFF",
  },
  modalFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  saveBtn: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
});
