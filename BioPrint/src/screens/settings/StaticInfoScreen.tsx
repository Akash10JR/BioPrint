import React, { useContext, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  useWindowDimensions,
  Platform,
} from "react-native";
import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

export default function StaticInfoScreen({ route, navigation }: any) {
  const { theme, darkMode } = useContext(ThemeContext);
  const title = route.name; // E.g. "Privacy", "FAQ"
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getScreenConfig = () => {
    switch (title) {
      case "Privacy":
        return {
          icon: "shield",
          title: "Privacy Policy",
          description: "Your security is our priority.",
          content:
            "We value your privacy immensely. Your biometric scan data is processed securely and is never shared, sold, or distributed to third parties without your explicit, written consent. All interactions use state-of-the-art encryption protocols.",
        };
      case "FAQ":
        return {
          icon: "help-circle",
          title: "Frequently Asked Questions",
          description: "Everything you need to know.",
          content:
            "Q: How accurate is BioPrint?\nA: BioPrint uses highly advanced, experimental AI deep learning models. However, it is for demonstration purposes only.\n\nQ: Does it work offline?\nA: An active internet connection is strictly required to securely process and render AI predictions in real-time.",
        };
      case "About":
        return {
          icon: "info",
          title: "About BioPrint",
          description: "The future of AI healthcare.",
          content:
            "BioPrint is an experimental AI application engineered to predict blood groups through ultra-precise fingerprint image analysis. Built with modern neural networks, it represents a leap forward in non-invasive biometric diagnostics.",
        };
      case "HowToUse":
        return {
          icon: "book-open",
          title: "How to Use",
          description: "Master BioPrint in seconds.",
          content:
            "1. Navigate to the Scanner tab from the dashboard.\n2. Upload or capture a high-resolution fingerprint image.\n3. Wait a few seconds for the AI engine to process the patterns.\n4. View and export your comprehensively predicted blood group report.",
        };
      case "Terms":
        return {
          icon: "file-text",
          title: "Terms of Service",
          description: "Please read carefully.",
          content:
            "By accessing and using BioPrint, you acknowledge and agree that all predictions are strictly experimental. This platform is not a substitute for certified medical advice, diagnosis, or clinical blood typing.",
        };
      default:
        return {
          icon: "hash",
          title: title,
          description: "Information page",
          content: "This section is currently being updated. Please check back soon.",
        };
    }
  };

  const config = getScreenConfig();

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        contentContainerStyle={{
          padding: isDesktop ? 60 : 24,
          paddingTop: isDesktop ? 80 : 70,
          paddingBottom: 120,
          alignItems: "center",
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: "100%", maxWidth: 800 }}>
          {/* TOP NAV */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 40,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 20,
              backgroundColor: darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
              alignSelf: "flex-start",
            }}
          >
            <Feather name="arrow-left" size={22} color={theme.text} />
            <Text style={{ marginLeft: 10, fontSize: 16, fontWeight: "700", color: theme.text }}>
              Go Back
            </Text>
          </TouchableOpacity>

          {/* HERO SECTION */}
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={{ alignItems: "center", marginBottom: 50 }}>
              <View
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: 45,
                  backgroundColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 24,
                }}
              >
                <Feather name={config.icon as any} size={40} color={theme.text} />
              </View>
              
              <Text
                style={{
                  fontSize: isDesktop ? 48 : 38,
                  fontWeight: "900",
                  color: theme.text,
                  textAlign: "center",
                  letterSpacing: -1,
                }}
              >
                {config.title}
              </Text>
              
              <Text
                style={{
                  fontSize: 18,
                  color: theme.subText,
                  marginTop: 12,
                  textAlign: "center",
                  fontWeight: "500",
                }}
              >
                {config.description}
              </Text>
            </View>

            {/* CONTENT CARD */}
            <LinearGradient
              colors={
                darkMode
                  ? ["#1E293B", "#0F172A"]
                  : ["#FFFFFF", "#F8FAFC"]
              }
              style={{
                borderRadius: 32,
                padding: isDesktop ? 50 : 30,
                borderWidth: 1,
                borderColor: darkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
                elevation: 10,
                shadowColor: "#000",
                shadowOpacity: 0.08,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 10 },
              }}
            >
              <Text
                style={{
                  color: theme.text,
                  fontSize: 17,
                  lineHeight: 32,
                  fontWeight: "500",
                  opacity: 0.9,
                }}
              >
                {config.content}
              </Text>

              <View style={{ marginTop: 40, height: 1, backgroundColor: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }} />
              
              <Text style={{ color: theme.subText, fontSize: 14, marginTop: 20, textAlign: "center", fontWeight: "600" }}>
                BioPrint AI • v1.0.0
              </Text>
            </LinearGradient>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}
