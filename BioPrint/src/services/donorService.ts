import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";
import {
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  DonationRecord,
  DonorProfile,
  Appointment,
  EligibilityCheckResult,
  NotificationItem,
  PredictionRecord,
  RequestAllocation,
  StockExchangeListing,
} from "../types/donor";

// Blood compatibility table (Red Cell Transfusion)
export const BLOOD_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"], // Universal Donor
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"], // Universal Recipient for receiving, only gives to AB+
};

export const CAN_RECEIVE_FROM: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

export function resolveRoleFromEmail(email: string, requestedRole?: any): "admin" | "staff" | "donor" | "hospital" {
  const lower = (email || "").toLowerCase().trim();
  if (lower.includes("admin")) return "admin";
  if (lower.includes("staff") || lower.includes("nurse") || lower.includes("bloodbank") || lower.includes("phlebotomist")) return "staff";
  if (lower.includes("hospital") || lower.includes("clinic") || lower.includes("doctor") || lower.includes("apollo") || lower.includes("manipal")) return "hospital";
  if (requestedRole && ["admin", "staff", "donor", "hospital"].includes(requestedRole)) return requestedRole;
  return "donor";
}

// Storage keys for hybrid fallback
const STORAGE_KEYS = {
  DONORS: "@bioprint_donors",
  INVENTORY: "@bioprint_inventory",
  REQUESTS: "@bioprint_requests",
  DONATIONS: "@bioprint_donations",
  APPOINTMENTS: "@bioprint_appointments",
  NOTIFICATIONS: "@bioprint_notifications",
  PREDICTIONS: "@bioprint_predictions",
  STOCK_EXCHANGE: "@bioprint_stock_exchange",
};

// Helper to save to local storage as fallback
async function saveLocal<T>(key: string, data: T[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn(`Local save error for ${key}:`, err);
  }
}

async function loadLocal<T>(key: string): Promise<T[] | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn(`Local load error for ${key}:`, err);
    return null;
  }
}

function canUseFirestore(): boolean {
  return Boolean(auth?.currentUser);
}

function warnFirestoreError(label: string, err: unknown): void {
  const code = (err as { code?: string } | null)?.code;
  if (code === "permission-denied") {
    return;
  }
  console.warn(label, err);
}

// ─────────────────────────────────────────────────────────────────────────────
// DONORS CRUD
// ─────────────────────────────────────────────────────────────────────────────

export async function getDonors(): Promise<DonorProfile[]> {
  if (canUseFirestore()) {
    try {
      const snap = await getDocs(collection(db, "donors"));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as DonorProfile));
        await saveLocal(STORAGE_KEYS.DONORS, list);
        return list;
      }
    } catch (err) {
      warnFirestoreError("Firestore getDonors failed, trying local storage:", err);
    }
  }
  const local = await loadLocal<DonorProfile>(STORAGE_KEYS.DONORS);
  return local || [];
}

export async function getDonorById(id: string): Promise<DonorProfile | null> {
  if (canUseFirestore()) {
    try {
      const dRef = doc(db, "donors", id);
      const snap = await getDoc(dRef);
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as DonorProfile;
      }
    } catch (err) {
      warnFirestoreError("Firestore getDonorById failed:", err);
    }
  }
  const donors = await getDonors();
  return donors.find((d) => d.id === id || d.userId === id) || null;
}

export async function registerDonor(
  donorData: Omit<DonorProfile, "id" | "createdAt" | "totalDonations">
): Promise<DonorProfile> {
  const newDonor: DonorProfile = {
    ...donorData,
    id: `DNR-${Date.now().toString().slice(-6)}`,
    totalDonations: 0,
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      const docRef = doc(db, "donors", newDonor.id);
      await setDoc(docRef, newDonor);
    } catch (err) {
      warnFirestoreError("Firestore registerDonor write failed, saving locally:", err);
    }
  }

  const existing = await getDonors();
  const updated = [newDonor, ...existing.filter((d) => d.id !== newDonor.id)];
  await saveLocal(STORAGE_KEYS.DONORS, updated);
  return newDonor;
}

export async function updateDonor(id: string, updates: Partial<DonorProfile>): Promise<void> {
  if (canUseFirestore()) {
    try {
      const dRef = doc(db, "donors", id);
      await setDoc(dRef, updates, { merge: true });
    } catch (err) {
      warnFirestoreError("Firestore updateDonor failed:", err);
    }
  }

  const existing = await getDonors();
  const updated = existing.map((d) => (d.id === id ? { ...d, ...updates } : d));
  await saveLocal(STORAGE_KEYS.DONORS, updated);
}

// ─────────────────────────────────────────────────────────────────────────────
// PREDICTIONS & LINKING
// ─────────────────────────────────────────────────────────────────────────────

