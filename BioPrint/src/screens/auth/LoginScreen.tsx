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
  useWindowDimensions,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { auth } from "../../config/firebase";
import { signInWithGoogle } from "../../services/authService";
import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";

export default function LoginScreen({ navigation }: any) {
  const { theme, darkMode } = useContext(ThemeContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const handleGoogleLogin = async () => {
    setLoadingGoogle(true);
    const result = await signInWithGoogle();
    setLoadingGoogle(false);
    if (result.success) {
      setShowLoginModal(false);
      navigation.navigate("Main");
    } else if (result.message && result.message !== "Sign-in cancelled.") {
      Alert.alert("Google Sign-In Failed", result.message);
    }
  };
  
  const { width } = useWindowDimensions();
  const isDesktop = width > 900;
  const isDark = darkMode === true;
  
  const borderCol = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
  const cardShadow = isDark
    ? {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 4,
      }
    : {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.04,
        shadowRadius: 15,
        elevation: 2,
      };

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      Alert.alert("Error", "Please enter both email and password.");
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
      setShowLoginModal(false);
      navigation.navigate("Main");
    } catch (error: any) {
      console.error("Login error:", error.code, error.message);
      const errorMessages: Record<string, string> = {
        "auth/invalid-email": "The email address is badly formatted.",
        "auth/user-not-found": "No account found with this email.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-credential": "Invalid email or password.",
        "auth/too-many-requests": "Too many attempts. Please wait and try again.",
        "auth/network-request-failed": "Network error. Check your internet connection.",
        "auth/user-disabled": "This account has been disabled.",
      };
      const msg = errorMessages[error.code] || error.message || "Login failed. Please try again.";
      Alert.alert("Login Failed", msg);
    }
  };

  // MOBILE VIEW (Directly shows the Login Form, skipping the Landing Page)
  if (Platform.OS !== "web") {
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
              padding: 35,
              borderWidth: 1,
              borderColor: borderCol,
              shadowColor: isDark ? "#000000" : "#0F172A",
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: isDark ? 0.45 : 0.06,
              shadowRadius: 30,
              width: "100%",
              maxWidth: 440,
            }}
          >
            {/* Logo & Header */}
            <View style={{ alignItems: "center", marginBottom: 24 }}>
              <Image
                source={require("../../assets/logo.png")}
                style={{ width: 90, height: 90 }}
                resizeMode="contain"
              />
              <Text style={{ color: theme.text, fontSize: 30, fontWeight: "900", marginTop: 10, letterSpacing: -0.5 }}>
                BioPrint <Text style={{ color: theme.primary }}>AI</Text>
              </Text>
              <Text style={{ color: theme.subText, fontSize: 13, marginTop: 4, textAlign: "center" }}>
                AI Blood Group Prediction using Fingerprints
              </Text>
            </View>

            {/* GOOGLE SIGN IN BUTTON */}
            <TouchableOpacity
              onPress={handleGoogleLogin}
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
                {loadingGoogle ? "Connecting..." : "Sign in with Google"}
              </Text>
            </TouchableOpacity>

            {/* DIVIDER */}
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
              <Text style={{ color: theme.subText, fontSize: 12, fontWeight: "600", marginHorizontal: 12, textTransform: "uppercase" }}>
                or sign in with email
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
            </View>

            {/* EMAIL INPUT */}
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
                borderColor: borderCol,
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
                }}
              />
            </View>

            {/* PASSWORD INPUT */}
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
                borderColor: borderCol,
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
                }}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                <Feather name={showPassword ? "eye" : "eye-off"} size={16} color={theme.subText} />
              </TouchableOpacity>
            </View>

            {/* REMEMBER ME & FORGOT PASSWORD */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 25 }}>
              <TouchableOpacity
                onPress={() => setRememberMe(!rememberMe)}
                style={{ flexDirection: "row", alignItems: "center" }}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 5,
                    borderWidth: 1.5,
                    borderColor: rememberMe ? theme.primary : (isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)"),
                    justifyContent: "center",
                    alignItems: "center",
                    marginRight: 8,
                    backgroundColor: rememberMe ? theme.primary : "transparent",
                  }}
                >
                  {rememberMe && <Feather name="check" size={12} color="#FFFFFF" style={{ fontWeight: "bold" }} />}
                </View>
                <Text style={{ color: theme.subText, fontSize: 14, fontWeight: "500" }}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate("ForgotPassword")}>
                <Text style={{ color: theme.primary, fontWeight: "600", fontSize: 14 }}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>

            {/* SIGN IN BUTTON */}
            <TouchableOpacity onPress={handleLogin} activeOpacity={0.85}>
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
                  shadowColor: theme.primary,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.35,
                  shadowRadius: 15,
                  elevation: 4,
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                  Sign In
                </Text>
                <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 8 }} />
              </LinearGradient>
            </TouchableOpacity>

            {/* SIGNUP LINK */}
            <TouchableOpacity onPress={() => navigation.navigate("Signup")} style={{ marginTop: 25 }}>
              <Text style={{ color: theme.subText, textAlign: "center", fontSize: 14 }}>
                Don't have an account?{" "}
                <Text style={{ color: theme.primary, fontWeight: "700" }}>Sign Up</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // WEB VIEW (Scrollable Landing Page + Modal Login)
  return (
    <KeyboardAvoidingView
      behavior={(Platform.OS as string) === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
      <AmbientBackground />
      
      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
        
        {/* NAVBAR */}
        <View style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingVertical: 20,
          paddingHorizontal: isDesktop ? 60 : 20,
          borderBottomWidth: 1,
          borderBottomColor: borderCol,
        }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Image
              source={require("../../assets/logo.png")}
              style={{ width: 44, height: 44, marginRight: 10 }}
              resizeMode="contain"
            />
            <Text style={{ color: theme.text, fontSize: 22, fontWeight: "900", letterSpacing: -0.5 }}>
              BioPrint <Text style={{ color: theme.primary }}>AI</Text>
            </Text>
          </View>
          
          <TouchableOpacity
            onPress={() => setShowLoginModal(true)}
            activeOpacity={0.8}
            style={{
              borderWidth: 1.5,
              borderColor: theme.primary,
              borderRadius: 12,
              paddingVertical: 8,
              paddingHorizontal: 20,
            }}
          >
            <Text style={{ color: theme.primary, fontSize: 15, fontWeight: "700" }}>Sign In</Text>
          </TouchableOpacity>
        </View>

        {/* HERO SECTION */}
        <View style={{
          flexDirection: isDesktop ? "row" : "column-reverse",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: isDesktop ? 80 : 40,
          paddingHorizontal: isDesktop ? 60 : 20,
          maxWidth: 1200,
          alignSelf: "center",
          width: "100%",
        }}>
          {/* Left Text Column */}
          <View style={{ width: isDesktop ? "55%" : "100%", marginTop: isDesktop ? 0 : 30 }}>
            <Text style={{
              color: theme.text,
              fontSize: isDesktop ? 54 : 36,
              fontWeight: "900",
              lineHeight: isDesktop ? 62 : 44,
              letterSpacing: -1,
            }}>
              Predict Blood Group From Your Fingerprint
            </Text>
            
            <Text style={{
              color: theme.subText,
              fontSize: 18,
              marginTop: 20,
              lineHeight: 28,
            }}>
              BioPrint AI leverages deep neural network models to analyze distinct biometric fingerprint ridges and loops, predicting your blood group type non-invasively in seconds.
            </Text>
            
            <View style={{ flexDirection: "row", marginTop: 35, flexWrap: "wrap" }}>
              <TouchableOpacity
                onPress={() => navigation.navigate("Signup")}
                activeOpacity={0.85}
                style={{ marginRight: 15, marginBottom: 15 }}
              >
                <LinearGradient
                  colors={[theme.primary, theme.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    paddingVertical: 15,
                    paddingHorizontal: 30,
                    borderRadius: 14,
                    shadowColor: theme.primary,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 10,
                    elevation: 3,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>Get Started Now</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={() => setShowLoginModal(true)}
                activeOpacity={0.8}
                style={{
                  borderWidth: 1.5,
                  borderColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)",
                  backgroundColor: theme.card,
                  borderRadius: 14,
                  paddingVertical: 15,
                  paddingHorizontal: 30,
                  marginBottom: 15,
                }}
              >
                <Text style={{ color: theme.text, fontSize: 16, fontWeight: "700" }}>Access Portal</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Right Graphic Column */}
          <View style={{ width: isDesktop ? "38%" : "100%", alignItems: "center" }}>
            <View style={{
              width: isDesktop ? 340 : 250,
              height: isDesktop ? 340 : 250,
              borderRadius: isDesktop ? 170 : 125,
              backgroundColor: isDark ? "rgba(30, 41, 59, 0.4)" : "rgba(255,255,255,0.5)",
              borderWidth: 1,
              borderColor: borderCol,
              justifyContent: "center",
              alignItems: "center",
              shadowColor: theme.primary,
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.1,
              shadowRadius: 25,
              elevation: 4,
            }}>
              <Image
                source={require("../../assets/logo.png")}
                style={{ width: isDesktop ? 220 : 160, height: isDesktop ? 220 : 160 }}
                resizeMode="contain"
              />
            </View>
          </View>
        </View>

        {/* FEATURES GRID SECTION */}
        <View style={{
          paddingVertical: 80,
          paddingHorizontal: isDesktop ? 60 : 20,
          maxWidth: 1200,
          alignSelf: "center",
          width: "100%",
          borderTopWidth: 1,
          borderTopColor: borderCol,
        }}>
          <Text style={{
            color: theme.text,
            fontSize: 32,
            fontWeight: "800",
            textAlign: "center",
            marginBottom: 12,
            letterSpacing: -0.5,
          }}>
            State-of-the-Art Biometric Intelligence
          </Text>
          
          <Text style={{
            color: theme.subText,
            fontSize: 16,
            textAlign: "center",
            maxWidth: 600,
            alignSelf: "center",
            marginBottom: 50,
            lineHeight: 24,
          }}>
            Discover how our system bridges modern image-processing algorithms with non-invasive healthcare prediction.
          </Text>

          <View style={{
            flexDirection: isDesktop ? "row" : "column",
            justifyContent: "space-between",
          }}>
            {/* Feature 1 */}
            <View style={{
              width: isDesktop ? "31%" : "100%",
              backgroundColor: theme.card,
              borderRadius: 20,
              padding: 30,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: borderCol,
              ...cardShadow,
            }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(59, 130, 246, 0.1)", justifyContent: "center", alignItems: "center", marginBottom: 20 }}>
                <Feather name="zap" size={20} color="#3B82F6" />
              </View>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700", marginBottom: 10 }}>Instant Scan Prediction</Text>
              <Text style={{ color: theme.subText, fontSize: 15, lineHeight: 22 }}>Our machine learning engines analyze uploaded fingerprint ridge densities to predict blood types in less than 5 seconds.</Text>
            </View>

            {/* Feature 2 */}
            <View style={{
              width: isDesktop ? "31%" : "100%",
              backgroundColor: theme.card,
              borderRadius: 20,
              padding: 30,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: borderCol,
              ...cardShadow,
            }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(139, 92, 246, 0.1)", justifyContent: "center", alignItems: "center", marginBottom: 20 }}>
                <Feather name="shield" size={20} color="#8B5CF6" />
              </View>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700", marginBottom: 10 }}>Secure & Encrypted</Text>
              <Text style={{ color: theme.subText, fontSize: 15, lineHeight: 22 }}>We prioritize user privacy. Scan images are processed dynamically and secure logs are stored in encrypted cloud firestores.</Text>
            </View>

            {/* Feature 3 */}
            <View style={{
              width: isDesktop ? "31%" : "100%",
              backgroundColor: theme.card,
              borderRadius: 20,
              padding: 30,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: borderCol,
              ...cardShadow,
            }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(16, 185, 129, 0.15)", justifyContent: "center", alignItems: "center", marginBottom: 20 }}>
                <Feather name="award" size={20} color="#10B981" />
              </View>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700", marginBottom: 10 }}>91% Core Accuracy</Text>
              <Text style={{ color: theme.subText, fontSize: 15, lineHeight: 22 }}>Calibrated on large sets of distinct biological fingerprints, ensuring the highest validation standards available on cloud gateways.</Text>
            </View>
          </View>
        </View>

        {/* HOW IT WORKS SECTION */}
        <View style={{
          paddingVertical: 80,
          paddingHorizontal: isDesktop ? 60 : 20,
          backgroundColor: isDark ? "rgba(15, 23, 42, 0.3)" : "rgba(241, 245, 249, 0.5)",
          width: "100%",
          borderTopWidth: 1,
          borderTopColor: borderCol,
        }}>
          <View style={{ maxWidth: 1200, alignSelf: "center", width: "100%" }}>
            <Text style={{
              color: theme.text,
              fontSize: 32,
              fontWeight: "800",
              textAlign: "center",
              marginBottom: 50,
              letterSpacing: -0.5,
            }}>
              How It Works
            </Text>
            
            <View style={{
              flexDirection: isDesktop ? "row" : "column",
              justifyContent: "space-between",
              alignItems: "center",
            }}>
              {/* Step 1 */}
              <View style={{ width: isDesktop ? "28%" : "100%", alignItems: "center", marginBottom: isDesktop ? 0 : 30 }}>
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: theme.primary, justifyContent: "center", alignItems: "center", marginBottom: 15 }}>
                  <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "800" }}>1</Text>
                </View>
                <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700", marginBottom: 8 }}>Capture Fingerprint</Text>
                <Text style={{ color: theme.subText, fontSize: 14, textAlign: "center", lineHeight: 20 }}>Use your device camera or upload a clear, high-contrast image of your fingerprint ridges.</Text>
              </View>

              {/* Arrow */}
              {isDesktop && <Feather name="chevron-right" size={24} color={theme.subText} />}

              {/* Step 2 */}
              <View style={{ width: isDesktop ? "28%" : "100%", alignItems: "center", marginBottom: isDesktop ? 0 : 30 }}>
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: theme.secondary, justifyContent: "center", alignItems: "center", marginBottom: 15 }}>
                  <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "800" }}>2</Text>
                </View>
                <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700", marginBottom: 8 }}>AI Ridge Processing</Text>
                <Text style={{ color: theme.subText, fontSize: 14, textAlign: "center", lineHeight: 20 }}>Our algorithm maps local features, counting loops and whorls to detect blood correlations.</Text>
              </View>

              {/* Arrow */}
              {isDesktop && <Feather name="chevron-right" size={24} color={theme.subText} />}

              {/* Step 3 */}
              <View style={{ width: isDesktop ? "28%" : "100%", alignItems: "center" }}>
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "#10B981", justifyContent: "center", alignItems: "center", marginBottom: 15 }}>
                  <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "800" }}>3</Text>
                </View>
                <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700", marginBottom: 8 }}>Instant Diagnosis</Text>
                <Text style={{ color: theme.subText, fontSize: 14, textAlign: "center", lineHeight: 20 }}>View details of your predicted blood group immediately and download a generated PDF report.</Text>
              </View>
            </View>
          </View>
        </View>

        {/* FOOTER */}
        <View style={{
          paddingVertical: 40,
          paddingHorizontal: isDesktop ? 60 : 20,
          borderTopWidth: 1,
          borderTopColor: borderCol,
          alignItems: "center",
        }}>
          <Text style={{ color: theme.subText, fontSize: 14 }}>
            &copy; 2026 BioPrint AI. All rights reserved.
          </Text>
        </View>

      </ScrollView>

      {/* POPUP LOGIN MODAL */}
      {showLoginModal && (
        <View style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: isDark ? "rgba(9, 13, 26, 0.7)" : "rgba(15, 23, 42, 0.5)",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 2000,
        }}>
          {/* Backdrop Tap to Close */}
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            onPress={() => setShowLoginModal(false)}
            activeOpacity={1}
          />

          {/* Centered Glass Form Card */}
          <View
            style={{
              backgroundColor: isDark ? "rgba(30, 41, 59, 0.9)" : "rgba(255, 255, 255, 0.95)",
              borderRadius: 28,
              padding: 40,
              borderWidth: 1,
              borderColor: borderCol,
              shadowColor: isDark ? "#000000" : "#0F172A",
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.5,
              shadowRadius: 30,
              width: "90%",
              maxWidth: 440,
              // @ts-ignore
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Close Button */}
            <TouchableOpacity
              onPress={() => setShowLoginModal(false)}
              style={{ position: "absolute", top: 20, right: 20, padding: 8, zIndex: 10 }}
            >
              <Feather name="x" size={20} color={theme.text} />
            </TouchableOpacity>

            {/* Logo & Header */}
            <View style={{ alignItems: "center", marginBottom: 24 }}>
              <Image
                source={require("../../assets/logo.png")}
                style={{ width: 75, height: 75 }}
                resizeMode="contain"
              />
              <Text style={{ color: theme.text, fontSize: 28, fontWeight: "900", marginTop: 10, letterSpacing: -0.5 }}>
                Sign In
              </Text>
              <Text style={{ color: theme.subText, fontSize: 13, marginTop: 4, textAlign: "center" }}>
                Enter your credentials to access your gateway
              </Text>
            </View>

            {/* GOOGLE SIGN IN BUTTON */}
            <TouchableOpacity
              onPress={handleGoogleLogin}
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
                {loadingGoogle ? "Connecting..." : "Sign in with Google"}
              </Text>
            </TouchableOpacity>

            {/* DIVIDER */}
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
              <Text style={{ color: theme.subText, fontSize: 12, fontWeight: "600", marginHorizontal: 12, textTransform: "uppercase" }}>
                or sign in with email
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
            </View>

            {/* EMAIL INPUT */}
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
                borderColor: borderCol,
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
                dataSet={{ testid: "login-email-input" } as any}
                style={{
                  flex: 1,
                  color: theme.text,
                  paddingVertical: 15,
                  fontSize: 15,
                  outlineStyle: "none" as any,
                }}
              />
            </View>

            {/* PASSWORD INPUT */}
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
                borderColor: borderCol,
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
                dataSet={{ testid: "login-password-input" } as any}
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

            {/* REMEMBER ME & FORGOT PASSWORD */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 25 }}>
              <TouchableOpacity
                onPress={() => setRememberMe(!rememberMe)}
                style={{ flexDirection: "row", alignItems: "center" }}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 5,
                    borderWidth: 1.5,
                    borderColor: rememberMe ? theme.primary : (isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)"),
                    justifyContent: "center",
                    alignItems: "center",
                    marginRight: 8,
                    backgroundColor: rememberMe ? theme.primary : "transparent",
                  }}
                >
                  {rememberMe && <Feather name="check" size={12} color="#FFFFFF" style={{ fontWeight: "bold" }} />}
                </View>
                <Text style={{ color: theme.subText, fontSize: 14, fontWeight: "500" }}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setShowLoginModal(false);
                  navigation.navigate("ForgotPassword");
                }}
                dataSet={{ testid: "login-forgot-pwd-btn" } as any}
              >
                <Text style={{ color: theme.primary, fontWeight: "600", fontSize: 14 }}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>

            {/* SIGN IN BUTTON */}
            <TouchableOpacity onPress={handleLogin} activeOpacity={0.85} dataSet={{ testid: "login-submit-btn" } as any}>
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
                  shadowColor: theme.primary,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.35,
                  shadowRadius: 15,
                  elevation: 4,
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                  Sign In
                </Text>
                <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 8 }} />
              </LinearGradient>
            </TouchableOpacity>

            {/* SIGNUP LINK */}
            <TouchableOpacity
              onPress={() => {
                setShowLoginModal(false);
                navigation.navigate("Signup");
              }}
              dataSet={{ testid: "login-signup-btn" } as any}
              style={{ marginTop: 25 }}
            >
              <Text style={{ color: theme.subText, textAlign: "center", fontSize: 14 }}>
                Don't have an account?{" "}
                <Text style={{ color: theme.primary, fontWeight: "700" }}>Sign Up</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

    </KeyboardAvoidingView>
  );
}