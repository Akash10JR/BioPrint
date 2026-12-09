import React, { useContext, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { createUserWithEmailAndPassword, sendEmailVerification } from "firebase/auth";
import { setDoc, doc } from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import { signInWithGoogle } from "../../services/authService";
import { ThemeContext } from "../../context/ThemeContext";
import { AuthContext } from "../../context/AuthContext";
import AmbientBackground from "../../components/AmbientBackground";
import { resolveRoleFromEmail, registerDonor } from "../../services/donorService";
import { UserRole } from "../../types/donor";

export default function SignupScreen({ navigation }: any) {
  const { theme, darkMode } = useContext(ThemeContext);
  const { applyRoleForEmail } = useContext(AuthContext);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingSignup, setLoadingSignup] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);
  const isDark = darkMode === true;

  const handleGoogleSignup = async () => {
    setSignupError(null);
    setLoadingGoogle(true);
    const result = await signInWithGoogle();
    setLoadingGoogle(false);
    if (result.success && result.user?.email) {
      await applyRoleForEmail(result.user.email);
      navigation.navigate("Main");
    } else if (result.message && result.message !== "Sign-in cancelled.") {
      setSignupError(result.message);
      if (Platform.OS !== "web") {
        Alert.alert("Google Sign-In Failed", result.message);
      }
    }
  };

  const handleSignup = async () => {
    setSignupError(null);
    const trimmedEmail = email.trim();
    if (!name.trim() || !trimmedEmail || !password) {
      const msg = "Please fill in your full name, email address, and password.";
      setSignupError(msg);
      if (Platform.OS !== "web") Alert.alert("Error", msg);
      return;
    }
    if (!agreeToTerms) {
      const msg = "Please accept the Terms and Conditions and Privacy Policy to continue.";
      setSignupError(msg);
      if (Platform.OS !== "web") Alert.alert("Terms Required", msg);
      return;
    }

    setLoadingSignup(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      const determinedRole = resolveRoleFromEmail(trimmedEmail);

      try {
        await setDoc(doc(db, "users", userCredential.user.uid), {
          name: name.trim(),
          email: trimmedEmail,
          role: determinedRole,
          createdAt: new Date().toISOString(),
        });
      } catch (fsErr) {
        console.warn("Firestore user profile write failed:", fsErr);
      }

      // If registering as a donor, initialize a base donor profile record
      if (determinedRole === "donor") {
        try {
          await registerDonor({
            fullName: name.trim(),
            email: trimmedEmail,
            phone: "",
            dob: "1998-05-15",
            age: 28,
            gender: "Other",
            address: "",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "",
            emergencyContactName: "",
            emergencyContactPhone: "",
            isLabVerified: false,
            medicalConsent: true,
            eligibilityStatus: "ELIGIBLE",
            userId: userCredential.user.uid,
          });
        } catch (dErr) {
          console.warn("Could not auto-register donor record:", dErr);
        }
      }

      await applyRoleForEmail(trimmedEmail, determinedRole);

      try {
        await sendEmailVerification(userCredential.user);
      } catch (_) {}

      if (Platform.OS !== "web") {
        Alert.alert(
          "Account Created! 🎉",
          `Welcome ${name}! You are registered as ${determinedRole.toUpperCase()}.`
        );
      }

      navigation.navigate("Main");
    } catch (error: any) {
      const msg = error?.message || "Signup failed. Please try again.";
      setSignupError(msg);
      if (Platform.OS !== "web") {
        Alert.alert("Signup Failed", msg);
      }
    } finally {
      setLoadingSignup(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
      <AmbientBackground />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Centered Glass Card */}
        <View
          style={{
            backgroundColor: isDark ? "rgba(30, 41, 59, 0.45)" : "rgba(255, 255, 255, 0.65)",
            borderRadius: 28,
            padding: 40,
            borderWidth: 1,
            borderColor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)",
            shadowColor: isDark ? "#000000" : "#0F172A",
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: isDark ? 0.45 : 0.06,
            shadowRadius: 30,
            width: "100%",
            maxWidth: 460,
            // @ts-ignore
            backdropFilter: "blur(20px)",
          }}
        >
          {/* Logo & Header */}
          <View style={{ alignItems: "center", marginBottom: 24 }}>
            <Image
              source={require("../../assets/logo.png")}
              style={{ width: 100, height: 100 }}
              resizeMode="contain"
            />
            <Text style={{ color: theme.text, fontSize: 32, fontWeight: "900", marginTop: 12, letterSpacing: -0.5 }}>
              Create Account
            </Text>
            <Text style={{ color: theme.subText, fontSize: 14, marginTop: 4, textAlign: "center" }}>
              Join BioPrint AI Healthcare
            </Text>
          </View>

          {/* GOOGLE SIGN UP BUTTON */}
          <TouchableOpacity
            onPress={handleGoogleSignup}
            disabled={loadingGoogle}
            activeOpacity={0.85}
            style={{
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: isDark ? "rgba(255, 255, 255, 0.07)" : "#FFFFFF",
              borderRadius: 16,
              paddingVertical: 14,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)",
              shadowColor: isDark ? "#000" : "#0F172A",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: isDark ? 0.2 : 0.04,
              shadowRadius: 8,
              elevation: 2,
              marginBottom: 20,
            }}
          >
            <FontAwesome name="google" size={18} color="#EA4335" style={{ marginRight: 10 }} />
            <Text style={{ fontSize: 15, fontWeight: "700", color: theme.text }}>
              {loadingGoogle ? "Connecting..." : "Continue with Google"}
            </Text>
          </TouchableOpacity>

          {/* DIVIDER */}
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 22 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
            <Text style={{ color: theme.subText, fontSize: 12, fontWeight: "600", marginHorizontal: 12, textTransform: "uppercase" }}>
              or sign up with email
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
          </View>

          {/* FULL NAME */}
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 8, paddingLeft: 4 }}>
            Full Name
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: 16,
              marginBottom: 18,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
              paddingHorizontal: 16,
            }}
          >
            <Feather name="user" size={18} color={theme.subText} style={{ marginRight: 12 }} />
            <TextInput
              placeholder="John Doe"
              placeholderTextColor={theme.subText}
              value={name}
              onChangeText={setName}
              style={{
                flex: 1,
                color: theme.text,
                paddingVertical: 15,
                fontSize: 15,
                outlineStyle: "none" as any,
              }}
            />
          </View>

          {/* EMAIL */}
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 8, paddingLeft: 4 }}>
            Email Address
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: 16,
              marginBottom: 18,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
              paddingHorizontal: 16,
            }}
          >
            <Feather name="mail" size={18} color={theme.subText} style={{ marginRight: 12 }} />
            <TextInput
              placeholder="name@example.com"
              placeholderTextColor={theme.subText}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              style={{
                flex: 1,
                color: theme.text,
                paddingVertical: 15,
                fontSize: 15,
                outlineStyle: "none" as any,
              }}
            />
          </View>

          {/* PASSWORD */}
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 8, paddingLeft: 4 }}>
            Password
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: 16,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
              paddingHorizontal: 16,
          }}
          >
            <Feather name="lock" size={18} color={theme.subText} style={{ marginRight: 12 }} />
            <TextInput
              placeholder="••••••••"
              placeholderTextColor={theme.subText}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              style={{
                flex: 1,
                color: theme.text,
                paddingVertical: 15,
                fontSize: 15,
                outlineStyle: "none" as any,
              }}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
              <Feather name={showPassword ? "eye" : "eye-off"} size={16} color={theme.subText} />
            </TouchableOpacity>
          </View>

          {/* TERMS AND CONDITIONS */}
          <View style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 25, paddingHorizontal: 4 }}>
            <TouchableOpacity
              onPress={() => setAgreeToTerms(!agreeToTerms)}
              style={{
                width: 18,
                height: 18,
                borderWidth: 1.5,
                borderColor: agreeToTerms ? theme.primary : (isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)"),
                borderRadius: 5,
                marginRight: 10,
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: agreeToTerms ? theme.primary : "transparent",
                marginTop: 2,
              }}
              activeOpacity={0.8}
            >
              {agreeToTerms && (
                <Feather name="check" size={12} color="#FFFFFF" style={{ fontWeight: "bold" }} />
              )}
            </TouchableOpacity>

            <Text style={{ color: theme.subText, fontSize: 13, flex: 1, lineHeight: 18 }}>
              I agree to the{" "}
              <Text
                style={{ color: theme.primary, fontWeight: "600", textDecorationLine: "underline" }}
                onPress={() => navigation.navigate("Terms")}
              >
                Terms and Conditions
              </Text>
              {" "}and{" "}
              <Text
                style={{ color: theme.primary, fontWeight: "600", textDecorationLine: "underline" }}
                onPress={() => navigation.navigate("Privacy")}
              >
                Privacy Policy
              </Text>
            </Text>
          </View>

          {/* ERROR BANNER */}
          {signupError && (
            <View style={{
              backgroundColor: "rgba(239, 68, 68, 0.12)",
              borderWidth: 1,
              borderColor: "rgba(239, 68, 68, 0.3)",
              borderRadius: 12,
              padding: 12,
              marginBottom: 16,
              flexDirection: "row",
              alignItems: "center",
            }}>
              <Feather name="alert-circle" size={18} color="#EF4444" style={{ marginRight: 8 }} />
              <Text style={{ color: "#EF4444", fontSize: 13, flex: 1, fontWeight: "500", lineHeight: 18 }}>
                {signupError}
              </Text>
            </View>
          )}

          {/* CREATE ACCOUNT BUTTON */}
          <TouchableOpacity
            onPress={handleSignup}
            activeOpacity={0.85}
            disabled={loadingSignup}
          >
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                paddingVertical: 16,
                borderRadius: 16,
                opacity: loadingSignup ? 0.7 : 1,
                shadowColor: theme.primary,
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.35,
                shadowRadius: 15,
                elevation: 4,
              }}
            >
              {loadingSignup ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "700",
                      color: "#FFFFFF",
                    }}
                  >
                    Create Account
                  </Text>
                  <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 8 }} />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* LOGIN LINK */}
          <TouchableOpacity onPress={() => navigation.navigate("Login")} style={{ marginTop: 25 }}>
            <Text style={{ color: theme.subText, textAlign: "center", fontSize: 14 }}>
              Already have an account?{" "}
              <Text style={{ color: theme.primary, fontWeight: "700" }}>Login</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}