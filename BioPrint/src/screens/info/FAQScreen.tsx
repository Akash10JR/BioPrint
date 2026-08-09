import React, { useContext } from "react";

import {
  ScrollView,
  View,
  Text,
} from "react-native";

import { ThemeContext } from "../../context/ThemeContext";

export default function FAQScreen() {

  const { theme } = useContext(ThemeContext);

  const faq = [
    {
      q: "How does BioPrint work?",
      a: "BioPrint uses AI algorithms and fingerprint analysis to predict blood groups.",
    },
    {
      q: "Is BioPrint medically certified?",
      a: "BioPrint is currently developed for educational and research purposes.",
    },
    {
      q: "Does the app store my fingerprint?",
      a: "User data is securely handled according to privacy policies.",
    },
    {
      q: "Can BioPrint replace laboratory testing?",
      a: "No. Laboratory testing is still the official blood group verification method.",
    },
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
        FAQ
      </Text>

      {faq.map((item, index) => (

        <View
          key={index}
          style={{
            backgroundColor: theme.card,
            borderRadius: 26,
            padding: 24,
            marginTop: 25,
          }}
        >

          <Text
            style={{
              color: theme.primary,
              fontSize: 20,
              fontWeight: "bold",
            }}
          >
            {item.q}
          </Text>

          <Text
            style={{
              color: theme.text,
              marginTop: 14,
              lineHeight: 28,
              fontSize: 16,
            }}
          >
            {item.a}
          </Text>

        </View>

      ))}

    </ScrollView>

  );
}