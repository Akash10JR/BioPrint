export type UserRole = "admin" | "staff" | "donor" | "hospital";

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

export type ComponentType =
  | "Whole Blood"
  | "Packed Red Cells"
  | "Platelets"
  | "Fresh Frozen Plasma";

export type InventoryStatus =
  | "available"
  | "reserved"
  | "issued"
  | "expired"
  | "discarded";

export type RequestUrgency = "NORMAL" | "URGENT" | "EMERGENCY";

export type RequestStatus = "pending" | "approved" | "rejected" | "fulfilled";

export type EligibilityStatus = "ELIGIBLE" | "DEFERRED" | "INELIGIBLE";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  phone?: string;
  organizationName?: string;
  createdAt?: any;
}

export interface DonorProfile {
  id: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  dob: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  address: string;
  city: string;
  state: string;
  pincode: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  // Biometric & Blood Group
  predictedBloodGroup?: BloodGroup;
  predictedConfidence?: string;
  confirmedBloodGroup?: BloodGroup;
  isLabVerified: boolean;
  fingerprintPhotoUrl?: string;
  medicalConsent: boolean;
  medicalConditions?: string[];
  // Status & Tracking
  eligibilityStatus: EligibilityStatus;
  lastDonationDate?: string;
  nextEligibleDate?: string;
  totalDonations: number;
  createdAt: string;
}

export interface BloodInventoryItem {
  id: string;
  unitId: string;
  bloodGroup: BloodGroup;
  componentType: ComponentType;
  quantityUnits: number; // 1 unit typically
  volumeMl?: number;
  collectionDate: string;
  expiryDate: string;
  storageLocation: string;
  status: InventoryStatus;
  donorId?: string;
  donorName?: string;
  notes?: string;
  createdAt: string;
}

export interface BloodRequest {
  id: string;
  requestId: string;
  hospitalId: string;
  hospitalName: string;
  patientReference: string;
  requiredBloodGroup: BloodGroup;
  unitsRequired: number;
  urgency: RequestUrgency;
  contactPhone: string;
  status: RequestStatus;
  notes?: string;
  allocatedUnitIds?: string[];
  createdAt: string;
  fulfilledAt?: string;
  approvedBy?: string;
}

export interface RequestAllocation {
  id: string;
  requestId: string;
  inventoryUnitId: string;
  bloodGroup: BloodGroup;
  allocatedByStaffId: string;
  allocatedAt: string;
}

export interface DonationRecord {
  id: string;
  donationId: string;
  donorId: string;
  donorName: string;
  bloodGroup: BloodGroup;
  quantityMl: number;
  donationDate: string;
  staffName: string;
  staffId?: string;
  status: "Completed" | "Deferred" | "Testing";
  notes?: string;
  nextEligibleDate: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  donorId: string;
  donorName: string;
  bloodGroup?: BloodGroup;
  appointmentDate: string;
  timeSlot: string;
  centerName: string;
  hospitalAddress?: string;
  distanceKm?: number;
  latitude?: number;
  longitude?: number;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  notes?: string;
  createdAt: string;
}

export interface NearbyHospital {
  id: string;
  name: string;
  type: "Hospital" | "Blood Bank";
  address: string;
  phone?: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
}

export interface EligibilityCheckResult {
  isEligible: boolean;
  reasons: string[];
  nextEligibleDate?: string;
  criteria: {
    ageValid: boolean;
    weightValid: boolean;
    hemoglobinValid: boolean;
    cooldownValid: boolean;
    healthValid: boolean;
  };
}

export interface PredictionRecord {
  id: string;
  donorId?: string;
  userId?: string;
  predictedBloodGroup: BloodGroup;
  confidence: string;
  modelVersion: string;
  imageUrl?: string;
  verificationStatus: "Unverified — Lab confirmation required" | "Lab Verified";
  confirmedBloodGroup?: BloodGroup;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  targetRole?: UserRole | "ALL";
  targetUserId?: string;
  title: string;
  message: string;
  type: "EMERGENCY_SOS" | "REQUEST_UPDATE" | "ELIGIBILITY" | "APPOINTMENT" | "GENERAL";
  read: boolean;
  urgent?: boolean;
  createdAt: string;
}

export interface StockExchangeListing {
  id: string;
  unitId: string;
  bloodGroup: BloodGroup;
  componentType: ComponentType;
  expiryDate: string;
  sourceHospital: string;
  sourceCity: string;
  contactPhone: string;
  status: "OPEN" | "CLAIMED";
  claimedByHospital?: string;
  claimedAt?: string;
  createdAt: string;
}
