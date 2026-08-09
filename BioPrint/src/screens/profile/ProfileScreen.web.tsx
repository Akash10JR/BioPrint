import React, {
  useContext,
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import {
  signOut,
} from "firebase/auth";

import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";

import { ThemeContext } from "../../context/ThemeContext";
import { auth, db } from "../../config/firebase";
import { getUserScanHistory } from "../../services/scanService";
import AmbientBackground from "../../components/AmbientBackground";

export default function ProfileScreenWeb({
  navigation,
}: any) {
  const { theme, darkMode } =
    useContext(ThemeContext);

  const isDark = darkMode;

  const textColor = isDark
    ? "#FFFFFF"
    : "#000000";

  const subTextColor = isDark
    ? "#CBD5E1"
    : "#64748B";

  const cardColor = isDark
    ? "#1E293B"
    : theme.card;

  const [name, setName] =
    useState("User");

  const [email, setEmail] =
    useState("");

  const [status, setStatus] =
    useState("Active");

  const [totalScans, setTotalScans] =
    useState(0);

  const [latestResult, setLatestResult] =
    useState("N/A");

  const [profileImage, setProfileImage] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const loadProfile = async () => {
    try {
      const user =
        auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      setEmail(user.email || "");

      setStatus(
        user.emailVerified
          ? "Verified"
          : "Active"
      );

      const userDoc = await getDoc(
        doc(db, "users", user.uid)
      );

      if (userDoc.exists()) {
        const data = userDoc.data();

        setName(
          data.name ||
            user.displayName ||
            user.email?.split("@")[0] ||
            "User"
        );

        if (data.profileImage) {
          setProfileImage(
            data.profileImage
          );
        }
      } else {
        setName(
          user.displayName ||
            user.email?.split("@")[0] ||
            "User"
        );
      }

      const scans =
        await getUserScanHistory(
          user.uid
        );

      setTotalScans(scans.length);

      if (scans.length > 0) {
        setLatestResult(
          scans[0].bloodGroup ||
            "N/A"
        );
      }
    } catch (error) {
      console.log(
        "Profile loading failed:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      // On web, we don't need to request permissions explicitly
      // launchImageLibraryAsync will automatically open the file picker

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 1,
        });

      if (!result.canceled) {
        setProfileImage(
          result.assets[0].uri
        );
      }
    } catch (error) {
      console.log("Image selection failed:", error);
      alert("Unable to select profile photo.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);

      navigation.reset({
        index: 0,
        routes: [
          {
            name: "Login",
          },
        ],
      });
    } catch (error) {
      console.log("Logout failed:", error);
      alert("Logout Failed. Please try again.");
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor:
            theme.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator
          size="large"
          color={textColor}
        />

        <Text
          style={{
            color: textColor,
            marginTop: 16,
          }}
        >
          Loading profile...
        </Text>
      </View>
    );
  }

  const profileGradient = (isDark
    ? ["#1E293B", "#0F172A"]
    : ["#FFFFFF", "#F8FAFC"]) as [string, string];

  const borderCol = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
  const shadowStyle = isDark
    ? {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 6,
      }
    : {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
      };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={{ padding: 40, alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
      <View style={{ width: '100%', maxWidth: 1100 }}>
        
        {/* Header Navigation / Back button */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 25,
            paddingVertical: 10,
            paddingHorizontal: 16,
            borderRadius: 12,
            backgroundColor: cardColor,
            alignSelf: 'flex-start',
            borderWidth: 1,
            borderColor: borderCol,
            ...shadowStyle
          }}
        >
          <Feather name="arrow-left" size={16} color={textColor} style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 14, color: textColor, fontWeight: '600' }}>Back to Dashboard</Text>
        </TouchableOpacity>

        {/* Page Title Section */}
        <View style={{ marginBottom: 35 }}>
          <Text style={{ fontSize: 36, fontWeight: "900", color: textColor, letterSpacing: -0.5 }}>
            Settings & Profile
          </Text>
          <Text style={{ fontSize: 16, color: subTextColor, marginTop: 6 }}>
            Manage your personal information, security preferences, and view health analytics.
          </Text>
        </View>

        {/* Desktop Two-Column Layout */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          
          {/* LEFT COLUMN: Profile Hub */}
          <View style={{ width: '32%', minWidth: 300, marginBottom: 30 }}>
            <LinearGradient
              colors={profileGradient}
              style={{
                borderRadius: 28,
                padding: 35,
                alignItems: "center",
                borderWidth: 1,
                borderColor: borderCol,
                ...shadowStyle
              }}
            >
              <TouchableOpacity onPress={pickImage} activeOpacity={0.85}>
                <View
                  style={{
                    width: 130,
                    height: 130,
                    borderRadius: 65,
                    backgroundColor: isDark ? "#1E293B" : "#F1F5F9",
                    justifyContent: "center",
                    alignItems: "center",
                    overflow: "hidden",
                    borderWidth: 3,
                    borderColor: isDark ? "#00E5FF" : "#3B82F6",
                  }}
                >
                  {profileImage ? (
                    <Image
                      source={{ uri: profileImage }}
                      style={{ width: 130, height: 130 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={{ fontSize: 60 }}>👤</Text>
                  )}
                </View>
                <View
                  style={{
                    position: "absolute",
                    bottom: 0,
                    right: 0,
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: isDark ? "#00E5FF" : "#3B82F6",
                    justifyContent: "center",
                    alignItems: "center",
                    borderWidth: 3,
                    borderColor: isDark ? "#0F172A" : "#FFFFFF",
                  }}
                >
                  <Feather name="camera" size={16} color={isDark ? "#000000" : "#FFFFFF"} />
                </View>
              </TouchableOpacity>

              <Text
                style={{
                  color: textColor,
                  fontSize: 26,
                  fontWeight: "800",
                  marginTop: 20,
                  textAlign: "center",
                }}
              >
                {name}
              </Text>

              <Text
                style={{
                  color: subTextColor,
                  fontSize: 14,
                  marginTop: 6,
                  textAlign: "center",
                }}
              >
                {email || "No email found"}
              </Text>

              {/* Status Badge */}
              <View
                style={{
                  backgroundColor: isDark ? "rgba(0, 229, 255, 0.12)" : "rgba(59, 130, 246, 0.1)",
                  paddingHorizontal: 18,
                  paddingVertical: 6,
                  borderRadius: 16,
                  marginTop: 20,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(0, 229, 255, 0.2)" : "rgba(59, 130, 246, 0.15)"
                }}
              >
                <Text style={{ color: isDark ? "#00E5FF" : "#2563EB", fontWeight: "700", fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {status} Account
                </Text>
              </View>

              {/* Sign Out Button - Embedded cleanly in card */}
              <TouchableOpacity
                onPress={handleLogout}
                activeOpacity={0.8}
                style={{
                  marginTop: 35,
                  width: '100%',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: isDark ? "rgba(239, 68, 68, 0.08)" : "rgba(239, 68, 68, 0.05)",
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(239, 68, 68, 0.25)" : "rgba(239, 68, 68, 0.15)",
                  paddingVertical: 14,
                  borderRadius: 16,
                }}
              >
                <Feather name="log-out" size={16} color={isDark ? "#FCA5A5" : "#DC2626"} style={{ marginRight: 8 }} />
                <Text
                  style={{
                    color: isDark ? "#FCA5A5" : "#DC2626",
                    fontSize: 15,
                    fontWeight: "700",
                  }}
                >
                  Sign Out
                </Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>

          {/* RIGHT COLUMN: Data Hub */}
          <View style={{ width: '65%', minWidth: 400 }}>
            
            {/* Stats Row */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 25 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: cardColor,
                  borderRadius: 24,
                  paddingVertical: 24,
                  paddingHorizontal: 20,
                  alignItems: "center",
                  marginRight: 16,
                  borderWidth: 1,
                  borderColor: borderCol,
                  borderTopWidth: 4,
                  borderTopColor: "#3B82F6",
                  ...shadowStyle,
                }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: isDark ? "rgba(59, 130, 246, 0.15)" : "rgba(59, 130, 246, 0.08)", justifyContent: "center", alignItems: "center", marginBottom: 12 }}>
                  <Feather name="activity" size={20} color="#3B82F6" />
                </View>
                <Text style={{ fontSize: 32, fontWeight: "900", color: "#3B82F6" }}>{totalScans}</Text>
                <Text style={{ color: subTextColor, marginTop: 8, fontSize: 12, fontWeight: "700", textTransform: 'uppercase', letterSpacing: 0.8 }}>Total Scans</Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: cardColor,
                  borderRadius: 24,
                  paddingVertical: 24,
                  paddingHorizontal: 20,
                  alignItems: "center",
                  marginRight: 16,
                  borderWidth: 1,
                  borderColor: borderCol,
                  borderTopWidth: 4,
                  borderTopColor: "#8B5CF6",
                  ...shadowStyle,
                }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: isDark ? "rgba(139, 92, 246, 0.15)" : "rgba(139, 92, 246, 0.08)", justifyContent: "center", alignItems: "center", marginBottom: 12 }}>
                  <Feather name="droplet" size={20} color="#8B5CF6" />
                </View>
                <Text style={{ fontSize: 32, fontWeight: "900", color: "#8B5CF6" }}>{latestResult}</Text>
                <Text style={{ color: subTextColor, marginTop: 8, fontSize: 12, fontWeight: "700", textTransform: 'uppercase', letterSpacing: 0.8 }}>Latest Result</Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: cardColor,
                  borderRadius: 24,
                  paddingVertical: 24,
                  paddingHorizontal: 20,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: borderCol,
                  borderTopWidth: 4,
                  borderTopColor: "#10B981",
                  ...shadowStyle,
                }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: isDark ? "rgba(16, 185, 129, 0.15)" : "rgba(16, 185, 129, 0.08)", justifyContent: "center", alignItems: "center", marginBottom: 12 }}>
                  <Feather name="award" size={20} color="#10B981" />
                </View>
                <Text style={{ fontSize: 32, fontWeight: "900", color: "#10B981" }}>91%</Text>
                <Text style={{ color: subTextColor, marginTop: 8, fontSize: 12, fontWeight: "700", textTransform: 'uppercase', letterSpacing: 0.8 }}>Avg Accuracy</Text>
              </View>
            </View>

            {/* Account Details */}
            <View
              style={{
                backgroundColor: cardColor,
                borderRadius: 24,
                padding: 35,
                marginBottom: 25,
                borderWidth: 1,
                borderColor: borderCol,
                ...shadowStyle,
              }}
            >
              <Text style={{ color: textColor, fontSize: 22, fontWeight: "800", marginBottom: 25 }}>
                Account Details
              </Text>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingBottom: 16,
                marginBottom: 16,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"
              }}>
                <Feather name="user" size={18} color={subTextColor} style={{ marginRight: 15, width: 20 }} />
                <Text style={{ color: subTextColor, fontSize: 16, width: 120 }}>Full Name</Text>
                <Text style={{ color: textColor, fontSize: 16, fontWeight: '600' }}>{name}</Text>
              </View>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingBottom: 16,
                marginBottom: 16,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"
              }}>
                <Feather name="mail" size={18} color={subTextColor} style={{ marginRight: 15, width: 20 }} />
                <Text style={{ color: subTextColor, fontSize: 16, width: 120 }}>Email Address</Text>
                <Text style={{ color: textColor, fontSize: 16, fontWeight: '600' }}>{email || "Not available"}</Text>
              </View>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center'
              }}>
                <Feather name="shield" size={18} color={subTextColor} style={{ marginRight: 15, width: 20 }} />
                <Text style={{ color: subTextColor, fontSize: 16, width: 120 }}>Account Status</Text>
                <View style={{
                  backgroundColor: status === "Verified" || status === "Active" ? "rgba(16, 185, 129, 0.12)" : "rgba(245, 158, 11, 0.12)",
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}>
                  <Text style={{
                    color: status === "Verified" || status === "Active" ? "#10B981" : "#F59E0B",
                    fontSize: 14,
                    fontWeight: '700'
                  }}>{status}</Text>
                </View>
              </View>
            </View>

            {/* Health Summary */}
            <View
              style={{
                backgroundColor: cardColor,
                borderRadius: 24,
                padding: 35,
                borderWidth: 1,
                borderColor: borderCol,
                ...shadowStyle,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 15 }}>
                <Feather name="heart" size={20} color="#EF4444" style={{ marginRight: 10 }} />
                <Text style={{ color: textColor, fontSize: 22, fontWeight: "800" }}>
                  Health Summary
                </Text>
              </View>

              <Text style={{ color: subTextColor, fontSize: 16, lineHeight: 26 }}>
                Your scan history and latest blood group predictions are automatically synced across devices. Use the History tab on your Dashboard to export your AI-generated PDF reports.
              </Text>
            </View>

          </View>
        </View>

      </View>
      </ScrollView>
    </View>
  );
}
