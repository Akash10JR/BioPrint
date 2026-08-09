import React, { useContext } from "react";

import {
  View,
  Text,
  Image,
} from "react-native";

import Onboarding from "react-native-onboarding-swiper";

import { ThemeContext } from "../../context/ThemeContext";

export default function OnboardingScreen({ navigation }: any) {

  const { theme } = useContext(ThemeContext);

  return (

    <Onboarding
      onSkip={() => navigation.replace("Login")}
      onDone={() => navigation.replace("Login")}
      pages={[

        {
          backgroundColor: theme.background,

          image: (
            <Image
              source={require("../../assets/logo.png")}
              style={{
                width: 180,
                height: 180,
              }}
              resizeMode="contain"
            />
          ),

          title: "Welcome to BioPrint",

          subtitle:
            "AI-powered fingerprint blood group identification platform.",
        },

        {
          backgroundColor: theme.background,

          image: (
            <Text
              style={{
                fontSize: 120,
              }}
            >
              🧬
            </Text>
          ),

          title: "AI Fingerprint Analysis",

          subtitle:
            "Advanced AI algorithms analyze fingerprint patterns for blood group prediction.",
        },

        {
          backgroundColor: theme.background,

          image: (
            <Text
              style={{
                fontSize: 120,
              }}
            >
              🩸
            </Text>
          ),

          title: "Instant Results",

          subtitle:
            "Get fast and intelligent blood group predictions with modern biometric technology.",
        },

        {
          backgroundColor: theme.background,

          image: (
            <Text
              style={{
                fontSize: 120,
              }}
            >
              🔒
            </Text>
          ),

          title: "Secure Healthcare",

          subtitle:
            "Your biometric and healthcare data remain protected and encrypted.",
        },

      ]}
    />

  );
}