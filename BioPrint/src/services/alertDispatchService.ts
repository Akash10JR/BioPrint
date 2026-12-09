import AsyncStorage from "@react-native-async-storage/async-storage";
import { Linking, Platform } from "react-native";
import { BloodGroup, BloodRequest, DonorProfile } from "../types/donor";
import { CAN_RECEIVE_FROM, createNotification } from "./donorService";

export interface NotificationChannelPrefs {
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  defaultEmail: string;
  defaultPhone: string;
}

export interface SentOutboxMessage {
  id: string;
  sender: "BioPrint";
  channel: "EMAIL" | "WHATSAPP" | "SMS";
  recipient: string;
  subject?: string;
  message: string;
  status: "Delivered via BioPrint" | "Simulated (From: BioPrint)";
  createdAt: string;
}

const PREFS_KEY = "@bioprint_notification_prefs";
const OUTBOX_KEY = "@bioprint_sent_outbox";

export async function getSentOutbox(): Promise<SentOutboxMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(OUTBOX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function recordOutboxMessage(
  entry: Omit<SentOutboxMessage, "id" | "sender" | "createdAt">
): Promise<SentOutboxMessage> {
  const full: SentOutboxMessage = {
    ...entry,
    id: `MSG-${Date.now().toString().slice(-6)}`,
    sender: "BioPrint",
    createdAt: new Date().toISOString(),
  };
  try {
    const existing = await getSentOutbox();
    await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify([full, ...existing].slice(0, 50)));
  } catch (_) {}
  return full;
}

export const DEFAULT_PREFS: NotificationChannelPrefs = {
  emailEnabled: true,
  whatsappEnabled: true,
  smsEnabled: true,
  pushEnabled: true,
  defaultEmail: "",
  defaultPhone: "",
};

export async function getNotificationPrefs(): Promise<NotificationChannelPrefs> {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (raw) {
      return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.warn("Failed to load notification prefs:", err);
  }
  return DEFAULT_PREFS;
}

export async function saveNotificationPrefs(
  prefs: Partial<NotificationChannelPrefs>
): Promise<NotificationChannelPrefs> {
  const current = await getNotificationPrefs();
  const updated = { ...current, ...prefs };
  try {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn("Failed to save notification prefs:", err);
  }
  return updated;
}

/**
 * Normalizes a valid Indian mobile number to +91XXXXXXXXXX (E.164).
 * Accepts 10-digit numbers (6-9XXXXXXXXX), 0XXXXXXXXXX, 91XXXXXXXXXX, or +91XXXXXXXXXX.
 */
export function normalizeIndianPhone(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (/^0[6-9]\d{9}$/.test(digits)) {
    return `+91${digits.slice(1)}`;
  }
  if (/^91[6-9]\d{9}$/.test(digits)) {
    return `+${digits}`;
  }
  return null;
}

export function isValidIndianPhone(phone?: string): boolean {
  return normalizeIndianPhone(phone) !== null;
}

