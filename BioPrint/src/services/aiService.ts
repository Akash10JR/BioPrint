import Constants from "expo-constants";
import { Platform } from "react-native";

// ──────────────────────────────────────────────────────────────────────────────
// 🌐 PRODUCTION: Replace this with your deployed Render/Railway/etc URL
// after you deploy BioPrint-AI backend to the cloud.
// Leave empty to auto-detect local dev server IP.
// ──────────────────────────────────────────────────────────────────────────────
const CLOUD_AI_URL = "https://bioprint-yvo3.onrender.com"; // e.g. "https://bioprint-ai.onrender.com"

// Determine the development machine IP address dynamically (works for both iOS and Android)
const getDevServerIP = () => {
  if (Platform.OS === "web") {
    return "localhost";
  }
  // hostUri looks like "192.168.1.5:8081" — only available in Expo dev mode
  const hostUri = Constants.expoConfig?.hostUri || (Constants.manifest as any)?.debuggerHost;
  const host = hostUri?.split(":")[0];
  if (host) {
    return host;
  }
  return Platform.OS === "android" ? "10.0.2.2" : "127.0.0.1";
};

// If a cloud URL is set → use it (works on any network, any device).
// Otherwise → fall back to local dev server IP (same WiFi only).
const AI_SERVER_URL = CLOUD_AI_URL
  ? `${CLOUD_AI_URL}/predict`
  : `http://${getDevServerIP()}:8000/predict`;

export const predictBloodGroup = async (
  imageUri: string,
  userId?: string
) => {
  try {
    const formData = new FormData();

    if (Platform.OS === "web") {
      // In web, the image URI is a blob URL or base64 data URL. We must convert it to a standard Blob.
      const response = await fetch(imageUri);
      const blob = await response.blob();
      formData.append("file", blob, "fingerprint.jpg");
    } else {
      // In mobile, we use the standard React Native hack
      formData.append("file", {
        uri: imageUri,
        type: "image/jpeg",
        name: "fingerprint.jpg",
      } as any);
    }

    if (userId) {
      formData.append("userId", userId);
    }

    console.log(`[aiService] Sending POST request to ${AI_SERVER_URL}...`);

    const response = await fetch(
      AI_SERVER_URL,
      {
        method: "POST",
        body: formData,
      }
    );

    console.log(`[aiService] Received response | Status: ${response.status} (${response.statusText})`);

    let result: any = {};
    try {
      result = await response.json();
      console.log(`[aiService] Parsed JSON response:`, JSON.stringify(result));
    } catch (parseErr) {
      console.error(`[aiService] Failed to parse JSON response:`, parseErr);
      throw new Error(`Server returned status ${response.status}`);
    }

    if (!response.ok || result?.success === false || !result?.success) {
      const errorMessage =
        result?.error ||
        (typeof result?.detail === "string" ? result.detail : "") ||
        result?.message ||
        "Prediction failed";
      console.warn(`[aiService] Rejecting prediction with error: "${errorMessage}"`);
      throw new Error(errorMessage);
    }

    return {
      bloodGroup: result.blood_group,
      confidence: `${result.confidence}%`,
      imageUrl: result.imageUrl || "",
      biometricAnalysis: result.biometric_analysis || {},
      datasetSimilarityMatrix: result.dataset_similarity_matrix || {},
    };
  } catch (error) {
    console.log(
      "AI Prediction Error:",
      error
    );

    throw error;
  }
};