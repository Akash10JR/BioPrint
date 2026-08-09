import React, {
  useContext,
  useState,
} from "react";

import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";

import { ThemeContext } from "../../context/ThemeContext";
import EmailReportModal from "../../components/EmailReportModal";

export default function ScanDetailScreen({
  navigation,
  route,
}: any) {
  const { theme } = useContext(ThemeContext);
  const [emailModalVisible, setEmailModalVisible] = useState(false);

  const scan = route?.params?.scan;

  const formatDate = (createdAt: any) => {
    if (!createdAt) {
      return "Unknown date";
    }

    const date = createdAt.toDate
      ? createdAt.toDate()
      : new Date();

    return date.toLocaleDateString();
  };

  const formatTime = (createdAt: any) => {
    if (!createdAt) {
      return "Unknown time";
    }

    const date = createdAt.toDate
      ? createdAt.toDate()
      : new Date();

    return date.toLocaleTimeString();
  };

  return (
    <>
      <ScrollView
      style={{
        flex: 1,
        backgroundColor: theme.background,
      }}
      contentContainerStyle={{
        padding: 24,
        paddingTop: 70,
        paddingBottom: 50,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text
        style={{
          color: theme.text,
          fontSize: 34,
          fontWeight: "bold",
        }}
      >
        Scan Report
      </Text>

      <Text
        style={{
          color: theme.subText,
          marginTop: 12,
          fontSize: 16,
          lineHeight: 26,
        }}
      >
        Detailed AI biometric scan report.
      </Text>

      {scan?.imageUrl ? (
        <Image
          source={{
            uri: scan.imageUrl,
          }}
          style={{
            width: "100%",
            height: 240,
            borderRadius: 28,
            marginTop: 30,
          }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={{
            backgroundColor: theme.card,
            height: 220,
            borderRadius: 28,
            marginTop: 30,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 80,
            }}
          >
            🖐️
          </Text>

          <Text
            style={{
              color: theme.subText,
              marginTop: 10,
            }}
          >
            No fingerprint image available
          </Text>
        </View>
      )}

      <LinearGradient
        colors={[
          theme.primary,
          theme.secondary,
        ]}
        style={{
          borderRadius: 35,
          padding: 32,
          marginTop: 28,
          alignItems: "center",
        }}
      >
        <Text
          style={{
            color: "#000",
            fontSize: 22,
            fontWeight: "bold",
          }}
        >
          Blood Group
        </Text>

        <Text
          style={{
            color: "#000",
            fontSize: 80,
            fontWeight: "bold",
            marginTop: 18,
          }}
        >
          {scan?.bloodGroup || "N/A"}
        </Text>

        <Text
          style={{
            color: "#111",
            fontSize: 18,
            fontWeight: "600",
            marginTop: 12,
          }}
        >
          Confidence: {scan?.confidence || "N/A"}
        </Text>
      </LinearGradient>

      <View
        style={{
          backgroundColor: theme.card,
          borderRadius: 28,
          padding: 24,
          marginTop: 28,
        }}
      >
        <Text
          style={{
            color: theme.text,
            fontSize: 22,
            fontWeight: "bold",
          }}
        >
          Report Details
        </Text>

        <Text
          style={{
            color: theme.subText,
            marginTop: 22,
            fontSize: 16,
          }}
        >
          🧬 Scan ID: {scan?.id || "N/A"}
        </Text>

        <Text
          style={{
            color: theme.subText,
            marginTop: 18,
            fontSize: 16,
          }}
        >
          📅 Date: {formatDate(scan?.createdAt)}
        </Text>

        <Text
          style={{
            color: theme.subText,
            marginTop: 18,
            fontSize: 16,
          }}
        >
          ⏰ Time: {formatTime(scan?.createdAt)}
        </Text>

        <Text
          style={{
            color: theme.subText,
            marginTop: 18,
            fontSize: 16,
          }}
        >
          ☁️ Storage: Cloudinary
        </Text>

        <Text
          style={{
            color: theme.subText,
            marginTop: 18,
            fontSize: 16,
          }}
        >
          🔥 Database: Firebase Firestore
        </Text>
      </View>

      <View
        style={{
          backgroundColor: theme.card,
          borderRadius: 28,
          padding: 24,
          marginTop: 24,
        }}
      >
        <Text
          style={{
            color: theme.text,
            fontSize: 22,
            fontWeight: "bold",
          }}
        >
          AI Analysis Summary
        </Text>

        <Text
          style={{
            color: theme.subText,
            marginTop: 20,
            fontSize: 16,
            lineHeight: 30,
          }}
        >
          • Fingerprint image processed successfully.
          {"\n\n"}
          • AI biometric pattern analysis completed.
          {"\n\n"}
          • Blood group prediction generated with confidence score.
          {"\n\n"}
          • Result stored securely in cloud database.
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => setEmailModalVisible(true)}
        activeOpacity={0.8}
        style={{
          marginTop: 24,
        }}
      >
        <LinearGradient
          colors={[
            theme.primary,
            theme.secondary,
          ]}
          style={{
            paddingVertical: 20,
            borderRadius: 24,
          }}
        >
          <Text
            style={{
              color: "#000",
              textAlign: "center",
              fontSize: 18,
              fontWeight: "bold",
            }}
          >
            📧 Email Report to Recipient
          </Text>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.goBack()}
        activeOpacity={0.8}
        style={{
          marginTop: 16,
        }}
      >
        <View
          style={{
            backgroundColor: theme.card,
            paddingVertical: 20,
            borderRadius: 24,
          }}
        >
          <Text
            style={{
              color: theme.text,
              textAlign: "center",
              fontSize: 18,
              fontWeight: "bold",
            }}
          >
            Back to History
          </Text>
        </View>
      </TouchableOpacity>
    </ScrollView>

      <EmailReportModal
        visible={emailModalVisible}
        onClose={() => setEmailModalVisible(false)}
        bloodGroup={scan?.bloodGroup || "O+"}
        confidence={scan?.confidence || "N/A"}
        imageUrl={scan?.imageUrl}
        scanDate={formatDate(scan?.createdAt)}
      />
    </>
  );
}