export async function linkPredictionToDonor(
  predictionData: Omit<PredictionRecord, "id" | "createdAt">
): Promise<PredictionRecord> {
  const record: PredictionRecord = {
    ...predictionData,
    id: `PRD-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await addDoc(collection(db, "predictions"), record);
    } catch (err) {
      warnFirestoreError("Firestore save prediction failed:", err);
    }
  }

  // Update donor profile if donorId exists
  if (record.donorId) {
    await updateDonor(record.donorId, {
      predictedBloodGroup: record.predictedBloodGroup,
      predictedConfidence: record.confidence,
    });
  }

  const existing = (await loadLocal<PredictionRecord>(STORAGE_KEYS.PREDICTIONS)) || [];
  await saveLocal(STORAGE_KEYS.PREDICTIONS, [record, ...existing]);
  return record;
}

export async function getPredictionsByDonor(donorId: string): Promise<PredictionRecord[]> {
  if (canUseFirestore()) {
    try {
      const q = query(collection(db, "predictions"), where("donorId", "==", donorId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...d.data() } as PredictionRecord));
      }
    } catch (err) {
      warnFirestoreError("Firestore getPredictions failed:", err);
    }
  }
  const local = (await loadLocal<PredictionRecord>(STORAGE_KEYS.PREDICTIONS)) || [];
  return local.filter((p) => p.donorId === donorId);
}

// ─────────────────────────────────────────────────────────────────────────────
// ELIGIBILITY EVALUATION & 90-DAY COOLDOWN
// ─────────────────────────────────────────────────────────────────────────────

export function checkEligibility(params: {
  age: number;
  weightKg: number;
  hemoglobinGdl?: number;
  lastDonationDate?: string;
  medicalConditions?: string[];
}): EligibilityCheckResult {
  const reasons: string[] = [];
  const ageValid = params.age >= 18 && params.age <= 65;
  if (!ageValid) {
    reasons.push(
      params.age < 18
        ? "Age is below 18 years (must be at least 18)"
        : "Age exceeds 65 years (must be 65 or below)"
    );
  }

  const weightValid = params.weightKg >= 50;
  if (!weightValid) {
    reasons.push("Weight is below 50 kg (minimum 50 kg required for safe donation)");
  }

  let hemoglobinValid = true;
  if (params.hemoglobinGdl !== undefined) {
    hemoglobinValid = params.hemoglobinGdl >= 12.5;
    if (!hemoglobinValid) {
      reasons.push("Hemoglobin is below 12.5 g/dL (safe threshold is 12.5 g/dL or higher)");
    }
  }

  let cooldownValid = true;
  let nextDateStr: string | undefined;
  if (params.lastDonationDate) {
    const lastDate = new Date(params.lastDonationDate);
    const nextDate = new Date(lastDate);
    nextDate.setDate(nextDate.getDate() + 90);
    nextDateStr = nextDate.toISOString().split("T")[0];

    const today = new Date();
    if (today < nextDate) {
      cooldownValid = false;
      const diffMs = nextDate.getTime() - today.getTime();
      const remainingDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      reasons.push(
        `90-day cooldown interval active. Eligible again on ${nextDateStr} (${remainingDays} days remaining)`
      );
    }
  }

  let healthValid = true;
  if (params.medicalConditions && params.medicalConditions.length > 0) {
    healthValid = false;
    reasons.push(`Medical deferral reasons: ${params.medicalConditions.join(", ")}`);
  }

  const isEligible = ageValid && weightValid && hemoglobinValid && cooldownValid && healthValid;

  return {
    isEligible,
    reasons,
    nextEligibleDate: nextDateStr,
    criteria: {
      ageValid,
      weightValid,
      hemoglobinValid,
      cooldownValid,
      healthValid,
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// DONATION RECORDS & 90-DAY COOLDOWN ENFORCEMENT
// ─────────────────────────────────────────────────────────────────────────────

export async function getDonations(): Promise<DonationRecord[]> {
  if (canUseFirestore()) {
    try {
      const snap = await getDocs(collection(db, "donations"));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as DonationRecord));
        await saveLocal(STORAGE_KEYS.DONATIONS, list);
        return list;
      }
    } catch (err) {
      warnFirestoreError("Firestore getDonations failed:", err);
    }
  }
  const local = await loadLocal<DonationRecord>(STORAGE_KEYS.DONATIONS);
  return local || [];
}

export async function getDonationsByDonor(donorId: string): Promise<DonationRecord[]> {
  const all = await getDonations();
  return all.filter((d) => d.donorId === donorId);
}

export async function recordDonation(
  record: Omit<DonationRecord, "id" | "donationId" | "createdAt" | "nextEligibleDate">
): Promise<{ success: boolean; donation?: DonationRecord; error?: string }> {
  // Check 90-day cooldown
  const donor = await getDonorById(record.donorId);
  if (donor?.lastDonationDate) {
    const lastDate = new Date(donor.lastDonationDate);
    const minNext = new Date(lastDate);
    minNext.setDate(minNext.getDate() + 90);
    const donationDate = new Date(record.donationDate);

    if (donationDate < minNext) {
      const remainingDays = Math.ceil(
        (minNext.getTime() - donationDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        success: false,
        error: `Cannot record donation before 90-day cooldown expires. Eligible on ${
          minNext.toISOString().split("T")[0]
        } (${remainingDays} days remaining).`,
      };
    }
  }

  const donationDateObj = new Date(record.donationDate);
  const nextEligibleObj = new Date(donationDateObj);
  nextEligibleObj.setDate(nextEligibleObj.getDate() + 90);
  const nextEligibleDate = nextEligibleObj.toISOString().split("T")[0];

  const newDonation: DonationRecord = {
    ...record,
    id: `DON-${Date.now().toString().slice(-6)}`,
    donationId: `DON-${Date.now().toString().slice(-6)}`,
    nextEligibleDate,
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await setDoc(doc(db, "donations", newDonation.id), newDonation);
    } catch (err) {
      warnFirestoreError("Firestore recordDonation failed:", err);
    }
  }

  // Update donor profile with new last donation & next eligible date
  if (donor) {
    await updateDonor(donor.id, {
      lastDonationDate: record.donationDate,
      nextEligibleDate,
      totalDonations: (donor.totalDonations || 0) + 1,
      eligibilityStatus: "DEFERRED", // deferred for 90 days
    });
  }

  // Also auto-add 1 unit to blood inventory
  await addInventoryUnit({
    unitId: `BLD-${newDonation.donationId.slice(-4)}-${record.bloodGroup.replace("+", "P").replace("-", "N")}`,
    bloodGroup: record.bloodGroup,
    componentType: "Whole Blood",
    quantityUnits: 1,
    volumeMl: record.quantityMl || 450,
    collectionDate: record.donationDate,
    expiryDate: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], // 35 days shelf life
    storageLocation: "Refrigerator Room A, Shelf 1",
    status: "available",
    donorId: record.donorId,
    donorName: record.donorName,
    notes: `Collected by ${record.staffName}`,
  });

  const existing = await getDonations();
  await saveLocal(STORAGE_KEYS.DONATIONS, [newDonation, ...existing]);

  return { success: true, donation: newDonation };
}

// ─────────────────────────────────────────────────────────────────────────────
// BLOOD INVENTORY
// ─────────────────────────────────────────────────────────────────────────────

export async function getInventory(): Promise<BloodInventoryItem[]> {
  if (canUseFirestore()) {
    try {
      const snap = await getDocs(collection(db, "bloodInventory"));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as BloodInventoryItem));
        await saveLocal(STORAGE_KEYS.INVENTORY, list);
        return list;
      }
    } catch (err) {
      warnFirestoreError("Firestore getInventory failed:", err);
    }
  }
  const local = await loadLocal<BloodInventoryItem>(STORAGE_KEYS.INVENTORY);
  return local || [];
}

export async function addInventoryUnit(
  unit: Omit<BloodInventoryItem, "id" | "createdAt">
): Promise<BloodInventoryItem> {
  const newItem: BloodInventoryItem = {
    ...unit,
    id: `INV-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await setDoc(doc(db, "bloodInventory", newItem.id), newItem);
    } catch (err) {
      warnFirestoreError("Firestore addInventoryUnit failed:", err);
    }
  }

  const existing = await getInventory();
  await saveLocal(STORAGE_KEYS.INVENTORY, [newItem, ...existing]);
  return newItem;
}

