import React, { useContext } from "react";

import {
  ScrollView,
  Text,
  View,
} from "react-native";

import { ThemeContext } from "../../context/ThemeContext";

export default function PrivacyScreen() {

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
        Privacy Policy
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
          BioPrint respects user privacy and protects all medical and biometric information.

          {"\n\n"}

          Fingerprint data uploaded to the application is used only for analysis and prediction purposes.

          {"\n\n"}

          User information is securely stored and encrypted whenever possible.

          {"\n\n"}

          BioPrint does not sell or distribute user data to third parties.

          {"\n\n"}

          By using this application, users agree to the collection and processing of required healthcare-related information.
        </Text>

      </View>

    </ScrollView>

  );
}