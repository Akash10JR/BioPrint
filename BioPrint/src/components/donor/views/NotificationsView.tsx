import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { getNotifications, markNotificationRead } from "../../../services/donorService";
import { getSentOutbox, SentOutboxMessage } from "../../../services/alertDispatchService";
import { NotificationItem, UserRole } from "../../../types/donor";
import { Badge, MedicalTheme } from "../DonorUIComponents";

export default function NotificationsView({ role }: { role: UserRole }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [outbox, setOutbox] = useState<SentOutboxMessage[]>([]);
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "OUTBOX">("ALL");

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    const [list, sentList] = await Promise.all([getNotifications(), getSentOutbox()]);
    setNotifications(list);
    setOutbox(sentList);
  };

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    loadNotifications();
  };

  const filtered = notifications.filter((n) => {
    if (filter === "UNREAD") return !n.read;
    return true;
  });

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>System Alerts & Notifications</Text>
          <Text style={styles.subtitle}>
            Emergency SOS broadcasts, allocation alerts, and donor notifications.
          </Text>
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            style={[styles.filterBtn, filter === "ALL" && styles.filterBtnActive]}
            onPress={() => setFilter("ALL")}
          >
            <Text style={[styles.filterBtnText, filter === "ALL" && { color: "#FFF" }]}>
              All ({notifications.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterBtn, filter === "UNREAD" && styles.filterBtnActive]}
            onPress={() => setFilter("UNREAD")}
          >
            <Text style={[styles.filterBtnText, filter === "UNREAD" && { color: "#FFF" }]}>
              Unread ({notifications.filter((n) => !n.read).length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterBtn, filter === "OUTBOX" && styles.filterBtnActive]}
            onPress={() => setFilter("OUTBOX")}
          >
            <Text style={[styles.filterBtnText, filter === "OUTBOX" && { color: "#FFF" }]}>
              From BioPrint ({outbox.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {filter === "OUTBOX" ? (
        <View style={styles.listCard}>
          {outbox.length === 0 ? (
            <View style={{ padding: 40, alignItems: "center" }}>
              <Text style={{ fontSize: 32 }}>📨</Text>
              <Text style={{ fontSize: 16, fontWeight: "500", color: "#0F172A", marginTop: 8 }}>
                No outgoing BioPrint messages yet
              </Text>
              <Text style={{ fontSize: 13, color: "#64748B", marginTop: 4 }}>
                Register a donor or send a blood request alert via Email, WhatsApp, or SMS to see it here.
              </Text>
            </View>
          ) : (
            outbox.map((msg) => (
              <View key={msg.id} style={[styles.itemRow, { flexDirection: "column", gap: 6 }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Badge label="From: BioPrint" variant="danger" size="sm" />
                    <Badge
                      label={msg.channel}
                      variant={msg.channel === "WHATSAPP" ? "success" : msg.channel === "EMAIL" ? "info" : "warning"}
                      size="sm"
                    />
                    <Text style={{ fontSize: 13, fontWeight: "500", color: "#0F172A" }}>
                      To: {msg.recipient}
                    </Text>
                  </View>
                  <Badge label={msg.status} variant="success" size="sm" />
                </View>
                {msg.subject ? (
                  <Text style={{ fontSize: 14, fontWeight: "500", color: "#0F172A" }}>{msg.subject}</Text>
                ) : null}
                <Text style={{ fontSize: 13, color: "#475569", lineHeight: 19 }}>{msg.message}</Text>
                <Text style={styles.itemTime}>{new Date(msg.createdAt).toLocaleString()}</Text>
              </View>
            ))
          )}
        </View>
      ) : (
      <View style={styles.listCard}>
        {filtered.length === 0 ? (
          <View style={{ padding: 40, alignItems: "center" }}>
            <Text style={{ fontSize: 32 }}>🔔</Text>
            <Text style={{ fontSize: 16, fontWeight: "500", color: "#0F172A", marginTop: 8 }}>
              No notifications to show
            </Text>
          </View>
        ) : (
          filtered.map((item) => (
            <View
              key={item.id}
              style={[
                styles.itemRow,
                item.urgent && { backgroundColor: "#FEF2F2", borderLeftWidth: 4, borderLeftColor: "#DC2626" },
                !item.read && { backgroundColor: "rgba(255, 255, 255, 0.42)" },
              ]}
            >
              <View style={{ marginRight: 14 }}>
                <Text style={{ fontSize: 24 }}>
                  {item.type === "EMERGENCY_SOS" ? "🚨" : item.type === "APPOINTMENT" ? "🗓️" : "📢"}
                </Text>
              </View>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={[styles.itemTitle, item.urgent && { color: "#B91C1C" }]}>
                    {item.title}
                  </Text>
                  {!item.read && <Badge label="NEW" variant="primary" size="sm" />}
                </View>
                <Text style={styles.itemMsg}>{item.message}</Text>
                <Text style={styles.itemTime}>{new Date(item.createdAt).toLocaleString()}</Text>
              </View>

              {!item.read && (
                <TouchableOpacity style={styles.readBtn} onPress={() => handleMarkRead(item.id)}>
                  <Feather name="check" size={14} color="#64748B" />
                  <Text style={{ fontSize: 12, color: "#64748B", fontWeight: "500" }}>Mark read</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "500",
    color: "#0F172A",
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    marginTop: 4,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  filterBtnActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#475569",
  },
  listCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    overflow: "hidden",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: "#0F172A",
  },
  itemMsg: {
    fontSize: 13,
    color: "#475569",
    marginTop: 4,
    lineHeight: 18,
  },
  itemTime: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 6,
  },
  readBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 6,
  },
});
