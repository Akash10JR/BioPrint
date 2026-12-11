import test from "node:test";
import assert from "node:assert/strict";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  BLOOD_COMPATIBILITY,
  CAN_RECEIVE_FROM,
  addInventoryUnit,
  buildDonorQrPayload,
  buildUnitTraceabilityTimeline,
  checkEligibility,
  claimExchangeListing,
  computeDonorImpact,
  createBloodRequest,
  createExchangeListing,
  findCompatibleSosDonors,
  forecastBloodShortages,
  fulfillBloodRequest,
  getBloodRequests,
  getDonorById,
  getExchangeListings,
  getInventory,
  parseDonorQrPayload,
  recordDonation,
  registerDonor,
} from "../src/services/donorService";
import { computeMultiFingerConsensus } from "../src/services/aiService";

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split("T")[0];
}

test.beforeEach(async () => {
  await AsyncStorage.clear();
});

test("checkEligibility approves a healthy donor outside 90-day cooldown", () => {
  const res = checkEligibility({
    age: 26,
    weightKg: 64,
    hemoglobinGdl: 14.2,
    lastDonationDate: daysAgoIso(120),
    medicalConditions: [],
  });

  assert.equal(res.isEligible, true);
  assert.equal(res.reasons.length, 0);
  assert.deepEqual(res.criteria, {
    ageValid: true,
    weightValid: true,
    hemoglobinValid: true,
    cooldownValid: true,
    healthValid: true,
  });
});

test("checkEligibility rejects underage, underweight, low hemoglobin, deferrals, and active cooldown", () => {
  const res = checkEligibility({
    age: 17,
    weightKg: 46,
    hemoglobinGdl: 11.1,
    lastDonationDate: daysAgoIso(30),
    medicalConditions: ["Recent surgery"],
  });

  assert.equal(res.isEligible, false);
  assert.equal(res.criteria.ageValid, false);
  assert.equal(res.criteria.weightValid, false);
  assert.equal(res.criteria.hemoglobinValid, false);
  assert.equal(res.criteria.cooldownValid, false);
  assert.equal(res.criteria.healthValid, false);
  assert.ok(res.nextEligibleDate);
  assert.equal(res.reasons.length, 5);
});

test("ABO/Rh compatibility matrices enforce clinical transfusion rules", () => {
  assert.deepEqual(CAN_RECEIVE_FROM["O-"], ["O-"]);
  assert.deepEqual(CAN_RECEIVE_FROM["A+"], ["O-", "O+", "A-", "A+"]);
  assert.equal(CAN_RECEIVE_FROM["AB+"].length, 8);
  assert.equal(BLOOD_COMPATIBILITY["O-"].length, 8);
  assert.deepEqual(BLOOD_COMPATIBILITY["AB+"], ["AB+"]);
});

test("recordDonation blocks duplicate donation within 90-day cooldown and allows after 90 days", async () => {
  const donor = await registerDonor({
    fullName: "Test Donor",
    email: "donor.test@example.com",
    phone: "+919876543210",
    dob: "1996-05-15",
    age: 29,
    gender: "Male",
    address: "12 Main St",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560001",
    emergencyContactName: "Emergency Contact",
    emergencyContactPhone: "+919876500000",
    confirmedBloodGroup: "O+",
    isLabVerified: true,
    medicalConditions: [],
    medicalConsent: true,
    eligibilityStatus: "ELIGIBLE",
    lastDonationDate: "2026-01-01",
  });

  // 45 days after 2026-01-01 -> must be blocked
  const blocked = await recordDonation({
    donorId: donor.id,
    donorName: donor.fullName,
    bloodGroup: "O+",
    donationDate: "2026-02-15",
    quantityMl: 450,
    staffName: "Staff Nurse",
    status: "Completed",
  });
  assert.equal(blocked.success, false);
  assert.match(blocked.error || "", /90-day cooldown/i);

  // 95 days after 2026-01-01 -> must succeed
  const allowed = await recordDonation({
    donorId: donor.id,
    donorName: donor.fullName,
    bloodGroup: "O+",
    donationDate: "2026-04-06",
    quantityMl: 450,
    staffName: "Staff Nurse",
    status: "Completed",
  });
  assert.equal(allowed.success, true);
  assert.ok(allowed.donation);
  assert.equal(allowed.donation?.nextEligibleDate, "2026-07-05");

  const updatedDonor = await getDonorById(donor.id);
  assert.equal(updatedDonor?.totalDonations, 1);
  assert.equal(updatedDonor?.eligibilityStatus, "DEFERRED");

  const inv = await getInventory();
  assert.equal(inv.length, 1);
  assert.equal(inv[0].bloodGroup, "O+");
  assert.equal(inv[0].status, "available");
});

