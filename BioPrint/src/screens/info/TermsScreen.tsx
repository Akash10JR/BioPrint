import React, { useContext } from "react";

import {
  ScrollView,
  Text,
  View,
} from "react-native";

import { ThemeContext } from "../../context/ThemeContext";

export default function TermsScreen() {

  const { theme } = useContext(ThemeContext);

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
        Terms & Conditions
      </Text>

      <View
        style={{
          backgroundColor: theme.card,
          borderRadius: 28,
          padding: 24,
          marginTop: 30,
        }}
      >

        <Text
          style={{
            color: theme.text,
            lineHeight: 30,
            fontSize: 16,
          }}
        >
          BioPrint is an AI-powered healthcare application designed for educational and research purposes.

          {"\n\n"}

          The application does not replace professional medical diagnosis or laboratory testing.

          {"\n\n"}

          Users are responsible for verifying all healthcare-related information with certified medical professionals.

          {"\n\n"}

          BioPrint stores user scan information securely and does not share personal data without consent.

          {"\n\n"}

          Continued use of the application indicates acceptance of these terms and conditions.
        </Text>

      </View>

    </ScrollView>

  );
}