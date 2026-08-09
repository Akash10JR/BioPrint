import React, { useContext } from "react";

import {
  View,
  Text,
  ScrollView,
  Image,
} from "react-native";

import { ThemeContext } from "../../context/ThemeContext";

export default function AboutScreen() {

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

      {/* LOGO */}

      <Image
        source={require("../../assets/logo.png")}
        style={{
          width: 120,
          height: 120,
          alignSelf: "center",
          marginBottom: 25,
        }}
        resizeMode="contain"
      />

      {/* TITLE */}

      <Text
        style={{
          color: theme.primary,
          fontSize: 36,
          fontWeight: "bold",
          textAlign: "center",
        }}
      >
        About BioPrint
      </Text>

      <Text
        style={{
          color: theme.subText,
          textAlign: "center",
          marginTop: 12,
          fontSize: 16,
          lineHeight: 24,
        }}
      >
        AI-powered blood group identification using fingerprint biometrics.
      </Text>

      {/* CARD */}

      <View
        style={{
          backgroundColor: theme.card,
          borderRadius: 28,
          padding: 24,
          marginTop: 35,
        }}
      >

        <Text
          style={{
            color: theme.text,
            fontSize: 24,
            fontWeight: "bold",
            marginBottom: 18,
          }}
        >
          What is BioPrint?
        </Text>

        <Text
          style={{
            color: theme.subText,
            fontSize: 16,
            lineHeight: 28,
          }}
        >
          BioPrint is an innovative healthcare application designed to identify a user's blood group using fingerprint analysis and artificial intelligence.

          {"\n\n"}

          The application combines biometric scanning technology with machine learning to deliver fast, secure, and non-invasive blood group prediction.

          {"\n\n"}

          BioPrint aims to improve emergency healthcare accessibility, blood donation awareness, and rapid patient identification systems.
        </Text>

      </View>

      {/* FEATURES */}

      <View
        style={{
          backgroundColor: theme.card,
          borderRadius: 28,
          padding: 24,
          marginTop: 25,
        }}
      >

        <Text
          style={{
            color: theme.text,
            fontSize: 24,
            fontWeight: "bold",
            marginBottom: 20,
          }}
        >
          Key Features
        </Text>

        <Text
          style={{
            color: theme.subText,
            fontSize: 16,
            lineHeight: 32,
          }}
        >
          • Fingerprint-based blood group analysis

          {"\n"}

          • AI-powered prediction engine

          {"\n"}

          • Secure medical data handling

          {"\n"}

          • Scan history tracking

          {"\n"}

          • Smart healthcare interface

          {"\n"}

          • Real-time result visualization

          {"\n"}

          • Offline-ready architecture
        </Text>

      </View>

      {/* VERSION */}

      <View
        style={{
          marginTop: 30,
          alignItems: "center",
        }}
      >

        <Text
          style={{
            color: theme.primary,
            fontSize: 18,
            fontWeight: "bold",
          }}
        >
          BioPrint v1.0
        </Text>

        <Text
          style={{
            color: theme.subText,
            marginTop: 8,
          }}
        >
          Developed for Smart Healthcare Innovation
        </Text>

      </View>

    </ScrollView>

  );
}