export function isValidEmail(email?: string): boolean {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

const LOCAL_SERVER_URL = Platform.OS === "web" ? "http://localhost:8000" : "http://127.0.0.1:8000";
const CLOUD_SERVER_URL = "https://bioprint-yvo3.onrender.com";

async function tryBackendDispatch(
  channel: "email" | "sms" | "whatsapp",
  recipient: string,
  message: string,
  subject?: string
): Promise<boolean> {
  for (const baseUrl of [LOCAL_SERVER_URL, CLOUD_SERVER_URL]) {
    try {
      const res = await fetch(`${baseUrl}/send-bdms-alert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, recipient, subject, message }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.delivered_by_server) {
          return true;
        }
      }
    } catch (_) {
      // Try next server or fall back to client app
    }
  }
  return false;
}

export async function dispatchEmailMessage(
  toEmail: string,
  subject: string,
  body: string
): Promise<{ success: boolean; deliveredByServer?: boolean; simulated?: boolean; outboxEntry?: SentOutboxMessage; error?: string }> {
  const target = (toEmail || "").trim();
  if (!isValidEmail(target)) {
    return { success: false, error: "Please enter a valid email address." };
  }

  // Try official "BioPrint" SMTP backend first
  const sentByServer = await tryBackendDispatch("email", target, body, subject);
  if (sentByServer) {
    const outboxEntry = await recordOutboxMessage({
      channel: "EMAIL",
      recipient: target,
      subject,
      message: body,
      status: "Delivered via BioPrint",
    });
    return { success: true, deliveredByServer: true, outboxEntry };
  }

  // Simulated official "BioPrint" delivery (no paid API keys needed)
  const outboxEntry = await recordOutboxMessage({
    channel: "EMAIL",
    recipient: target,
    subject,
    message: body,
    status: "Simulated (From: BioPrint)",
  });
  return { success: true, simulated: true, outboxEntry };
}

export async function dispatchWhatsAppMessage(
  phone: string | undefined,
  message: string
): Promise<{ success: boolean; deliveredByServer?: boolean; simulated?: boolean; outboxEntry?: SentOutboxMessage; error?: string }> {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) {
    return {
      success: false,
      error: "Please enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).",
    };
  }

  // Try official BioPrint WhatsApp Business backend first
  const sentByServer = await tryBackendDispatch("whatsapp", normalized, message);
  if (sentByServer) {
    const outboxEntry = await recordOutboxMessage({
      channel: "WHATSAPP",
      recipient: normalized,
      message,
      status: "Delivered via BioPrint",
    });
    return { success: true, deliveredByServer: true, outboxEntry };
  }

  // Simulated official "BioPrint" delivery
  const outboxEntry = await recordOutboxMessage({
    channel: "WHATSAPP",
    recipient: normalized,
    message,
    status: "Simulated (From: BioPrint)",
  });
  return { success: true, simulated: true, outboxEntry };
}

export async function dispatchSmsMessage(
  phone: string | undefined,
  message: string
): Promise<{ success: boolean; deliveredByServer?: boolean; simulated?: boolean; outboxEntry?: SentOutboxMessage; error?: string }> {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) {
    return {
      success: false,
      error: "Please enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).",
    };
  }

  // Try official BioPrint SMS gateway (Fast2SMS / Twilio) first
  const sentByServer = await tryBackendDispatch("sms", normalized, message);
  if (sentByServer) {
    const outboxEntry = await recordOutboxMessage({
      channel: "SMS",
      recipient: normalized,
      message,
      status: "Delivered via BioPrint",
    });
    return { success: true, deliveredByServer: true, outboxEntry };
  }

  // Simulated official "BioPrint" delivery
  const outboxEntry = await recordOutboxMessage({
    channel: "SMS",
    recipient: normalized,
    message,
    status: "Simulated (From: BioPrint)",
  });
  return { success: true, simulated: true, outboxEntry };
}

export function buildDonorRegistrationMessage(donor: DonorProfile): {
  subject: string;
  body: string;
  smsBody: string;
} {
  const confirmedLabel = donor.confirmedBloodGroup
    ? `${donor.confirmedBloodGroup} (Lab Verified)`
    : "Pending Lab Confirmation";
  const predictedLabel = donor.predictedBloodGroup
    ? `${donor.predictedBloodGroup} (${donor.predictedConfidence || "AI"} — Unverified)`
    : "N/A";

  const subject = `[BioPrint] Donor Registration Confirmed — ${donor.id} (${donor.fullName})`;
  const body =
    `From: BioPrint Blood Donor Management System\n` +
    `--------------------------------------------------\n` +
    `DONOR REGISTRATION CONFIRMATION\n\n` +
    `Hello ${donor.fullName},\n` +
    `You are now registered with the BioPrint Blood Bank Network.\n\n` +
    `DONOR DETAILS:\n` +
    `• Donor ID: ${donor.id}\n` +
    `• Full Name: ${donor.fullName} (${donor.age} yrs, ${donor.gender})\n` +
    `• Phone: ${donor.phone || "N/A"}\n` +
    `• Email: ${donor.email}\n` +
    `• Location: ${donor.address || "On record"}, ${donor.city}, ${donor.state || ""} ${donor.pincode || ""}\n` +
    `• Emergency Contact: ${donor.emergencyContactName || "N/A"} (${donor.emergencyContactPhone || "N/A"})\n\n` +
    `BLOOD GROUP & ELIGIBILITY:\n` +
    `• Confirmed Blood Group: ${confirmedLabel}\n` +
    `• Predicted Blood Group: ${predictedLabel}\n` +
    `• Eligibility Status: ${donor.eligibilityStatus}\n\n` +
    `IMPORTANT REQUIREMENTS:\n` +
    `• Lab serological confirmation is mandatory before blood donation.\n` +
    `• Minimum 90-day interval required between whole blood donations.\n` +
    `• Minimum weight 50 kg & Hemoglobin >= 12.5 g/dL required.\n\n` +
    `— BioPrint Blood Bank & Biometrics Team`;

  const smsBody =
    `From BioPrint: Welcome ${donor.fullName}! Donor ID ${donor.id} registered. ` +
    `Confirmed BG: ${confirmedLabel}. Status: ${donor.eligibilityStatus}. ` +
    `City: ${donor.city}. Lab confirmation required before donation.`;

  return { subject, body, smsBody };
}

export function buildBloodRequestMessage(req: BloodRequest): {
  subject: string;
  body: string;
  smsBody: string;
} {
  const prefix = req.urgency === "EMERGENCY" ? "🚨 EMERGENCY BLOOD SOS" : "🩸 BLOOD REQUIREMENT";
  const compatible = CAN_RECEIVE_FROM[req.requiredBloodGroup as BloodGroup]?.join(", ") || req.requiredBloodGroup;

  const subject = `[BioPrint] ${prefix}: ${req.unitsRequired} Unit(s) of ${req.requiredBloodGroup} at ${req.hospitalName}`;
  const body =
    `From: BioPrint Blood Donor Management System\n` +
    `--------------------------------------------------\n` +
    `${prefix} — HOSPITAL REQUISITION DETAILS\n\n` +
    `REQUIREMENT SUMMARY:\n` +
    `• Request ID: ${req.requestId}\n` +
    `• Urgency Level: ${req.urgency}\n` +
    `• Required Blood Group: ${req.requiredBloodGroup}\n` +
    `• Compatible Donor Groups: ${compatible}\n` +
    `• Units Required: ${req.unitsRequired} Unit(s)\n` +
    `• Current Status: ${req.status.toUpperCase()}\n\n` +
    `HOSPITAL & CONTACT DETAILS:\n` +
    `• Hospital: ${req.hospitalName}\n` +
    `• Patient Reference: ${req.patientReference}\n` +
    `• Coordinator Phone: ${req.contactPhone}\n` +
    `• Clinical Notes: ${req.notes || "Immediate transfusion support required"}\n\n` +
    `DONOR ELIGIBILITY REQUIREMENTS:\n` +
    `• Age 18–65 yrs | Weight >= 50 kg | Hemoglobin >= 12.5 g/dL\n` +
    `• Must not have donated blood in the last 90 days.\n\n` +
    `Please contact ${req.contactPhone} or respond via BioPrint immediately.\n` +
    `— BioPrint Blood Bank & Emergency Network`;

  const smsBody =
    `From BioPrint (${req.urgency}): ${req.unitsRequired}u ${req.requiredBloodGroup} ` +
    `(Compatible: ${compatible}) needed at ${req.hospitalName}, Ref: ${req.patientReference}. ` +
    `Call ${req.contactPhone}. Req ID: ${req.requestId}.`;

  return { subject, body, smsBody };
}

export async function notifyDonorRegistrationChannels(donor: DonorProfile) {
  await createNotification({
    title: `🩸 BioPrint: Donor Registered (${donor.fullName})`,
    message: `Donor ID ${donor.id} (${donor.confirmedBloodGroup || donor.predictedBloodGroup || "Pending"}) registered in ${donor.city}.`,
    type: "GENERAL",
  });
}

export async function notifyBloodRequestChannels(req: BloodRequest) {
  await createNotification({
    title:
      req.urgency === "EMERGENCY"
        ? `🚨 BioPrint EMERGENCY SOS: ${req.requiredBloodGroup} Needed`
        : `📋 BioPrint Blood Request ${req.requestId}`,
    message: `${req.hospitalName} requested ${req.unitsRequired} unit(s) of ${req.requiredBloodGroup} (${req.urgency}).`,
    type: req.urgency === "EMERGENCY" ? "EMERGENCY_SOS" : "REQUEST_UPDATE",
    urgent: req.urgency === "EMERGENCY",
  });
}
