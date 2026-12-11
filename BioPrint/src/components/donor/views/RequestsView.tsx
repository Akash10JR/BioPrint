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
  getBloodRequests,
  createBloodRequest,
  updateBloodRequestStatus,
  fulfillBloodRequest,
  getDonors,
  findCompatibleSosDonors,
  createNotification,
} from "../../../services/donorService";
import {
  buildBloodRequestMessage,
  dispatchEmailMessage,
  dispatchSmsMessage,
  dispatchWhatsAppMessage,
  notifyBloodRequestChannels,
} from "../../../services/alertDispatchService";
import { generateBloodRequestPDF } from "../../../services/pdfService";
import {
  BloodRequest,
  BloodGroup,
  DonorProfile,
  RequestUrgency,
  RequestStatus,
  UserRole,
} from "../../../types/donor";
import { MedicalTheme, Badge } from "../DonorUIComponents";

export default function RequestsView({
  role,
  emergencyOnly = false,
  hospitalName = "Apollo Multispecialty Hospital",
}: {
  role: UserRole;
  emergencyOnly?: boolean;
  hospitalName?: string;
}) {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [modalVisible, setModalVisible] = useState(false);

  // Form states
  const [patientRef, setPatientRef] = useState("ICU-WARD-4B");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O-");
  const [unitsRequired, setUnitsRequired] = useState("2");
  const [urgency, setUrgency] = useState<RequestUrgency>(emergencyOnly ? "EMERGENCY" : "URGENT");
  const [contactPhone, setContactPhone] = useState("+91 99887 76655");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdRequest, setCreatedRequest] = useState<BloodRequest | null>(null);
  const [dispatchEmail, setDispatchEmail] = useState("");
  const [dispatchPhone, setDispatchPhone] = useState("");
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [dispatchSuccess, setDispatchSuccess] = useState<string | null>(null);
  const [sosTargetReq, setSosTargetReq] = useState<BloodRequest | null>(null);
  const [sosMatchedDonors, setSosMatchedDonors] = useState<DonorProfile[]>([]);
  const [sosBroadcasting, setSosBroadcasting] = useState(false);
  const [sosStatusMsg, setSosStatusMsg] = useState<string | null>(null);

  const openSosRadar = async (req: BloodRequest) => {
    setSosStatusMsg(null);
    setSosTargetReq(req);
    const allDonors = await getDonors();
    const matched = findCompatibleSosDonors(req.requiredBloodGroup, allDonors, req.hospitalName);
    setSosMatchedDonors(matched);
  };

  const handleSosBroadcast = async () => {
    if (!sosTargetReq) return;
    setSosBroadcasting(true);
    try {
      const msg = buildBloodRequestMessage(sosTargetReq);
      await createNotification({
        title: `🚨 SOS Radar Broadcast: ${sosTargetReq.requiredBloodGroup}`,
        message: `${sosMatchedDonors.length} compatible eligible donor(s) alerted for ${sosTargetReq.hospitalName} (${sosTargetReq.unitsRequired} unit(s)).`,
        type: "EMERGENCY_SOS",
        urgent: true,
        targetRole: "ALL",
      });

      let dispatched = 0;
      for (const donor of sosMatchedDonors) {
        if (donor.email) {
          await dispatchEmailMessage(donor.email, msg.subject, msg.body);
          dispatched++;
        }
        if (donor.phone) {
          await dispatchWhatsAppMessage(donor.phone, msg.body);
          await dispatchSmsMessage(donor.phone, msg.smsBody);
          dispatched++;
        }
      }

      setSosStatusMsg(
        `SOS dispatched to ${sosMatchedDonors.length} compatible eligible donor(s) (${dispatched} channel messages queued).`
      );
    } finally {
      setSosBroadcasting(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [emergencyOnly]);

  const loadRequests = async () => {
    const list = await getBloodRequests();
    if (emergencyOnly) {
      setRequests(list.filter((r) => r.urgency === "EMERGENCY"));
    } else if (role === "hospital") {
      setRequests(list);
    } else {
      setRequests(list);
    }
  };

  const handleCreateRequest = async () => {
    setSubmitting(true);
    const created = await createBloodRequest({
      hospitalId: "HOSP-01",
      hospitalName,
      patientReference: patientRef,
      requiredBloodGroup: bloodGroup,
      unitsRequired: parseInt(unitsRequired) || 1,
      urgency,
      contactPhone,
      notes: notes.trim(),
    });
    await notifyBloodRequestChannels(created);
    setSubmitting(false);
    setModalVisible(false);
    setDispatchPhone(created.contactPhone || "");
    setDispatchError(null);
    setCreatedRequest(created);
    loadRequests();
  };

  const handleFulfill = async (requestId: string) => {
    Alert.alert(
      "Confirm Blood Allocation",
      "This will allocate available matching blood units from cold storage, decrease live inventory, and mark the request as Fulfilled.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Allocate & Fulfill",
          onPress: async () => {
            const res = await fulfillBloodRequest(requestId, "Staff Admin");
            if (!res.success) {
              Alert.alert("Allocation Blocked", res.error);
            } else {
              Alert.alert("Request Fulfilled! ✅", "Inventory deducted and allocation ledger updated.");
              loadRequests();
            }
          },
        },
      ]
    );
  };

  const handleStatusChange = async (requestId: string, status: RequestStatus) => {
    await updateBloodRequestStatus(requestId, status, "Staff Admin");
    loadRequests();
  };

  const bloodGroups: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const isStaffOrAdmin = role === "admin" || role === "staff";

  const filteredRequests = requests.filter((r) => {
    if (filterStatus === "ALL") return true;
    return r.status === filterStatus;
  });

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, emergencyOnly && { color: "#DC2626" }]}>
            {emergencyOnly ? "🚨 Emergency SOS Requests" : "Hospital Blood Requests"}
          </Text>
          <Text style={styles.subtitle}>
            {emergencyOnly
              ? "Critical priority transfusions broadcasting alert to compatible donors."
              : "Requisitions, clinical allocations, emergency protocols, and fulfillment tracker."}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.addBtn, emergencyOnly && { backgroundColor: "#DC2626" }]}
          onPress={() => setModalVisible(true)}
        >
          <Feather name="plus-circle" size={16} color="#FFF" />
          <Text style={styles.addBtnText}>
            {emergencyOnly ? "Broadcast Emergency SOS" : "New Blood Request"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      {!emergencyOnly && (
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {["ALL", "pending", "approved", "fulfilled", "rejected"].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.filterPill, filterStatus === s && styles.filterPillActive]}
              onPress={() => setFilterStatus(s)}
            >
              <Text style={[styles.filterText, filterStatus === s && { color: "#FFF" }]}>
                {s.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Requests Table / Cards */}
      <View style={styles.tableCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={{ minWidth: 800, flex: 1 }}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { flex: 1.5 }]}>REQ ID / CREATED</Text>
          <Text style={[styles.th, { flex: 2 }]}>HOSPITAL / PATIENT</Text>
          <Text style={[styles.th, { flex: 1.2 }]}>GROUP NEEDED</Text>
          <Text style={[styles.th, { flex: 1 }]}>UNITS</Text>
          <Text style={[styles.th, { flex: 1.2 }]}>URGENCY</Text>
          <Text style={[styles.th, { flex: 1 }]}>STATUS</Text>
          {isStaffOrAdmin && <Text style={[styles.th, { flex: 1.8, textAlign: "right" }]}>STAFF ACTION</Text>}
        </View>

        {filteredRequests.map((req) => {
          const isEmergency = req.urgency === "EMERGENCY";
          const isPending = req.status === "pending";
          const isApproved = req.status === "approved";
          const isFulfilled = req.status === "fulfilled";

          return (
            <View
              key={req.id}
              style={[
                styles.tableRow,
                isEmergency && { backgroundColor: "#FEF2F2", borderLeftWidth: 4, borderLeftColor: "#DC2626" },
              ]}
            >
              <View style={{ flex: 1.5 }}>
                <Text style={[styles.rowTitle, isEmergency && { color: "#DC2626" }]}>{req.requestId}</Text>
                <Text style={styles.rowSub}>{new Date(req.createdAt).toLocaleDateString()}</Text>
              </View>

              <View style={{ flex: 2 }}>
                <Text style={styles.rowTitle}>{req.hospitalName}</Text>
                <Text style={styles.rowSub}>Ref: {req.patientReference}</Text>
                {req.notes ? <Text style={[styles.rowSub, { color: "#991B1B", fontWeight: "600" }]}>{req.notes}</Text> : null}
              </View>

              <View style={{ flex: 1.2 }}>
                <Badge label={req.requiredBloodGroup} variant={isEmergency ? "danger" : "primary"} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{req.unitsRequired} Units</Text>
              </View>

              <View style={{ flex: 1.2 }}>
                <Badge
                  label={req.urgency}
                  variant={isEmergency ? "danger" : req.urgency === "URGENT" ? "warning" : "default"}
                  size="sm"
                />
              </View>

              <View style={{ flex: 1 }}>
                <Badge
                  label={req.status.toUpperCase()}
                  variant={isFulfilled ? "success" : isApproved ? "info" : req.status === "rejected" ? "danger" : "warning"}
                  size="sm"
                />
                <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                  <TouchableOpacity
                    onPress={() => generateBloodRequestPDF(req)}
                    style={{ padding: 4, backgroundColor: "#F1F5F9", borderRadius: 6 }}
                  >
                    <Feather name="file-text" size={13} color="#0F172A" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setDispatchPhone(req.contactPhone || "");
                      setDispatchError(null);
                      setCreatedRequest(req);
                    }}
                    style={{ padding: 4, backgroundColor: "#FEF2F2", borderRadius: 6 }}
                  >
                    <Feather name="share-2" size={13} color="#DC2626" />
                  </TouchableOpacity>
                  {isStaffOrAdmin && !isFulfilled && (req.urgency === "EMERGENCY" || req.urgency === "URGENT") && (
                    <TouchableOpacity
                      onPress={() => openSosRadar(req)}
                      style={{ padding: 4, backgroundColor: "#DC2626", borderRadius: 6 }}
                    >
                      <Feather name="radio" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {isStaffOrAdmin && (
                <View style={{ flex: 1.8, flexDirection: "row", justifyContent: "flex-end", gap: 6 }}>
                  {isPending && (
                    <>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: "#0284C7" }]}
                        onPress={() => handleStatusChange(req.id, "approved")}
                      >
                        <Text style={styles.actionBtnText}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: "#DC2626" }]}
                        onPress={() => handleStatusChange(req.id, "rejected")}
                      >
                        <Text style={styles.actionBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </>
                  )}
                  {isApproved && (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: "#16A34A" }]}
                      onPress={() => handleFulfill(req.id)}
                    >
                      <Text style={styles.actionBtnText}>Fulfill & Allocate</Text>
                    </TouchableOpacity>
                  )}
                  {isFulfilled && (
                    <Text style={{ fontSize: 11, color: "#16A34A", fontWeight: "500" }}>
                      Allocated ✓
                    </Text>
                  )}
                </View>
              )}
            </View>
          );
        })}
          </View>
        </ScrollView>
      </View>

      {/* CREATE BLOOD REQUEST MODAL */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {urgency === "EMERGENCY" ? "🚨 Emergency Blood Requisition" : "New Hospital Blood Request"}
                </Text>
                <Text style={styles.modalSubtitle}>Dispatch requisition order to central inventory management</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440, marginTop: 14 }}>
              <Text style={styles.inputLabel}>Requesting Hospital</Text>
              <TextInput style={styles.modalInput} value={hospitalName} editable={false} />

              <View style={{ flexDirection: "row", gap: 14, marginTop: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Patient Anonymous Ref *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="ICU-BED-12 / OT-03"
                    value={patientRef}
                    onChangeText={setPatientRef}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Units Required *</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={unitsRequired}
                    onChangeText={setUnitsRequired}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              {/* Required Blood Group */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Required Blood Group *</Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {bloodGroups.map((bg) => (
                  <TouchableOpacity
                    key={bg}
                    style={[styles.modalPill, bloodGroup === bg && styles.modalPillActive]}
                    onPress={() => setBloodGroup(bg)}
                  >
                    <Text style={[styles.modalPillText, bloodGroup === bg && { color: "#FFF" }]}>{bg}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Urgency */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Clinical Urgency Level *</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(["NORMAL", "URGENT", "EMERGENCY"] as RequestUrgency[]).map((u) => (
                  <TouchableOpacity
                    key={u}
                    style={[
                      styles.modalPill,
                      urgency === u && {
                        backgroundColor: u === "EMERGENCY" ? "#DC2626" : u === "URGENT" ? "#D97706" : "#0284C7",
                        borderColor: u === "EMERGENCY" ? "#DC2626" : u === "URGENT" ? "#D97706" : "#0284C7",
                      },
                    ]}
                    onPress={() => setUrgency(u)}
                  >
                    <Text style={[styles.modalPillText, urgency === u && { color: "#FFF" }]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Coordinator Phone *</Text>
              <TextInput style={styles.modalInput} value={contactPhone} onChangeText={setContactPhone} />

              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Clinical Diagnosis / Reason</Text>
              <TextInput
                style={[styles.modalInput, { height: 60 }]}
                placeholder="Trauma case, cardiovascular bypass surgery, severe anemia..."
                value={notes}
                onChangeText={setNotes}
                multiline
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={{ fontWeight: "500", color: "#64748B" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, urgency === "EMERGENCY" && { backgroundColor: "#DC2626" }]}
                onPress={handleCreateRequest}
                disabled={submitting}
              >
                <Text style={{ fontWeight: "500", color: "#FFF" }}>
                  {submitting ? "Broadcasting..." : urgency === "EMERGENCY" ? "Broadcast SOS Requisition" : "Submit Requisition"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* REQUEST DISPATCH (EMAIL / WHATSAPP / SMS / PDF) MODAL */}
      <Modal visible={!!createdRequest} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxWidth: 480, gap: 14 }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View>
                <Text style={styles.modalTitle}>
                  {createdRequest?.urgency === "EMERGENCY" ? "🚨 Emergency Blood Alert" : "🩸 Blood Request Requisition"}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {createdRequest?.requestId} · {createdRequest?.requiredBloodGroup} ({createdRequest?.unitsRequired} Unit(s))
                </Text>
              </View>
              <TouchableOpacity onPress={() => setCreatedRequest(null)}>
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={{ fontSize: 13, color: "#475569", lineHeight: 20 }}>
              Send this BioPrint blood requirement directly to any valid Email or Indian mobile number (+91):
            </Text>

            <View style={{ gap: 8 }}>
              <TextInput
                style={{ backgroundColor: "rgba(255, 255, 255, 0.42)", borderWidth: 1, borderColor: "rgba(148, 163, 184, 0.28)", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: "#0F172A" }}
                placeholder="Recipient Email (e.g. donor@gmail.com)"
                placeholderTextColor="#94A3B8"
                value={dispatchEmail}
                onChangeText={(v) => { setDispatchEmail(v); setDispatchError(null); }}
              />
              <TextInput
                style={{ backgroundColor: "rgba(255, 255, 255, 0.42)", borderWidth: 1, borderColor: "rgba(148, 163, 184, 0.28)", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: "#0F172A" }}
                placeholder="Valid Indian Phone (+91 98765 43210)"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={dispatchPhone}
                onChangeText={(v) => { setDispatchPhone(v); setDispatchError(null); }}
              />
              {dispatchError && (
                <Text style={{ fontSize: 12, color: "#DC2626", fontWeight: "500" }}>{dispatchError}</Text>
              )}
              {dispatchSuccess && (
                <Text style={{ fontSize: 12, color: "#16A34A", fontWeight: "500" }}>{dispatchSuccess}</Text>
              )}
            </View>

            {createdRequest && (() => {
              const msg = buildBloodRequestMessage(createdRequest);
              return (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <TouchableOpacity
                      style={{ flex: 1, backgroundColor: "#0284C7", paddingVertical: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }}
                      onPress={async () => {
                        setDispatchError(null);
                        setDispatchSuccess(null);
                        const res = await dispatchEmailMessage(dispatchEmail, msg.subject, msg.body);
                        if (!res.success && res.error) setDispatchError(res.error);
                        else setDispatchSuccess(`✅ Sent from BioPrint via Email to ${res.outboxEntry?.recipient}`);
                      }}
                    >
                      <Feather name="mail" size={16} color="#FFF" />
                      <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>Email</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{ flex: 1, backgroundColor: "#16A34A", paddingVertical: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }}
                      onPress={async () => {
                        setDispatchError(null);
                        setDispatchSuccess(null);
                        const res = await dispatchWhatsAppMessage(dispatchPhone || createdRequest.contactPhone, msg.body);
                        if (!res.success && res.error) setDispatchError(res.error);
                        else setDispatchSuccess(`✅ Sent from BioPrint via WhatsApp to ${res.outboxEntry?.recipient}`);
                      }}
                    >
                      <Feather name="message-circle" size={16} color="#FFF" />
                      <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>WhatsApp</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{ flex: 1, backgroundColor: "#7C3AED", paddingVertical: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }}
                      onPress={async () => {
                        setDispatchError(null);
                        setDispatchSuccess(null);
                        const res = await dispatchSmsMessage(dispatchPhone || createdRequest.contactPhone, msg.smsBody);
                        if (!res.success && res.error) setDispatchError(res.error);
                        else setDispatchSuccess(`✅ Sent from BioPrint via SMS to ${res.outboxEntry?.recipient}`);
                      }}
                    >
                      <Feather name="smartphone" size={16} color="#FFF" />
                      <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>SMS</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={{ backgroundColor: "#FEF2F2", borderWidth: 1.5, borderColor: "#FCA5A5", paddingVertical: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}
                    onPress={() => generateBloodRequestPDF(createdRequest)}
                  >
                    <Feather name="file-text" size={16} color="#DC2626" />
                    <Text style={{ color: "#DC2626", fontWeight: "500", fontSize: 13 }}>Export Official Requisition PDF</Text>
                  </TouchableOpacity>
                </View>
              );
            })()}

            <TouchableOpacity
              style={{ backgroundColor: "#0F172A", paddingVertical: 12, borderRadius: 10, alignItems: "center" }}
              onPress={() => setCreatedRequest(null)}
            >
              <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 14 }}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* EMERGENCY SOS RADAR BROADCAST MODAL */}
      <Modal visible={Boolean(sosTargetReq)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: "88%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: "#DC2626" }]}>
                  📡 Emergency SOS Donor Radar
                </Text>
                <Text style={styles.modalSubtitle}>
                  Compatible eligible donors for {sosTargetReq?.requiredBloodGroup} ({sosTargetReq?.hospitalName})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSosTargetReq(null)}>
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 260, marginVertical: 12 }} contentContainerStyle={{ gap: 8 }}>
              {sosMatchedDonors.length === 0 ? (
                <Text style={{ fontSize: 13, color: "#64748B", textAlign: "center", paddingVertical: 20 }}>
                  No eligible compatible donors currently found outside 90-day cooldown.
                </Text>
              ) : (
                sosMatchedDonors.map((d) => (
                  <View
                    key={d.id}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      backgroundColor: "#F8FAFC",
                      borderRadius: 10,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: "#E2E8F0",
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: "600", color: "#0F172A" }}>{d.fullName}</Text>
                      <Text style={{ fontSize: 12, color: "#64748B" }}>
                        {d.city} · {d.phone || d.email}
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end", gap: 4 }}>
                      <Badge
                        label={d.confirmedBloodGroup || d.predictedBloodGroup || "N/A"}
                        variant={d.confirmedBloodGroup ? "success" : "warning"}
                        size="sm"
                      />
                      <Text style={{ fontSize: 10.5, color: "#059669", fontWeight: "500" }}>ELIGIBLE</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            {sosStatusMsg && (
              <View style={{ backgroundColor: "#ECFDF5", borderRadius: 10, padding: 10, marginBottom: 10 }}>
                <Text style={{ fontSize: 12.5, color: "#065F46", fontWeight: "500" }}>{sosStatusMsg}</Text>
              </View>
            )}

            <TouchableOpacity
              disabled={sosBroadcasting || sosMatchedDonors.length === 0}
              onPress={handleSosBroadcast}
              style={{
                backgroundColor: sosMatchedDonors.length === 0 ? "#94A3B8" : "#DC2626",
                paddingVertical: 13,
                borderRadius: 10,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#FFF", fontWeight: "600", fontSize: 14 }}>
                {sosBroadcasting
                  ? "Broadcasting SOS..."
                  : `Broadcast SOS to ${sosMatchedDonors.length} Compatible Donor(s)`}
              </Text>
            </TouchableOpacity>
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
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  filterPillActive: {
    backgroundColor: "#0F172A",
    borderColor: "#0F172A",
  },
  filterText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#475569",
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
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionBtnText: {
    color: "#FFF",
    fontWeight: "500",
    fontSize: 11,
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
  modalPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  modalPillActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  modalPillText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#334155",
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