export async function updateInventoryUnit(
  id: string,
  updates: Partial<BloodInventoryItem>
): Promise<void> {
  if (canUseFirestore()) {
    try {
      await updateDoc(doc(db, "bloodInventory", id), updates);
    } catch (err) {
      warnFirestoreError("Firestore updateInventoryUnit failed:", err);
    }
  }

  const existing = await getInventory();
  const updated = existing.map((i) => (i.id === id ? { ...i, ...updates } : i));
  await saveLocal(STORAGE_KEYS.INVENTORY, updated);
}

export async function deleteInventoryUnit(id: string): Promise<void> {
  if (canUseFirestore()) {
    try {
      await deleteDoc(doc(db, "bloodInventory", id));
    } catch (err) {
      warnFirestoreError("Firestore deleteInventoryUnit failed:", err);
    }
  }

  const existing = await getInventory();
  const updated = existing.filter((i) => i.id !== id);
  await saveLocal(STORAGE_KEYS.INVENTORY, updated);
}

// ─────────────────────────────────────────────────────────────────────────────
// BLOOD REQUESTS & FULFILLMENT
// ─────────────────────────────────────────────────────────────────────────────

export async function getBloodRequests(): Promise<BloodRequest[]> {
  if (canUseFirestore()) {
    try {
      const snap = await getDocs(collection(db, "bloodRequests"));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as BloodRequest));
        await saveLocal(STORAGE_KEYS.REQUESTS, list);
        return list;
      }
    } catch (err) {
      warnFirestoreError("Firestore getBloodRequests failed:", err);
    }
  }
  const local = await loadLocal<BloodRequest>(STORAGE_KEYS.REQUESTS);
  return local || [];
}

