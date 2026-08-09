import React, { useState, useContext } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ThemeContext } from "../context/ThemeContext";
import { sendEmailReport, openNativeMailClient } from "../services/emailService";

interface EmailReportModalProps {
  visible: boolean;
  onClose: () => void;
  bloodGroup: string;
  confidence: string;
  imageUrl?: string;
  scanDate?: string;
  userEmail?: string;
  userName?: string;
}

export default function EmailReportModal({
  visible,
  onClose,
  bloodGroup,
  confidence,
  imageUrl,
  scanDate,
  userEmail,
  userName,
}: EmailReportModalProps) {
  const { theme } = useContext(ThemeContext);

  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const validateEmail = (email: string) => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const handleSend = async () => {
    setStatusMessage(null);
    const trimmedEmail = recipientEmail.trim();

    if (!trimmedEmail) {
      setStatusMessage({
        type: "error",
        text: "Please enter the required person's email address.",
      });
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      setStatusMessage({
        type: "error",
        text: "Please enter a valid email address (e.g. name@domain.com).",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await sendEmailReport({
        recipientEmail: trimmedEmail,
        recipientName: recipientName.trim(),
        bloodGroup,
        confidence,
        notes: notes.trim(),
        imageUrl,
        scanDate: scanDate || new Date().toLocaleString(),
        userEmail,
        userName,
      });

      setLoading(false);

      if (res.success && res.sent_via_smtp) {
        setStatusMessage({
          type: "success",
          text: `Report delivered directly to ${trimmedEmail}!`,
        });
        setTimeout(() => {
          setRecipientEmail("");
          setRecipientName("");
          setNotes("");
          setStatusMessage(null);
          onClose();
        }, 2000);
      } else {
        // Direct server SMTP not active: launch native mail client pre-filled
        setStatusMessage({
          type: "success",
          text: "Opening your email app to send report to recipient...",
        });
        setTimeout(() => {
          openNativeMailClient({
            recipientEmail: trimmedEmail,
            recipientName: recipientName.trim(),
            bloodGroup,
            confidence,
            notes: notes.trim(),
            scanDate: scanDate || new Date().toLocaleString(),
          });
        }, 600);
      }
    } catch (err: any) {
      setLoading(false);
      setStatusMessage({
        type: "error",
        text: "Failed to send email. Opening mail app...",
      });
      openNativeMailClient({
        recipientEmail: trimmedEmail,
        recipientName: recipientName.trim(),
        bloodGroup,
        confidence,
        notes: notes.trim(),
        scanDate: scanDate || new Date().toLocaleString(),
      });
    }
  };

  const handleOpenMailApp = () => {
    const trimmedEmail = recipientEmail.trim();
    if (!trimmedEmail) {
      Alert.alert("Missing Email", "Please enter the recipient email address first.");
      return;
    }
    openNativeMailClient({
      recipientEmail: trimmedEmail,
      recipientName: recipientName.trim(),
      bloodGroup,
      confidence,
      notes: notes.trim(),
      scanDate: scanDate || new Date().toLocaleString(),
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <View style={[styles.modalCard, { backgroundColor: theme.card }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Modal Header */}
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.text }]}>
                📧 Send Email Report
              </Text>
              <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={[styles.closeIcon, { color: theme.subText }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.subtitle, { color: theme.subText }]}>
              Email the AI diagnostic result to a doctor, clinic, or required person.
            </Text>

            {/* Preview Badge */}
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              style={styles.previewCard}
            >
              <Text style={styles.previewTitle}>RESULT PREVIEW</Text>
              <Text style={styles.previewBloodGroup}>{bloodGroup}</Text>
              <Text style={styles.previewConfidence}>Confidence: {confidence}</Text>
            </LinearGradient>

            {/* Status Message Banner */}
            {statusMessage && (
              <View
                style={[
                  styles.statusBanner,
                  {
                    backgroundColor:
                      statusMessage.type === "success"
                        ? "rgba(16, 185, 129, 0.15)"
                        : "rgba(239, 68, 68, 0.15)",
                    borderColor:
                      statusMessage.type === "success" ? "#10b981" : "#ef4444",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        statusMessage.type === "success" ? "#10b981" : "#ef4444",
                    },
                  ]}
                >
                  {statusMessage.type === "success" ? "✓ " : "⚠️ "}
                  {statusMessage.text}
                </Text>
              </View>
            )}

            {/* Recipient Email Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>
                Recipient Email <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.background,
                    color: theme.text,
                    borderColor: "rgba(150, 150, 150, 0.2)",
                  },
                ]}
                placeholder="doctor@hospital.com or name@email.com"
                placeholderTextColor={theme.subText}
                keyboardType="email-address"
                autoCapitalize="none"
                value={recipientEmail}
                onChangeText={setRecipientEmail}
              />
            </View>

            {/* Recipient Name Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>
                Recipient Name <Text style={styles.optional}>(Optional)</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.background,
                    color: theme.text,
                    borderColor: "rgba(150, 150, 150, 0.2)",
                  },
                ]}
                placeholder="Dr. Smith / Jane Doe"
                placeholderTextColor={theme.subText}
                value={recipientName}
                onChangeText={setRecipientName}
              />
            </View>

            {/* Custom Notes Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>
                Custom Notes / Remarks <Text style={styles.optional}>(Optional)</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: theme.background,
                    color: theme.text,
                    borderColor: "rgba(150, 150, 150, 0.2)",
                  },
                ]}
                placeholder="Add patient notes, medical instructions, or remarks..."
                placeholderTextColor={theme.subText}
                multiline={true}
                numberOfLines={3}
                value={notes}
                onChangeText={setNotes}
              />
            </View>

            {/* Action Buttons */}
            <TouchableOpacity
              onPress={handleSend}
              disabled={loading}
              activeOpacity={0.85}
              style={styles.actionMargin}
            >
              <LinearGradient
                colors={[theme.primary, theme.secondary]}
                style={styles.sendButton}
              >
                {loading ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={styles.sendButtonText}>Send Report Email</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenMailApp}
              activeOpacity={0.8}
              style={[
                styles.secondaryButton,
                { borderColor: theme.primary },
              ]}
            >
              <Text style={[styles.secondaryButtonText, { color: theme.primary }]}>
                Open in Email App ✉️
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.8}
              style={styles.cancelButton}
            >
              <Text style={[styles.cancelButtonText, { color: theme.subText }]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 500,
    borderRadius: 28,
    padding: 24,
    maxHeight: "90%",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
  },
  closeIcon: {
    fontSize: 20,
    fontWeight: "bold",
    padding: 4,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 20,
  },
  previewCard: {
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  previewTitle: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
    color: "#000",
    opacity: 0.8,
  },
  previewBloodGroup: {
    fontSize: 48,
    fontWeight: "900",
    color: "#000",
    marginVertical: 4,
  },
  previewConfidence: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111",
  },
  statusBanner: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },
  required: {
    color: "#ef4444",
  },
  optional: {
    fontSize: 12,
    fontWeight: "400",
    opacity: 0.7,
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    borderWidth: 1,
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  actionMargin: {
    marginTop: 8,
  },
  sendButton: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  sendButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryButton: {
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: "center",
    marginTop: 12,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 8,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
