import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  getInventory,
  addInventoryUnit,
  updateInventoryUnit,
  deleteInventoryUnit,
  getBloodRequests,
  forecastBloodShortages,
  buildUnitTraceabilityTimeline,
  getExchangeListings,
  createExchangeListing,
  claimExchangeListing,
} from "../../../services/donorService";
import {
  BloodInventoryItem,
  BloodRequest,
  BloodGroup,
  ComponentType,
  InventoryStatus,
  StockExchangeListing,
  UserRole,
} from "../../../types/donor";
import { MedicalTheme, Badge, StatCard } from "../DonorUIComponents";

export default function InventoryView({ role }: { role: UserRole }) {
  const [inventory, setInventory] = useState<BloodInventoryItem[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [exchangeListings, setExchangeListings] = useState<StockExchangeListing[]>([]);
  const [timelineUnit, setTimelineUnit] = useState<BloodInventoryItem | null>(null);
  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState<string>("ALL");
  const [filterComponent, setFilterComponent] = useState<string>("ALL");
  const [modalVisible, setModalVisible] = useState(false);

  // Form states
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [componentType, setComponentType] = useState<ComponentType>("Whole Blood");
  const [volumeMl, setVolumeMl] = useState("450");
  const [storageLocation, setStorageLocation] = useState("Chamber A, Shelf 1");
  const [collectionDate, setCollectionDate] = useState(new Date().toISOString().split("T")[0]);
  const [expiryDate, setExpiryDate] = useState(
    new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [status, setStatus] = useState<InventoryStatus>("available");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    const [list, reqs, exch] = await Promise.all([
      getInventory(),
      getBloodRequests(),
      getExchangeListings(),
    ]);
    setInventory(list);
    setRequests(reqs);
    setExchangeListings(exch);
  };

  const handleListForExchange = async (item: BloodInventoryItem) => {
    await createExchangeListing({
      unitId: item.unitId,
      bloodGroup: item.bloodGroup,
      componentType: item.componentType,
      expiryDate: item.expiryDate,
      sourceHospital: item.storageLocation || "Central Blood Bank",
      sourceCity: "Bengaluru",
      contactPhone: "+91 80 2227 5081",
    });
    loadInventory();
  };

  const handleClaimExchange = async (listingId: string) => {
    await claimExchangeListing(listingId, role === "hospital" ? "Requesting Hospital" : "Central Blood Bank");
    loadInventory();
  };

  const handleAddUnit = async () => {
    setSaving(true);
    await addInventoryUnit({
      unitId: `BLD-${Date.now().toString().slice(-4)}-${bloodGroup.replace("+", "P").replace("-", "N")}`,
      bloodGroup,
      componentType,
      quantityUnits: 1,
      volumeMl: parseInt(volumeMl) || 450,
      collectionDate,
      expiryDate,
      storageLocation,
      status,
      notes: "Added via Blood Bank Inventory Manager",
    });
    setSaving(false);
    setModalVisible(false);
    Alert.alert("Blood Unit Stocked! 📦", `1 unit of ${bloodGroup} (${componentType}) added to ${storageLocation}.`);
    loadInventory();
  };

  const handleDeleteUnit = (id: string, unitId: string) => {
    Alert.alert("Discard Blood Unit", `Are you sure you want to permanently discard unit ${unitId}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: async () => {
          await deleteInventoryUnit(id);
          loadInventory();
        },
      },
    ]);
  };

  const handleStatusChange = async (id: string, newStatus: InventoryStatus) => {
    await updateInventoryUnit(id, { status: newStatus });
    loadInventory();
  };

  const bloodGroups: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const componentTypes: ComponentType[] = [
    "Whole Blood",
    "Packed Red Cells",
    "Platelets",
    "Fresh Frozen Plasma",
  ];

  // Distribution & Alerts
  const stockByGroup: Record<BloodGroup, number> = {
    "A+": 0, "A-": 0, "B+": 0, "B-": 0, "AB+": 0, "AB-": 0, "O+": 0, "O-": 0,
  };
  let expiringSoonCount = 0;
  const now = new Date();

  inventory.forEach((item) => {
    if (item.status === "available") {
      stockByGroup[item.bloodGroup] = (stockByGroup[item.bloodGroup] || 0) + item.quantityUnits;
      const exp = new Date(item.expiryDate);
      const daysLeft = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      if (daysLeft >= 0 && daysLeft <= 5) {
        expiringSoonCount++;
      }
    }
  });

  const lowStockGroups = bloodGroups.filter((g) => stockByGroup[g] < 2);

  const filteredItems = inventory.filter((item) => {
    const matchesSearch =
      item.unitId.toLowerCase().includes(search.toLowerCase()) ||
      item.storageLocation.toLowerCase().includes(search.toLowerCase()) ||
      (item.donorName && item.donorName.toLowerCase().includes(search.toLowerCase()));
    const matchesGroup = filterGroup === "ALL" || item.bloodGroup === filterGroup;
    const matchesComp = filterComponent === "ALL" || item.componentType === filterComponent;
    return matchesSearch && matchesGroup && matchesComp;
  });

  const isStaffOrAdmin = role === "admin" || role === "staff";

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Blood Bank Inventory</Text>
          <Text style={styles.subtitle}>
            Cold storage telemetry, unit tracking, component expiration, and reserve status.
          </Text>
        </View>
        {isStaffOrAdmin && (
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <Feather name="plus-circle" size={16} color="#FFF" />
            <Text style={styles.addBtnText}>Add Blood Unit</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Stock Matrix Summary Cards */}
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        {bloodGroups.map((bg) => {
          const qty = stockByGroup[bg];
          const isLow = qty < 2;
          return (
            <View
              key={bg}
              style={[
                styles.stockPillCard,
                isLow && { borderColor: "#FCA5A5", backgroundColor: "#FEF2F2" },
              ]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={[styles.stockGroupTitle, isLow && { color: "#DC2626" }]}>{bg}</Text>
                {isLow && <Badge label="Low Stock" variant="danger" size="sm" />}
              </View>
              <Text style={styles.stockCountText}>{qty} Units</Text>
              <Text style={{ fontSize: 11, color: isLow ? "#DC2626" : "#64748B", marginTop: 2 }}>
                {isLow ? "Needs Collection" : "Optimal Reserve"}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Alert Banner for Expiring or Low Stock */}
      {(lowStockGroups.length > 0 || expiringSoonCount > 0) && (
        <View style={styles.alertBanner}>
          <Text style={{ fontSize: 24 }}>⚠️</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "500", color: "#B45309" }}>
              INVENTORY TELEMETRY ALERTS
            </Text>
            <Text style={{ fontSize: 12, color: "#92400E", marginTop: 2 }}>
              {lowStockGroups.length > 0
                ? `Critical Low Stock on groups: ${lowStockGroups.join(", ")}. `
                : ""}
              {expiringSoonCount > 0 ? `${expiringSoonCount} unit(s) expiring within 5 days.` : ""}
            </Text>
          </View>
        </View>
      )}

      {/* 7-Day Shortage Forecast */}
      {(() => {
        const atRisk = forecastBloodShortages(inventory, requests).filter(
          (f) => f.riskLevel !== "STABLE"
        );
        if (atRisk.length === 0) return null;
        return (
          <View style={{ backgroundColor: "rgba(255, 255, 255, 0.32)", borderRadius: 16, padding: 16, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: "#0F172A" }}>
              📉 7-Day Stock Shortage Predictor
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {atRisk.map((f) => (
                <View
                  key={f.bloodGroup}
                  style={{
                    minWidth: 150,
                    flex: 1,
                    backgroundColor: f.riskLevel === "CRITICAL" ? "#FEF2F2" : "#FFFBEB",
                    borderRadius: 10,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: f.riskLevel === "CRITICAL" ? "#FCA5A5" : "#FDE68A",
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "700", color: f.riskLevel === "CRITICAL" ? "#DC2626" : "#B45309" }}>
                    {f.bloodGroup} · {f.riskLevel}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: "#475569", marginTop: 2 }}>{f.reason}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      })()}

      {/* Search & Filters */}
      <View style={styles.filterCard}>
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color="#94A3B8" />
          <TextInput
            placeholder="Search by Unit ID, storage location, or donor name..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            style={styles.input}
          />
        </View>

        <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
          {/* Blood group filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {["ALL", ...bloodGroups].map((g) => (
              <TouchableOpacity
                key={g}
                style={[styles.filterPill, filterGroup === g && styles.filterPillActive]}
                onPress={() => setFilterGroup(g)}
              >
                <Text style={[styles.filterText, filterGroup === g && { color: "#FFF" }]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Inventory Table */}
      <View style={styles.tableCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={{ minWidth: 780, flex: 1 }}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { flex: 1.5 }]}>UNIT ID / BARCODE</Text>
          <Text style={[styles.th, { flex: 1 }]}>BLOOD GROUP</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>COMPONENT</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>STORAGE LOCATION</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>COLLECTION / EXPIRY</Text>
          <Text style={[styles.th, { flex: 1 }]}>STATUS</Text>
          <Text style={[styles.th, { flex: 1.6, textAlign: "right" }]}>ACTIONS</Text>
        </View>

        {filteredItems.map((item) => {
          const isAvailable = item.status === "available";
          const isIssued = item.status === "issued";
          const isReserved = item.status === "reserved";
          return (
            <View key={item.id} style={styles.tableRow}>
              <View style={{ flex: 1.5 }}>
                <Text style={styles.rowTitle}>{item.unitId}</Text>
                <Text style={styles.rowSub}>{item.volumeMl || 450} ml</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Badge label={item.bloodGroup} variant="primary" />
              </View>

              <View style={{ flex: 1.5 }}>
                <Text style={styles.rowTitle}>{item.componentType}</Text>
                <Text style={styles.rowSub}>{item.donorName ? `From: ${item.donorName}` : "Central Batch"}</Text>
              </View>

              <View style={{ flex: 1.5 }}>
                <Text style={styles.rowTitle}>{item.storageLocation}</Text>
              </View>

              <View style={{ flex: 1.5 }}>
                <Text style={styles.rowSub}>Coll: {item.collectionDate}</Text>
                <Text style={[styles.rowTitle, { fontSize: 13, color: "#DC2626" }]}>
                  Exp: {item.expiryDate}
                </Text>
              </View>

              <View style={{ flex: 1 }}>
                <Badge
                  label={item.status.toUpperCase()}
                  variant={isAvailable ? "success" : isReserved ? "warning" : isIssued ? "info" : "danger"}
                  size="sm"
                />
              </View>

              <View style={{ flex: 1.6, flexDirection: "row", justifyContent: "flex-end", gap: 6 }}>
                <TouchableOpacity
                  style={styles.actionIconBtn}
                  onPress={() => setTimelineUnit(item)}
                >
                  <Feather name="git-commit" size={14} color="#0284C7" />
                </TouchableOpacity>
                {isStaffOrAdmin && isAvailable && (
                  <TouchableOpacity
                    style={styles.actionIconBtn}
                    onPress={() => handleListForExchange(item)}
                  >
                    <Feather name="repeat" size={14} color="#7C3AED" />
                  </TouchableOpacity>
                )}
                {isStaffOrAdmin && isAvailable && (
                  <TouchableOpacity
                    style={styles.actionIconBtn}
                    onPress={() => handleStatusChange(item.id, "reserved")}
                  >
                    <Feather name="lock" size={14} color="#D97706" />
                  </TouchableOpacity>
                )}
                {isStaffOrAdmin && isReserved && (
                  <TouchableOpacity
                    style={styles.actionIconBtn}
                    onPress={() => handleStatusChange(item.id, "available")}
                  >
                    <Feather name="unlock" size={14} color="#059669" />
                  </TouchableOpacity>
                )}
                {isStaffOrAdmin && (
                  <TouchableOpacity
                    style={styles.actionIconBtn}
                    onPress={() => handleDeleteUnit(item.id, item.unitId)}
                  >
                    <Feather name="trash-2" size={14} color="#DC2626" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
          </View>
        </ScrollView>
      </View>

      {/* CROSS-HOSPITAL EMERGENCY STOCK EXCHANGE */}
      <View style={{ backgroundColor: "rgba(255, 255, 255, 0.28)", borderRadius: 16, padding: 18, gap: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <View>
            <Text style={{ fontSize: 17, fontWeight: "600", color: "#0F172A" }}>
              🔄 Cross-Hospital Emergency Stock Exchange
            </Text>
            <Text style={{ fontSize: 12.5, color: "#64748B", marginTop: 2 }}>
              Claim surplus units nearing expiry from partner hospitals to prevent blood wastage
            </Text>
          </View>
          <Badge
            label={`${exchangeListings.filter((e) => e.status === "OPEN").length} Available`}
            variant="info"
            size="sm"
          />
        </View>

        <View style={{ gap: 10 }}>
          {exchangeListings.map((ex) => (
            <View
              key={ex.id}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                backgroundColor: "rgba(255, 255, 255, 0.5)",
                borderRadius: 12,
                padding: 12,
                borderWidth: 1,
                borderColor: "rgba(148, 163, 184, 0.2)",
              }}
            >
              <View style={{ flex: 1, minWidth: 190 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Badge label={ex.bloodGroup} variant="primary" size="sm" />
                  <Text style={{ fontSize: 14, fontWeight: "600", color: "#0F172A" }}>
                    {ex.componentType} ({ex.unitId})
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>
                  {ex.sourceHospital} · {ex.sourceCity} · Exp: {ex.expiryDate}
                </Text>
              </View>

              {ex.status === "OPEN" ? (
                <TouchableOpacity
                  onPress={() => handleClaimExchange(ex.id)}
                  style={{ backgroundColor: "#7C3AED", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 }}
                >
                  <Text style={{ color: "#FFF", fontSize: 12.5, fontWeight: "600" }}>Claim Transfer</Text>
                </TouchableOpacity>
              ) : (
                <Badge label={`CLAIMED · ${ex.claimedByHospital || "Partner"}`} variant="success" size="sm" />
              )}
            </View>
          ))}
        </View>
      </View>

      {/* VEIN-TO-VEIN TRACEABILITY TIMELINE MODAL */}
      <Modal visible={Boolean(timelineUnit)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Vein-to-Vein Traceability</Text>
                <Text style={styles.modalSubtitle}>
                  Unit {timelineUnit?.unitId} · {timelineUnit?.bloodGroup} ({timelineUnit?.componentType})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setTimelineUnit(null)}>
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 12, marginTop: 8 }}>
              {timelineUnit &&
                buildUnitTraceabilityTimeline(timelineUnit, requests).map((st) => (
                  <View key={st.stage} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: st.completed ? "#16A34A" : "#CBD5E1",
                        alignItems: "center",
                        justifyContent: "center",
                        marginTop: 2,
                      }}
                    >
                      <Feather name={st.completed ? "check" : "clock"} size={13} color="#FFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <Text style={{ fontSize: 14, fontWeight: "600", color: "#0F172A" }}>{st.stage}</Text>
                        <Text style={{ fontSize: 11.5, color: "#64748B" }}>{st.timestamp}</Text>
                      </View>
                      <Text style={{ fontSize: 12.5, color: "#475569", marginTop: 2 }}>{st.detail}</Text>
                    </View>
                  </View>
                ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* ADD BLOOD UNIT MODAL */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Stock New Blood Unit</Text>
                <Text style={styles.modalSubtitle}>Register laboratory tested blood component into cold chain</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440, marginTop: 14 }}>
              {/* Blood Group */}
              <Text style={styles.inputLabel}>Blood Group (Confirmed ABO/Rh) *</Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {bloodGroups.map((bg) => (
                  <TouchableOpacity
                    key={bg}
                    style={[styles.modalPill, bloodGroup === bg && styles.modalPillActive]}
                    onPress={() => setBloodGroup(bg)}
                  >
                    <Text style={[styles.modalPillText, bloodGroup === bg && { color: "#FFF" }]}>{bg}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Component Type */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Component Type *</Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {componentTypes.map((comp) => (
                  <TouchableOpacity
                    key={comp}
                    style={[styles.modalPill, componentType === comp && styles.modalPillActive]}
                    onPress={() => setComponentType(comp)}
                  >
                    <Text style={[styles.modalPillText, componentType === comp && { color: "#FFF" }]}>
                      {comp}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Volume & Storage Location */}
              <View style={{ flexDirection: "row", gap: 14, marginTop: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Volume (ml)</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={volumeMl}
                    onChangeText={setVolumeMl}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Cold Storage Location</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={storageLocation}
                    onChangeText={setStorageLocation}
                  />
                </View>
              </View>

              {/* Collection & Expiry Date */}
              <View style={{ flexDirection: "row", gap: 14, marginTop: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Collection Date</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={collectionDate}
                    onChangeText={setCollectionDate}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Expiration Date</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={expiryDate}
                    onChangeText={setExpiryDate}
                  />
                </View>
              </View>

              {/* Initial Status */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Initial Stock Status</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(["available", "reserved"] as InventoryStatus[]).map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.modalPill, status === s && styles.modalPillActive]}
                    onPress={() => setStatus(s)}
                  >
                    <Text style={[styles.modalPillText, status === s && { color: "#FFF" }]}>
                      {s.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={{ fontWeight: "500", color: "#64748B" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddUnit} disabled={saving}>
                <Text style={{ fontWeight: "500", color: "#FFF" }}>
                  {saving ? "Registering..." : "Add to Inventory"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  addBtn: {
    backgroundColor: "#DC2626",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtnText: {
    color: "#FFF",
    fontWeight: "500",
    fontSize: 13,
  },
  stockPillCard: {
    flex: 1,
    minWidth: 120,
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  stockGroupTitle: {
    fontSize: 20,
    fontWeight: "500",
    color: "#0F172A",
  },
  stockCountText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#334155",
    marginTop: 4,
  },
  alertBanner: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1.5,
    borderColor: "#FCD34D",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
  },
  filterCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    color: "#0F172A",
    outlineWidth: 0 as any,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
  },
  filterPillActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  filterText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#475569",
  },
  tableCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    overflow: "hidden",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  th: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  rowTitle: {
    fontSize: 15.5,
    fontWeight: "500",
    color: "#0F172A",
  },
  rowSub: {
    fontSize: 13.5,
    color: "#64748B",
    marginTop: 2,
  },
  actionIconBtn: {
    padding: 6,
    backgroundColor: "#F1F5F9",
    borderRadius: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "100%",
    maxWidth: 580,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "500",
    color: "#0F172A",
  },
  modalSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 3,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#334155",
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15.5,
    color: "#0F172A",
  },
  modalPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  modalPillActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  modalPillText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#334155",
  },
  modalFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  saveBtn: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
});
