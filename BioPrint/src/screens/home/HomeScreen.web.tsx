import React, {
  useCallback,
  useContext,
  useState,
} from "react";

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { doc, getDoc } from "firebase/firestore";

import { ThemeContext } from "../../context/ThemeContext";
import { auth, db } from "../../config/firebase";
import { getUserScanHistory } from "../../services/scanService";
import AmbientBackground from "../../components/AmbientBackground";

export default function HomeScreenWeb({ navigation }: any) {
  const { theme, darkMode } = useContext(ThemeContext);

  const isDark = darkMode;
  const textColor = theme.text;
  const subTextColor = theme.subText;
  const cardColor = theme.card;

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("User");
  const [totalScans, setTotalScans] = useState(0);
  const [latestResult, setLatestResult] = useState("N/A");
  const [latestConfidence, setLatestConfidence] = useState("N/A");

  const loadHomeData = async () => {
    try {
      setLoading(true);

      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      const userDoc = await getDoc(doc(db, "users", user.uid));

      if (userDoc.exists()) {
        const data = userDoc.data();
        setName(
          data.name ||
            user.displayName ||
            user.email?.split("@")[0] ||
            "User"
        );
      } else {
        setName(user.displayName || user.email?.split("@")[0] || "User");
      }

      const scans = await getUserScanHistory(user.uid);

      setTotalScans(scans.length);

      if (scans.length > 0) {
        setLatestResult(scans[0].bloodGroup || "N/A");
        setLatestConfidence(scans[0].confidence || "N/A");
      } else {
        setLatestResult("N/A");
        setLatestConfidence("N/A");
      }
    } catch (error) {
      console.log("Home data loading failed:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [theme])
  );

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={textColor} />
        <Text style={{ color: textColor, marginTop: 16 }}>
          Loading dashboard...
        </Text>
      </View>
    );
  }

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
              color: subTextColor,
              fontSize: 18,
              fontWeight: "600",
            }}
          >
            Welcome Back 👋
          </Text>
          <Text
            style={{
              color: textColor,
              fontSize: 42,
              fontWeight: "900",
              marginTop: 8,
            }}
          >
            {name}
          </Text>
        </View>

        {/* Dual Column Layout */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          
          {/* LEFT COLUMN: Action Hub */}
          <View style={{ width: '48%', minWidth: 400, marginBottom: 40 }}>
            
            <LinearGradient
              colors={["#111827", "#374151"]}
              style={{
                borderRadius: 36,
                padding: 40,
                elevation: 4
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 22,
                  fontWeight: "900",
                }}
              >
                AI Blood Group Result
              </Text>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: 30,
                  marginBottom: 30
                }}
              >
                <View>
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 85,
                      fontWeight: "900",
                    }}
                  >
                    {latestResult}
                  </Text>
                  <Text
                    style={{
                      color: "#E5E7EB",
                      fontSize: 18,
                      fontWeight: "600",
                    }}
                  >
                    Confidence: {latestConfidence}
                  </Text>
                </View>

                <View
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 60,
                    backgroundColor: isDark ? "#334155" : "#FFFFFF",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 60 }}>🧬</Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("Main", {
                    screen: "Scanner",
                  })
                }
                activeOpacity={0.85}
                style={{
                  backgroundColor: theme.primary,
                  paddingVertical: 20,
                  borderRadius: 24,
                }}
              >
                <Text
                  style={{
                    textAlign: "center",
                    color: "#FFFFFF",
                    fontSize: 20,
                    fontWeight: "bold",
                  }}
                >
                  Start New AI Scan
                </Text>
              </TouchableOpacity>
            </LinearGradient>

            <Text
              style={{
                color: textColor,
                fontSize: 26,
                fontWeight: "900",
                marginTop: 40,
                marginBottom: 20
              }}
            >
              Smart Actions
            </Text>

            <View style={{ gap: 20 }}>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("Main", {
                    screen: "Scanner",
                  })
                }
                activeOpacity={0.85}
                style={{
                  backgroundColor: cardColor,
                  borderRadius: 26,
                  padding: 30,
                  flexDirection: "row",
                  alignItems: "center",
                  elevation: 2,
                }}
              >
                <Text style={{ fontSize: 48, marginRight: 24 }}>🖐️</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: textColor, fontSize: 22, fontWeight: "900" }}>
                    Upload Fingerprint
                  </Text>
                  <Text style={{ color: subTextColor, marginTop: 8, fontSize: 16, lineHeight: 24 }}>
                    Scan a fingerprint image and predict blood group instantly.
                  </Text>
                </View>
                <Text style={{ fontSize: 28, color: textColor }}>›</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("Main", {
                    screen: "Donor Hub",
                  })
                }
                activeOpacity={0.85}
                style={{
                  backgroundColor: cardColor,
                  borderRadius: 26,
                  padding: 30,
                  flexDirection: "row",
                  alignItems: "center",
                  elevation: 2,
                  borderWidth: 1.5,
                  borderColor: "rgba(220, 38, 38, 0.3)",
                }}
              >
                <Text style={{ fontSize: 48, marginRight: 24 }}>🩸</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#DC2626", fontSize: 22, fontWeight: "900" }}>
                    Blood Donor Management Hub
                  </Text>
                  <Text style={{ color: subTextColor, marginTop: 8, fontSize: 16, lineHeight: 24 }}>
                    Register donors, track cold storage inventory, verify eligibility, and manage hospital emergency SOS.
                  </Text>
                </View>
                <Text style={{ fontSize: 28, color: "#DC2626" }}>›</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("Main", {
                    screen: "History",
                  })
                }
                activeOpacity={0.85}
                style={{
                  backgroundColor: cardColor,
                  borderRadius: 26,
                  padding: 30,
                  flexDirection: "row",
                  alignItems: "center",
                  elevation: 2,
                }}
              >
                <Text style={{ fontSize: 48, marginRight: 24 }}>📊</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: textColor, fontSize: 22, fontWeight: "900" }}>
                    View Reports
                  </Text>
                  <Text style={{ color: subTextColor, marginTop: 8, fontSize: 16, lineHeight: 24 }}>
                    Check previous scan results and saved predictions.
                  </Text>
                </View>
                <Text style={{ fontSize: 28, color: textColor }}>›</Text>
              </TouchableOpacity>
            </View>
          </View>


          {/* RIGHT COLUMN: Analytics Hub */}
          <View style={{ width: '48%', minWidth: 400 }}>
            
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 30 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: cardColor,
                  borderRadius: 28,
                  paddingVertical: 35,
                  alignItems: "center",
                  marginRight: 20,
                  elevation: 2,
                }}
              >
                <Text style={{ color: textColor, fontSize: 42, fontWeight: "900" }}>{totalScans}</Text>
                <Text style={{ color: subTextColor, fontSize: 14, fontWeight: "700", marginTop: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Scans</Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: cardColor,
                  borderRadius: 28,
                  paddingVertical: 35,
                  alignItems: "center",
                  marginRight: 20,
                  elevation: 2,
                }}
              >
                <Text style={{ color: textColor, fontSize: 42, fontWeight: "900" }}>91%</Text>
                <Text style={{ color: subTextColor, fontSize: 14, fontWeight: "700", marginTop: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Accuracy</Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: cardColor,
                  borderRadius: 28,
                  paddingVertical: 35,
                  alignItems: "center",
                  elevation: 2,
                }}
              >
                <Text style={{ color: textColor, fontSize: 42, fontWeight: "900" }}>2.1s</Text>
                <Text style={{ color: subTextColor, fontSize: 14, fontWeight: "700", marginTop: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Speed</Text>
              </View>
            </View>

            <Text
              style={{
                color: textColor,
                fontSize: 26,
                fontWeight: "900",
                marginTop: 10,
                marginBottom: 20
              }}
            >
              Health Insight
            </Text>

            <View
              style={{
                backgroundColor: cardColor,
                borderRadius: 30,
                padding: 40,
                elevation: 2,
              }}
            >
              <Text
                style={{
                  color: textColor,
                  fontSize: 22,
                  fontWeight: "900",
                  marginBottom: 16
                }}
              >
                Experimental AI Prediction
              </Text>
              <Text style={{ color: subTextColor, fontSize: 16, lineHeight: 28 }}>
                BioPrint uses advanced fingerprint image analysis and deep learning convolutions to estimate blood group patterns. This provides rapid biometric inference at scale. Results are strictly for academic and experimental purposes and should not replace clinical blood typing.
              </Text>
            </View>
          </View>
        </View>

      </View>
      </ScrollView>
    </View>
  );
}
