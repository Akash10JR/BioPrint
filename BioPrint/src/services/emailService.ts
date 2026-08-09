import Constants from "expo-constants";
import { Platform, Linking } from "react-native";

export interface SendEmailReportParams {
  recipientEmail: string;
  recipientName?: string;
  bloodGroup: string;
  confidence: string;
  userName?: string;
  userEmail?: string;
  notes?: string;
  imageUrl?: string;
  scanDate?: string;
}

const CLOUD_AI_URL = "https://bioprint-yvo3.onrender.com";

const getDevServerIP = () => {
  if (Platform.OS === "web") {
    return "localhost";
  }
  const hostUri = Constants.expoConfig?.hostUri || (Constants.manifest as any)?.debuggerHost;
  const host = hostUri?.split(":")[0];
  if (host) {
    return host;
  }
  return Platform.OS === "android" ? "10.0.2.2" : "127.0.0.1";
};

const getBaseServerUrl = () => {
  return CLOUD_AI_URL ? CLOUD_AI_URL : `http://${getDevServerIP()}:8000`;
};

/**
 * Sends AI blood group diagnostic report to the backend email endpoint
 */
export const sendEmailReport = async (params: SendEmailReportParams) => {
  try {
    const endpoint = `${getBaseServerUrl()}/send-report-email`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        recipient_email: params.recipientEmail,
        recipient_name: params.recipientName || "",
        blood_group: params.bloodGroup,
        confidence: params.confidence,
        user_name: params.userName || "",
        user_email: params.userEmail || "",
        notes: params.notes || "",
        image_url: params.imageUrl || "",
        scan_date: params.scanDate || new Date().toLocaleString(),
      }),
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error("sendEmailReport error:", error);
    return {
      success: false,
      error: error.message || "Network request failed",
    };
  }
};

/**
 * Open Gmail Web Compose or native mail app prefilled with report details
 */
export const openNativeMailClient = async (params: SendEmailReportParams) => {
  const subject = encodeURIComponent(`BioPrint AI Report: Blood Group ${params.bloodGroup}`);
  const bodyText = encodeURIComponent(
    `Hello ${params.recipientName || "Valued Recipient"},\n\n` +
      `Here is the AI Biometric Diagnostic Report from BioPrint AI:\n\n` +
      `• Detected Blood Group: ${params.bloodGroup}\n` +
      `• Confidence Score: ${params.confidence}\n` +
      `• Date: ${params.scanDate || new Date().toLocaleString()}\n` +
      (params.notes ? `\nSender Notes: ${params.notes}\n` : "") +
      `\nThis report was generated using BioPrint AI Biometrics Engine.\n`
  );

  if (Platform.OS === "web") {
    // On Web: Open Gmail Web Compose directly in a clean tab!
    const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      params.recipientEmail
    )}&su=${subject}&body=${bodyText}`;
    
    if (typeof window !== "undefined") {
      window.open(gmailWebUrl, "_blank");
      return true;
    }
  }

  const mailtoUrl = `mailto:${params.recipientEmail}?subject=${subject}&body=${bodyText}`;

  try {
    const canOpen = await Linking.canOpenURL(mailtoUrl);
    if (canOpen) {
      await Linking.openURL(mailtoUrl);
      return true;
    } else {
      await Linking.openURL(mailtoUrl);
      return true;
    }
  } catch (e) {
    console.warn("Could not launch mail client:", e);
    return false;
  }
};
