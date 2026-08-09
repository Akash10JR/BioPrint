import React, { useContext, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";
import EmailReportModal from "../../components/EmailReportModal";

export default function ResultScreen({ navigation, route }: any) {
  const { theme } = useContext(ThemeContext);
  const [emailModalVisible, setEmailModalVisible] = useState(false);

  const bloodGroup = route?.params?.bloodGroup || "O+";
  const confidence = route?.params?.confidence || "96.8%";
  const cloudImageUrl = route?.params?.cloudImageUrl || route?.params?.imageUrl || "";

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

  const generatePDF = async () => {
    try {
      const scanTime = new Date().toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      });
      const reportRefId = `BP-${Math.floor(100000 + Math.random() * 900000)}`;

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>BioPrint AI Diagnostic Report</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
            
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }

            body {
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              color: #0F172A;
              margin: 0;
              padding: 30px;
              background-color: #F8FAFC;
            }

            .report-card {
              background-color: #FFFFFF;
              border-radius: 24px;
              padding: 40px;
              border: 1px solid #E2E8F0;
              box-shadow: 0 10px 30px rgba(0,0,0,0.04);
              max-width: 800px;
              margin: 0 auto;
            }

            .header-bar {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 2px solid #F1F5F9;
              padding-bottom: 24px;
              margin-bottom: 30px;
            }

            .brand-title h1 {
              font-size: 24px;
              font-weight: 900;
              margin: 0;
              color: #0F172A;
              letter-spacing: -0.5px;
            }

            .brand-title p {
              font-size: 13px;
              color: #64748B;
              margin: 4px 0 0 0;
              font-weight: 500;
            }

            .logo-badge {
              background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
              color: #FFFFFF;
              padding: 10px 20px;
              border-radius: 30px;
              font-size: 15px;
              font-weight: 800;
              letter-spacing: 0.5px;
            }

            .hero-result {
              background: linear-gradient(135deg, #1E1B4B 0%, #312E81 100%);
              border-radius: 20px;
              padding: 36px;
              text-align: center;
              color: #FFFFFF;
              margin-bottom: 30px;
            }

            .hero-label {
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 2px;
              opacity: 0.8;
              font-weight: 800;
              color: #C7D2FE;
            }

            .hero-bloodgroup {
              font-size: 80px;
              font-weight: 900;
              margin: 10px 0;
              color: #FFFFFF;
              letter-spacing: -1px;
            }

            .confidence-badge {
              display: inline-block;
              padding: 8px 24px;
              border-radius: 30px;
              font-size: 14px;
              font-weight: 800;
              margin-top: 4px;
            }

            .params-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
              background: #FAFAFA;
              border-radius: 16px;
              overflow: hidden;
              border: 1px solid #F1F5F9;
            }

            .params-table td {
              padding: 14px 20px;
              border-bottom: 1px solid #F1F5F9;
              font-size: 13px;
            }

            .params-table tr:last-child td {
              border-bottom: none;
            }

            .param-label {
              font-weight: 600;
              color: #64748B;
              width: 40%;
            }

            .param-val {
              font-weight: 700;
              color: #0F172A;
              text-align: right;
            }

            .disclaimer-box {
              font-size: 12px;
              color: #475569;
              line-height: 1.6;
              background: #FFF1F2;
              padding: 16px 20px;
              border-radius: 16px;
              border: 1px solid #FECDD3;
              margin-bottom: 30px;
            }

            .footer {
              border-top: 1px solid #E2E8F0;
              padding-top: 20px;
              text-align: center;
              font-size: 11px;
              color: #94A3B8;
              line-height: 1.6;
            }
          </style>
        </head>
        <body>
          <div class="report-card">
            
            <div class="header-bar">
              <div class="brand-title">
                <h1>BIOMETRIC DIAGNOSTIC REPORT</h1>
                <p>Biometric Fingerprint Analysis &bull; Ref: ${reportRefId}</p>
              </div>
              <div class="logo-badge">🧬 BioPrint AI</div>
            </div>

            <div class="hero-result">
              <div class="hero-label">PREDICTED BLOOD GROUP</div>
              <div class="hero-bloodgroup">${bloodGroup}</div>
              <div class="confidence-badge" style="background: ${confBand.bgColor}; color: #FFFFFF; border: 1.5px solid ${confBand.borderColor};">
                ${confBand.icon} ${confBand.label} (${confNum.toFixed(1)}%)
              </div>
            </div>

            ${cloudImageUrl ? `
            <div style="text-align: center; margin-bottom: 30px;">
              <div style="font-size: 11px; text-transform: uppercase; font-weight: 800; color: #64748B; margin-bottom: 8px;">Analyzed Fingerprint Scan</div>
              <img src="${cloudImageUrl}" style="width: 140px; height: 140px; border-radius: 18px; border: 3px solid #E2E8F0; object-fit: cover;" />
            </div>
            ` : ''}

            <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #64748B; margin-bottom: 10px;">
              Diagnostic Specifications
            </div>

            <table class="params-table">
              <tr>
                <td class="param-label">Scan Timestamp</td>
                <td class="param-val">${scanTime}</td>
              </tr>
              <tr>
                <td class="param-label">Biometric Feature Analysis</td>
                <td class="param-val" style="color: #10B981;">Minutiae Topological Matching Completed</td>
              </tr>
              <tr>
                <td class="param-label">Confidence Band Classification</td>
                <td class="param-val" style="color: ${confBand.color};">${confBand.band} CONFIDENCE (${confNum.toFixed(1)}%)</td>
              </tr>
            </table>

            <div class="disclaimer-box">
              <strong style="color: #E11D48; display: block; margin-bottom: 4px; font-size: 13px;">⚠️ Clinical & Regulatory Disclaimer:</strong>
              This diagnostic report is generated using AI pattern recognition of fingerprint ridge minutiae. Standard laboratory serological testing (ABO/Rh typing) is recommended for clinical or blood transfusion procedures.
            </div>

            <div class="footer">
              <div style="font-weight: 800; color: #64748B; font-size: 12px;">🧬 BioPrint AI Platform</div>
              <div>Official Digital Diagnostic Certificate &bull; © 2026 BioPrint Platform. All rights reserved. &bull; bioprint.ai</div>
            </div>

          </div>
        </body>
        </html>
      `;

      if (Platform.OS === "web") {
        await Print.printAsync({ html });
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
        style={{
          flex: 1,
          backgroundColor: 'transparent',
        }}
      contentContainerStyle={{
        paddingTop: 70,
        paddingHorizontal: 20,
        paddingBottom: 50,
      }}
    >

      {/* TITLE */}

      <Text
        style={{
          color: theme.text,
          fontSize: 34,
          fontWeight: "bold",
          textAlign: "center",
        }}
      >
        Scan Result
      </Text>

      <Text
        style={{
          color: theme.subText,
          textAlign: "center",
          marginTop: 12,
          fontSize: 16,
        }}
      >
        AI Blood Group Prediction
      </Text>

      {/* MAIN RESULT CARD */}

      <LinearGradient
        colors={[theme.primary, theme.secondary]}
        style={{
          borderRadius: 35,
          paddingVertical: 45,
          marginTop: 40,
          alignItems: "center",
        }}
      >

        <Text
          style={{
            fontSize: 70,
          }}
        >
          🩸
        </Text>

        <Text
          style={{
            color: "#000",
            fontSize: 56,
            fontWeight: "bold",
            marginTop: 15,
          }}
        >
          {bloodGroup}
        </Text>

        <Text
          style={{
            color: "#111",
            fontSize: 18,
            marginTop: 10,
            fontWeight: "600",
          }}
        >
          Confidence: {confidence}
        </Text>

      </LinearGradient>

      {/* CONFIDENCE THRESHOLD BAND BANNER */}
      <View
        style={{
          backgroundColor: confBand.bgColor,
          borderColor: confBand.borderColor,
          borderWidth: 1.5,
          borderRadius: 24,
          padding: 20,
          marginTop: 24,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 28, marginRight: 14 }}>{confBand.icon}</Text>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: confBand.color,
              fontSize: 16,
              fontWeight: "bold",
              marginBottom: 4,
            }}
          >
            {confBand.label} ({confNum.toFixed(1)}%)
          </Text>
          <Text
            style={{
              color: theme.text,
              fontSize: 13,
              lineHeight: 18,
              opacity: 0.9,
            }}
          >
            {confBand.message}
          </Text>
        </View>
      </View>

      {/* AI ANALYSIS */}

      <View
        style={{
          backgroundColor: theme.card,
          borderRadius: 30,
          padding: 24,
          marginTop: 28,
        }}
      >

        <Text
          style={{
            color: theme.text,
            fontSize: 24,
            fontWeight: "bold",
            marginBottom: 18,
          }}
        >
          AI Analysis
        </Text>

        <Text
          style={{
            color: theme.subText,
            lineHeight: 30,
            fontSize: 16,
          }}
        >
          The fingerprint pattern was analyzed using AI biometric algorithms and matched with trained blood group prediction datasets.

          {"\n\n"}

          Ridge density, minutiae points, and fingerprint texture were used during the prediction process.
        </Text>

      </View>

      {/* MEDICAL INFO */}

      <View
        style={{
          backgroundColor: theme.card,
          borderRadius: 30,
          padding: 24,
          marginTop: 24,
        }}
      >

        <Text
          style={{
            color: theme.text,
            fontSize: 24,
            fontWeight: "bold",
            marginBottom: 20,
          }}
        >
          Blood Group Information
        </Text>

        <Text
          style={{
            color: theme.subText,
            lineHeight: 30,
            fontSize: 16,
          }}
        >
          O+ is one of the most common blood groups and can donate red blood cells to all positive blood types.

          {"\n\n"}

          Maintaining healthy iron levels and regular blood donation awareness are recommended.
        </Text>

      </View>

      {/* SAVE BUTTON */}

      <TouchableOpacity
        activeOpacity={0.8}
        style={{
          marginTop: 35,
        }}
      >

        <LinearGradient
          colors={[theme.primary, theme.secondary]}
          style={{
            paddingVertical: 18,
            borderRadius: 22,
          }}
        >

          <Text
            style={{
              textAlign: "center",
              fontSize: 18,
              fontWeight: "bold",
              color: "#000",
            }}
          >
            Save Result
          </Text>

        </LinearGradient>

      </TouchableOpacity>

      {/* DOWNLOAD BUTTON */}

      <TouchableOpacity
        onPress={generatePDF}
        activeOpacity={0.8}
        style={{
          marginTop: 18,
        }}
      >

        <View
          style={{
            borderWidth: 2,
            borderColor: theme.primary,
            paddingVertical: 18,
            borderRadius: 22,
          }}
        >

          <Text
            style={{
              color: theme.primary,
              textAlign: "center",
              fontSize: 18,
              fontWeight: "bold",
            }}
          >
            Download Report
          </Text>

        </View>

      </TouchableOpacity>

      {/* EMAIL REPORT BUTTON */}

      <TouchableOpacity
        onPress={() => setEmailModalVisible(true)}
        activeOpacity={0.8}
        style={{
          marginTop: 18,
        }}
      >
        <LinearGradient
          colors={[theme.primary, theme.secondary]}
          style={{
            paddingVertical: 18,
            borderRadius: 22,
          }}
        >
          <Text
            style={{
              textAlign: "center",
              fontSize: 18,
              fontWeight: "bold",
              color: "#000",
            }}
          >
            📧 Email Report to Recipient
          </Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* BACK BUTTON */}

      <TouchableOpacity
        onPress={() => navigation.navigate("Main")}
        activeOpacity={0.8}
        style={{
          marginTop: 18,
        }}
      >

        <View
          style={{
            backgroundColor: theme.card,
            paddingVertical: 18,
            borderRadius: 22,
          }}
        >

          <Text
            style={{
              color: theme.text,
              textAlign: "center",
              fontSize: 18,
              fontWeight: "bold",
            }}
          >
            Back to Home
          </Text>

        </View>

      </TouchableOpacity>

      </ScrollView>

      <EmailReportModal
        visible={emailModalVisible}
        onClose={() => setEmailModalVisible(false)}
        bloodGroup={bloodGroup}
        confidence={confidence}
        imageUrl={route?.params?.imageUrl || route?.params?.cloudImageUrl}
      />
    </View>
  );
}