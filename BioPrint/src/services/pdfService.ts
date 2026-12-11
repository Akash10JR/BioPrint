import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { BloodGroup, BloodRequest, DonorProfile } from "../types/donor";
import { CAN_RECEIVE_FROM } from "./donorService";

async function printOrShareHtml(html: string): Promise<string | void> {
  if (Platform.OS === "web" && typeof document !== "undefined") {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        }, 1500);
      }, 250);
    }
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri);
  return uri;
}

export const generateScanPDF = async (
  bloodGroup: string,
  confidence: string
) => {
  const reportId = `BP-SCAN-${Math.floor(100000 + Math.random() * 900000)}`;
  const issuedAt = new Date().toLocaleString();
  const compatible = CAN_RECEIVE_FROM[bloodGroup as BloodGroup]?.join(", ") || bloodGroup;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>BioPrint AI Diagnostic Report — ${reportId}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0F172A; margin: 0; padding: 20px; background: #FFFFFF; }
          .top-bar { height: 6px; background: linear-gradient(90deg, #DC2626, #991B1B); border-radius: 3px; margin-bottom: 18px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #E2E8F0; padding-bottom: 14px; }
          .brand { font-size: 24px; font-weight: 900; color: #DC2626; }
          .sub { font-size: 12px; color: #64748B; margin-top: 3px; }
          .meta { text-align: right; font-size: 12px; color: #475569; line-height: 1.6; }
          .hero-card { background: #FEF2F2; border: 1.5px solid #FCA5A5; border-radius: 14px; padding: 20px; margin: 18px 0; display: flex; justify-content: space-between; align-items: center; }
          .bg-value { font-size: 48px; font-weight: 900; color: #DC2626; line-height: 1; margin: 6px 0; }
          .badge { display: inline-block; background: #FFFBEB; border: 1px solid #FCD34D; color: #B45309; padding: 5px 12px; border-radius: 20px; font-size: 11px; font-weight: 800; }
          .section-title { font-size: 13px; font-weight: 800; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px; margin: 18px 0 8px; border-left: 3px solid #DC2626; padding-left: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 6px; }
          td { padding: 9px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12.5px; }
          td.key { font-weight: 700; color: #64748B; width: 38%; background: #F8FAFC; }
          .disclaimer { background: #FEF2F2; border: 1px solid #FCA5A5; border-left: 4px solid #DC2626; border-radius: 8px; padding: 14px 16px; font-size: 12px; color: #7F1D1D; line-height: 1.6; margin-top: 20px; }
          .footer { margin-top: 28px; border-top: 1px solid #E2E8F0; padding-top: 10px; font-size: 11px; color: #94A3B8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="top-bar"></div>
        <div class="header">
          <div>
            <div class="brand">BioPrint Blood Bank & AI</div>
            <div class="sub">Biometric Fingerprint Blood Group Screening Certificate</div>
          </div>
          <div class="meta">
            <div><strong>Report Ref:</strong> ${reportId}</div>
            <div><strong>Issued:</strong> ${issuedAt}</div>
            <div><strong>Model:</strong> BioPrint-Vision-v2.1</div>
          </div>
        </div>

        <div class="hero-card">
          <div>
            <div style="font-size: 11px; font-weight: 800; color: #64748B; text-transform: uppercase;">Predicted Blood Group</div>
            <div class="bg-value">${bloodGroup}</div>
            <div class="badge">Unverified — Lab confirmation required</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; font-weight: 800; color: #64748B; text-transform: uppercase;">AI Confidence Score</div>
            <div style="font-size: 32px; font-weight: 900; color: #0F172A;">${confidence}</div>
            <div style="font-size: 11px; color: #64748B; margin-top: 4px;">Ridge & Minutiae Ensemble</div>
          </div>
        </div>

        <div class="section-title">Biometric & Transfusion Compatibility Summary</div>
        <table>
          <tr><td class="key">Predicted ABO / Rh Group</td><td><strong>${bloodGroup}</strong> (Experimental Biometric Estimate)</td></tr>
          <tr><td class="key">Verification Status</td><td><strong style="color:#B45309;">Unverified — Serological Lab Test Mandatory</strong></td></tr>
          <tr><td class="key">Compatible Donor Groups</td><td>${compatible}</td></tr>
          <tr><td class="key">Screening Method</td><td>Convolutional Ridge Topology & Minutiae Density Analysis</td></tr>
        </table>

        <div class="disclaimer">
          <strong>Mandatory Clinical Notice:</strong> This automated report is generated by experimental fingerprint pattern recognition. It does <strong>not</strong> constitute a certified serological blood group test. Standard laboratory ABO/Rh typing is strictly required before blood donation, inventory allocation, or hospital transfusion.
        </div>

        <div class="footer">
          <span>© 2026 BioPrint Blood Donor Management System</span>
          <span>Document Ref: ${reportId} · Page 1 of 1</span>
        </div>
      </body>
    </html>
  `;

  return printOrShareHtml(html);
};

export const generateDonorCardPDF = async (donor: DonorProfile) => {
  const issuedAt = new Date().toLocaleString();
  const isEligible = donor.eligibilityStatus === "ELIGIBLE";

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>BioPrint Donor Card — ${donor.id}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0F172A; margin: 0; padding: 20px; background: #FFFFFF; }
          .accent { height: 6px; background: linear-gradient(90deg, #DC2626, #991B1B); border-radius: 3px; margin-bottom: 18px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #E2E8F0; padding-bottom: 14px; }
          .brand { font-size: 24px; font-weight: 900; color: #DC2626; }
          .doc-title { font-size: 12.5px; color: #64748B; margin-top: 3px; }
          .meta { text-align: right; font-size: 12px; color: #475569; line-height: 1.6; }
          .status-pill { display: inline-block; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 800; background: ${isEligible ? "#DCFCE7" : "#FEE2E2"}; color: ${isEligible ? "#15803D" : "#B91C1C"}; border: 1px solid ${isEligible ? "#86EFAC" : "#FCA5A5"}; }
          .blood-row { display: flex; gap: 14px; margin: 18px 0; }
          .blood-box { flex: 1; border-radius: 12px; padding: 16px; border: 1.5px solid #E2E8F0; }
          .blood-box.confirmed { background: #F0FDF4; border-color: #86EFAC; }
          .blood-box.predicted { background: #FFFBEB; border-color: #FCD34D; }
          .box-label { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #64748B; }
          .box-val { font-size: 36px; font-weight: 900; margin: 4px 0; }
          .section-title { font-size: 12.5px; font-weight: 800; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px; margin: 16px 0 8px; border-left: 3px solid #DC2626; padding-left: 8px; }
          .grid { width: 100%; border-collapse: collapse; }
          .grid td { padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12.5px; }
          .grid td.key { font-weight: 700; color: #64748B; width: 34%; background: #F8FAFC; }
          .req-box { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 16px; margin-top: 14px; font-size: 12px; color: #334155; line-height: 1.6; }
          .warning { background: #FEF2F2; border: 1px solid #FCA5A5; border-left: 4px solid #DC2626; border-radius: 8px; padding: 12px 14px; font-size: 11.5px; color: #991B1B; margin-top: 14px; line-height: 1.5; }
          .sign-row { display: flex; justify-content: space-between; margin-top: 32px; }
          .sign-box { width: 42%; border-top: 1.5px solid #94A3B8; padding-top: 6px; font-size: 11.5px; color: #64748B; text-align: center; }
          .footer { margin-top: 22px; border-top: 1px solid #E2E8F0; padding-top: 10px; font-size: 11px; color: #94A3B8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="accent"></div>
        <div class="header">
          <div>
            <div class="brand">BioPrint Blood Donor Card</div>
            <div class="doc-title">Official Donor Registration, Biometric Link & Clinical Record</div>
          </div>
          <div class="meta">
            <div><strong>Donor ID:</strong> ${donor.id}</div>
            <div><strong>Issued:</strong> ${issuedAt}</div>
            <div style="margin-top:4px;"><span class="status-pill">${donor.eligibilityStatus}</span></div>
          </div>
        </div>

        <div class="blood-row">
          <div class="blood-box confirmed">
            <div class="box-label">Confirmed Blood Group (Lab Verified)</div>
            <div class="box-val" style="color: #16A34A;">${donor.confirmedBloodGroup || "Pending Lab"}</div>
            <div style="font-size: 11px; color: #15803D; font-weight: 700;">Authoritative for Donation, Inventory & Transfusion</div>
          </div>
          <div class="blood-box predicted">
            <div class="box-label">Predicted Blood Group (AI Scan)</div>
            <div class="box-val" style="color: #D97706;">${donor.predictedBloodGroup || "N/A"}</div>
            <div style="font-size: 11px; color: #B45309; font-weight: 700;">Confidence: ${donor.predictedConfidence || "N/A"} · Unverified</div>
          </div>
        </div>

        <div class="section-title">1. Donor Demographics & Contact</div>
        <table class="grid">
          <tr><td class="key">Full Legal Name</td><td><strong>${donor.fullName}</strong></td></tr>
          <tr><td class="key">Date of Birth / Age / Gender</td><td>${donor.dob} (${donor.age} yrs · ${donor.gender})</td></tr>
          <tr><td class="key">Email Address</td><td>${donor.email}</td></tr>
          <tr><td class="key">Phone Number</td><td>${donor.phone || "Not provided"}</td></tr>
          <tr><td class="key">Residential Address</td><td>${donor.address || "On file"}, ${donor.city}, ${donor.state || ""} ${donor.pincode || ""}</td></tr>
          <tr><td class="key">Emergency Contact</td><td>${donor.emergencyContactName || "N/A"} (${donor.emergencyContactPhone || "N/A"})</td></tr>
        </table>

        <div class="section-title">2. Donation & Screening Record</div>
        <table class="grid">
          <tr><td class="key">Total Lifetime Donations</td><td><strong>${donor.totalDonations || 0} Unit(s)</strong></td></tr>
          <tr><td class="key">Last Donation Date</td><td>${donor.lastDonationDate || "No prior donations recorded"}</td></tr>
          <tr><td class="key">Next Eligible Date</td><td>${donor.nextEligibleDate || "Eligible immediately (subject to screening)"}</td></tr>
          <tr><td class="key">Informed Consent</td><td>${donor.medicalConsent ? "Signed & Verified" : "Pending"}</td></tr>
          <tr><td class="key">Medical Deferral Notes</td><td>${donor.medicalConditions?.length ? donor.medicalConditions.join(", ") : "None reported"}</td></tr>
        </table>

        <div class="req-box">
          <strong>Standard Whole Blood Donation Requirements (WHO / NBTC):</strong><br/>
          • Age: 18–65 years &nbsp;|&nbsp; Weight: &ge; 50 kg &nbsp;|&nbsp; Hemoglobin: &ge; 12.5 g/dL &nbsp;|&nbsp; Cooldown: 90 days between donations.
        </div>

        <div class="warning">
          <strong>Mandatory Clinical Safety Notice:</strong> Fingerprint AI prediction is experimental and labeled <em>"Unverified — Lab confirmation required"</em>. Only the <strong>Confirmed Blood Group</strong> verified by serological laboratory testing is valid for donation, cold-storage inventory, and hospital transfusion matching.
        </div>

        <div class="sign-row">
          <div class="sign-box">Donor Signature</div>
          <div class="sign-box">Authorized Blood Bank Officer</div>
        </div>

        <div class="footer">
          <span>© 2026 BioPrint Blood Donor Management System</span>
          <span>Donor Record: ${donor.id} · Page 1 of 1</span>
        </div>
      </body>
    </html>
  `;

  return printOrShareHtml(html);
};

export const generateBloodRequestPDF = async (req: BloodRequest) => {
  const issuedAt = new Date().toLocaleString();
  const isEmergency = req.urgency === "EMERGENCY";
  const compatible = CAN_RECEIVE_FROM[req.requiredBloodGroup as BloodGroup]?.join(", ") || req.requiredBloodGroup;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>BioPrint Blood Requisition — ${req.requestId}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0F172A; margin: 0; padding: 20px; background: #FFFFFF; }
          .accent { height: 6px; background: ${isEmergency ? "#DC2626" : "#0284C7"}; border-radius: 3px; margin-bottom: 18px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #E2E8F0; padding-bottom: 14px; }
          .brand { font-size: 24px; font-weight: 900; color: #DC2626; }
          .urgency { display: inline-block; padding: 5px 14px; border-radius: 20px; font-size: 11.5px; font-weight: 900; color: #FFF; background: ${isEmergency ? "#DC2626" : req.urgency === "URGENT" ? "#D97706" : "#0284C7"}; }
          .summary { background: ${isEmergency ? "#FEF2F2" : "#F8FAFC"}; border: 1.5px solid ${isEmergency ? "#FCA5A5" : "#E2E8F0"}; border-radius: 12px; padding: 18px 20px; margin: 18px 0; display: flex; justify-content: space-between; align-items: center; }
          .section-title { font-size: 12.5px; font-weight: 800; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px; margin: 16px 0 8px; border-left: 3px solid #DC2626; padding-left: 8px; }
          .grid { width: 100%; border-collapse: collapse; }
          .grid td { padding: 8px 12px; border-bottom: 1px solid #E2E8F0; font-size: 12.5px; }
          .grid td.key { font-weight: 700; color: #64748B; width: 35%; background: #F8FAFC; }
          .checklist { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 16px; margin-top: 14px; font-size: 12px; color: #334155; line-height: 1.7; }
          .sign-row { display: flex; justify-content: space-between; margin-top: 34px; }
          .sign-box { width: 42%; border-top: 1.5px solid #94A3B8; padding-top: 6px; font-size: 11.5px; color: #64748B; text-align: center; }
          .footer { margin-top: 24px; border-top: 1px solid #E2E8F0; padding-top: 10px; font-size: 11px; color: #94A3B8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="accent"></div>
        <div class="header">
          <div>
            <div class="brand">BioPrint Blood Requisition Form</div>
            <div style="font-size: 12.5px; color: #64748B; margin-top: 3px;">Official Hospital Transfusion Order & Cross-Match Dispatch</div>
          </div>
          <div style="text-align: right;">
            <span class="urgency">${req.urgency} PRIORITY</span>
            <div style="font-size: 12px; color: #475569; margin-top: 8px;"><strong>Request ID:</strong> ${req.requestId}</div>
            <div style="font-size: 12px; color: #475569;"><strong>Printed:</strong> ${issuedAt}</div>
          </div>
        </div>

        <div class="summary">
          <div>
            <div style="font-size: 11px; font-weight: 800; color: #64748B; text-transform: uppercase;">Required Blood Group</div>
            <div style="font-size: 42px; font-weight: 900; color: #DC2626; line-height: 1.1;">${req.requiredBloodGroup}</div>
            <div style="font-size: 11.5px; color: #475569; margin-top: 4px;">Compatible Donor Groups: <strong>${compatible}</strong></div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; font-weight: 800; color: #64748B; text-transform: uppercase;">Units Required</div>
            <div style="font-size: 34px; font-weight: 900; color: #0F172A;">${req.unitsRequired} Unit(s)</div>
            <div style="font-size: 12px; font-weight: 800; color: ${req.status === "fulfilled" ? "#16A34A" : "#D97706"};">Status: ${req.status.toUpperCase()}</div>
          </div>
        </div>

        <div class="section-title">1. Requisition & Hospital Details</div>
        <table class="grid">
          <tr><td class="key">Requesting Hospital</td><td><strong>${req.hospitalName}</strong> (ID: ${req.hospitalId})</td></tr>
          <tr><td class="key">Patient Reference / Ward</td><td><strong>${req.patientReference}</strong></td></tr>
          <tr><td class="key">Coordinator Contact</td><td>${req.contactPhone}</td></tr>
          <tr><td class="key">Clinical Indication / Notes</td><td>${req.notes || "Standard clinical transfusion protocol"}</td></tr>
          <tr><td class="key">Requested Timestamp</td><td>${new Date(req.createdAt).toLocaleString()}</td></tr>
        </table>

        <div class="section-title">2. Allocation & Release Audit</div>
        <table class="grid">
          <tr><td class="key">Current Fulfillment Status</td><td><strong>${req.status.toUpperCase()}</strong></td></tr>
          <tr><td class="key">Approved / Processed By</td><td>${req.approvedBy || "Pending Blood Bank Officer"}</td></tr>
          <tr><td class="key">Fulfilled Timestamp</td><td>${req.fulfilledAt ? new Date(req.fulfilledAt).toLocaleString() : "Awaiting unit release"}</td></tr>
          <tr><td class="key">Allocated Inventory Unit IDs</td><td>${req.allocatedUnitIds?.length ? req.allocatedUnitIds.join(", ") : "Not yet allocated"}</td></tr>
        </table>

        <div class="checklist">
          <strong>Mandatory Blood Bank Pre-Issue Verification Checklist:</strong><br/>
          &#9744; Serological ABO & Rh Group Re-confirmation (Lab Confirmed Units Only)<br/>
          &#9744; Major & Minor Cross-Match Compatibility Verified<br/>
          &#9744; Transfusion-Transmitted Infection (TTI) Negative Screening Confirmed<br/>
          &#9744; Cold-Chain Storage Integrity Verified (2°C – 6°C) Prior to Dispatch
        </div>

        <div class="sign-row">
          <div class="sign-box">Requesting Physician / Hospital Coordinator</div>
          <div class="sign-box">Blood Bank Medical Officer / Cross-Match Tech</div>
        </div>

        <div class="footer">
          <span>© 2026 BioPrint Blood Donor Management System</span>
          <span>Requisition Ref: ${req.requestId} · Page 1 of 1</span>
        </div>
      </body>
    </html>
  `;

  return printOrShareHtml(html);
};

/**
 * Generates an Appreciation Certificate PDF for a blood donor
 */
export const generateDonorCertificatePDF = async (donor: DonorProfile) => {
  const donations = Math.max(1, Number(donor.totalDonations) || 0);
  const lives = donations * 3;
  const liters = (donations * 0.45).toFixed(2);
  const bloodGroup = donor.confirmedBloodGroup || donor.predictedBloodGroup || "N/A";
  const issuedDate = new Date().toLocaleDateString("en-US", { dateStyle: "long" });

  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          @page { size: A4 landscape; margin: 18mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0F172A; background: #FFF; margin: 0; }
          .frame { border: 6px double #DC2626; border-radius: 16px; padding: 36px 48px; text-align: center; }
          .brand { font-size: 15px; font-weight: 700; color: #DC2626; letter-spacing: 2px; text-transform: uppercase; }
          .title { font-size: 38px; font-weight: 700; color: #0F172A; margin: 14px 0 8px; }
          .sub { font-size: 16px; color: #475569; margin-bottom: 24px; }
          .name { font-size: 34px; font-weight: 700; color: #DC2626; border-bottom: 2px solid #E2E8F0; display: inline-block; padding: 0 28px 8px; margin-bottom: 18px; }
          .desc { font-size: 15px; color: #334155; max-width: 680px; margin: 0 auto 24px; line-height: 1.7; }
          .stats { display: flex; justify-content: center; gap: 28px; margin: 22px 0 30px; }
          .stat { background: #FEF2F2; border: 1px solid #FECACA; border-radius: 12px; padding: 14px 24px; min-width: 140px; }
          .stat-val { font-size: 24px; font-weight: 800; color: #DC2626; }
          .stat-lbl { font-size: 11px; color: #64748B; text-transform: uppercase; margin-top: 4px; }
          .footer { display: flex; justify-content: space-between; margin-top: 28px; padding-top: 16px; border-top: 1px solid #E2E8F0; font-size: 12px; color: #64748B; }
        </style>
      </head>
      <body>
        <div class="frame">
          <div class="brand">BioPrint Blood Donor Management System</div>
          <div class="title">Certificate of Appreciation</div>
          <div class="sub">Awarded in recognition of life-saving voluntary blood donation</div>
          <div class="name">${donor.fullName}</div>
          <div class="desc">
            For selfless commitment to community healthcare and voluntary blood donation (Donor ID: <strong>${donor.id}</strong> · Blood Group: <strong>${bloodGroup}</strong>). Your generosity directly strengthens emergency medical readiness.
          </div>
          <div class="stats">
            <div class="stat"><div class="stat-val">${donor.totalDonations || 0}</div><div class="stat-lbl">Donations</div></div>
            <div class="stat"><div class="stat-val">${liters} L</div><div class="stat-lbl">Blood Contributed</div></div>
            <div class="stat"><div class="stat-val">Up to ${lives}</div><div class="stat-lbl">Lives Impacted</div></div>
          </div>
          <div class="footer">
            <span>Issued on ${issuedDate}</span>
            <span>BioPrint Clinical Governance · Verified Registry</span>
          </div>
        </div>
      </body>
    </html>
  `;

  return printOrShareHtml(html);
};
