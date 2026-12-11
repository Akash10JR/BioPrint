import React, { useContext, useEffect, useRef, useState } from "react";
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
  ActivityIndicator,
  Animated,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { auth, db } from "../../config/firebase";
import { signInWithGoogle } from "../../services/authService";
import { ThemeContext } from "../../context/ThemeContext";
import { AuthContext } from "../../context/AuthContext";
import AmbientBackground from "../../components/AmbientBackground";
import { resolveRoleFromEmail, registerDonor } from "../../services/donorService";
import { UserRole } from "../../types/donor";

function MotionSpringCard({
  delay = 0,
  style,
  children,
  onPress,
}: {
  delay?: number;
  style?: any;
  children: React.ReactNode;
  onPress?: () => void;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(22)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 65,
          friction: 9,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          tension: 65,
          friction: 9,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [delay]);

  const springTo = (toScale: number, toY = 0) => {
    Animated.parallel([
      Animated.spring(scale, { toValue: toScale, tension: 240, friction: 16, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: toY, tension: 240, friction: 16, useNativeDriver: true }),
    ]).start();
  };

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
      {...(Platform.OS === "web"
        ? ({
            onMouseEnter: () => springTo(1.025, -4),
            onMouseLeave: () => springTo(1, 0),
          } as any)
        : {})}
    >
      <TouchableOpacity
        activeOpacity={0.95}
        onPress={onPress}
        onPressIn={() => springTo(0.96, 1)}
        onPressOut={() => springTo(1, 0)}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function LoginScreen({ navigation }: any) {
  const { theme, darkMode } = useContext(ThemeContext);
  const { applyRoleForEmail, setRole } = useContext(AuthContext);
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loadingSignup, setLoadingSignup] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Landing Page Animations
  const heroFade = useRef(new Animated.Value(0)).current;
  const heroSlide = useRef(new Animated.Value(28)).current;
  const cardFade = useRef(new Animated.Value(0)).current;
  const cardSlide = useRef(new Animated.Value(32)).current;
  const sectionFade = useRef(new Animated.Value(0)).current;
  const sectionSlide = useRef(new Animated.Value(24)).current;
  const floatY = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const scanLineY = useRef(new Animated.Value(4)).current;
  const ringScale = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0.7)).current;
  const ctaScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroFade, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(heroSlide, {
        toValue: 0,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(cardFade, {
            toValue: 1,
            duration: 650,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.spring(cardSlide, {
            toValue: 0,
            tension: 50,
            friction: 9,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(380),
        Animated.parallel([
          Animated.timing(sectionFade, {
            toValue: 1,
            duration: 700,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(sectionSlide, {
            toValue: 0,
            duration: 700,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -8,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, {
          toValue: 1.15,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseScale, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Biometric laser sweep inside fingerprint preview
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineY, {
          toValue: 38,
          duration: 1350,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineY, {
          toValue: 4,
          duration: 1350,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Expanding radar ring on live telemetry status
    Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale, {
          toValue: 2.3,
          duration: 1600,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 1600,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Subtle CTA breathing pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(ctaScale, {
          toValue: 1.025,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ctaScale, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleModalSignup = async () => {
    setSignupError(null);
    const trimmedEmail = signupEmail.trim();
    if (!signupName.trim() || !trimmedEmail || !signupPassword) {
      setSignupError("Please fill in your full name, email address, and password.");
      return;
    }
    if (!agreeTerms) {
      setSignupError("Please accept the Terms and Conditions and Privacy Policy.");
      return;
    }
    setLoadingSignup(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, signupPassword);
      const determinedRole = resolveRoleFromEmail(trimmedEmail);
      try {
        await setDoc(doc(db, "users", userCredential.user.uid), {
          name: signupName.trim(),
          email: trimmedEmail,
          role: determinedRole,
          createdAt: new Date().toISOString(),
        });
      } catch (_) {}

      if (determinedRole === "donor") {
        try {
          await registerDonor({
            fullName: signupName.trim(),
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
        } catch (_) {}
      }

      if (applyRoleForEmail) {
        await applyRoleForEmail(trimmedEmail, determinedRole);
      }
      try {
        await sendEmailVerification(userCredential.user);
      } catch (_) {}

      setShowSignupModal(false);
      navigation.navigate("Main");
    } catch (err: any) {
      setSignupError(err?.message || "Account creation failed. Please try again.");
    } finally {
      setLoadingSignup(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setLoadingGoogle(true);
    const result = await signInWithGoogle();
    setLoadingGoogle(false);
    if (result.success && result.user?.email) {
      if (applyRoleForEmail) {
        await applyRoleForEmail(result.user.email);
      }
      setShowLoginModal(false);
      navigation.navigate("Main");
    } else if (result.message && result.message !== "Sign-in cancelled.") {
      setAuthError(result.message);
      if (Platform.OS !== "web") {
        Alert.alert("Google Sign-In Failed", result.message);
      }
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
    setAuthError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError("Please enter both email and password.");
      return;
    }
    setLoadingEmail(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
      if (applyRoleForEmail) {
        await applyRoleForEmail(trimmedEmail);
      }
      setShowLoginModal(false);
      navigation.navigate("Main");
    } catch (error: any) {
      console.error("Login error:", error.code, error.message);
      const errorMessages: Record<string, string> = {
        "auth/invalid-email": "The email address is badly formatted.",
        "auth/user-not-found": "No account found with this email. Please Sign Up first, or use Quick Demo Access below.",
        "auth/wrong-password": "Incorrect password. Please try again or reset it.",
        "auth/invalid-credential": "Invalid email or password. If you haven't created this account yet, please Sign Up or use Quick Demo Access below.",
        "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
        "auth/network-request-failed": "Network error. Please check your internet connection.",
        "auth/user-disabled": "This account has been disabled.",
      };
      const msg = errorMessages[error.code] || error.message || "Login failed. Please verify credentials or use Quick Demo Access.";
      setAuthError(msg);
      if (Platform.OS !== "web") {
        Alert.alert("Login Failed", msg);
      }
    } finally {
      setLoadingEmail(false);
    }
  };

  // UNIFIED VIEW (Scrollable Landing Page + Modal Login for Web & Mobile)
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
          paddingTop: Platform.OS === "web" ? 18 : Math.max(insets.top + 10, 18),
          paddingBottom: 16,
          paddingHorizontal: isDesktop ? 64 : 16,
          backgroundColor: isDark ? "rgba(15, 23, 42, 0.55)" : "rgba(255, 255, 255, 0.45)",
          // @ts-ignore
          backdropFilter: "blur(16px)",
          borderBottomWidth: 1,
          borderBottomColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(148, 163, 184, 0.16)",
        }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Image
              source={require("../../assets/logo.png")}
              style={{ width: isDesktop ? 40 : 34, height: isDesktop ? 40 : 34 }}
              resizeMode="contain"
            />
            <Text style={{ color: theme.text, fontSize: isDesktop ? 22 : 19, fontWeight: "700", letterSpacing: -0.5 }}>
              BioPrint
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: isDesktop ? 12 : 6 }}>
            <TouchableOpacity
              onPress={() => setShowLoginModal(true)}
              activeOpacity={0.8}
              style={{
                paddingVertical: 9,
                paddingHorizontal: isDesktop ? 18 : 10,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: theme.text, fontSize: isDesktop ? 15 : 14, fontWeight: "500" }}>Sign In</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setSignupError(null);
                setShowSignupModal(true);
              }}
              activeOpacity={0.85}
              style={{
                backgroundColor: "#DC2626",
                paddingVertical: 9,
                paddingHorizontal: isDesktop ? 20 : 14,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: isDesktop ? 14 : 13, fontWeight: "600" }}>Get Started</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* HERO SECTION */}
        <Animated.View style={{
          flexDirection: isDesktop ? "row" : "column",
          alignItems: isDesktop ? "center" : "stretch",
          justifyContent: "space-between",
          paddingTop: isDesktop ? 72 : 24,
          paddingBottom: isDesktop ? 64 : 28,
          paddingHorizontal: isDesktop ? 64 : 18,
          maxWidth: 1240,
          alignSelf: "center",
          width: "100%",
          gap: isDesktop ? 48 : 24,
          opacity: heroFade,
          transform: [{ translateY: heroSlide }],
        }}>
          {/* Left Copy Column */}
          <View style={{ flex: 1, maxWidth: isDesktop ? 600 : "100%" }}>
            <View style={{
              alignSelf: isDesktop ? "flex-start" : "center",
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              backgroundColor: "rgba(220, 38, 38, 0.08)",
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 20,
              marginBottom: isDesktop ? 22 : 16,
            }}>
              <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#DC2626", transform: [{ scale: pulseScale }] }} />
              <Text style={{ color: "#DC2626", fontSize: isDesktop ? 13 : 12, fontWeight: "600" }}>
                Clinical Blood Bank & Biometric Screening
              </Text>
            </View>

            <Text style={{
              color: theme.text,
              fontSize: isDesktop ? 54 : 28,
              fontWeight: "700",
              lineHeight: isDesktop ? 62 : 36,
              letterSpacing: isDesktop ? -1.4 : -0.7,
              textAlign: isDesktop ? "left" : "center",
            }}>
              Life-Saving Blood Management{" "}
              <Text style={{ color: "#DC2626" }}>Meets AI Biometrics.</Text>
            </Text>

            <Text style={{
              color: theme.subText,
              fontSize: isDesktop ? 18 : 14.5,
              marginTop: isDesktop ? 22 : 12,
              lineHeight: isDesktop ? 29 : 22,
              fontWeight: "400",
              textAlign: isDesktop ? "left" : "center",
            }}>
              BioPrint connects blood donors, hospital transfusion teams, and blood banks in one unified platform — combining real-time cold-storage tracking, emergency SOS alerts, and experimental fingerprint blood group estimation.
            </Text>

            <View style={{
              flexDirection: "row",
              marginTop: isDesktop ? 34 : 22,
              gap: isDesktop ? 14 : 10,
            }}>
              <Animated.View style={{ flex: isDesktop ? undefined : 1, transform: [{ scale: ctaScale }] }}>
                <TouchableOpacity
                  onPress={() => {
                    setSignupError(null);
                    setShowSignupModal(true);
                  }}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: "#DC2626",
                    paddingVertical: isDesktop ? 16 : 14,
                    paddingHorizontal: isDesktop ? 30 : 14,
                    borderRadius: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: isDesktop ? 16 : 14.5, fontWeight: "600" }}>
                    Create Account
                  </Text>
                  <Feather name="arrow-right" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </Animated.View>

              <TouchableOpacity
                onPress={() => setShowLoginModal(true)}
                activeOpacity={0.8}
                style={{
                  flex: isDesktop ? undefined : 1,
                  backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(255, 255, 255, 0.72)",
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(148, 163, 184, 0.3)",
                  borderRadius: 12,
                  paddingVertical: isDesktop ? 16 : 14,
                  paddingHorizontal: isDesktop ? 26 : 14,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: theme.text, fontSize: isDesktop ? 16 : 14.5, fontWeight: "500" }}>
                  Sign In
                </Text>
              </TouchableOpacity>
            </View>

            {/* Trust Metrics Strip */}
            <View style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: isDesktop ? "flex-start" : "space-between",
              gap: isDesktop ? 28 : 10,
              marginTop: isDesktop ? 44 : 24,
              paddingTop: isDesktop ? 28 : 18,
              borderTopWidth: 1,
              borderTopColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(148, 163, 184, 0.2)",
            }}>
              {[
                { val: "8 Groups", lbl: "ABO & Rh Inventory" },
                { val: "90-Day", lbl: "Cooldown Guard" },
                { val: "4 Portals", lbl: "Role Workspaces" },
                { val: "Live GPS", lbl: "Nearest Hospitals" },
              ].map((m) => (
                <View
                  key={m.lbl}
                  style={!isDesktop ? {
                    width: "48%",
                    backgroundColor: isDark ? "rgba(30, 41, 59, 0.4)" : "rgba(255, 255, 255, 0.55)",
                    borderRadius: 14,
                    paddingVertical: 12,
                    paddingHorizontal: 10,
                    borderWidth: 1,
                    borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(148, 163, 184, 0.16)",
                    alignItems: "center",
                  } : undefined}
                >
                  <Text style={{ fontSize: isDesktop ? 20 : 16, fontWeight: "700", color: theme.text }}>{m.val}</Text>
                  <Text style={{ fontSize: isDesktop ? 13 : 11.5, color: theme.subText, marginTop: 2, textAlign: isDesktop ? "left" : "center" }}>{m.lbl}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Right Live Telemetry Preview Showcase */}
          <Animated.View style={{
            width: isDesktop ? 480 : "100%",
            backgroundColor: isDark ? "rgba(30, 41, 59, 0.5)" : "rgba(255, 255, 255, 0.55)",
            // @ts-ignore
            backdropFilter: "blur(18px)",
            borderRadius: 22,
            padding: isDesktop ? 24 : 16,
            borderWidth: 1,
            borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.7)",
            gap: isDesktop ? 16 : 12,
            opacity: cardFade,
            transform: [{ translateY: Animated.add(floatY, cardSlide) }],
          }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Image
                  source={require("../../assets/logo.png")}
                  style={{ width: 26, height: 26 }}
                  resizeMode="contain"
                />
                <Text style={{ fontSize: 15, fontWeight: "600", color: theme.text }}>
                  BioPrint Clinical Telemetry
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(16, 185, 129, 0.12)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                <View style={{ width: 10, height: 10, alignItems: "center", justifyContent: "center" }}>
                  <Animated.View style={{ position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: "#10B981", opacity: ringOpacity, transform: [{ scale: ringScale }] }} />
                  <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#10B981", transform: [{ scale: pulseScale }] }} />
                </View>
                <Text style={{ fontSize: 11, fontWeight: "600", color: "#059669" }}>ONLINE</Text>
              </View>
            </View>

            {/* Emergency SOS Preview */}
            <View style={{
              backgroundColor: "rgba(254, 242, 242, 0.85)",
              borderRadius: 14,
              padding: 16,
              borderLeftWidth: 4,
              borderLeftColor: "#DC2626",
            }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 12, fontWeight: "600", color: "#DC2626" }}>EMERGENCY SOS REQUISITION</Text>
                <Text style={{ fontSize: 12, fontWeight: "600", color: "#991B1B" }}>O- · 2 Units</Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: "600", color: "#0F172A", marginTop: 6 }}>
                Apollo Multispecialty Hospital
              </Text>
              <Text style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>
                Compatible donors alerted via Email, WhatsApp & SMS
              </Text>
            </View>

            {/* Blood Stock Snapshot */}
            <View style={{ flexDirection: "row", gap: isDesktop ? 10 : 8 }}>
              {[
                { bg: "O-", qty: "4 Units", ok: true },
                { bg: "O+", qty: "12 Units", ok: true },
                { bg: "A+", qty: "9 Units", ok: true },
                { bg: "AB-", qty: "1 Unit", ok: false },
              ].map((item) => (
                <View key={item.bg} style={{
                  flex: 1,
                  backgroundColor: isDark ? "rgba(15, 23, 42, 0.5)" : "rgba(255, 255, 255, 0.75)",
                  borderRadius: 12,
                  padding: isDesktop ? 12 : 8,
                  alignItems: "center",
                }}>
                  <Text style={{ fontSize: isDesktop ? 18 : 16, fontWeight: "700", color: item.ok ? theme.text : "#DC2626" }}>
                    {item.bg}
                  </Text>
                  <Text style={{ fontSize: isDesktop ? 11.5 : 10, color: theme.subText, marginTop: 3 }} numberOfLines={1}>
                    {item.qty}
                  </Text>
                </View>
              ))}
            </View>

            {/* AI Prediction Link Card */}
            <View style={{
              backgroundColor: isDark ? "rgba(15, 23, 42, 0.5)" : "rgba(248, 250, 252, 0.85)",
              borderRadius: 14,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: theme.subText, fontWeight: "500" }}>
                  FINGERPRINT AI SCREENING
                </Text>
                <Text style={{ fontSize: 15, fontWeight: "600", color: theme.text, marginTop: 3 }}>
                  Predicted: O+ (96.8%)
                </Text>
                <Text style={{ fontSize: 11.5, color: "#D97706", marginTop: 2, fontWeight: "500" }}>
                  Unverified — Lab confirmation required
                </Text>
              </View>
              <Animated.View style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: "rgba(220, 38, 38, 0.1)",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                transform: [{ scale: pulseScale }],
              }}>
                <Feather name="aperture" size={22} color="#DC2626" />
                <Animated.View
                  style={{
                    position: "absolute",
                    left: 4,
                    right: 4,
                    top: 0,
                    height: 2,
                    borderRadius: 1,
                    backgroundColor: "#EF4444",
                    opacity: 0.85,
                    transform: [{ translateY: scanLineY }],
                  }}
                />
              </Animated.View>
            </View>
          </Animated.View>
        </Animated.View>

        {/* ROLE PORTALS SECTION */}
        <Animated.View style={{
          paddingVertical: isDesktop ? 64 : 32,
          paddingHorizontal: isDesktop ? 64 : 18,
          maxWidth: 1240,
          alignSelf: "center",
          width: "100%",
          opacity: sectionFade,
          transform: [{ translateY: sectionSlide }],
        }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: "#DC2626", textTransform: "uppercase", letterSpacing: 1, textAlign: "center" }}>
            Role-Based Architecture
          </Text>
          <Text style={{
            color: theme.text,
            fontSize: isDesktop ? 36 : 24,
            fontWeight: "700",
            textAlign: "center",
            marginTop: 8,
            letterSpacing: -0.6,
          }}>
            Built for Every Healthcare Stakeholder
          </Text>
          <Text style={{
            color: theme.subText,
            fontSize: isDesktop ? 16 : 14,
            textAlign: "center",
            maxWidth: 640,
            alignSelf: "center",
            marginTop: 10,
            marginBottom: isDesktop ? 42 : 24,
            lineHeight: 22,
          }}>
            Sign in with your organizational or personal email to automatically open your dedicated workspace.
          </Text>

          <View style={{
            flexDirection: "row",
            flexWrap: isDesktop ? "nowrap" : "wrap",
            justifyContent: isDesktop ? "flex-start" : "space-between",
            gap: isDesktop ? 20 : 10,
          }}>
            {[
              {
                icon: "shield",
                color: "#DC2626",
                title: "Administrator",
                desc: "System analytics, donation trends, CSV exports & governance.",
              },
              {
                icon: "droplet",
                color: "#0284C7",
                title: "Blood Bank Staff",
                desc: "Donor intake, 90-day cooldown guards, stock & unit allocation.",
              },
              {
                icon: "heart",
                color: "#16A34A",
                title: "Blood Donor",
                desc: "AI fingerprint screening, eligibility & nearest hospital booking.",
              },
              {
                icon: "activity",
                color: "#7C3AED",
                title: "Hospital",
                desc: "Emergency SOS requisitions, tracking & live blood availability.",
              },
            ].map((item, idx) => (
              <MotionSpringCard
                key={item.title}
                delay={320 + idx * 90}
                onPress={() => setShowLoginModal(true)}
                style={{
                  width: isDesktop ? undefined : "48%",
                  flex: isDesktop ? 1 : undefined,
                  backgroundColor: isDark ? "rgba(30, 41, 59, 0.4)" : "rgba(255, 255, 255, 0.62)",
                  borderRadius: 18,
                  padding: isDesktop ? 24 : 14,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(148, 163, 184, 0.16)",
                }}
              >
                <View style={{
                  width: isDesktop ? 44 : 38,
                  height: isDesktop ? 44 : 38,
                  borderRadius: 11,
                  backgroundColor: `${item.color}18`,
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: isDesktop ? 16 : 10,
                }}>
                  <Feather name={item.icon as any} size={isDesktop ? 20 : 18} color={item.color} />
                </View>
                <Text style={{ color: theme.text, fontSize: isDesktop ? 18 : 15, fontWeight: "600", marginBottom: 6 }}>
                  {item.title}
                </Text>
                <Text style={{ color: theme.subText, fontSize: isDesktop ? 14.5 : 12.5, lineHeight: isDesktop ? 22 : 18 }}>
                  {item.desc}
                </Text>
              </MotionSpringCard>
            ))}
          </View>
        </Animated.View>

        {/* WORKFLOW SECTION */}
        <View style={{
          paddingVertical: isDesktop ? 64 : 32,
          paddingHorizontal: isDesktop ? 64 : 18,
          maxWidth: 1240,
          alignSelf: "center",
          width: "100%",
          borderTopWidth: 1,
          borderTopColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(148, 163, 184, 0.16)",
        }}>
          <Text style={{
            color: theme.text,
            fontSize: isDesktop ? 34 : 23,
            fontWeight: "700",
            textAlign: "center",
            marginBottom: isDesktop ? 42 : 24,
            letterSpacing: -0.5,
          }}>
            From Biometric Screening to Verified Transfusion
          </Text>

          <View style={{
            flexDirection: isDesktop ? "row" : "column",
            justifyContent: "space-between",
            gap: isDesktop ? 24 : 12,
          }}>
            {[
              {
                num: "01",
                color: "#DC2626",
                title: "Screen or Register",
                body: "Run an experimental fingerprint blood group scan or register directly as a community blood donor.",
              },
              {
                num: "02",
                color: "#0284C7",
                title: "Verify & Check Eligibility",
                body: "Confirm blood group via lab testing and evaluate age, weight, hemoglobin, and 90-day cooldown criteria.",
              },
              {
                num: "03",
                color: "#16A34A",
                title: "Allocate & Save Lives",
                body: "Book nearest hospital appointments, stock cold-storage units, and fulfill urgent hospital requests.",
              },
            ].map((step, idx) => (
              <MotionSpringCard
                key={step.num}
                delay={480 + idx * 100}
                style={isDesktop ? { flex: 1 } : {
                  backgroundColor: isDark ? "rgba(30, 41, 59, 0.4)" : "rgba(255, 255, 255, 0.58)",
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(148, 163, 184, 0.16)",
                }}
              >
                <View style={isDesktop ? undefined : { flexDirection: "row", alignItems: "flex-start", gap: 14 }}>
                  <View style={!isDesktop ? {
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: `${step.color}18`,
                    alignItems: "center",
                    justifyContent: "center",
                  } : undefined}>
                    <Text style={{ fontSize: isDesktop ? 32 : 16, fontWeight: "700", color: step.color, opacity: isDesktop ? 0.85 : 1, marginBottom: isDesktop ? 10 : 0 }}>
                      {step.num}
                    </Text>
                  </View>
                  <View style={!isDesktop ? { flex: 1 } : undefined}>
                    <Text style={{ color: theme.text, fontSize: isDesktop ? 19 : 16, fontWeight: "600", marginBottom: isDesktop ? 8 : 4 }}>
                      {step.title}
                    </Text>
                    <Text style={{ color: theme.subText, fontSize: isDesktop ? 15 : 13.5, lineHeight: isDesktop ? 23 : 20 }}>
                      {step.body}
                    </Text>
                  </View>
                </View>
              </MotionSpringCard>
            ))}
          </View>
        </View>

        {/* FOOTER */}
        <View style={{
          paddingVertical: isDesktop ? 36 : 24,
          paddingHorizontal: isDesktop ? 64 : 18,
          borderTopWidth: 1,
          borderTopColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(148, 163, 184, 0.16)",
          flexDirection: isDesktop ? "row" : "column",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          maxWidth: 1240,
          alignSelf: "center",
          width: "100%",
        }}>
          <Text style={{ color: theme.subText, fontSize: 13, textAlign: isDesktop ? "left" : "center" }}>
            © 2026 BioPrint Blood Donor Management & AI Platform.
          </Text>
          <Text style={{ color: theme.subText, fontSize: 12, textAlign: isDesktop ? "right" : "center" }}>
            Lab confirmation is mandatory for all clinical blood transfusions.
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
              borderWidth: 1,
              borderColor: borderCol,
              shadowColor: isDark ? "#000000" : "#0F172A",
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.5,
              shadowRadius: 30,
              width: "92%",
              maxWidth: 440,
              maxHeight: "90%",
              overflow: "hidden",
              // @ts-ignore
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Close Button */}
            <TouchableOpacity
              onPress={() => setShowLoginModal(false)}
              style={{ position: "absolute", top: 16, right: 16, padding: 8, zIndex: 10 }}
            >
              <Feather name="x" size={20} color={theme.text} />
            </TouchableOpacity>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: isDesktop ? 40 : 24 }}
            >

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

            {/* AUTH ERROR BANNER */}
            {authError && (
              <View style={{
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                borderWidth: 1,
                borderColor: "rgba(239, 68, 68, 0.35)",
                borderRadius: 14,
                padding: 12,
                marginBottom: 16,
                flexDirection: "row",
                alignItems: "center",
              }}>
                <Feather name="alert-circle" size={18} color="#EF4444" style={{ marginRight: 8 }} />
                <Text style={{ color: "#EF4444", fontSize: 13, flex: 1, fontWeight: "500", lineHeight: 18 }}>
                  {authError}
                </Text>
              </View>
            )}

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
            <TouchableOpacity onPress={handleLogin} disabled={loadingEmail} activeOpacity={0.85} dataSet={{ testid: "login-submit-btn" } as any}>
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
                {loadingEmail ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                      Sign In
                    </Text>
                    <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 8 }} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* SIGNUP LINK */}
            <TouchableOpacity
              onPress={() => {
                setShowLoginModal(false);
                setSignupError(null);
                setShowSignupModal(true);
              }}
              dataSet={{ testid: "login-signup-btn" } as any}
              style={{ marginTop: 25 }}
            >
              <Text style={{ color: theme.subText, textAlign: "center", fontSize: 14 }}>
                Don't have an account?{" "}
                <Text style={{ color: theme.primary, fontWeight: "700" }}>Sign Up</Text>
              </Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}

      {/* POPUP CREATE ACCOUNT MODAL (EXACT SIGN-IN FORMAT) */}
      {showSignupModal && (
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
          padding: 20,
        }}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            onPress={() => setShowSignupModal(false)}
            activeOpacity={1}
          />
          <View style={{
            backgroundColor: isDark ? "rgba(30, 41, 59, 0.88)" : "rgba(255, 255, 255, 0.92)",
            borderRadius: 28,
            borderWidth: 1,
            borderColor: borderCol,
            width: "100%",
            maxWidth: 440,
            maxHeight: "90%",
            overflow: "hidden",
            // @ts-ignore
            backdropFilter: "blur(24px)",
            zIndex: 2001,
          }}>
            <TouchableOpacity
              onPress={() => setShowSignupModal(false)}
              style={{ position: "absolute", top: 16, right: 16, padding: 8, zIndex: 10 }}
            >
              <Feather name="x" size={22} color={theme.subText} />
            </TouchableOpacity>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: isDesktop ? 36 : 24 }}
            >

            {/* Logo & Header */}
            <View style={{ alignItems: "center", marginBottom: 20 }}>
              <Image
                source={require("../../assets/logo.png")}
                style={{ width: 64, height: 64 }}
                resizeMode="contain"
              />
              <Text style={{ color: theme.text, fontSize: 28, fontWeight: "800", marginTop: 10 }}>
                Create Account
              </Text>
              <Text style={{ color: theme.subText, fontSize: 14, marginTop: 4, textAlign: "center" }}>
                Register with your email to access your portal
              </Text>
            </View>

            {/* GOOGLE SIGN UP */}
            <TouchableOpacity
              onPress={async () => {
                setSignupError(null);
                setLoadingGoogle(true);
                const result = await signInWithGoogle();
                setLoadingGoogle(false);
                if (result.success && result.user?.email) {
                  if (applyRoleForEmail) await applyRoleForEmail(result.user.email);
                  setShowSignupModal(false);
                  navigation.navigate("Main");
                } else if (result.message && result.message !== "Sign-in cancelled.") {
                  setSignupError(result.message);
                }
              }}
              disabled={loadingGoogle}
              activeOpacity={0.85}
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: isDark ? "rgba(255, 255, 255, 0.08)" : "#FFFFFF",
                borderRadius: 16,
                paddingVertical: 14,
                borderWidth: 1,
                borderColor: isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)",
                marginBottom: 18,
              }}
            >
              <FontAwesome name="google" size={18} color="#EA4335" style={{ marginRight: 10 }} />
              <Text style={{ fontSize: 15, fontWeight: "700", color: theme.text }}>
                {loadingGoogle ? "Connecting..." : "Sign up with Google"}
              </Text>
            </TouchableOpacity>

            {/* DIVIDER */}
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
              <Text style={{ color: theme.subText, fontSize: 11, fontWeight: "600", marginHorizontal: 12, textTransform: "uppercase" }}>
                or sign up with email
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
            </View>

            {signupError && (
              <View style={{
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                borderWidth: 1,
                borderColor: "rgba(239, 68, 68, 0.3)",
                borderRadius: 12,
                padding: 12,
                marginBottom: 14,
                flexDirection: "row",
                alignItems: "center",
              }}>
                <Feather name="alert-circle" size={18} color="#EF4444" style={{ marginRight: 8 }} />
                <Text style={{ color: "#EF4444", fontSize: 13, flex: 1, fontWeight: "500" }}>
                  {signupError}
                </Text>
              </View>
            )}

            {/* FULL NAME */}
            <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 6, paddingLeft: 4 }}>
              Full Name
            </Text>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: 16,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: borderCol,
              paddingHorizontal: 16,
            }}>
              <Feather name="user" size={18} color={theme.subText} style={{ marginRight: 12 }} />
              <TextInput
                placeholder="John Doe"
                placeholderTextColor={theme.subText}
                value={signupName}
                onChangeText={setSignupName}
                style={{ flex: 1, color: theme.text, paddingVertical: 14, fontSize: 15, outlineStyle: "none" as any }}
              />
            </View>

            {/* EMAIL */}
            <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 6, paddingLeft: 4 }}>
              Email Address
            </Text>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: 16,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: borderCol,
              paddingHorizontal: 16,
            }}>
              <Feather name="mail" size={18} color={theme.subText} style={{ marginRight: 12 }} />
              <TextInput
                placeholder="name@example.com"
                placeholderTextColor={theme.subText}
                value={signupEmail}
                onChangeText={setSignupEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={{ flex: 1, color: theme.text, paddingVertical: 14, fontSize: 15, outlineStyle: "none" as any }}
              />
            </View>

            {/* PASSWORD */}
            <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 6, paddingLeft: 4 }}>
              Password
            </Text>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: borderCol,
              paddingHorizontal: 16,
            }}>
              <Feather name="lock" size={18} color={theme.subText} style={{ marginRight: 12 }} />
              <TextInput
                placeholder="••••••••"
                placeholderTextColor={theme.subText}
                secureTextEntry={!showSignupPassword}
                value={signupPassword}
                onChangeText={setSignupPassword}
                style={{ flex: 1, color: theme.text, paddingVertical: 14, fontSize: 15, outlineStyle: "none" as any }}
              />
              <TouchableOpacity onPress={() => setShowSignupPassword(!showSignupPassword)} style={{ padding: 4 }}>
                <Feather name={showSignupPassword ? "eye" : "eye-off"} size={16} color={theme.subText} />
              </TouchableOpacity>
            </View>

            {/* TERMS CHECKBOX */}
            <TouchableOpacity
              onPress={() => setAgreeTerms(!agreeTerms)}
              style={{ flexDirection: "row", alignItems: "center", marginBottom: 18, paddingLeft: 4 }}
            >
              <View style={{
                width: 18,
                height: 18,
                borderWidth: 1.5,
                borderColor: agreeTerms ? theme.primary : (isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)"),
                borderRadius: 5,
                justifyContent: "center",
                alignItems: "center",
                marginRight: 8,
                backgroundColor: agreeTerms ? theme.primary : "transparent",
              }}>
                {agreeTerms && <Feather name="check" size={12} color="#FFFFFF" />}
              </View>
              <Text style={{ color: theme.subText, fontSize: 13 }}>
                I agree to the Terms & Conditions and Privacy Policy
              </Text>
            </TouchableOpacity>

            {/* CREATE ACCOUNT BUTTON */}
            <TouchableOpacity onPress={handleModalSignup} disabled={loadingSignup} activeOpacity={0.85}>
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
                }}
              >
                {loadingSignup ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                      Create Account
                    </Text>
                    <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 8 }} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* SWITCH TO SIGN IN */}
            <TouchableOpacity
              onPress={() => {
                setShowSignupModal(false);
                setAuthError(null);
                setShowLoginModal(true);
              }}
              style={{ marginTop: 22 }}
            >
              <Text style={{ color: theme.subText, textAlign: "center", fontSize: 14 }}>
                Already have an account?{" "}
                <Text style={{ color: theme.primary, fontWeight: "700" }}>Sign In</Text>
              </Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}

    </KeyboardAvoidingView>
  );
}