export async function createBloodRequest(
  req: Omit<BloodRequest, "id" | "requestId" | "status" | "createdAt">
): Promise<BloodRequest> {
  const newReq: BloodRequest = {
    ...req,
    id: `REQ-${Date.now().toString().slice(-6)}`,
    requestId: `REQ-${Date.now().toString().slice(-6)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await setDoc(doc(db, "bloodRequests", newReq.id), newReq);
    } catch (err) {
      warnFirestoreError("Firestore createBloodRequest failed:", err);
    }
  }

  const existing = await getBloodRequests();
  await saveLocal(STORAGE_KEYS.REQUESTS, [newReq, ...existing]);

  // If Emergency, trigger notification broadcast
  if (newReq.urgency === "EMERGENCY") {
    await createNotification({
      title: `🚨 EMERGENCY SOS: ${newReq.requiredBloodGroup} Needed!`,
      message: `${newReq.hospitalName} urgently requires ${newReq.unitsRequired} unit(s) of ${newReq.requiredBloodGroup} blood for an emergency case.`,
      type: "EMERGENCY_SOS",
      urgent: true,
      targetRole: "ALL",
    });
  }

  return newReq;
}

export async function updateBloodRequestStatus(
  id: string,
  status: BloodRequest["status"],
  approvedBy?: string
): Promise<void> {
  const updates: Partial<BloodRequest> = { status };
  if (approvedBy) updates.approvedBy = approvedBy;

  if (canUseFirestore()) {
    try {
      await updateDoc(doc(db, "bloodRequests", id), updates);
    } catch (err) {
      warnFirestoreError("Firestore updateBloodRequestStatus failed:", err);
    }
  }

  const existing = await getBloodRequests();
  const updated = existing.map((r) => (r.id === id ? { ...r, ...updates } : r));
  await saveLocal(STORAGE_KEYS.REQUESTS, updated);
}

// Fulfill Request: Deducts available inventory & creates allocations
export async function fulfillBloodRequest(
  requestId: string,
  staffId: string
): Promise<{ success: boolean; allocatedUnits?: string[]; error?: string }> {
  const requests = await getBloodRequests();
  const req = requests.find((r) => r.id === requestId);
  if (!req) return { success: false, error: "Request not found" };

  const inventory = await getInventory();
  // Find available matching units (exact or compatible blood group)
  const compatibleGroups = CAN_RECEIVE_FROM[req.requiredBloodGroup] || [req.requiredBloodGroup];

  const candidateUnits = inventory.filter(
    (item) => item.status === "available" && compatibleGroups.includes(item.bloodGroup)
  );

  if (candidateUnits.length < req.unitsRequired) {
    return {
      success: false,
      error: `Insufficient inventory. Required: ${req.unitsRequired} units of compatible blood (${compatibleGroups.join(
        ", "
      )}), but only ${candidateUnits.length} available.`,
    };
  }

  const unitsToAllocate = candidateUnits.slice(0, req.unitsRequired);
  const allocatedUnitIds = unitsToAllocate.map((u) => u.id);

  // Update units in inventory to "issued"
  for (const unit of unitsToAllocate) {
    await updateInventoryUnit(unit.id, {
      status: "issued",
      notes: `Issued to fulfill Request ${req.requestId} (${req.hospitalName})`,
    });
  }

  // Update request status to fulfilled
  const updates: Partial<BloodRequest> = {
    status: "fulfilled",
    fulfilledAt: new Date().toISOString(),
    approvedBy: staffId,
    allocatedUnitIds,
  };

  if (canUseFirestore()) {
    try {
      await updateDoc(doc(db, "bloodRequests", requestId), updates);
    } catch (err) {
      warnFirestoreError("Firestore fulfill request failed:", err);
    }
  }

  const updatedReqs = requests.map((r) => (r.id === requestId ? { ...r, ...updates } : r));
  await saveLocal(STORAGE_KEYS.REQUESTS, updatedReqs);

  // Send Notification
  await createNotification({
    title: `✅ Blood Request Fulfilled: ${req.requestId}`,
    message: `${req.unitsRequired} unit(s) of ${req.requiredBloodGroup} blood dispatched to ${req.hospitalName}.`,
    type: "REQUEST_UPDATE",
    targetRole: "hospital",
  });

  return { success: true, allocatedUnits: allocatedUnitIds };
}

// ─────────────────────────────────────────────────────────────────────────────
// APPOINTMENTS
// ─────────────────────────────────────────────────────────────────────────────

export async function getAppointments(): Promise<Appointment[]> {
  if (canUseFirestore()) {
    try {
      const snap = await getDocs(collection(db, "appointments"));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Appointment));
        await saveLocal(STORAGE_KEYS.APPOINTMENTS, list);
        return list;
      }
    } catch (err) {
      warnFirestoreError("Firestore getAppointments failed:", err);
    }
  }
  const local = await loadLocal<Appointment>(STORAGE_KEYS.APPOINTMENTS);
  return local || [];
}

export function subscribeToAppointments(
  onUpdate: (appointments: Appointment[]) => void
): () => void {
  if (!canUseFirestore()) {
    getAppointments().then(onUpdate);
    return () => {};
  }

  try {
    const unsubscribe = onSnapshot(
      collection(db, "appointments"),
      async (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map(
            (d) => ({ id: d.id, ...d.data() } as Appointment)
          );
          list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
          await saveLocal(STORAGE_KEYS.APPOINTMENTS, list);
          onUpdate(list);
        } else {
          const local = await loadLocal<Appointment>(STORAGE_KEYS.APPOINTMENTS);
          onUpdate(local || []);
        }
      },
      async () => {
        const local = await loadLocal<Appointment>(STORAGE_KEYS.APPOINTMENTS);
        onUpdate(local || []);
      }
    );
    return unsubscribe;
  } catch {
    getAppointments().then(onUpdate);
    return () => {};
  }
}

export async function bookAppointment(
  data: Omit<Appointment, "id" | "status" | "createdAt">
): Promise<Appointment> {
  const newAppt: Appointment = {
    ...data,
    id: `APT-${Date.now().toString().slice(-6)}`,
    status: "SCHEDULED",
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await setDoc(doc(db, "appointments", newAppt.id), newAppt);
    } catch (err) {
      warnFirestoreError("Firestore bookAppointment failed:", err);
    }
  }

  const existing = await getAppointments();
  await saveLocal(STORAGE_KEYS.APPOINTMENTS, [newAppt, ...existing]);

  await createNotification({
    title: "🗓️ Donation Appointment Confirmed",
    message: `Your appointment is scheduled on ${newAppt.appointmentDate} at ${newAppt.centerName} (${newAppt.timeSlot}).`,
    type: "APPOINTMENT",
    targetUserId: newAppt.donorId,
  });

  return newAppt;
}

export async function updateAppointmentStatus(
  id: string,
  status: Appointment["status"]
): Promise<void> {
  if (canUseFirestore()) {
    try {
      await updateDoc(doc(db, "appointments", id), { status });
    } catch (err) {
      warnFirestoreError("Firestore updateAppointmentStatus failed:", err);
    }
  }

  const existing = await getAppointments();
  const updated = existing.map((a) => (a.id === id ? { ...a, status } : a));
  await saveLocal(STORAGE_KEYS.APPOINTMENTS, updated);
}

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────────────────

export async function getNotifications(): Promise<NotificationItem[]> {
  if (canUseFirestore()) {
    try {
      const snap = await getDocs(collection(db, "notifications"));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem));
        await saveLocal(STORAGE_KEYS.NOTIFICATIONS, list);
        return list;
      }
    } catch (err) {
      warnFirestoreError("Firestore getNotifications failed:", err);
    }
  }
  const local = await loadLocal<NotificationItem>(STORAGE_KEYS.NOTIFICATIONS);
  return local || [];
}

export async function createNotification(
  notif: Omit<NotificationItem, "id" | "createdAt" | "read">
): Promise<NotificationItem> {
  const item: NotificationItem = {
    ...notif,
    id: `NOT-${Date.now().toString().slice(-6)}`,
    read: false,
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await addDoc(collection(db, "notifications"), item);
    } catch (err) {
      warnFirestoreError("Firestore createNotification failed:", err);
    }
  }

  const existing = await getNotifications();
  await saveLocal(STORAGE_KEYS.NOTIFICATIONS, [item, ...existing]);
  return item;
}

export async function markNotificationRead(id: string): Promise<void> {
  if (canUseFirestore()) {
    try {
      await updateDoc(doc(db, "notifications", id), { read: true });
    } catch (err) {
      warnFirestoreError("Firestore markNotificationRead failed:", err);
    }
  }

  const existing = await getNotifications();
  const updated = existing.map((n) => (n.id === id ? { ...n, read: true } : n));
  await saveLocal(STORAGE_KEYS.NOTIFICATIONS, updated);
}

// ─────────────────────────────────────────────────────────────────────────────
// SEED / DEMO DATA INITIALIZER
// ─────────────────────────────────────────────────────────────────────────────

export async function seedDemoData(force = false): Promise<void> {
  const existingDonors = await getDonors();
  if (existingDonors.length > 0 && !force) {
    return; // Already seeded
  }

  const mockDonors: DonorProfile[] = [
    {
      id: "DNR-1001",
      fullName: "Rahul Sharma",
      email: "rahul.sharma@example.com",
      phone: "+91 98765 43210",
      dob: "1994-05-14",
      age: 32,
      gender: "Male",
      address: "42 MG Road, Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560038",
      emergencyContactName: "Priya Sharma",
      emergencyContactPhone: "+91 98765 43219",
      predictedBloodGroup: "O+",
      predictedConfidence: "98.4%",
      confirmedBloodGroup: "O+",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "ELIGIBLE",
      totalDonations: 4,
      lastDonationDate: "2026-07-10",
      nextEligibleDate: "2026-10-08",
      createdAt: "2026-01-15T10:00:00Z",
    },
    {
      id: "DNR-1002",
      fullName: "Ananya Patel",
      email: "ananya.patel@example.com",
      phone: "+91 98111 22334",
      dob: "1998-11-20",
      age: 28,
      gender: "Female",
      address: "12 Lakeview Crescent",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560076",
      emergencyContactName: "Kavita Patel",
      emergencyContactPhone: "+91 98111 22335",
      predictedBloodGroup: "A+",
      predictedConfidence: "96.2%",
      confirmedBloodGroup: "A+",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "ELIGIBLE",
      totalDonations: 2,
      lastDonationDate: "2026-06-01",
      nextEligibleDate: "2026-08-30",
      createdAt: "2026-02-10T11:00:00Z",
    },
    {
      id: "DNR-1003",
      fullName: "Vikram Sengupta",
      email: "vikram.s@example.com",
      phone: "+91 97400 99887",
      dob: "1989-02-18",
      age: 37,
      gender: "Male",
      address: "88 Outer Ring Road, Marathahalli",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560037",
      emergencyContactName: "Rina Sengupta",
      emergencyContactPhone: "+91 97400 99888",
      predictedBloodGroup: "O-",
      predictedConfidence: "99.1%",
      confirmedBloodGroup: "O-",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "ELIGIBLE",
      totalDonations: 7,
      lastDonationDate: "2026-05-15",
      nextEligibleDate: "2026-08-13",
      createdAt: "2025-11-04T09:30:00Z",
    },
    {
      id: "DNR-1004",
      fullName: "Meera Nair",
      email: "meera.nair@example.com",
      phone: "+91 96321 45678",
      dob: "2001-08-05",
      age: 25,
      gender: "Female",
      address: "15 Residency Road",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560025",
      emergencyContactName: "Sujatha Nair",
      emergencyContactPhone: "+91 96321 45679",
      predictedBloodGroup: "B+",
      predictedConfidence: "94.8%",
      confirmedBloodGroup: "B+",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "DEFERRED",
      lastDonationDate: "2026-10-25",
      nextEligibleDate: "2027-01-23",
      totalDonations: 1,
      createdAt: "2026-04-12T14:15:00Z",
    },
    {
      id: "DNR-1005",
      fullName: "Arjun Reddy",
      email: "arjun.reddy@example.com",
      phone: "+91 99001 12233",
      dob: "1992-04-12",
      age: 34,
      gender: "Male",
      address: "7th Phase, JP Nagar",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560078",
      emergencyContactName: "Sunil Reddy",
      emergencyContactPhone: "+91 99001 12234",
      predictedBloodGroup: "AB+",
      predictedConfidence: "97.5%",
      confirmedBloodGroup: "AB+",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "ELIGIBLE",
      totalDonations: 3,
      lastDonationDate: "2026-06-20",
      nextEligibleDate: "2026-09-18",
      createdAt: "2026-03-01T16:00:00Z",
    },
    {
      id: "DNR-1006",
      fullName: "Sneha Kulkarni",
      email: "sneha.k@example.com",
      phone: "+91 98866 54321",
      dob: "1997-12-03",
      age: 29,
      gender: "Female",
      address: "BTM 2nd Stage",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560076",
      emergencyContactName: "Anil Kulkarni",
      emergencyContactPhone: "+91 98866 54322",
      predictedBloodGroup: "B-",
      predictedConfidence: "93.0%",
      confirmedBloodGroup: "B-",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "ELIGIBLE",
      totalDonations: 2,
      lastDonationDate: "2026-07-02",
      nextEligibleDate: "2026-09-30",
      createdAt: "2026-05-18T10:20:00Z",
    },
    {
      id: "DNR-1007",
      fullName: "Deepak Verma",
      email: "deepak.v@example.com",
      phone: "+91 91234 56789",
      dob: "1995-09-22",
      age: 31,
      gender: "Male",
      address: "HSR Layout Sector 4",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560102",
      emergencyContactName: "Gita Verma",
      emergencyContactPhone: "+91 91234 56780",
      predictedBloodGroup: "A-",
      predictedConfidence: "95.6%",
      confirmedBloodGroup: "A-",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "ELIGIBLE",
      totalDonations: 5,
      lastDonationDate: "2026-06-15",
      nextEligibleDate: "2026-09-13",
      createdAt: "2026-01-20T12:00:00Z",
    },
    {
      id: "DNR-1008",
      fullName: "Zara Khan",
      email: "zara.k@example.com",
      phone: "+91 97788 11223",
      dob: "2000-03-14",
      age: 26,
      gender: "Female",
      address: "Koramangala 5th Block",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560095",
      emergencyContactName: "Farhan Khan",
      emergencyContactPhone: "+91 97788 11224",
      predictedBloodGroup: "AB-",
      predictedConfidence: "91.5%",
      confirmedBloodGroup: "AB-",
      isLabVerified: true,
      medicalConsent: true,
      eligibilityStatus: "ELIGIBLE",
      totalDonations: 1,
      lastDonationDate: "2026-05-10",
      nextEligibleDate: "2026-08-08",
      createdAt: "2026-06-05T09:00:00Z",
    },
  ];

  const mockInventory: BloodInventoryItem[] = [
    {
      id: "INV-201",
      unitId: "BLD-2026-O01",
      bloodGroup: "O-",
      componentType: "Whole Blood",
      quantityUnits: 1,
      volumeMl: 450,
      collectionDate: "2026-11-01",
      expiryDate: "2026-12-06",
      storageLocation: "Chamber A, Shelf 1",
      status: "available",
      donorName: "Vikram Sengupta",
      createdAt: "2026-11-01T10:00:00Z",
    },
    {
      id: "INV-202",
      unitId: "BLD-2026-O02",
      bloodGroup: "O+",
      componentType: "Packed Red Cells",
      quantityUnits: 1,
      volumeMl: 350,
      collectionDate: "2026-11-10",
      expiryDate: "2026-12-15",
      storageLocation: "Chamber A, Shelf 2",
      status: "available",
      donorName: "Rahul Sharma",
      createdAt: "2026-11-10T10:00:00Z",
    },
    {
      id: "INV-203",
      unitId: "BLD-2026-A01",
      bloodGroup: "A+",
      componentType: "Whole Blood",
      quantityUnits: 1,
      volumeMl: 450,
      collectionDate: "2026-11-14",
      expiryDate: "2026-12-19",
      storageLocation: "Chamber B, Shelf 1",
      status: "available",
      donorName: "Ananya Patel",
      createdAt: "2026-11-14T10:00:00Z",
    },
    {
      id: "INV-204",
      unitId: "BLD-2026-B01",
      bloodGroup: "B+",
      componentType: "Packed Red Cells",
      quantityUnits: 1,
      volumeMl: 350,
      collectionDate: "2026-11-05",
      expiryDate: "2026-12-10",
      storageLocation: "Chamber B, Shelf 2",
      status: "available",
      donorName: "Meera Nair",
      createdAt: "2026-11-05T10:00:00Z",
    },
    {
      id: "INV-205",
      unitId: "BLD-2026-AB1",
      bloodGroup: "AB+",
      componentType: "Fresh Frozen Plasma",
      quantityUnits: 1,
      volumeMl: 250,
      collectionDate: "2026-08-20",
      expiryDate: "2027-08-20",
      storageLocation: "Deep Freezer -40C",
      status: "available",
      donorName: "Arjun Reddy",
      createdAt: "2026-08-20T10:00:00Z",
    },
    {
      id: "INV-206",
      unitId: "BLD-2026-PL1",
      bloodGroup: "O+",
      componentType: "Platelets",
      quantityUnits: 1,
      volumeMl: 200,
      collectionDate: "2026-11-20",
      expiryDate: "2026-11-25", // expiring soon!
      storageLocation: "Agitator Incubator",
      status: "available",
      notes: "Expiring within 3 days",
      createdAt: "2026-11-20T10:00:00Z",
    },
    {
      id: "INV-207",
      unitId: "BLD-2026-A02",
      bloodGroup: "A-",
      componentType: "Whole Blood",
      quantityUnits: 1,
      volumeMl: 450,
      collectionDate: "2026-11-16",
      expiryDate: "2026-12-21",
      storageLocation: "Chamber C, Shelf 1",
      status: "available",
      donorName: "Deepak Verma",
      createdAt: "2026-11-16T10:00:00Z",
    },
    {
      id: "INV-208",
      unitId: "BLD-2026-B02",
      bloodGroup: "B-",
      componentType: "Whole Blood",
      quantityUnits: 1,
      volumeMl: 450,
      collectionDate: "2026-11-17",
      expiryDate: "2026-12-22",
      storageLocation: "Chamber C, Shelf 2",
      status: "available",
      donorName: "Sneha Kulkarni",
      createdAt: "2026-11-17T10:00:00Z",
    },
  ];

  const mockRequests: BloodRequest[] = [
    {
      id: "REQ-301",
      requestId: "REQ-901",
      hospitalId: "HOSP-1",
      hospitalName: "Apollo Multispecialty Hospital",
      patientReference: "ICU-BED-14",
      requiredBloodGroup: "O-",
      unitsRequired: 2,
      urgency: "EMERGENCY",
      contactPhone: "+91 99887 76655",
      status: "pending",
      notes: "Emergency Trauma / Massive Transfusion Protocol active",
      createdAt: new Date().toISOString(),
    },
    {
      id: "REQ-302",
      requestId: "REQ-902",
      hospitalId: "HOSP-2",
      hospitalName: "Manipal Hospital",
      patientReference: "OT-CARD-02",
      requiredBloodGroup: "A+",
      unitsRequired: 1,
      urgency: "URGENT",
      contactPhone: "+91 98450 12345",
      status: "approved",
      notes: "Scheduled bypass surgery standby",
      createdAt: "2026-11-21T09:00:00Z",
    },
    {
      id: "REQ-303",
      requestId: "REQ-903",
      hospitalId: "HOSP-1",
      hospitalName: "Apollo Multispecialty Hospital",
      patientReference: "ONC-WARD-8",
      requiredBloodGroup: "B+",
      unitsRequired: 2,
      urgency: "NORMAL",
      contactPhone: "+91 99887 76655",
      status: "fulfilled",
      allocatedUnitIds: ["INV-204"],
      fulfilledAt: "2026-11-20T16:00:00Z",
      notes: "Chemotherapy support",
      createdAt: "2026-11-19T14:00:00Z",
    },
  ];

  const mockDonations: DonationRecord[] = [
    {
      id: "DON-501",
      donationId: "DON-1044",
      donorId: "DNR-1001",
      donorName: "Rahul Sharma",
      bloodGroup: "O+",
      quantityMl: 450,
      donationDate: "2026-07-10",
      staffName: "Nurse Kavya S.",
      status: "Completed",
      nextEligibleDate: "2026-10-08",
      createdAt: "2026-07-10T11:00:00Z",
    },
    {
      id: "DON-502",
      donationId: "DON-1045",
      donorId: "DNR-1003",
      donorName: "Vikram Sengupta",
      bloodGroup: "O-",
      quantityMl: 450,
      donationDate: "2026-05-15",
      staffName: "Dr. Anand Rao",
      status: "Completed",
      nextEligibleDate: "2026-08-13",
      createdAt: "2026-05-15T10:30:00Z",
    },
    {
      id: "DON-503",
      donationId: "DON-1046",
      donorId: "DNR-1005",
      donorName: "Arjun Reddy",
      bloodGroup: "AB+",
      quantityMl: 450,
      donationDate: "2026-06-20",
      staffName: "Nurse Kavya S.",
      status: "Completed",
      nextEligibleDate: "2026-09-18",
      createdAt: "2026-06-20T14:00:00Z",
    },
  ];

  const mockAppointments: Appointment[] = [
    {
      id: "APT-601",
      donorId: "DNR-1001",
      donorName: "Rahul Sharma",
      bloodGroup: "O+",
      appointmentDate: "2026-11-25",
      timeSlot: "10:00 AM - 11:00 AM",
      centerName: "City Blood Bank, Indiranagar",
      status: "SCHEDULED",
      notes: "Regular whole blood donation",
      createdAt: "2026-11-20T10:00:00Z",
    },
    {
      id: "APT-602",
      donorId: "DNR-1002",
      donorName: "Ananya Patel",
      bloodGroup: "A+",
      appointmentDate: "2026-11-28",
      timeSlot: "02:00 PM - 03:00 PM",
      centerName: "Red Cross Center, MG Road",
      status: "SCHEDULED",
      notes: "First time repeat donor",
      createdAt: "2026-11-21T12:00:00Z",
    },
  ];

  const mockNotifications: NotificationItem[] = [
    {
      id: "NOT-701",
      title: "🚨 EMERGENCY SOS: O- Needed!",
      message:
        "Apollo Multispecialty Hospital urgently requires 2 units of O- blood for emergency trauma case.",
      type: "EMERGENCY_SOS",
      urgent: true,
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "NOT-702",
      title: "⚠️ Low Stock Alert: AB- Blood",
      message: "AB- blood units are at 0 in cold storage. Consider scheduling targeted donor calls.",
      type: "GENERAL",
      read: false,
      createdAt: "2026-11-21T18:00:00Z",
    },
    {
      id: "NOT-703",
      title: "🗓️ Upcoming Donation Drive",
      message: "Community Blood Donation Camp scheduled this Saturday at Central Mall.",
      type: "GENERAL",
      read: true,
      createdAt: "2026-11-18T10:00:00Z",
    },
  ];

  await saveLocal(STORAGE_KEYS.DONORS, mockDonors);
  await saveLocal(STORAGE_KEYS.INVENTORY, mockInventory);
  await saveLocal(STORAGE_KEYS.REQUESTS, mockRequests);
  await saveLocal(STORAGE_KEYS.DONATIONS, mockDonations);
  await saveLocal(STORAGE_KEYS.APPOINTMENTS, mockAppointments);
  await saveLocal(STORAGE_KEYS.NOTIFICATIONS, mockNotifications);
}

// ─────────────────────────────────────────────────────────────────────────────
// FEATURE HELPERS: QR PASS, SOS COMPATIBLE MATCHING & 7-DAY FORECASTING
// ─────────────────────────────────────────────────────────────────────────────

export function buildDonorQrPayload(donor: Pick<DonorProfile, "id" | "confirmedBloodGroup" | "predictedBloodGroup" | "isLabVerified">): string {
  const group = donor.confirmedBloodGroup || donor.predictedBloodGroup || "PENDING";
  const status = donor.isLabVerified && donor.confirmedBloodGroup ? "VERIFIED" : "UNVERIFIED";
  return `BIOPRINT-DONOR:${donor.id}:${group}:${status}`;
}

export function parseDonorQrPayload(rawInput: string): string {
  const trimmed = (rawInput || "").trim();
  if (trimmed.toUpperCase().startsWith("BIOPRINT-DONOR:")) {
    const parts = trimmed.split(":");
    return (parts[1] || "").trim().toUpperCase();
  }
  return trimmed.toUpperCase();
}

export function findCompatibleSosDonors(
  requiredGroup: BloodGroup,
  donors: DonorProfile[],
  preferredCity?: string
): DonorProfile[] {
  const compatibleGroups = CAN_RECEIVE_FROM[requiredGroup] || [requiredGroup];
  const cityLower = (preferredCity || "").toLowerCase().trim();

  return donors
    .filter((d) => {
      if (d.eligibilityStatus !== "ELIGIBLE") return false;
      const effectiveGroup = d.confirmedBloodGroup || d.predictedBloodGroup;
      return Boolean(effectiveGroup && compatibleGroups.includes(effectiveGroup));
    })
    .sort((a, b) => {
      // 1. Lab-verified donors first
      const aVerified = a.confirmedBloodGroup ? 1 : 0;
      const bVerified = b.confirmedBloodGroup ? 1 : 0;
      if (aVerified !== bVerified) return bVerified - aVerified;

      // 2. City match next
      if (cityLower) {
        const aCity = a.city?.toLowerCase().includes(cityLower) ? 1 : 0;
        const bCity = b.city?.toLowerCase().includes(cityLower) ? 1 : 0;
        if (aCity !== bCity) return bCity - aCity;
      }

      // 3. Exact blood group match before universal donor fallback
      const aExact = (a.confirmedBloodGroup || a.predictedBloodGroup) === requiredGroup ? 1 : 0;
      const bExact = (b.confirmedBloodGroup || b.predictedBloodGroup) === requiredGroup ? 1 : 0;
      return bExact - aExact;
    });
}

export interface BloodShortageForecastItem {
  bloodGroup: BloodGroup;
  availableUnits: number;
  expiringIn7Days: number;
  pendingDemand: number;
  projectedNet7Days: number;
  riskLevel: "CRITICAL" | "WARNING" | "STABLE";
  reason: string;
}

export function forecastBloodShortages(
  inventory: BloodInventoryItem[],
  requests: BloodRequest[],
  referenceDate: Date = new Date()
): BloodShortageForecastItem[] {
  const groups: BloodGroup[] = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
  const refMs = referenceDate.getTime();
  const sevenDaysMs = refMs + 7 * 24 * 60 * 60 * 1000;

  return groups.map((bloodGroup) => {
    const available = inventory.filter(
      (i) => i.bloodGroup === bloodGroup && i.status === "available"
    );
    const availableUnits = available.length;

    const expiringIn7Days = available.filter((i) => {
      const expMs = new Date(i.expiryDate).getTime();
      return !Number.isNaN(expMs) && expMs <= sevenDaysMs;
    }).length;

    const pendingDemand = requests
      .filter(
        (r) =>
          r.requiredBloodGroup === bloodGroup &&
          (r.status === "pending" || r.status === "approved")
      )
      .reduce((sum, r) => sum + (Number(r.unitsRequired) || 0), 0);

    const projectedNet7Days = Math.max(0, availableUnits - expiringIn7Days - pendingDemand);

    let riskLevel: BloodShortageForecastItem["riskLevel"] = "STABLE";
    let reason = "Supply healthy for next 7 days";

    if (availableUnits === 0 || projectedNet7Days === 0) {
      riskLevel = "CRITICAL";
      if (availableUnits === 0) {
        reason = pendingDemand > 0 ? `0 units in stock · ${pendingDemand} requested` : "0 units available in cold storage";
      } else {
        reason = `Projected 0 units (${expiringIn7Days} expiring, ${pendingDemand} requested)`;
      }
    } else if (projectedNet7Days <= 2 || expiringIn7Days > 0) {
      riskLevel = "WARNING";
      reason =
        expiringIn7Days > 0
          ? `${expiringIn7Days} unit(s) expiring within 7 days`
          : `Low 7-day buffer (${projectedNet7Days} net unit(s))`;
    }

    return {
      bloodGroup,
      availableUnits,
      expiringIn7Days,
      pendingDemand,
      projectedNet7Days,
      riskLevel,
      riskLevelOrder: riskLevel === "CRITICAL" ? 0 : riskLevel === "WARNING" ? 1 : 2,
      reason,
    } as BloodShortageForecastItem & { riskLevelOrder: number };
  });
}

export interface DonorImpactSummary {
  donationsCount: number;
  litersDonated: number;
  livesImpacted: number;
  badges: string[];
}

export function computeDonorImpact(
  donor: Pick<DonorProfile, "totalDonations" | "confirmedBloodGroup" | "predictedBloodGroup">
): DonorImpactSummary {
  const donationsCount = Math.max(0, Number(donor.totalDonations) || 0);
  const litersDonated = Number((donationsCount * 0.45).toFixed(2));
  const livesImpacted = donationsCount * 3;
  const badges: string[] = [];

  if (donationsCount >= 1) badges.push("🩸 First Drop");
  if (donationsCount >= 3) badges.push("❤️ Lifesaver");
  if (donationsCount >= 5) badges.push("🏆 5 Donations Club");

  const effectiveGroup = donor.confirmedBloodGroup || donor.predictedBloodGroup;
  if (effectiveGroup && ["O-", "AB-", "B-", "A-"].includes(effectiveGroup)) {
    badges.push("🌟 Rare Type Hero");
  }

  return {
    donationsCount,
    litersDonated,
    livesImpacted,
    badges,
  };
}

export interface TraceabilityStage {
  stage: string;
  detail: string;
  timestamp: string;
  completed: boolean;
}

export function buildUnitTraceabilityTimeline(
  unit: BloodInventoryItem,
  requests: BloodRequest[]
): TraceabilityStage[] {
  const matchedReq = requests.find(
    (r) =>
      r.allocatedUnitIds?.includes(unit.id) ||
      (unit.notes && r.requestId && unit.notes.includes(r.requestId))
  );

  return [
    {
      stage: "1. Donor Donation",
      detail: unit.donorName ? `Collected from ${unit.donorName}` : "Central Blood Drive Collection",
      timestamp: unit.collectionDate,
      completed: true,
    },
    {
      stage: "2. Lab Verification",
      detail: `Serological ABO/Rh Verified: ${unit.bloodGroup} (${unit.componentType}, ${unit.volumeMl || 450} ml)`,
      timestamp: unit.collectionDate,
      completed: true,
    },
    {
      stage: "3. Cold Storage Fridge",
      detail: `Stored at ${unit.storageLocation} · Expires ${unit.expiryDate}`,
      timestamp: unit.createdAt ? unit.createdAt.split("T")[0] : unit.collectionDate,
      completed: true,
    },
    {
      stage: "4. Hospital Request Allocation",
      detail: matchedReq
        ? `Allocated to ${matchedReq.hospitalName} (${matchedReq.requestId})`
        : unit.status === "reserved"
        ? "Reserved for pending hospital cross-match"
        : "Awaiting hospital requisition match",
      timestamp: matchedReq?.fulfilledAt ? matchedReq.fulfilledAt.split("T")[0] : "Pending",
      completed: Boolean(matchedReq) || unit.status === "issued" || unit.status === "reserved",
    },
    {
      stage: "5. Final Release / Issued",
      detail:
        unit.status === "issued"
          ? unit.notes || "Dispatched for patient transfusion"
          : `Current Unit Status: ${unit.status.toUpperCase()}`,
      timestamp: unit.status === "issued" ? matchedReq?.fulfilledAt?.split("T")[0] || "Completed" : "In Storage",
      completed: unit.status === "issued",
    },
  ];
}

export async function getExchangeListings(): Promise<StockExchangeListing[]> {
  if (canUseFirestore()) {
    try {
      const snap = await getDocs(collection(db, "stockExchange"));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as StockExchangeListing));
        await saveLocal(STORAGE_KEYS.STOCK_EXCHANGE, list);
        return list;
      }
    } catch (err) {
      warnFirestoreError("Firestore getExchangeListings failed:", err);
    }
  }

  const local = await loadLocal<StockExchangeListing>(STORAGE_KEYS.STOCK_EXCHANGE);
  if (local && local.length > 0) return local;

  // Initial seeded surplus exchange units nearing expiry
  const seeded: StockExchangeListing[] = [
    {
      id: "EXC-201",
      unitId: "BLD-991-AP",
      bloodGroup: "A+",
      componentType: "Packed Red Cells",
      expiryDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      sourceHospital: "St. Martha's Blood Bank",
      sourceCity: "Bengaluru",
      contactPhone: "+91 80 2227 5081",
      status: "OPEN",
      createdAt: new Date().toISOString(),
    },
    {
      id: "EXC-202",
      unitId: "BLD-882-OP",
      bloodGroup: "O+",
      componentType: "Platelets",
      expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      sourceHospital: "Manipal Hospital Blood Center",
      sourceCity: "Bengaluru",
      contactPhone: "+91 80 2502 4444",
      status: "OPEN",
      createdAt: new Date().toISOString(),
    },
  ];
  await saveLocal(STORAGE_KEYS.STOCK_EXCHANGE, seeded);
  return seeded;
}

export async function createExchangeListing(
  data: Omit<StockExchangeListing, "id" | "status" | "createdAt">
): Promise<StockExchangeListing> {
  const newItem: StockExchangeListing = {
    ...data,
    id: `EXC-${Date.now().toString().slice(-5)}`,
    status: "OPEN",
    createdAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await setDoc(doc(db, "stockExchange", newItem.id), newItem);
    } catch (err) {
      warnFirestoreError("Firestore createExchangeListing failed:", err);
    }
  }

  const existing = await getExchangeListings();
  await saveLocal(STORAGE_KEYS.STOCK_EXCHANGE, [newItem, ...existing]);
  return newItem;
}

export async function claimExchangeListing(
  id: string,
  claimingHospital: string
): Promise<void> {
  const updates: Partial<StockExchangeListing> = {
    status: "CLAIMED",
    claimedByHospital: claimingHospital,
    claimedAt: new Date().toISOString(),
  };

  if (canUseFirestore()) {
    try {
      await updateDoc(doc(db, "stockExchange", id), updates);
    } catch (err) {
      warnFirestoreError("Firestore claimExchangeListing failed:", err);
    }
  }

  const existing = await getExchangeListings();
  const updated = existing.map((item) => (item.id === id ? { ...item, ...updates } : item));
  await saveLocal(STORAGE_KEYS.STOCK_EXCHANGE, updated);

  await createNotification({
    title: "🔄 Cross-Hospital Stock Claimed",
    message: `${claimingHospital} claimed surplus transfer unit ${id}. Coordinate cold-chain courier dispatch.`,
    type: "REQUEST_UPDATE",
    targetRole: "ALL",
  });
}
