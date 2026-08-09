import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";

import { db } from "../config/firebase";
import { sendClientLog } from "./loggerService";

export const saveScanResult = async (
  userId: string,
  bloodGroup: string,
  confidence: string,
  imageUrl?: string,
  reportUrl?: string
) => {
  try {
    const scanRef = await addDoc(
      collection(db, "scanHistory"),
      {
        userId,
        bloodGroup,
        confidence,
        imageUrl: imageUrl || "",
        reportUrl: reportUrl || "",
        createdAt: serverTimestamp(),
      }
    );
    await sendClientLog({ event: "saveScanResult_success", userId, scanId: scanRef.id });
    return scanRef.id;
  } catch (error: any) {
    await sendClientLog({
      event: "saveScanResult_failed",
      userId,
      error: { message: error.message, code: error.code }
    });
    throw error;
  }
};

export const getUserScanHistory = async (
  userId: string
) => {
  try {
    // Querying without orderBy. This bypasses the composite index requirement!
    const q = query(
      collection(db, "scanHistory"),
      where("userId", "==", userId)
    );

    const snapshot = await getDocs(q);

    const list = snapshot.docs.map((docItem) => {
      const data = docItem.data();

      return {
        id: docItem.id,
        userId: data.userId,
        bloodGroup: data.bloodGroup,
        confidence: data.confidence,
        imageUrl: data.imageUrl,
        reportUrl: data.reportUrl,
        createdAt: data.createdAt,
      };
    });

    // Sort client-side in memory: newest first (descending order)
    list.sort((a, b) => {
      const aSeconds = a.createdAt?.seconds || 0;
      const bSeconds = b.createdAt?.seconds || 0;
      if (aSeconds !== bSeconds) {
        return bSeconds - aSeconds;
      }
      const aNanos = a.createdAt?.nanoseconds || 0;
      const bNanos = b.createdAt?.nanoseconds || 0;
      return bNanos - aNanos;
    });

    await sendClientLog({ event: "getUserScanHistory_success", userId, count: list.length });
    return list;
  } catch (error: any) {
    await sendClientLog({
      event: "getUserScanHistory_failed",
      userId,
      error: { message: error.message, code: error.code }
    });
    throw error;
  }
};

export const deleteScanResult = async (
  scanId: string
) => {
  try {
    await deleteDoc(
      doc(db, "scanHistory", scanId)
    );
    await sendClientLog({ event: "deleteScanResult_success", scanId });
  } catch (error: any) {
    await sendClientLog({
      event: "deleteScanResult_failed",
      scanId,
      error: { message: error.message, code: error.code }
    });
    throw error;
  }
};