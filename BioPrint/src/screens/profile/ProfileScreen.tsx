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
import { Feather } from "@expo/vector-icons";

import * as ImagePicker from "expo-image-picker";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import {
  signOut,
} from "firebase/auth";

import { LinearGradient } from "expo-linear-gradient";

import { ThemeContext } from "../../context/ThemeContext";
import { auth, db } from "../../config/firebase";
import { getUserScanHistory } from "../../services/scanService";
import AmbientBackground from "../../components/AmbientBackground";

export default function ProfileScreen({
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
      console.log("Profile loading failed:", error);
      // Ensure we don't crash if network or auth fails completely
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow gallery access to add a profile photo."
        );
        return;
      }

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
      Alert.alert(
        "Image Failed",
        "Unable to select profile photo."
      );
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
      Alert.alert(
        "Logout Failed",
        "Please try again."
      );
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

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={{ padding: 24, paddingTop: 60, paddingBottom: 150 }}
        showsVerticalScrollIndicator={false}
      >
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        activeOpacity={0.8}
        style={{
          width: 50,
          height: 50,
          borderRadius: 16,
          backgroundColor: cardColor,
          justifyContent: "center",
          alignItems: "center",
          elevation: 2,
          marginBottom: 20,
          borderWidth: 1,
          borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"
        }}
      >
        <Feather name="chevron-left" size={26} color={textColor} />
      </TouchableOpacity>

      <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>

      <LinearGradient
        colors={[
          "#111827",
          "#374151",
        ]}
        style={{
          borderRadius: 36,
          padding: 28,
          marginTop: 25,
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          onPress={pickImage}
          activeOpacity={0.8}
        >
          <View
            style={{
              width: 122,
              height: 122,
              borderRadius: 61,
              backgroundColor: "#fff",
              justifyContent: "center",
              alignItems: "center",
              overflow: "hidden",
              borderWidth: 4,
              borderColor: "#000",
            }}
          >
            {profileImage ? (
              <Image
                source={{
                  uri: profileImage,
                }}
                style={{
                  width: 122,
                  height: 122,
                }}
                resizeMode="cover"
              />
            ) : (
              <Text
                style={{
                  fontSize: 56,
                }}
              >
                👤
              </Text>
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
              backgroundColor: "#000",
              justifyContent: "center",
              alignItems: "center",
              borderWidth: 2,
              borderColor: "#fff",
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 18,
              }}
            >
              📷
            </Text>
          </View>
        </TouchableOpacity>

        <Text
          style={{
            color: "#fff",
            fontSize: 30,
            fontWeight: "bold",
            marginTop: 18,
            textAlign: "center",
          }}
        >
          {name}
        </Text>

        <Text
          style={{
            color: "#E5E7EB",
            fontSize: 15,
            marginTop: 8,
            textAlign: "center",
          }}
        >
          {email || "No email found"}
        </Text>

        <View
          style={{
            backgroundColor: "#fff",
            paddingHorizontal: 20,
            paddingVertical: 9,
            borderRadius: 20,
            marginTop: 18,
          }}
        >
          <Text
            style={{
              color: "#000",
              fontWeight: "bold",
            }}
          >
            Account {status}
          </Text>
        </View>
      </LinearGradient>

      <View
        style={{
          flexDirection: "row",
          justifyContent:
            "space-between",
          marginTop: 24,
        }}
      >
        <View
          style={{
            width: "31%",
            backgroundColor:
              cardColor,
            borderRadius: 24,
            paddingVertical: 22,
            alignItems: "center",
            elevation: 4,
          }}
        >
          <Text
            style={{
              fontSize: 30,
              fontWeight: "bold",
              color: textColor,
            }}
          >
            {totalScans}
          </Text>

          <Text
            style={{
              color: subTextColor,
              marginTop: 8,
              textAlign: "center",
              fontSize: 12,
              fontWeight: "600",
            }}
          >
            Scans
          </Text>
        </View>

        <View
          style={{
            width: "31%",
            backgroundColor:
              cardColor,
            borderRadius: 24,
            paddingVertical: 22,
            alignItems: "center",
            elevation: 4,
          }}
        >
          <Text
            style={{
              fontSize: 30,
              fontWeight: "bold",
              color: textColor,
            }}
          >
            {latestResult}
          </Text>

          <Text
            style={{
              color: subTextColor,
              marginTop: 8,
              textAlign: "center",
              fontSize: 12,
              fontWeight: "600",
            }}
          >
            Latest
          </Text>
        </View>

        <View
          style={{
            width: "31%",
            backgroundColor:
              cardColor,
            borderRadius: 24,
            paddingVertical: 22,
            alignItems: "center",
            elevation: 4,
          }}
        >
          <Text
            style={{
              fontSize: 30,
              fontWeight: "bold",
              color: textColor,
            }}
          >
            91%
          </Text>

          <Text
            style={{
              color: subTextColor,
              marginTop: 8,
              textAlign: "center",
              fontSize: 12,
              fontWeight: "600",
            }}
          >
            Accuracy
          </Text>
        </View>
      </View>

      <View
        style={{
          backgroundColor:
            cardColor,
          borderRadius: 30,
          padding: 24,
          marginTop: 26,
          elevation: 4,
        }}
      >
        <Text
          style={{
            color: textColor,
            fontSize: 22,
            fontWeight: "bold",
          }}
        >
          Account Details
        </Text>

        <Text
          style={{
            color: subTextColor,
            marginTop: 20,
            fontSize: 16,
            lineHeight: 26,
          }}
        >
          👤 Name: {name}
        </Text>

        <Text
          style={{
            color: subTextColor,
            marginTop: 14,
            fontSize: 16,
            lineHeight: 26,
          }}
        >
          📧 Email:{" "}
          {email || "Not available"}
        </Text>

        <Text
          style={{
            color: subTextColor,
            marginTop: 14,
            fontSize: 16,
            lineHeight: 26,
          }}
        >
          🔐 Status: {status}
        </Text>
      </View>

      <View
        style={{
          backgroundColor:
            cardColor,
          borderRadius: 30,
          padding: 24,
          marginTop: 24,
          elevation: 4,
        }}
      >
        <Text
          style={{
            color: textColor,
            fontSize: 22,
            fontWeight: "bold",
          }}
        >
          Health Summary
        </Text>

        <Text
          style={{
            color: subTextColor,
            marginTop: 18,
            fontSize: 16,
            lineHeight: 28,
          }}
        >
          Your scan history and latest blood
          group prediction can be viewed
          anytime from the history section.
        </Text>
      </View>

      <TouchableOpacity
        onPress={handleLogout}
        activeOpacity={0.85}
        style={{
          marginTop: 30,
          backgroundColor: theme.primary,
          paddingVertical: 18,
          borderRadius: 24,
          alignItems: "center",
          elevation: 5,
        }}
      >
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 18,
            fontWeight: "bold",
          }}
        >
          Logout
        </Text>
      </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}