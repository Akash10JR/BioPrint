import Constants from "expo-constants";
import { Platform } from "react-native";

// ──────────────────────────────────────────────────────────────────────────────
// 🌐 PRODUCTION: Replace this with your deployed Render/Railway/etc URL
// after you deploy BioPrint-AI backend to the cloud.
// Leave empty to auto-detect local dev server IP.
const CLOUD_AI_URL = "https://bioprint-yvo3.onrender.com";

// Determine the development machine IP address dynamically (works for both iOS and Android)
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

// Priority: Use Cloud backend by default (Render), fallback to local server
const CLOUD_PREDICT_URL = `${CLOUD_AI_URL}/predict`;
const LOCAL_PREDICT_URL = `http://${getDevServerIP()}:8000/predict`;
const AI_SERVER_URL = CLOUD_PREDICT_URL;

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

    let response: any = null;
    // Always prioritize local backend on Web and local dev (fast & updated with fixes)
    const primaryUrl = Platform.OS === "web" ? LOCAL_PREDICT_URL : (CLOUD_PREDICT_URL || LOCAL_PREDICT_URL);
    const secondaryUrl = Platform.OS === "web" ? CLOUD_PREDICT_URL : LOCAL_PREDICT_URL;

    try {
      response = await fetch(primaryUrl, {
        method: "POST",
        body: formData,
      });
    } catch (primaryErr) {
      console.warn(`[aiService] Primary fetch to ${primaryUrl} failed, failing over to secondary:`, primaryErr);
      try {
        response = await fetch(secondaryUrl, {
          method: "POST",
          body: formData,
        });
      } catch (secondaryErr) {
        throw new Error("Could not reach AI server. Both primary and backup backends are unavailable.");
      }
    }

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
      allProbabilities: result.all_probabilities || {},
    };
  } catch (error) {
    console.log(
      "AI Prediction Error:",
      error
    );

    throw error;
  }
};

export interface FingerPredictionInput {
  bloodGroup: string;
  confidence: string;
  imageUrl?: string;
  biometricAnalysis?: any;
  datasetSimilarityMatrix?: Record<string, number>;
  allProbabilities?: Record<string, number>;
}

/**
 * Combines probabilities across 2–3 fingerprint scans into a multi-finger consensus.
 */
export function computeMultiFingerConsensus(results: FingerPredictionInput[]) {
  const classes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const totals: Record<string, number> = Object.fromEntries(classes.map((c) => [c, 0]));

  for (const r of results) {
    const confNum = parseFloat(String(r.confidence || "0").replace(/[^0-9.]/g, "")) || 70;
    const probs = r.allProbabilities || {};
    const hasProbs = classes.some((c) => typeof probs[c] === "number" && probs[c] > 0);

    if (hasProbs) {
      for (const c of classes) {
        totals[c] += Number(probs[c] || 0);
      }
    } else {
      const rem = (100 - confNum) / 7;
      for (const c of classes) {
        totals[c] += c === r.bloodGroup ? confNum : rem;
      }
    }
  }

  const count = Math.max(1, results.length);
  const averaged: Record<string, number> = {};
  for (const c of classes) {
    averaged[c] = Number((totals[c] / count).toFixed(2));
  }

  const winner = classes.reduce((best, c) => (averaged[c] > averaged[best] ? c : best), classes[0]);
  const agreementCount = results.filter((r) => r.bloodGroup === winner).length;
  const bestFinger = results.reduce((best, r) => {
    const bVal = parseFloat(String(best.confidence).replace(/[^0-9.]/g, "")) || 0;
    const rVal = parseFloat(String(r.confidence).replace(/[^0-9.]/g, "")) || 0;
    return rVal > bVal ? r : best;
  }, results[0]);

  return {
    bloodGroup: winner,
    confidence: `${averaged[winner].toFixed(2)}%`,
    imageUrl: bestFinger?.imageUrl || "",
    biometricAnalysis: bestFinger?.biometricAnalysis || {},
    datasetSimilarityMatrix: bestFinger?.datasetSimilarityMatrix || {},
    allProbabilities: averaged,
    fingerCount: count,
    agreementCount,
  };
}

export const predictMultiFingerBloodGroup = async (
  imageUris: string[],
  userId?: string
) => {
  const perFinger: FingerPredictionInput[] = [];
  for (const uri of imageUris.slice(0, 3)) {
    const res = await predictBloodGroup(uri, userId);
    perFinger.push(res);
  }
  return computeMultiFingerConsensus(perFinger);
};