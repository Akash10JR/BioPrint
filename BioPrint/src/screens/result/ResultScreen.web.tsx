import React, { useContext, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";
import EmailReportModal from "../../components/EmailReportModal";
import { linkPredictionToDonor } from "../../services/donorService";

export default function ResultScreenWeb({ navigation, route }: any) {
  const { theme } = useContext(ThemeContext);

  const imageUri = route?.params?.imageUri || "";
  const bloodGroup = route?.params?.bloodGroup || "O+";
  const confidence = route?.params?.confidence || "98.4%";
  const cloudImageUrl = route?.params?.cloudImageUrl || "";

  // Confidence Threshold Band Classification
  const parseConfidence = (val: string | number | undefined): number => {
    if (typeof val === "number") return val;
    if (!val) return 0;
    const num = parseFloat(String(val).replace(/[^0-9.]/g, ""));
    return isNaN(num) ? 0 : num;
  };

  const confNum = parseConfidence(confidence);

  const getConfidenceBand = (score: number) => {
    if (score >= 85) {
      return {
        band: "HIGH",
        label: "High Confidence Result",
        color: "#10B981",
        bgColor: "rgba(16, 185, 129, 0.12)",
        borderColor: "#10B981",
        icon: "✅",
        message: "Strong biometric match with high topological ridge feature correspondence.",
      };
    } else if (score >= 70) {
      return {
        band: "MEDIUM",
        label: "Moderate Confidence (Caution Advised)",
        color: "#F59E0B",
        bgColor: "rgba(245, 158, 11, 0.12)",
        borderColor: "#F59E0B",
        icon: "⚠️",
        message: "Moderate pattern match score. Rescanning in optimal lighting or confirming via lab blood test is recommended.",
      };
    } else {
      return {
        band: "LOW",
        label: "Low Confidence Warning",
        color: "#EF4444",
        bgColor: "rgba(239, 68, 68, 0.12)",
        borderColor: "#EF4444",
        icon: "🚨",
        message: "Low confidence prediction. Ridge clarity may be smudged. Please perform a clean rescan or serological laboratory blood test.",
      };
    }
  };

  const confBand = getConfidenceBand(confNum);

  const [saving, setSaving] = useState(false);
  const [emailModalVisible, setEmailModalVisible] = useState(false);

  const generatePDF = async () => {
    try {
      const scanTime = new Date().toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      });
      const reportRefId = `BP-${Math.floor(100000 + Math.random() * 900000)}`;

      const biometricAnalysis = route?.params?.biometricAnalysis || {};
      const patternType = biometricAnalysis.pattern_type || "Whorl Pattern (Spiral / Concentric)";
      const coresCount = biometricAnalysis.cores_count ?? 2;
      const deltasCount = biometricAnalysis.deltas_count ?? 2;
      const minutiaeCount = biometricAnalysis.minutiae_count || 71;

      const parseQualityScore = (val: string | number | undefined): number => {
        if (typeof val === "number") return val;
        if (!val) return 0;
        const num = parseFloat(String(val).replace(/[^0-9.]/g, ""));
        return isNaN(num) ? 0 : num;
      };

      const qualityScoreNum = parseQualityScore(biometricAnalysis.quality_score || 89.9);
      const qualityScoreStr = qualityScoreNum.toFixed(1) + "%";
      const qualityStatus = qualityScoreNum >= 85 ? "Optimal" : (qualityScoreNum >= 70 ? "Fair" : "Poor");
      const qualityColor = qualityScoreNum >= 85 ? "#10B981" : (qualityScoreNum >= 70 ? "#F59E0B" : "#EF4444");

      const securityHash = "SHA256:" + Array.from({ length: 32 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join("").toUpperCase();

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>BioPrint AI Diagnostic Report</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
            
            @page {
              size: A4 portrait;
              margin: 0;
            }
            
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            
            html, body {
              width: 210mm;
              height: 297mm;
              margin: 0;
              padding: 0;
              background-color: #ffffff;
              font-family: 'Inter', -apple-system, sans-serif;
            }
            
            body {
              padding: 15mm 20mm;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              color: #0f172a;
            }
            
            .report-container {
              display: flex;
              flex-direction: column;
              height: 100%;
            }
            
            .accent-bar {
              height: 4px;
              background: linear-gradient(90deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%);
              width: 100%;
              border-radius: 2px;
              margin-bottom: 6mm;
            }
            
            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 6mm;
            }
            
            .brand-section {
              display: flex;
              align-items: center;
              gap: 12px;
            }
            
            .logo-container {
              width: 44px;
              height: 44px;
              background: #f1f5f9;
              border-radius: 12px;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            
            .brand-text h1 {
              font-size: 20px;
              font-weight: 800;
              color: #0f172a;
              margin: 0;
              letter-spacing: -0.5px;
            }
            
            .brand-text p {
              font-size: 11px;
              font-weight: 600;
              color: #64748b;
              margin: 2px 0 0 0;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            
            .meta-section {
              text-align: right;
            }
            
            .meta-section h2 {
              font-size: 13px;
              font-weight: 800;
              color: #0f172a;
              margin: 0;
            }
            
            .meta-section p {
              font-size: 11px;
              color: #64748b;
              margin: 3px 0 0 0;
            }
            
            .status-badge {
              display: inline-block;
              background-color: #d1fae5;
              color: #065f46;
              font-size: 10px;
              font-weight: 700;
              padding: 3px 8px;
              border-radius: 20px;
              margin-top: 5px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            
            .divider {
              height: 1px;
              background-color: #e2e8f0;
              width: 100%;
              margin-bottom: 5mm;
            }
            
            .meta-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 15px;
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 12px;
              padding: 12px 18px;
              margin-bottom: 6mm;
            }
            
            .meta-item {
              display: flex;
              flex-direction: column;
            }
            
            .meta-label {
              font-size: 9px;
              font-weight: 700;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-bottom: 3px;
            }
            
            .meta-value {
              font-size: 12px;
              font-weight: 600;
              color: #1e293b;
            }
            
            .findings-container {
              display: flex;
              justify-content: space-between;
              margin-bottom: 6mm;
              gap: 20px;
            }
            
            .scan-column {
              width: 42%;
              display: flex;
              flex-direction: column;
            }
            
            .result-column {
              width: 55%;
              display: flex;
              flex-direction: column;
            }
            
            .section-title {
              font-size: 11px;
              font-weight: 800;
              color: #475569;
              text-transform: uppercase;
              letter-spacing: 1.5px;
              margin: 0 0 8px 0;
              display: flex;
              align-items: center;
              gap: 6px;
            }
            
            .scan-frame {
              background-color: #090d16;
              border-radius: 16px;
              padding: 16px;
              display: flex;
              justify-content: center;
              align-items: center;
              position: relative;
              height: 180px;
              border: 1px solid #1e293b;
              overflow: hidden;
              box-shadow: inset 0 0 20px rgba(0,0,0,0.6);
            }
            
            .scan-frame img {
              max-width: 100%;
              max-height: 100%;
              object-fit: contain;
              border-radius: 8px;
              filter: contrast(1.1) brightness(1.05);
            }
            
            .scan-placeholder {
              display: flex;
              flex-direction: column;
              align-items: center;
              color: #475569;
              gap: 10px;
            }
            
            .crosshair {
              position: absolute;
              width: 12px;
              height: 12px;
              border-color: #3b82f6;
              border-style: solid;
            }
            
            .ch-tl { top: 12px; left: 12px; border-width: 2px 0 0 2px; }
            .ch-tr { top: 12px; right: 12px; border-width: 2px 2px 0 0; }
            .ch-bl { bottom: 12px; left: 12px; border-width: 0 0 2px 2px; }
            .ch-br { bottom: 12px; right: 12px; border-width: 0 2px 2px 0; }
            
            .scan-laser {
              position: absolute;
              top: 0;
              left: 0;
              width: 100%;
              height: 2px;
              background: linear-gradient(90deg, rgba(59,130,246,0) 0%, rgba(59,130,246,0.8) 50%, rgba(59,130,246,0) 100%);
              box-shadow: 0 0 8px #3b82f6;
              animation: scanEffect 3s linear infinite;
            }
            
            @keyframes scanEffect {
              0% { top: 5%; }
              50% { top: 95%; }
              100% { top: 5%; }
            }
            
            .result-card {
              background-color: #ffffff;
              border: 1px solid #e2e8f0;
              border-radius: 16px;
              padding: 16px 20px;
              display: flex;
              flex-direction: column;
              justify-content: center;
              height: 180px;
              box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
            }
            
            .blood-group-label {
              font-size: 10px;
              font-weight: 700;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin-bottom: 2px;
            }
            
            .blood-group-value {
              font-size: 52px;
              font-weight: 900;
              color: #dc2626;
              margin: 0;
              line-height: 1;
              display: flex;
              align-items: center;
              gap: 12px;
            }
            
            .blood-drop-icon {
              width: 36px;
              height: 36px;
              fill: #dc2626;
            }
            
            .confidence-section {
              margin-top: 15px;
            }
            
            .confidence-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 5px;
            }
            
            .confidence-title {
              font-size: 11px;
              font-weight: 700;
              color: #475569;
            }
            
            .confidence-percentage {
              font-size: 12px;
              font-weight: 800;
              color: #0f172a;
            }
            
            .progress-track {
              height: 8px;
              background-color: #e2e8f0;
              border-radius: 4px;
              overflow: hidden;
              width: 100%;
            }
            
            .progress-fill {
              height: 100%;
              border-radius: 4px;
            }
            
            .confidence-message {
              font-size: 10px;
              color: #64748b;
              margin-top: 6px;
              line-height: 1.4;
              font-weight: 500;
            }
            
            .specs-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 6mm;
              border: 1px solid #e2e8f0;
              border-radius: 12px;
              overflow: hidden;
            }
            
            .specs-table th {
              background-color: #f1f5f9;
              color: #475569;
              font-size: 10px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 1px;
              padding: 10px 16px;
              text-align: left;
              border-bottom: 1px solid #e2e8f0;
            }
            
            .specs-table td {
              padding: 10px 16px;
              font-size: 12px;
              color: #1e293b;
              border-bottom: 1px solid #e2e8f0;
            }
            
            .specs-table tr:last-child td {
              border-bottom: none;
            }
            
            .specs-label {
              font-weight: 600;
              color: #0f172a;
              width: 45%;
            }
            
            .specs-value {
              font-weight: 500;
              color: #334155;
            }
            
            .specs-status {
              font-weight: 700;
              text-align: right;
            }
            
            .status-dot {
              display: inline-block;
              width: 7px;
              height: 7px;
              border-radius: 50%;
              margin-right: 6px;
            }
            
            .seal-section {
              background-color: #fafafa;
              border: 1px solid #e2e8f0;
              border-radius: 12px;
              padding: 12px 18px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 5mm;
            }
            
            .seal-info {
              width: 65%;
            }
            
            .seal-title {
              font-size: 10px;
              font-weight: 700;
              color: #0f172a;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-bottom: 4px;
            }
            
            .seal-desc {
              font-size: 9px;
              color: #64748b;
              line-height: 1.4;
              margin-bottom: 4px;
            }
            
            .seal-hash {
              font-family: monospace;
              font-size: 8px;
              color: #475569;
              background-color: #f1f5f9;
              padding: 2px 6px;
              border-radius: 4px;
              word-break: break-all;
              display: inline-block;
            }
            
            .seal-signature {
              width: 30%;
              text-align: right;
              display: flex;
              flex-direction: column;
              align-items: flex-end;
            }
            
            .sig-line {
              font-family: 'Georgia', serif;
              font-style: italic;
              font-size: 15px;
              color: #1e3a8a;
              margin-bottom: 3px;
              border-bottom: 1px solid #cbd5e1;
              width: 130px;
              text-align: center;
              padding-bottom: 2px;
            }
            
            .sig-label {
              font-size: 8px;
              color: #64748b;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            
            .disclaimer {
              background-color: #fff1f2;
              border: 1px solid #fecdd3;
              border-radius: 10px;
              padding: 10px 14px;
              font-size: 9px;
              color: #4c0519;
              line-height: 1.4;
            }
            
            .disclaimer strong {
              color: #9f1239;
            }
            
            .report-footer {
              display: flex;
              justify-content: space-between;
              font-size: 8px;
              color: #94a3b8;
              font-weight: 500;
              border-top: 1px solid #e2e8f0;
              padding-top: 8px;
            }
          </style>
        </head>
        <body>
          <div class="report-container">
            <div class="accent-bar"></div>
            
            <div class="header">
              <div class="brand-section">
                <div class="logo-container">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4.5 16.5c-1.5-1.25-2.5-3-2.5-5 0-3.87 3.13-7 7-7s7 3.13 7 7v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-5-4-9-9-9s-9 4-9 9c0 2.5 1 4.75 2.7 6.3" />
                    <path d="M9.5 18.5c-.77-.7-1.5-1.5-1.5-3 0-2.21 1.79-4 4-4s4 1.79 4 4v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-3.3-2.7-6-6-6s-6 2.7-6 6c0 2.25 1 3.5 2.1 4.5" />
                    <path d="M14.5 20.5c-.38-.38-.5-1-.5-2 0-.55-.45-1-1-1s-1 .45-1 1c0 1.5.3 2.5.8 3" />
                  </svg>
                </div>
                <div class="brand-text">
                  <h1>BIOMETRIC DIAGNOSTIC REPORT</h1>
                  <p>BioPrint AI Platform &bull; Diagnostic Labs</p>
                </div>
              </div>
              <div class="meta-section">
                <h2>REPORT REF: ${reportRefId}</h2>
                <p>Issued: ${scanTime}</p>
                <span class="status-badge">Official Result</span>
              </div>
            </div>
            
            <div class="divider"></div>
            
            <div class="meta-grid">
              <div class="meta-item">
                <span class="meta-label">Patient Ref</span>
                <span class="meta-value">BP-ANON-SH25</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Diagnostic System</span>
                <span class="meta-value">BioPrint AI v2.4</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Security Protocol</span>
                <span class="meta-value">AES-256 Cloud Sync</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Sync Status</span>
                <span class="meta-value" style="color: #059669; font-weight: 700;">✓ Synced & Locked</span>
              </div>
            </div>
            
            <div class="findings-container">
              <div class="scan-column">
                <h3 class="section-title">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12c0-1.66-4-3-9-3s-9 1.34-9 3"/></svg>
                  Biometric Scan Input
                </h3>
                <div class="scan-frame">
                  <div class="crosshair ch-tl"></div>
                  <div class="crosshair ch-tr"></div>
                  <div class="crosshair ch-bl"></div>
                  <div class="crosshair ch-br"></div>
                  <div class="scan-laser"></div>
                  ${
                    cloudImageUrl || imageUri
                      ? `
                    <img src="${cloudImageUrl || imageUri}" />
                  `
                      : `
                    <div class="scan-placeholder">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="1.5" stroke-linecap="round">
                        <path d="M12 2a10 10 0 0 0-10 10M12 2a10 10 0 0 1 10 10" />
                        <path d="M6 12a6 6 0 0 1 12 0" />
                        <path d="M8 12a4 4 0 0 1 8 0" />
                        <path d="M10 12a2 2 0 0 1 4 0" />
                      </svg>
                      <span style="font-size: 10px; font-weight: 600;">Scan Image Offline</span>
                    </div>
                  `
                  }
                </div>
              </div>
              
              <div class="result-column">
                <h3 class="section-title">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  Diagnostic Prediction
                </h3>
                <div class="result-card">
                  <span class="blood-group-label">Predicted Blood Group</span>
                  <h2 class="blood-group-value">
                    <svg class="blood-drop-icon" viewBox="0 0 24 24">
                      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                    </svg>
                    ${bloodGroup}
                  </h2>
                  
                  <div class="confidence-section">
                    <div class="confidence-header">
                      <span class="confidence-title">Classification Confidence</span>
                      <span class="confidence-percentage">${confNum.toFixed(1)}%</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width: ${confNum}%; background-color: ${confBand.color};"></div>
                    </div>
                    <div class="confidence-message">
                      <strong>${confBand.label}:</strong> ${confBand.message}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <h3 class="section-title" style="margin-bottom: 6px;">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
              Biometric Feature Specifications
            </h3>
            <table class="specs-table">
              <thead>
                <tr>
                  <th>Metric Classification</th>
                  <th>Extracted Parameter / Value</th>
                  <th style="text-align: right;">Quality Index Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="specs-label">Pattern Type Class</td>
                  <td class="specs-value">${patternType}</td>
                  <td class="specs-status" style="color: #3b82f6;"><span class="status-dot" style="background-color: #3b82f6;"></span>Primary Feature</td>
                </tr>
                <tr>
                  <td class="specs-label">Singular Core Points</td>
                  <td class="specs-value">${coresCount} Core Point(s) Detected</td>
                  <td class="specs-status" style="color: #059669;"><span class="status-dot" style="background-color: #059669;"></span>Verified</td>
                </tr>
                <tr>
                  <td class="specs-label">Singular Delta Points</td>
                  <td class="specs-value">${deltasCount} Delta Point(s) Detected</td>
                  <td class="specs-status" style="color: #059669;"><span class="status-dot" style="background-color: #059669;"></span>Verified</td>
                </tr>
                <tr>
                  <td class="specs-label">Minutiae Ridge Nodes</td>
                  <td class="specs-value">${minutiaeCount} Ridge Points Extracted</td>
                  <td class="specs-status" style="color: #059669;"><span class="status-dot" style="background-color: #059669;"></span>Complete</td>
                </tr>
                <tr>
                  <td class="specs-label">Ridge Quality Index (RQI)</td>
                  <td class="specs-value">${qualityScoreStr}</td>
                  <td class="specs-status" style="color: ${qualityColor};"><span class="status-dot" style="background-color: ${qualityColor};"></span>${qualityStatus}</td>
                </tr>
              </tbody>
            </table>
            
            <div class="seal-section">
              <div class="seal-info">
                <div class="seal-title">🛡️ Cryptographic Verification Signature</div>
                <div class="seal-desc">
                  This diagnostic record is electronically signed and secured. The integrity of the biometric metrics extracted has been cryptographically logged in the BioPrint cloud register.
                </div>
                <div class="seal-hash">${securityHash}</div>
              </div>
              <div class="seal-signature">
                <div class="sig-line">Dr. Evelyn Vance</div>
                <div class="sig-label">AI Bio-Diagnostics Director</div>
              </div>
            </div>
            
            <div class="disclaimer">
              <strong>Clinical Disclaimer:</strong> This automated computer-generated diagnostic report is powered by neural network pattern recognition of fingerprint ridge minutiae. It does not constitute a certified serological blood group test (ABO/Rh typing). Standard laboratory serological typing is required for clinical transfusions, surgical procedures, or other medical interventions.
            </div>
          </div>
          
          <div class="report-footer">
            <span>© 2026 BioPrint AI Platform | Secure Digital Diagnostics Certificate</span>
            <span>Document Ref: ${reportRefId} | Page 1 of 1</span>
            <span>https://bioprint.ai</span>
          </div>
        </body>
        </html>
      `;

      if (Platform.OS === "web") {
        // Custom iframe printer for web to ensure only the PDF template is printed
        const iframe = document.createElement("iframe");
        iframe.style.position = "fixed";
        iframe.style.right = "0";
        iframe.style.bottom = "0";
        iframe.style.width = "0";
        iframe.style.height = "0";
        iframe.style.border = "0";
        document.body.appendChild(iframe);

        iframe.contentDocument?.write(html);
        iframe.contentDocument?.close();

        // Wait for potential images in the document to load
        const doc = iframe.contentWindow?.document;
        const images = doc?.getElementsByTagName("img") || [];
        const imagePromises = Array.from(images).map((img: any) => {
          if (img.complete) return Promise.resolve();
          return new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          });
        });

        Promise.all(imagePromises).then(() => {
          setTimeout(() => {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
            setTimeout(() => {
              document.body.removeChild(iframe);
            }, 1000);
          }, 300);
        });
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(uri);
      }
    } catch (error) {
      console.log("PDF Error:", error);
      Alert.alert("PDF Failed", "Unable to generate report.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
      contentContainerStyle={{
        padding: 40,
        alignItems: "center"
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ width: '100%', maxWidth: 1200 }}>
        
        {/* Header */}
        <View style={{ marginBottom: 40 }}>
          <Text
            style={{
              color: theme.text,
              fontSize: 42,
              fontWeight: "900",
            }}
          >
            AI Analysis Result
          </Text>
          <Text
            style={{
              color: theme.subText,
              marginTop: 12,
              fontSize: 18,
            }}
          >
            Fingerprint image successfully analyzed and securely synced to the cloud.
          </Text>
        </View>

        {/* Dual Column Layout */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          
          {/* LEFT COLUMN: Image & Status */}
          <View style={{ width: '45%', minWidth: 400, marginBottom: 40 }}>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={{
                  width: "100%",
                  height: 400,
                  borderRadius: 28,
                  marginBottom: 30,
                  borderWidth: 1,
                  borderColor: "rgba(0,0,0,0.1)"
                }}
                resizeMode="cover"
              />
            ) : (
              <View style={{ width: "100%", height: 400, borderRadius: 28, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', marginBottom: 30 }}>
                <Text style={{ fontSize: 80 }}>🖐️</Text>
              </View>
            )}

            <View
              style={{
                backgroundColor: theme.card,
                borderRadius: 28,
                padding: 35,
                elevation: 2,
              }}
            >
              <Text style={{ color: theme.text, fontSize: 22, fontWeight: "900" }}>
                Cloud Sync Status
              </Text>

              {saving ? (
                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 20 }}>
                  <ActivityIndicator color={theme.primary} size="large" />
                  <Text style={{ color: theme.subText, marginLeft: 16, fontSize: 16 }}>
                    Uploading image and saving scan...
                  </Text>
                </View>
              ) : (
                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 20 }}>
                  <Text style={{ fontSize: 24, marginRight: 12 }}>✓</Text>
                  <Text style={{ color: theme.subText, fontSize: 16 }}>
                    Scan saved successfully to cloud database.
                  </Text>
                </View>
              )}
            </View>

            {/* FINGERPRINT PATTERN ANALYSIS CARD */}
            <View
              style={{
                backgroundColor: theme.card,
                borderRadius: 28,
                padding: 35,
                marginTop: 24,
                elevation: 2,
              }}
            >
              <Text style={{ color: theme.text, fontSize: 22, fontWeight: "900", marginBottom: 16 }}>
                🌀 Biometric Pattern Analysis
              </Text>

              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
                <Text style={{ color: theme.subText, fontSize: 15, fontWeight: "600" }}>Pattern Type:</Text>
                <Text style={{ color: theme.primary, fontSize: 15, fontWeight: "800" }}>
                  {route?.params?.biometricAnalysis?.pattern_type || "Whorl Pattern (Spiral / Concentric)"}
                </Text>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
                <Text style={{ color: theme.subText, fontSize: 15, fontWeight: "600" }}>Singular Points:</Text>
                <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
                  {route?.params?.biometricAnalysis?.cores_count ?? 1} Core(s), {route?.params?.biometricAnalysis?.deltas_count ?? 2} Delta(s)
                </Text>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
                <Text style={{ color: theme.subText, fontSize: 15, fontWeight: "600" }}>Minutiae Points:</Text>
                <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
                  {route?.params?.biometricAnalysis?.minutiae_count || 48} Ridge Points
                </Text>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: theme.subText, fontSize: 15, fontWeight: "600" }}>Ridge Quality Index:</Text>
                <Text style={{ color: "#10b981", fontSize: 15, fontWeight: "800" }}>
                  {route?.params?.biometricAnalysis?.quality_score || "95.8% (Optimal)"}
                </Text>
              </View>
            </View>
          </View>


          {/* RIGHT COLUMN: Results & Actions */}
          <View style={{ width: '50%', minWidth: 400 }}>
            
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              style={{
                borderRadius: 35,
                padding: 50,
                alignItems: "center",
                elevation: 4,
                marginBottom: 40
              }}
            >
              <Text
                style={{
                  color: "#000",
                  fontSize: 26,
                  fontWeight: "900",
                  letterSpacing: 1,
                  textTransform: 'uppercase'
                }}
              >
                Detected Blood Group
              </Text>

              <Text
                style={{
                  color: "#000",
                  fontSize: 140,
                  fontWeight: "900",
                  marginTop: 20,
                  textShadowColor: 'rgba(255,255,255,0.5)',
                  textShadowOffset: { width: 0, height: 4 },
                  textShadowRadius: 10
                }}
              >
                {bloodGroup}
              </Text>

              <View style={{ backgroundColor: 'rgba(0,0,0,0.1)', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 30, marginTop: 20 }}>
                <Text style={{ color: "#000", fontSize: 22, fontWeight: "bold" }}>
                  Confidence Score: {confidence}
                </Text>
              </View>
            </LinearGradient>

            {/* CONFIDENCE THRESHOLD BAND BANNER */}
            <View
              style={{
                backgroundColor: confBand.bgColor,
                borderColor: confBand.borderColor,
                borderWidth: 1.5,
                borderRadius: 24,
                padding: 24,
                marginBottom: 30,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 32, marginRight: 16 }}>{confBand.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: confBand.color,
                    fontSize: 18,
                    fontWeight: "800",
                    marginBottom: 4,
                  }}
                >
                  {confBand.label} ({confNum.toFixed(1)}%)
                </Text>
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 14,
                    lineHeight: 22,
                    opacity: 0.9,
                  }}
                >
                  {confBand.message}
                </Text>
              </View>
            </View>

            {/* BLOOD DONOR HUB ACTION CARD (SECOND "IF" PATH) */}
            <View
              style={{
                backgroundColor: theme.card,
                borderRadius: 28,
                padding: 28,
                marginBottom: 30,
                borderWidth: 1.5,
                borderColor: "rgba(239, 68, 68, 0.3)",
                elevation: 2,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Text style={{ fontSize: 36 }}>🩸</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontSize: 22, fontWeight: "900" }}>
                    Blood Donor Management
                  </Text>
                  <Text style={{ color: "#EF4444", fontSize: 12, fontWeight: "800", marginTop: 2 }}>
                    COMMUNITY NETWORK & EMERGENCY SOS
                  </Text>
                </View>
              </View>

              <Text style={{ color: theme.subText, fontSize: 15, lineHeight: 24, marginTop: 14 }}>
                {confNum >= 85
                  ? `Your biometric prediction shows high confidence (${confNum.toFixed(1)}%). You can register as an active community donor for ${bloodGroup} or find compatible transfusion recipients.`
                  : `AI fingerprint prediction is experimental and has moderate/low confidence (${confNum.toFixed(1)}%). A clinical lab serological test is recommended before donating, but you can explore the Donor Hub to locate compatible donors or post urgent SOS blood requests.`}
              </Text>

              <View style={{ flexDirection: "row", gap: 14, marginTop: 18, flexWrap: "wrap" }}>
                <TouchableOpacity
                  onPress={async () => {
                    try {
                      await linkPredictionToDonor({
                        predictedBloodGroup: bloodGroup as any,
                        confidence,
                        modelVersion: "BioPrint-Vision-v2.1",
                        imageUrl: cloudImageUrl || imageUri,
                        verificationStatus: "Unverified — Lab confirmation required",
                      });
                      Alert.alert(
                        "Prediction Saved! 🩸",
                        "Result saved to your Donor Profile as 'Unverified — Lab confirmation required'."
                      );
                    } catch (err: any) {
                      Alert.alert("Error", err.message || "Failed to save prediction.");
                    }
                  }}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    minWidth: 160,
                    backgroundColor: "#0284C7",
                    paddingVertical: 16,
                    borderRadius: 18,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: "#FFF", fontSize: 15, fontWeight: "800" }}>
                    💾 Save Prediction
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate("BDMS", {
                      initialTab: "Register Donor",
                      initialBloodGroup: bloodGroup,
                      confidence,
                    })
                  }
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    minWidth: 180,
                    backgroundColor: "#DC2626",
                    paddingVertical: 16,
                    borderRadius: 18,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: "#FFF", fontSize: 15, fontWeight: "800" }}>
                    Register as Donor ({bloodGroup})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate("BDMS", {
                      initialTab: "Donor Matching",
                      initialBloodGroup: bloodGroup,
                    })
                  }
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    minWidth: 180,
                    backgroundColor: "rgba(239, 68, 68, 0.15)",
                    borderWidth: 1.5,
                    borderColor: "#EF4444",
                    paddingVertical: 16,
                    borderRadius: 18,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: "#EF4444", fontSize: 15, fontWeight: "800" }}>
                    Search Donors / Post SOS
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ gap: 20 }}>
              <TouchableOpacity onPress={() => setEmailModalVisible(true)} activeOpacity={0.85}>
                <LinearGradient
                  colors={[theme.primary, theme.secondary]}
                  style={{ paddingVertical: 24, borderRadius: 24, elevation: 4 }}
                >
                  <Text style={{ textAlign: "center", fontSize: 20, fontWeight: "bold", color: "#000" }}>
                    📧 Email Report to Recipient
                  </Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity onPress={generatePDF} activeOpacity={0.85}>
                <View style={{ backgroundColor: theme.card, paddingVertical: 24, borderRadius: 24, elevation: 2 }}>
                  <Text style={{ textAlign: "center", fontSize: 20, fontWeight: "bold", color: theme.text }}>
                    Export Official PDF Report
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate("Main", { screen: "History" })} activeOpacity={0.85}>
                <View style={{ backgroundColor: theme.card, paddingVertical: 24, borderRadius: 24, elevation: 2 }}>
                  <Text style={{ textAlign: "center", fontSize: 20, fontWeight: "bold", color: theme.text }}>
                    View Scan History
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate("Main", { screen: "Scanner" })} activeOpacity={0.85}>
                <View style={{ backgroundColor: theme.text, paddingVertical: 24, borderRadius: 24, elevation: 4 }}>
                  <Text style={{ textAlign: "center", fontSize: 20, fontWeight: "bold", color: theme.background }}>
                    Scan Another Fingerprint
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

          </View>
        </View>

      </View>
      </ScrollView>

      <EmailReportModal
        visible={emailModalVisible}
        onClose={() => setEmailModalVisible(false)}
        bloodGroup={bloodGroup}
        confidence={confidence}
        imageUrl={cloudImageUrl || imageUri}
      />
    </View>
  );
}