test("fulfillBloodRequest deducts compatible inventory units and rejects when stock is insufficient", async () => {
  await addInventoryUnit({
    unitId: "UNIT-O-NEG-1",
    bloodGroup: "O-",
    componentType: "Packed Red Cells",
    quantityUnits: 1,
    volumeMl: 450,
    collectionDate: "2026-12-01",
    expiryDate: "2027-01-12",
    storageLocation: "Fridge A1",
    status: "available",
  });

  const reqFail = await createBloodRequest({
    hospitalId: "HSP-01",
    hospitalName: "City Care Hospital",
    patientReference: "ICU-01",
    requiredBloodGroup: "A+",
    unitsRequired: 2,
    urgency: "EMERGENCY",
    contactPhone: "+919876543210",
  });

  const insufficient = await fulfillBloodRequest(reqFail.id, "STF-01");
  assert.equal(insufficient.success, false);
  assert.match(insufficient.error || "", /Insufficient inventory/i);

  await addInventoryUnit({
    unitId: "UNIT-A-POS-1",
    bloodGroup: "A+",
    componentType: "Whole Blood",
    quantityUnits: 1,
    volumeMl: 450,
    collectionDate: "2026-12-02",
    expiryDate: "2027-01-13",
    storageLocation: "Fridge A2",
    status: "available",
  });

  const fulfilled = await fulfillBloodRequest(reqFail.id, "STF-01");
  assert.equal(fulfilled.success, true);
  assert.equal(fulfilled.allocatedUnits?.length, 2);

  const inventoryAfter = await getInventory();
  assert.ok(inventoryAfter.every((u) => u.status === "issued"));

  const requestsAfter = await getBloodRequests();
  const updatedReq = requestsAfter.find((r) => r.id === reqFail.id);
  assert.equal(updatedReq?.status, "fulfilled");
});

test("forecastBloodShortages flags CRITICAL and WARNING groups from expiry and demand", () => {
  const refDate = new Date("2026-12-10T00:00:00Z");
  const forecast = forecastBloodShortages(
    [
      {
        id: "INV-1",
        unitId: "U-1",
        bloodGroup: "O-",
        componentType: "Whole Blood",
        quantityUnits: 1,
        volumeMl: 450,
        collectionDate: "2026-11-01",
        expiryDate: "2026-12-13", // expires within 7 days
        storageLocation: "Fridge 1",
        status: "available",
        createdAt: "2026-11-01",
      },
      {
        id: "INV-2",
        unitId: "U-2",
        bloodGroup: "O+",
        componentType: "Whole Blood",
        quantityUnits: 1,
        volumeMl: 450,
        collectionDate: "2026-12-01",
        expiryDate: "2027-01-10",
        storageLocation: "Fridge 1",
        status: "available",
        createdAt: "2026-12-01",
      },
    ],
    [
      {
        id: "REQ-1",
        requestId: "REQ-1",
        hospitalId: "H-1",
        hospitalName: "Apollo",
        patientReference: "ICU-1",
        requiredBloodGroup: "O-",
        unitsRequired: 1,
        urgency: "EMERGENCY",
        status: "pending",
        contactPhone: "+919999999999",
        createdAt: "2026-12-10",
      },
    ],
    refDate
  );

  const oNeg = forecast.find((f) => f.bloodGroup === "O-");
  const oPos = forecast.find((f) => f.bloodGroup === "O+");
  assert.equal(oNeg?.riskLevel, "CRITICAL");
  assert.equal(oNeg?.expiringIn7Days, 1);
  assert.equal(oPos?.riskLevel, "WARNING");
});

