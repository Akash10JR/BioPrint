import React, { useContext } from "react";

import {
  ScrollView,
  View,
  Text,
} from "react-native";

import { ThemeContext } from "../../context/ThemeContext";

export default function HowToUseScreen() {

  const { theme } = useContext(ThemeContext);

  const steps = [
    "Login or create your BioPrint account.",
    "Navigate to the Scanner section.",
    "Upload or capture a fingerprint image.",
    "Start AI fingerprint analysis.",
    "Wait for the blood group prediction.",
    "View results and confidence percentage.",
    "Access previous scans from History.",
  ];

  return (

    <ScrollView
      style={{
        flex: 1,
        backgroundColor: theme.background,
      }}
      contentContainerStyle={{
        paddingTop: 70,
        paddingHorizontal: 20,
        paddingBottom: 40,
      }}
    >

      <Text
        style={{
          color: theme.primary,
          fontSize: 34,
          fontWeight: "bold",
        }}
      >
        How To Use
      </Text>

      <Text
        style={{
          color: theme.subText,
          marginTop: 12,
          fontSize: 16,
          lineHeight: 24,
        }}
      >
        Follow these steps to use BioPrint efficiently.
      </Text>

      {steps.map((step, index) => (

        <View
          key={index}
          style={{
            backgroundColor: theme.card,
            borderRadius: 24,
            padding: 22,
            marginTop: 22,
          }}
        >

          <Text
            style={{
              color: theme.primary,
              fontSize: 20,
              fontWeight: "bold",
            }}
          >
            Step {index + 1}
          </Text>

          <Text
            style={{
              color: theme.text,
              marginTop: 10,
              lineHeight: 26,
              fontSize: 16,
            }}
          >
            {step}
          </Text>

        </View>

      ))}

    </ScrollView>

  );
}