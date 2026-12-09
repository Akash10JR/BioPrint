import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { registerDonor } from "../../../services/donorService";
import {
  buildDonorRegistrationMessage,
  dispatchEmailMessage,
  dispatchSmsMessage,
  dispatchWhatsAppMessage,
  notifyDonorRegistrationChannels,
} from "../../../services/alertDispatchService";
import { generateDonorCertificatePDF } from "../../../services/pdfService";
import { BloodGroup, DonorProfile } from "../../../types/donor";
import { MedicalTheme, Badge } from "../DonorUIComponents";

export default function RegisterDonorView({
  initialPredictedGroup,
  initialConfidence,
  initialName,
  initialEmail,
  userId,
  onSuccess,
}: {
  initialPredictedGroup?: BloodGroup;
  initialConfidence?: string;
  initialName?: string;
  initialEmail?: string;
  userId?: string;
  onSuccess: (newDonorId: string) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [registeredDonor, setRegisteredDonor] = useState<DonorProfile | null>(null);
  const [dispatchEmail, setDispatchEmail] = useState("");
  const [dispatchPhone, setDispatchPhone] = useState("");
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [dispatchSuccess, setDispatchSuccess] = useState<string | null>(null);

  // Form Fields
  const [fullName, setFullName] = useState(initialName || "");
  const [email, setEmail] = useState(initialEmail || "");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("1996-05-15");
  const [gender, setGender] = useState<"Male" | "Female" | "Other">("Male");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [state, setState] = useState("Karnataka");
  const [pincode, setPincode] = useState("560038");

  // Emergency Contact
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  // Blood Groups
  const [predictedBloodGroup, setPredictedBloodGroup] = useState<BloodGroup | undefined>(
    initialPredictedGroup || "O+"
  );
  const [confirmedBloodGroup, setConfirmedBloodGroup] = useState<BloodGroup | undefined>(
    "O+"
  );

  // Fingerprint Image
  const [fingerprintUri, setFingerprintUri] = useState<string | null>(null);

  // Medical History & Consent
  const [hasHepatitis, setHasHepatitis] = useState(false);
  const [hasSurgery, setHasSurgery] = useState(false);
  const [hasTattoo, setHasTattoo] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);

  const bloodGroups: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const pickFingerprintImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (!res.canceled && res.assets && res.assets.length > 0) {
      setFingerprintUri(res.assets[0].uri);
    }
  };

  const calculateAge = (dobString: string): number => {
    try {
      const birthDate = new Date(dobString);
      const diff = Date.now() - birthDate.getTime();
      const ageDate = new Date(diff);
      return Math.abs(ageDate.getUTCFullYear() - 1970);
    } catch {
      return 25;
    }
  };

  const handleSubmit = async () => {
    if (!fullName.trim()) {
      Alert.alert("Missing Field", "Please enter the donor's full name.");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("Missing Field", "Please enter a valid contact phone number.");
      return;
    }
    if (!consentGiven) {
      Alert.alert(
        "Consent Required",
        "The donor must give informed consent regarding health screening and blood donation."
      );
      return;
    }

    setSubmitting(true);
    try {
      const age = calculateAge(dob);
      const medicalConditions: string[] = [];
      if (hasHepatitis) medicalConditions.push("History of Hepatitis/Jaundice");
      if (hasSurgery) medicalConditions.push("Recent Major Surgery (within 6 months)");
      if (hasTattoo) medicalConditions.push("Tattoo or Piercing within 6 months");

      const isEligible = age >= 18 && age <= 65 && medicalConditions.length === 0;

      const newDonor = await registerDonor({
        userId,
        fullName: fullName.trim(),
        email: email.trim() || `${fullName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
        phone: phone.trim(),
        dob,
        age,
        gender,
        address: address.trim() || "Address on record",
        city: city.trim() || "Bengaluru",
        state: state.trim() || "Karnataka",
        pincode: pincode.trim() || "560001",
        emergencyContactName: emergencyName.trim() || "Family Contact",
        emergencyContactPhone: emergencyPhone.trim() || phone.trim(),
        predictedBloodGroup,
        predictedConfidence: initialConfidence || "96.4%",
        confirmedBloodGroup,
        isLabVerified: !!confirmedBloodGroup,
        fingerprintPhotoUrl: fingerprintUri || undefined,
        medicalConsent: true,
        medicalConditions,
        eligibilityStatus: isEligible ? "ELIGIBLE" : "DEFERRED",
      });

      await notifyDonorRegistrationChannels(newDonor);
      setDispatchEmail(newDonor.email || "");
      setDispatchPhone(newDonor.phone || "");
      setDispatchError(null);
      setRegisteredDonor(newDonor);
    } catch (err: any) {
      Alert.alert("Registration Failed", err.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24, maxWidth: 900, alignSelf: "center", width: "100%" }}>
      {/* Title */}
      <View>
        <Badge label="DONOR ONBOARDING" variant="primary" />
        <Text style={styles.title}>Register Blood Donor</Text>
        <Text style={styles.subtitle}>
          Create a donor record linked to biometric fingerprint scan and lab-verified blood group.
        </Text>
      </View>

      {/* SECTION 1: Personal Details */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Feather name="user" size={18} color="#DC2626" />
          <Text style={styles.cardTitle}>1. Personal Demographics</Text>
        </View>

        <View style={styles.fieldGrid}>
          <View style={styles.formGroup}>
            <Text style={styles.label}>Full Legal Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Ramesh Kumar"
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="donor@example.com"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Contact Phone Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="1995-08-20"
              value={dob}
              onChangeText={setDob}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Gender</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {(["Male", "Female", "Other"] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.pillSelect, gender === g && styles.pillSelectActive]}
                  onPress={() => setGender(g)}
                >
                  <Text style={[styles.pillSelectText, gender === g && styles.pillSelectTextActive]}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* SECTION 2: Address & Emergency Contact */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Feather name="map-pin" size={18} color="#DC2626" />
          <Text style={styles.cardTitle}>2. Address & Emergency Contact</Text>
        </View>

        <View style={styles.fieldGrid}>
          <View style={[styles.formGroup, { width: "100%" }]}>
            <Text style={styles.label}>Residential Street Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Flat 302, Green Avenue, Indiranagar"
              value={address}
              onChangeText={setAddress}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>City</Text>
            <TextInput style={styles.input} value={city} onChangeText={setCity} />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>State</Text>
            <TextInput style={styles.input} value={state} onChangeText={setState} />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>PIN / Postal Code</Text>
            <TextInput style={styles.input} value={pincode} onChangeText={setPincode} />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Emergency Contact Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Suman Kumar (Spouse)"
              value={emergencyName}
              onChangeText={setEmergencyName}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Emergency Contact Phone</Text>
            <TextInput
              style={styles.input}
              placeholder="+91 98765 00000"
              keyboardType="phone-pad"
              value={emergencyPhone}
              onChangeText={setEmergencyPhone}
            />
          </View>
        </View>
      </View>

      {/* SECTION 3: Blood Group Specification (Predicted vs Confirmed) */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Feather name="droplet" size={18} color="#DC2626" />
          <Text style={styles.cardTitle}>3. Blood Group & Biometrics</Text>
        </View>

        {/* Mandatory Warning Banner */}
        <View style={styles.warningAlert}>
          <Text style={{ fontSize: 20 }}>⚠️</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "500", color: "#991B1B" }}>
              CLINICAL VALIDATION MANDATE:
            </Text>
            <Text style={{ fontSize: 12, color: "#B91C1C", marginTop: 2, lineHeight: 18 }}>
              Fingerprint AI prediction is an experimental heuristic. For donor registration, inventory stocking,
              and hospital transfusion matching, the **Confirmed Blood Group** is strictly mandatory.
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 20, flexWrap: "wrap", marginTop: 14 }}>
          {/* Predicted Blood Group */}
          <View style={[styles.bloodCard, { borderColor: "#FCD34D", backgroundColor: "#FFFBEB" }]}>
            <Text style={{ fontSize: 12, fontWeight: "500", color: "#B45309" }}>
              PREDICTED BLOOD GROUP (AI ESTIMATE)
            </Text>
            <Text style={{ fontSize: 32, fontWeight: "500", color: "#D97706", marginVertical: 6 }}>
              {predictedBloodGroup || "N/A"}
            </Text>
            <Badge label="Unverified — Lab Confirmation Required" variant="warning" size="sm" />
            <Text style={{ fontSize: 11, color: "#64748B", marginTop: 8 }}>
              Estimated from fingerprint ridge minutiae.
            </Text>
          </View>

          {/* Confirmed Blood Group */}
          <View style={[styles.bloodCard, { borderColor: "#86EFAC", backgroundColor: "#F0FDF4" }]}>
            <Text style={{ fontSize: 12, fontWeight: "500", color: "#15803D" }}>
              CONFIRMED LAB BLOOD GROUP *
            </Text>
            <Text style={{ fontSize: 32, fontWeight: "500", color: "#16A34A", marginVertical: 6 }}>
              {confirmedBloodGroup || "Select"}
            </Text>
            <Badge label="Certified Transfusion Grade" variant="success" size="sm" />

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
              {bloodGroups.map((bg) => (
                <TouchableOpacity
                  key={bg}
                  style={[
                    styles.bgChoicePill,
                    confirmedBloodGroup === bg && styles.bgChoicePillActive,
                  ]}
                  onPress={() => setConfirmedBloodGroup(bg)}
                >
                  <Text
                    style={[
                      styles.bgChoiceText,
                      confirmedBloodGroup === bg && styles.bgChoiceTextActive,
                    ]}
                  >
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Fingerprint Image Upload */}
        <View style={{ marginTop: 20 }}>
          <Text style={styles.label}>Fingerprint Biometric Image (Optional)</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginTop: 8 }}>
            <TouchableOpacity style={styles.uploadBtn} onPress={pickFingerprintImage}>
              <Feather name="upload" size={18} color="#0F172A" />
              <Text style={{ fontWeight: "500", color: "#0F172A", fontSize: 13 }}>
                {fingerprintUri ? "Change Fingerprint Image" : "Upload Fingerprint Scan"}
              </Text>
            </TouchableOpacity>
            {fingerprintUri && (
              <Image source={{ uri: fingerprintUri }} style={styles.fingerprintPreview} />
            )}
          </View>
        </View>
      </View>

      {/* SECTION 4: Medical History & Consent */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Feather name="shield" size={18} color="#DC2626" />
          <Text style={styles.cardTitle}>4. Medical Deferral Screening & Consent</Text>
        </View>

        <View style={{ gap: 12, marginTop: 12 }}>
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setHasHepatitis(!hasHepatitis)}
          >
            <Feather
              name={hasHepatitis ? "check-square" : "square"}
              size={20}
              color={hasHepatitis ? "#DC2626" : "#94A3B8"}
            />
            <Text style={styles.checkboxLabel}>
              History of Hepatitis, Jaundice, or chronic liver conditions.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setHasSurgery(!hasSurgery)}
          >
            <Feather
              name={hasSurgery ? "check-square" : "square"}
              size={20}
              color={hasSurgery ? "#DC2626" : "#94A3B8"}
            />
            <Text style={styles.checkboxLabel}>
              Underwent major surgical procedure or dental surgery within the past 6 months.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setHasTattoo(!hasTattoo)}
          >
            <Feather
              name={hasTattoo ? "check-square" : "square"}
              size={20}
              color={hasTattoo ? "#DC2626" : "#94A3B8"}
            />
            <Text style={styles.checkboxLabel}>
              Received a tattoo, piercing, or body branding in the last 6 months.
            </Text>
          </TouchableOpacity>

          <View style={{ height: 1, backgroundColor: "#E2E8F0", marginVertical: 8 }} />

          <TouchableOpacity
            style={[styles.checkboxRow, { alignItems: "flex-start" }]}
            onPress={() => setConsentGiven(!consentGiven)}
          >
            <Feather
              name={consentGiven ? "check-square" : "square"}
              size={22}
              color={consentGiven ? "#16A34A" : "#94A3B8"}
              style={{ marginTop: 2 }}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.checkboxLabel, { fontWeight: "500", color: "#0F172A" }]}>
                Informed Consent & Voluntary Declaration *
              </Text>
              <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2, lineHeight: 18 }}>
                I confirm that the health details provided are truthful. I understand blood donation
                is a voluntary medical procedure subject to pre-donation clinical evaluation and laboratory testing.
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* SUBMIT BUTTON */}
      <TouchableOpacity
        style={[styles.submitButton, submitting && { opacity: 0.6 }]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        <Feather name="check" size={20} color="#FFF" />
        <Text style={styles.submitButtonText}>
          {submitting ? "Registering Donor Profile..." : "Complete Donor Registration"}
        </Text>
      </TouchableOpacity>

      {/* REGISTRATION CONFIRMATION & DISPATCH MODAL */}
      <Modal visible={!!registeredDonor} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(15,23,42,0.6)", justifyContent: "center", alignItems: "center", padding: 20 }}>
          <View style={{ width: "100%", maxWidth: 480, backgroundColor: "rgba(255, 255, 255, 0.26)", borderRadius: 18, padding: 24, gap: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: "#DCFCE7", alignItems: "center", justifyContent: "center" }}>
                <Feather name="check-circle" size={22} color="#16A34A" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: "500", color: "#0F172A" }}>
                  Donor Registered Successfully
                </Text>
                <Text style={{ fontSize: 12, color: "#64748B" }}>
                  ID: {registeredDonor?.id} · {registeredDonor?.fullName}
                </Text>
              </View>
            </View>

            <Text style={{ fontSize: 13, color: "#475569", lineHeight: 20 }}>
              Send the official BioPrint registration & requirement details directly to any valid Email or Indian mobile number (+91):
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

            {registeredDonor && (() => {
              const msg = buildDonorRegistrationMessage(registeredDonor);
              return (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <TouchableOpacity
                      style={{ flex: 1, backgroundColor: "#0284C7", paddingVertical: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }}
                      onPress={async () => {
                        setDispatchError(null);
                        setDispatchSuccess(null);
                        const res = await dispatchEmailMessage(dispatchEmail || registeredDonor.email, msg.subject, msg.body);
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
                        const res = await dispatchWhatsAppMessage(dispatchPhone || registeredDonor.phone, msg.body);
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
                        const res = await dispatchSmsMessage(dispatchPhone || registeredDonor.phone, msg.smsBody);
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
                    onPress={() => generateDonorCertificatePDF(registeredDonor)}
                  >
                    <Feather name="file-text" size={16} color="#DC2626" />
                    <Text style={{ color: "#DC2626", fontWeight: "500", fontSize: 13 }}>Download Donor Card PDF</Text>
                  </TouchableOpacity>
                </View>
              );
            })()}

            <TouchableOpacity
              style={{ backgroundColor: "#0F172A", paddingVertical: 13, borderRadius: 10, alignItems: "center", marginTop: 4 }}
              onPress={() => {
                const id = registeredDonor!.id;
                setRegisteredDonor(null);
                onSuccess(id);
              }}
            >
              <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 14 }}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "500",
    color: "#0F172A",
  },
  fieldGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  formGroup: {
    flex: 1,
    minWidth: 240,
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
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15.5,
    color: "#0F172A",
    outlineWidth: 0 as any,
  },
  pillSelect: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  pillSelectActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  pillSelectText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#475569",
  },
  pillSelectTextActive: {
    color: "#FFFFFF",
  },
  warningAlert: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1.5,
    borderColor: "#FCA5A5",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  bloodCard: {
    flex: 1,
    minWidth: 260,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 18,
  },
  bgChoicePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
  },
  bgChoicePillActive: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  bgChoiceText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#334155",
  },
  bgChoiceTextActive: {
    color: "#FFFFFF",
  },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fingerprintPreview: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkboxLabel: {
    fontSize: 14.5,
    color: "#334155",
    lineHeight: 18,
  },
  submitButton: {
    backgroundColor: "#DC2626",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 14,
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "500",
  },
});