test("QR payload parser and SOS compatible donor matcher prioritize verified eligible donors", () => {
  const payload = buildDonorQrPayload({
    id: "DNR-1001",
    confirmedBloodGroup: "O-",
    isLabVerified: true,
  });
  assert.equal(payload, "BIOPRINT-DONOR:DNR-1001:O-:VERIFIED");
  assert.equal(parseDonorQrPayload(payload), "DNR-1001");
  assert.equal(parseDonorQrPayload("dnr-1002"), "DNR-1002");

  const matched = findCompatibleSosDonors(
    "A+",
    [
      {
        id: "D1",
        fullName: "Deferred Donor",
        email: "d1@test.com",
        phone: "1",
        dob: "1995-01-01",
        age: 31,
        gender: "Male",
        address: "",
        city: "Bengaluru",
        state: "KA",
        pincode: "560001",
        emergencyContactName: "",
        emergencyContactPhone: "",
        confirmedBloodGroup: "O-",
        isLabVerified: true,
        medicalConditions: [],
        medicalConsent: true,
        eligibilityStatus: "DEFERRED",
        totalDonations: 1,
        createdAt: "",
      },
      {
        id: "D2",
        fullName: "Eligible O-",
        email: "d2@test.com",
        phone: "2",
        dob: "1995-01-01",
        age: 31,
        gender: "Female",
        address: "",
        city: "Bengaluru",
        state: "KA",
        pincode: "560001",
        emergencyContactName: "",
        emergencyContactPhone: "",
        confirmedBloodGroup: "O-",
        isLabVerified: true,
        medicalConditions: [],
        medicalConsent: true,
        eligibilityStatus: "ELIGIBLE",
        totalDonations: 2,
        createdAt: "",
      },
    ],
    "Bengaluru"
  );
  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, "D2");
});

test("computeMultiFingerConsensus averages probabilities across 3 fingers", () => {
  const consensus = computeMultiFingerConsensus([
    { bloodGroup: "O+", confidence: "92%", allProbabilities: { "O+": 92, "A+": 4, "B+": 2, "AB+": 2, "O-": 0, "A-": 0, "B-": 0, "AB-": 0 } },
    { bloodGroup: "O+", confidence: "88%", allProbabilities: { "O+": 88, "A+": 6, "B+": 4, "AB+": 2, "O-": 0, "A-": 0, "B-": 0, "AB-": 0 } },
    { bloodGroup: "A+", confidence: "54%", allProbabilities: { "O+": 40, "A+": 54, "B+": 4, "AB+": 2, "O-": 0, "A-": 0, "B-": 0, "AB-": 0 } },
  ]);

  assert.equal(consensus.bloodGroup, "O+");
  assert.equal(consensus.fingerCount, 3);
  assert.equal(consensus.agreementCount, 2);
  assert.equal(consensus.confidence, "73.33%");
});

test("computeDonorImpact calculates liters, lives impacted, and milestone badges", () => {
  const impact = computeDonorImpact({
    totalDonations: 5,
    confirmedBloodGroup: "O-",
  });

  assert.equal(impact.litersDonated, 2.25);
  assert.equal(impact.livesImpacted, 15);
  assert.equal(impact.badges.length, 4);
  assert.ok(impact.badges.some((b) => b.includes("5 Donations Club")));
  assert.ok(impact.badges.some((b) => b.includes("Rare Type Hero")));
});

test("buildUnitTraceabilityTimeline and Cross-Hospital Stock Exchange track lifecycle end-to-end", async () => {
  const unit = await addInventoryUnit({
    unitId: "BLD-TRC-1",
    bloodGroup: "A+",
    componentType: "Packed Red Cells",
    quantityUnits: 1,
    volumeMl: 450,
    collectionDate: "2026-12-01",
    expiryDate: "2026-12-15",
    storageLocation: "Fridge B2",
    status: "issued",
    donorName: "Ramesh Kumar",
    notes: "Issued to Apollo REQ-901",
  });

  const timeline = buildUnitTraceabilityTimeline(unit, [
    {
      id: "REQ-901",
      requestId: "REQ-901",
      hospitalId: "H-1",
      hospitalName: "Apollo",
      patientReference: "OT-1",
      requiredBloodGroup: "A+",
      unitsRequired: 1,
      urgency: "URGENT",
      status: "fulfilled",
      contactPhone: "+919999999999",
      allocatedUnitIds: [unit.id],
      fulfilledAt: "2026-12-05T10:00:00Z",
      createdAt: "2026-12-04T10:00:00Z",
    },
  ]);

  assert.equal(timeline.length, 5);
  assert.ok(timeline.every((s) => s.completed));

  const listing = await createExchangeListing({
    unitId: "BLD-EXC-9",
    bloodGroup: "O+",
    componentType: "Platelets",
    expiryDate: "2026-12-12",
    sourceHospital: "City Blood Bank",
    sourceCity: "Bengaluru",
    contactPhone: "+919999999999",
  });
  assert.equal(listing.status, "OPEN");

  await claimExchangeListing(listing.id, "Manipal Hospital");
  const all = await getExchangeListings();
  const claimed = all.find((l) => l.id === listing.id);
  assert.equal(claimed?.status, "CLAIMED");
  assert.equal(claimed?.claimedByHospital, "Manipal Hospital");
});
