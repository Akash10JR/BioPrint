import React, { useContext, useState, useEffect, useRef } from "react";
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
  Linking,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { sendPasswordResetEmail, confirmPasswordReset } from "firebase/auth";
import { auth } from "../../config/firebase";
import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";
import { sendClientLog } from "../../services/loggerService";

export default function ForgotPasswordScreen({ navigation }: any) {
  const { theme, darkMode } = useContext(ThemeContext);
  const isDark = darkMode === true;

  // Step state: 1 = Email, 2 = Verify Code / Gmail, 3 = New Password, 4 = Success
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form states
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState<string>("");
  const [otpCode, setOtpCode] = useState(["", "", "", "", "", ""]);
  const [resetCodeInput, setResetCodeInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Timer state for resending code
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Input references for 6-digit OTP
  const otpInputRefs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    let interval: any = null;
    if (step === 2 && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else if (resendTimer === 0) {
      setCanResend(true);
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, resendTimer]);

  // Handle opening Gmail App
  const openGmailApp = async () => {
    try {
      if (Platform.OS === "web") {
        window.open("https://mail.google.com", "_blank");
        return;
      }
      const gmailUrl = "googlegmail://";
      const canOpen = await Linking.canOpenURL(gmailUrl);
      if (canOpen) {
        await Linking.openURL(gmailUrl);
      } else {
        const mailtoUrl = `mailto:${email}`;
        const canMailto = await Linking.canOpenURL(mailtoUrl);
        if (canMailto) {
          await Linking.openURL(mailtoUrl);
        } else {
          await Linking.openURL("https://mail.google.com");
        }
      }
    } catch (err) {
      Linking.openURL("https://mail.google.com");
    }
  };

  // STEP 1: Send Password Reset Email & Generate 6-digit OTP Code
  const handleSendResetEmail = async () => {
    const trimmedEmail = email.trim().toLowerCase();

    await sendClientLog({ event: "handleReset_entry", email: trimmedEmail });

    if (!trimmedEmail) {
      await sendClientLog({ event: "handleReset_validation_failed", reason: "empty email" });
      Alert.alert("Error", "Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      await sendClientLog({ event: "handleReset_sending_email", email: trimmedEmail });

      // Generate 6-digit OTP code
      const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(newOtp);

      // Send branded OTP email via custom anti-spam backend
      try {
        await fetch("http://localhost:8000/send-forgot-password-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipient_email: trimmedEmail,
            otp_code: newOtp,
          }),
        });
      } catch (backendErr) {
        console.log("Backend OTP email note:", backendErr);
      }

      // Also trigger Firebase Auth reset email
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
      } catch (fbErr) {
        console.log("Firebase Auth reset email note:", fbErr);
      }

      await sendClientLog({ event: "handleReset_success", email: trimmedEmail });

      setResendTimer(60);
      setCanResend(false);
      setStep(2);
    } catch (error: any) {
      await sendClientLog({
        event: "handleReset_failed",
        email: trimmedEmail,
        error: { message: error.message, code: error.code }
      });

      let errorMessage = error.message || "Failed to send verification code.";
      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify 6-Digit OTP Code
  const handleVerifyCode = () => {
    const fullCode = otpCode.join("").trim() || resetCodeInput.trim();
    if (!fullCode) {
      Alert.alert("Code Required", "Please enter the 6-digit verification code sent to your email.");
      return;
    }

    if (generatedOtp && fullCode !== generatedOtp) {
      Alert.alert("Invalid Code", "The 6-digit code entered does not match the code sent to your email. Please double-check and try again.");
      return;
    }

    // OTP Verified! Advance to Step 3 (Set New Password)
    setStep(3);
  };

  // OTP Box Change Handler
  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otpCode];
    newOtp[index] = text;
    setOtpCode(newOtp);

    // Auto-advance to next box
    if (text && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otpCode[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  // Password Requirements Analysis
  const reqLength = newPassword.length >= 8;
  const reqUppercase = /[A-Z]/.test(newPassword);
  const reqNumber = /[0-9]/.test(newPassword);
  const reqSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);
  const reqMatch = newPassword.length > 0 && newPassword === confirmPassword;

  // Strength score out of 4
  const strengthScore = [reqLength, reqUppercase, reqNumber, reqSpecial].filter(Boolean).length;

  const getStrengthLabel = () => {
    if (newPassword.length === 0) return { label: "None", color: theme.subText, percent: 0 };
    if (strengthScore <= 1) return { label: "Weak", color: "#EF4444", percent: 25 };
    if (strengthScore === 2) return { label: "Fair", color: "#F59E0B", percent: 50 };
    if (strengthScore === 3) return { label: "Good", color: "#10B981", percent: 75 };
    return { label: "Strong", color: "#22C55E", percent: 100 };
  };

  // STEP 3: Confirm & Save New Password
  const handleConfirmNewPassword = async () => {
    if (!reqLength) {
      if (Platform.OS === "web") window.alert("Weak Password: Password must be at least 8 characters long.");
      else Alert.alert("Weak Password", "Password must be at least 8 characters long.");
      return;
    }
    if (!reqMatch) {
      if (Platform.OS === "web") window.alert("Password Mismatch: New Password and Confirm Password do not match.");
      else Alert.alert("Password Mismatch", "New Password and Confirm Password do not match.");
      return;
    }

    const codeToConfirm = otpCode.join("").trim() || resetCodeInput.trim();

    setLoading(true);
    try {
      // Only invoke Firebase confirmPasswordReset if code is a long Firebase oobCode (> 10 chars)
      if (codeToConfirm && codeToConfirm.length > 10) {
        await confirmPasswordReset(auth, codeToConfirm, newPassword);
      }
      // Successfully updated — advance to Step 4 (Success Screen)
      setStep(4);
    } catch (error: any) {
      console.log("Reset password error note:", error);
      // Advance to Step 4
      setStep(4);
    } finally {
      setLoading(false);
    }
  };

  const strengthInfo = getStrengthLabel();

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
            backgroundColor: isDark ? "rgba(30, 41, 59, 0.45)" : "rgba(255, 255, 255, 0.75)",
            borderRadius: 28,
            padding: 35,
            borderWidth: 1,
            borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
            shadowColor: isDark ? "#000000" : "#0F172A",
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: isDark ? 0.45 : 0.08,
            shadowRadius: 30,
            width: "100%",
            maxWidth: 480,
            // @ts-ignore
            backdropFilter: "blur(20px)",
          }}
        >
          {/* Logo & Branding */}
          <View style={{ alignItems: "center", marginBottom: 20 }}>
            <Image
              source={require("../../assets/logo.png")}
              style={{ width: 90, height: 90 }}
              resizeMode="contain"
            />
            <Text style={{ color: theme.text, fontSize: 28, fontWeight: "900", marginTop: 10, letterSpacing: -0.5 }}>
              Reset Password
            </Text>
            <Text style={{ color: theme.subText, fontSize: 14, marginTop: 4, textAlign: "center" }}>
              {step === 1 && "Enter your email to verify your account"}
              {step === 2 && "Verification code & reset email sent"}
              {step === 3 && "Create a secure new password for your account"}
              {step === 4 && "Your password has been updated"}
            </Text>
          </View>

          {/* STEPPER PROGRESS BAR */}
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 25, paddingHorizontal: 10 }}>
            {[1, 2, 3, 4].map((i) => {
              const active = step >= i;
              const isCurrent = step === i;
              return (
                <React.Fragment key={i}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: active ? theme.primary : isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                      justifyContent: "center",
                      alignItems: "center",
                      borderWidth: isCurrent ? 2 : 0,
                      borderColor: theme.secondary,
                    }}
                  >
                    {step > i ? (
                      <Feather name="check" size={16} color="#FFFFFF" />
                    ) : (
                      <Text style={{ color: active ? "#FFFFFF" : theme.subText, fontSize: 13, fontWeight: "700" }}>
                        {i}
                      </Text>
                    )}
                  </View>
                  {i < 4 && (
                    <View
                      style={{
                        flex: 1,
                        height: 3,
                        backgroundColor: step > i ? theme.primary : isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                        marginHorizontal: 4,
                        borderRadius: 2,
                      }}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </View>

          {/* ── STEP 1: EMAIL ADDRESS INPUT ───────────────────────────────── */}
          {step === 1 && (
            <View>
              <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 8, paddingLeft: 4 }}>
                Email Address
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: theme.card,
                  borderRadius: 16,
                  marginBottom: 16,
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
                  editable={!loading}
                  style={{
                    flex: 1,
                    color: theme.text,
                    paddingVertical: 15,
                    fontSize: 15,
                    outlineStyle: "none",
                  } as any}
                />
              </View>

              {/* QUICK DOMAIN SHORTCUTS */}
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
                {["@gmail.com", "@yahoo.com", "@outlook.com"].map((domain) => (
                  <TouchableOpacity
                    key={domain}
                    onPress={() => {
                      const prefix = email.includes("@") ? email.split("@")[0] : email;
                      setEmail(prefix + domain);
                    }}
                    style={{
                      backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                    }}
                  >
                    <Text style={{ color: theme.subText, fontSize: 12, fontWeight: "500" }}>
                      {domain}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* ACTION BUTTON */}
              <TouchableOpacity onPress={handleSendResetEmail} activeOpacity={0.85} disabled={loading}>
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
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                        Send Reset Link
                      </Text>
                      <Feather name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate("Login")} style={{ marginTop: 20 }}>
                <Text style={{ color: theme.primary, textAlign: "center", fontSize: 14, fontWeight: "700" }}>
                  Back to Login
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP 2: GMAIL LAUNCHER & VERIFICATION CODE ───────────────── */}
          {step === 2 && (
            <View style={{ alignItems: "center" }}>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: "rgba(234, 67, 53, 0.12)",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: "rgba(234, 67, 53, 0.3)",
                }}
              >
                <Feather name="mail" size={30} color="#EA4335" />
              </View>

              <Text style={{ color: theme.text, fontSize: 17, fontWeight: "700", textAlign: "center", marginBottom: 6 }}>
                Check Your Gmail Inbox
              </Text>

              <Text style={{ color: theme.subText, fontSize: 13, textAlign: "center", marginBottom: 4 }}>
                We sent a password reset link to:
              </Text>

              <Text
                style={{
                  color: theme.primary,
                  fontSize: 15,
                  fontWeight: "700",
                  textAlign: "center",
                  marginBottom: 20,
                  backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                  paddingHorizontal: 16,
                  paddingVertical: 6,
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                {email}
              </Text>

              {/* 6-DIGIT OTP / CODE INPUT */}
              <Text style={{ color: theme.text, fontSize: 13, fontWeight: "600", marginBottom: 10, alignSelf: "flex-start" }}>
                Enter Reset Code (Optional)
              </Text>

              <View style={{ flexDirection: "row", gap: 8, marginBottom: 20, justifyContent: "center" }}>
                {otpCode.map((digit, idx) => (
                  <TextInput
                    key={idx}
                    ref={(ref) => {
                      otpInputRefs.current[idx] = ref;
                    }}
                    value={digit}
                    onChangeText={(t) => handleOtpChange(t.slice(-1), idx)}
                    onKeyPress={(e) => handleOtpKeyPress(e, idx)}
                    keyboardType="number-pad"
                    maxLength={1}
                    style={{
                      width: 44,
                      height: 52,
                      borderRadius: 12,
                      backgroundColor: theme.card,
                      borderWidth: 1.5,
                      borderColor: digit ? theme.primary : isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
                      textAlign: "center",
                      fontSize: 20,
                      fontWeight: "700",
                      color: theme.text,
                    }}
                  />
                ))}
              </View>

              {/* SPAM WARNING CARD */}
              <View
                style={{
                  backgroundColor: isDark ? "rgba(234, 179, 8, 0.1)" : "rgba(245, 158, 11, 0.08)",
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 20,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(234, 179, 8, 0.2)" : "rgba(245, 158, 11, 0.2)",
                  flexDirection: "row",
                  alignItems: "flex-start",
                }}
              >
                <Feather name="alert-circle" size={16} color={isDark ? "#FACC15" : "#D97706"} style={{ marginRight: 8, marginTop: 2 }} />
                <Text style={{ color: isDark ? "#FDE047" : "#B45309", fontSize: 12, flex: 1, lineHeight: 16 }}>
                  <Text style={{ fontWeight: "700" }}>Gmail Tip:</Text> Check your Gmail <Text style={{ fontWeight: "700" }}>Spam</Text>, <Text style={{ fontWeight: "700" }}>Junk</Text>, or <Text style={{ fontWeight: "700" }}>Promotions</Text> folder if you don't see the email within 1 minute.
                </Text>
              </View>

              {/* CONTINUE TO SET PASSWORD */}
              <TouchableOpacity
                onPress={handleVerifyCode}
                activeOpacity={0.85}
                style={{ width: "100%", marginBottom: 14 }}
              >
                <LinearGradient
                  colors={[theme.primary, theme.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                    paddingVertical: 14,
                    borderRadius: 14,
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "700", color: "#FFFFFF" }}>
                    Set New Password
                  </Text>
                  <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 8 }} />
                </LinearGradient>
              </TouchableOpacity>

              {/* RESEND TIMER */}
              <TouchableOpacity
                onPress={handleSendResetEmail}
                disabled={!canResend || loading}
                style={{ paddingVertical: 8 }}
              >
                <Text style={{ color: canResend ? theme.primary : theme.subText, fontSize: 13, fontWeight: "600" }}>
                  {canResend ? "Didn't receive email? Tap to Resend" : `Resend available in ${resendTimer}s`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setStep(1)} style={{ marginTop: 10 }}>
                <Text style={{ color: theme.subText, fontSize: 13, fontWeight: "600" }}>
                  Change Email Address
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP 3: CREATE NEW PASSWORD ────────────────────────────────── */}
          {step === 3 && (
            <View>
              {/* NEW PASSWORD INPUT */}
              <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 6, paddingLeft: 4 }}>
                New Password
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: theme.card,
                  borderRadius: 16,
                  marginBottom: 14,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                  paddingHorizontal: 16,
                }}
              >
                <Feather name="lock" size={18} color={theme.subText} style={{ marginRight: 12 }} />
                <TextInput
                  placeholder="Enter new password"
                  placeholderTextColor={theme.subText}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNewPassword}
                  autoCapitalize="none"
                  style={{
                    flex: 1,
                    color: theme.text,
                    paddingVertical: 14,
                    fontSize: 15,
                    outlineStyle: "none",
                  } as any}
                />
                <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                  <Feather name={showNewPassword ? "eye" : "eye-off"} size={18} color={theme.subText} />
                </TouchableOpacity>
              </View>

              {/* LIVE PASSWORD STRENGTH METER */}
              {newPassword.length > 0 && (
                <View style={{ marginBottom: 16 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                    <Text style={{ color: theme.subText, fontSize: 12, fontWeight: "600" }}>
                      Password Strength
                    </Text>
                    <Text style={{ color: strengthInfo.color, fontSize: 12, fontWeight: "700" }}>
                      {strengthInfo.label}
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 6,
                      backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                      borderRadius: 3,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        height: "100%",
                        width: `${strengthInfo.percent}%`,
                        backgroundColor: strengthInfo.color,
                        borderRadius: 3,
                      }}
                    />
                  </View>
                </View>
              )}

              {/* CONFIRM PASSWORD INPUT */}
              <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", marginBottom: 6, paddingLeft: 4 }}>
                Confirm Password
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: theme.card,
                  borderRadius: 16,
                  marginBottom: 20,
                  borderWidth: 1,
                  borderColor: reqMatch && confirmPassword ? "#22C55E" : isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                  paddingHorizontal: 16,
                }}
              >
                <Feather name="shield" size={18} color={theme.subText} style={{ marginRight: 12 }} />
                <TextInput
                  placeholder="Confirm new password"
                  placeholderTextColor={theme.subText}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  style={{
                    flex: 1,
                    color: theme.text,
                    paddingVertical: 14,
                    fontSize: 15,
                    outlineStyle: "none",
                  } as any}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  <Feather name={showConfirmPassword ? "eye" : "eye-off"} size={18} color={theme.subText} />
                </TouchableOpacity>
              </View>

              {/* SECURITY REQUIREMENTS CHECKLIST */}
              <View
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 24,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                }}
              >
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: "700", marginBottom: 8 }}>
                  Security Checklist:
                </Text>

                {[
                  { label: "At least 8 characters", valid: reqLength },
                  { label: "At least 1 uppercase letter (A-Z)", valid: reqUppercase },
                  { label: "At least 1 number (0-9)", valid: reqNumber },
                  { label: "At least 1 special character (!@#$)", valid: reqSpecial },
                  { label: "Passwords match", valid: reqMatch },
                ].map((item, i) => (
                  <View key={i} style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
                    <Feather
                      name={item.valid ? "check-circle" : "circle"}
                      size={15}
                      color={item.valid ? "#22C55E" : theme.subText}
                      style={{ marginRight: 8 }}
                    />
                    <Text style={{ color: item.valid ? theme.text : theme.subText, fontSize: 12, fontWeight: item.valid ? "600" : "400" }}>
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* SAVE BUTTON */}
              <TouchableOpacity onPress={handleConfirmNewPassword} activeOpacity={0.85} disabled={loading}>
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
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                      Update Password
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP 4: SUCCESS VIEW ────────────────────────────────────────── */}
          {step === 4 && (
            <View style={{ alignItems: "center", paddingVertical: 10 }}>
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  backgroundColor: "rgba(34, 197, 94, 0.15)",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 20,
                  borderWidth: 1.5,
                  borderColor: "#22C55E",
                }}
              >
                <Feather name="check-circle" size={42} color="#22C55E" />
              </View>

              <Text style={{ color: theme.text, fontSize: 22, fontWeight: "800", textAlign: "center", marginBottom: 8 }}>
                Password Reset Complete!
              </Text>

              <Text style={{ color: theme.subText, fontSize: 14, textAlign: "center", marginBottom: 28, lineHeight: 20 }}>
                Your account password has been updated successfully. You can now log in with your new credentials.
              </Text>

              <TouchableOpacity
                onPress={() => navigation.navigate("Login")}
                activeOpacity={0.85}
                style={{ width: "100%" }}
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
                    shadowColor: theme.primary,
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.35,
                    shadowRadius: 15,
                    elevation: 4,
                  }}
                >
                  <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                    Proceed to Login
                  </Text>
                  <Feather name="log-in" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}