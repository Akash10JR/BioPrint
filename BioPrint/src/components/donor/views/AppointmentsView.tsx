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
  ActivityIndicator,
  Linking,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  bookAppointment,
  updateAppointmentStatus,
  getDonors,
  subscribeToAppointments,
} from "../../../services/donorService";
import {
  getCurrentCoordinates,
  fetchNearestHospitals,
  geocodeCity,
  getDirectionsUrl,
} from "../../../services/hospitalLocationService";
import {
  Appointment,
  DonorProfile,
  NearbyHospital,
  UserRole,
} from "../../../types/donor";
import { Badge } from "../DonorUIComponents";

export default function AppointmentsView({
  role,
  donorId,
}: {
  role: UserRole;
  donorId?: string;
}) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  // Live Nearest Hospitals State
  const [nearbyHospitals, setNearbyHospitals] = useState<NearbyHospital[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [citySearch, setCitySearch] = useState("");
  const [selectedHospital, setSelectedHospital] = useState<NearbyHospital | null>(null);

  // Form states
  const [selectedDonorId, setSelectedDonorId] = useState(donorId || "DNR-1001");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [timeSlot, setTimeSlot] = useState("10:00 AM - 11:00 AM");
  const [centerName, setCenterName] = useState("Central Blood Bank, MG Road");
  const [notes, setNotes] = useState("");
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    getDonors().then(setDonors);

    // Real-time Firestore listener for appointments
    const unsubscribe = subscribeToAppointments((allAppts) => {
      if (role === "donor" && donorId) {
        setAppointments(allAppts.filter((a) => a.donorId === donorId));
      } else {
        setAppointments(allAppts);
      }
    });

    // Auto-fetch nearest hospitals using device/browser GPS
    loadNearestHospitals();

    return () => unsubscribe();
  }, [donorId, role]);

  const loadNearestHospitals = async () => {
    setLoadingHospitals(true);
    setLocationError(null);
    try {
      const coords = await getCurrentCoordinates();
      const list = await fetchNearestHospitals(coords.latitude, coords.longitude);
      setNearbyHospitals(list);
      if (list.length > 0 && !selectedHospital) {
        setSelectedHospital(list[0]);
        setCenterName(list[0].name);
      }
    } catch (err: any) {
      setLocationError(
        err?.message || "Could not get GPS location. Search by city below to find nearby hospitals."
      );
    } finally {
      setLoadingHospitals(false);
    }
  };

  const handleCitySearch = async () => {
    if (!citySearch.trim()) return;
    setLoadingHospitals(true);
    setLocationError(null);
    try {
      const loc = await geocodeCity(citySearch.trim());
      const list = await fetchNearestHospitals(loc.latitude, loc.longitude);
      setNearbyHospitals(list);
      if (list.length > 0) {
        setSelectedHospital(list[0]);
        setCenterName(list[0].name);
      } else {
        setLocationError(`No hospitals found near "${citySearch.trim()}".`);
      }
    } catch (err: any) {
      setLocationError(err?.message || "City hospital search failed.");
    } finally {
      setLoadingHospitals(false);
    }
  };

  const openBookingForHospital = (hospital?: NearbyHospital) => {
    if (hospital) {
      setSelectedHospital(hospital);
      setCenterName(hospital.name);
    }
    setModalVisible(true);
  };

  const handleBook = async () => {
    const d = donors.find((x) => x.id === selectedDonorId) || donors[0];
    if (!d) return;

    setBooking(true);
    await bookAppointment({
      donorId: d.id,
      donorName: d.fullName,
      bloodGroup: d.confirmedBloodGroup || d.predictedBloodGroup,
      appointmentDate: date,
      timeSlot,
      centerName: selectedHospital?.name || centerName,
      hospitalAddress: selectedHospital?.address,
      distanceKm: selectedHospital?.distanceKm,
      latitude: selectedHospital?.latitude,
      longitude: selectedHospital?.longitude,
      notes: notes.trim(),
    });
    setBooking(false);
    setModalVisible(false);
    if (Platform.OS !== "web") {
      Alert.alert(
        "Appointment Scheduled! 🗓️",
        `Slot reserved at ${selectedHospital?.name || centerName} for ${date} (${timeSlot}).`
      );
    }
  };

  const handleStatusUpdate = async (id: string, status: Appointment["status"]) => {
    await updateAppointmentStatus(id, status);
  };

  const timeSlots = [
    "09:00 AM - 10:00 AM",
    "10:00 AM - 11:00 AM",
    "11:00 AM - 12:00 PM",
    "02:00 PM - 03:00 PM",
    "03:00 PM - 04:00 PM",
    "04:00 PM - 05:00 PM",
  ];

  const fallbackCenters = [
    "Central Blood Bank, MG Road",
    "Red Cross Regional Center, Indiranagar",
    "Apollo Transfusion Medicine Center, Bannerghatta",
    "Manipal Hospital Blood Center, Old Airport Road",
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
      <View style={styles.headerRow}>
        <View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={styles.title}>Donation Appointments</Text>
            <Badge label="LIVE SYNC" variant="success" size="sm" />
          </View>
          <Text style={styles.subtitle}>
            Find the nearest hospitals & blood banks in real time and book your donation slot.
          </Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => openBookingForHospital()}>
          <Feather name="calendar" size={16} color="#FFF" />
          <Text style={styles.addBtnText}>Book Appointment</Text>
        </TouchableOpacity>
      </View>

      {/* REAL-TIME NEAREST HOSPITALS FINDER */}
      <View style={styles.nearbyCard}>
        <View style={styles.nearbyHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nearbyTitle}>📍 Nearest Hospitals & Blood Banks (Live)</Text>
            <Text style={styles.nearbySub}>
              Real-time facility lookup based on your current GPS location or city search.
            </Text>
          </View>
          <TouchableOpacity style={styles.gpsBtn} onPress={loadNearestHospitals}>
            <Feather name="navigation" size={14} color="#DC2626" />
            <Text style={styles.gpsBtnText}>Use My Location</Text>
          </TouchableOpacity>
        </View>

        {/* City Fallback Search */}
        <View style={styles.citySearchRow}>
          <TextInput
            style={styles.cityInput}
            placeholder="Or enter city / area (e.g. Bengaluru, Mumbai, Delhi)..."
            placeholderTextColor="#94A3B8"
            value={citySearch}
            onChangeText={setCitySearch}
            onSubmitEditing={handleCitySearch}
          />
          <TouchableOpacity style={styles.citySearchBtn} onPress={handleCitySearch}>
            <Feather name="search" size={15} color="#FFF" />
            <Text style={{ color: "#FFF", fontWeight: "500", fontSize: 13 }}>Find Hospitals</Text>
          </TouchableOpacity>
        </View>

        {loadingHospitals ? (
          <View style={{ padding: 24, alignItems: "center", gap: 8 }}>
            <ActivityIndicator size="small" color="#DC2626" />
            <Text style={{ fontSize: 13, color: "#64748B" }}>
              Scanning nearby hospitals & blood banks...
            </Text>
          </View>
        ) : locationError ? (
          <View style={styles.errorBox}>
            <Feather name="info" size={16} color="#B45309" />
            <Text style={{ fontSize: 13, color: "#92400E", flex: 1 }}>{locationError}</Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingTop: 6 }}
          >
            {nearbyHospitals.map((h) => (
              <View key={h.id} style={styles.hospitalCard}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Badge
                    label={h.type}
                    variant={h.type === "Blood Bank" ? "danger" : "info"}
                    size="sm"
                  />
                  <Text style={styles.distanceTag}>{h.distanceKm} km away</Text>
                </View>

                <Text style={styles.hospitalName} numberOfLines={2}>
                  {h.name}
                </Text>
                <Text style={styles.hospitalAddr} numberOfLines={2}>
                  {h.address}
                </Text>
                {h.phone ? (
                  <Text style={styles.hospitalPhone}>📞 {h.phone}</Text>
                ) : null}

                <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                  <TouchableOpacity
                    style={styles.bookHereBtn}
                    onPress={() => openBookingForHospital(h)}
                  >
                    <Text style={styles.bookHereText}>Book Here</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.directionsBtn}
                    onPress={() => Linking.openURL(getDirectionsUrl(h.latitude, h.longitude, h.name))}
                  >
                    <Feather name="map-pin" size={13} color="#0284C7" />
                    <Text style={styles.directionsText}>Map</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Appointments List */}
      <View style={styles.tableCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: "100%" }}>
          <View style={{ minWidth: 760, flex: 1 }}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { flex: 1.5 }]}>APPOINTMENT ID / DATE</Text>
          <Text style={[styles.th, { flex: 2 }]}>DONOR NAME / GROUP</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>TIME SLOT</Text>
          <Text style={[styles.th, { flex: 2 }]}>HOSPITAL / CENTER</Text>
          <Text style={[styles.th, { flex: 1.2 }]}>STATUS</Text>
          {role !== "donor" && <Text style={[styles.th, { flex: 1.2, textAlign: "right" }]}>ACTION</Text>}
        </View>

        {appointments.length === 0 ? (
          <View style={{ padding: 32, alignItems: "center" }}>
            <Text style={{ fontSize: 14, color: "#64748B" }}>
              No appointments scheduled yet. Select a nearest hospital above to book a slot.
            </Text>
          </View>
        ) : (
          appointments.map((appt) => (
            <View key={appt.id} style={styles.tableRow}>
              <View style={{ flex: 1.5 }}>
                <Text style={styles.rowTitle}>{appt.id}</Text>
                <Text style={styles.rowSub}>{appt.appointmentDate}</Text>
              </View>

              <View style={{ flex: 2 }}>
                <Text style={styles.rowTitle}>{appt.donorName}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
                  <Badge label={appt.bloodGroup || "Pending"} variant="primary" size="sm" />
                  <Text style={styles.rowSub}>ID: {appt.donorId}</Text>
                </View>
              </View>

              <View style={{ flex: 1.5 }}>
                <Text style={styles.rowTitle}>{appt.timeSlot}</Text>
              </View>

              <View style={{ flex: 2 }}>
                <Text style={styles.rowTitle}>{appt.centerName}</Text>
                {appt.distanceKm !== undefined && (
                  <Text style={{ fontSize: 11, color: "#0284C7", fontWeight: "500" }}>
                    📍 {appt.distanceKm} km away
                  </Text>
                )}
                {appt.hospitalAddress ? <Text style={styles.rowSub}>{appt.hospitalAddress}</Text> : null}
                {appt.notes ? <Text style={styles.rowSub}>{appt.notes}</Text> : null}
              </View>

              <View style={{ flex: 1.2 }}>
                <Badge
                  label={appt.status}
                  variant={appt.status === "SCHEDULED" ? "info" : appt.status === "COMPLETED" ? "success" : "danger"}
                />
              </View>

              {role !== "donor" && (
                <View style={{ flex: 1.2, flexDirection: "row", justifyContent: "flex-end", gap: 6 }}>
                  {appt.status === "SCHEDULED" && (
                    <>
                      <TouchableOpacity
                        style={styles.actionIconBtn}
                        onPress={() => handleStatusUpdate(appt.id, "COMPLETED")}
                      >
                        <Feather name="check" size={16} color="#16A34A" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionIconBtn}
                        onPress={() => handleStatusUpdate(appt.id, "CANCELLED")}
                      >
                        <Feather name="x" size={16} color="#DC2626" />
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              )}
            </View>
          ))
        )}
          </View>
        </ScrollView>
      </View>

      {/* BOOK APPOINTMENT MODAL */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Schedule Donation Appointment</Text>
                <Text style={styles.modalSubtitle}>Real-time booking at nearest hospital or blood bank</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440, marginTop: 14 }}>
              {role !== "donor" && (
                <>
                  <Text style={styles.inputLabel}>Select Donor *</Text>
                  <View style={{ maxHeight: 100, borderWidth: 1, borderColor: "rgba(148, 163, 184, 0.14)", borderRadius: 8, padding: 4 }}>
                    {donors.map((d) => (
                      <TouchableOpacity
                        key={d.id}
                        style={[styles.donorOpt, selectedDonorId === d.id && { backgroundColor: "#FEF2F2" }]}
                        onPress={() => setSelectedDonorId(d.id)}
                      >
                        <Text style={{ fontWeight: "500", color: "#0F172A", fontSize: 13 }}>
                          {d.fullName} ({d.id}) · {d.confirmedBloodGroup || d.predictedBloodGroup}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              <Text style={[styles.inputLabel, { marginTop: 12 }]}>Appointment Date (YYYY-MM-DD)</Text>
              <TextInput style={styles.modalInput} value={date} onChangeText={setDate} />

              <Text style={[styles.inputLabel, { marginTop: 12 }]}>
                Select Nearest Hospital / Blood Bank {nearbyHospitals.length > 0 ? "(Live GPS)" : ""}
              </Text>
              {nearbyHospitals.length > 0 ? (
                nearbyHospitals.slice(0, 6).map((h) => {
                  const isActive = selectedHospital?.id === h.id || centerName === h.name;
                  return (
                    <TouchableOpacity
                      key={h.id}
                      style={[styles.centerOption, isActive && styles.centerOptionActive]}
                      onPress={() => {
                        setSelectedHospital(h);
                        setCenterName(h.name);
                      }}
                    >
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <Text style={[styles.centerText, isActive && { color: "#DC2626", fontWeight: "500" }]}>
                          {h.name}
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: "500", color: "#0284C7" }}>
                          {h.distanceKm} km
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{h.address}</Text>
                    </TouchableOpacity>
                  );
                })
              ) : (
                fallbackCenters.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.centerOption, centerName === c && styles.centerOptionActive]}
                    onPress={() => {
                      setSelectedHospital(null);
                      setCenterName(c);
                    }}
                  >
                    <Text style={[styles.centerText, centerName === c && { color: "#DC2626", fontWeight: "500" }]}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))
              )}

              <Text style={[styles.inputLabel, { marginTop: 12 }]}>Select Time Slot</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {timeSlots.map((slot) => (
                  <TouchableOpacity
                    key={slot}
                    style={[styles.slotPill, timeSlot === slot && styles.slotPillActive]}
                    onPress={() => setTimeSlot(slot)}
                  >
                    <Text style={[styles.slotText, timeSlot === slot && { color: "#FFF" }]}>{slot}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { marginTop: 12 }]}>Special Requests / Notes</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="First time donor, request morning slot, etc."
                value={notes}
                onChangeText={setNotes}
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={{ fontWeight: "500", color: "#64748B" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleBook} disabled={booking}>
                <Text style={{ fontWeight: "500", color: "#FFF" }}>
                  {booking ? "Booking Slot..." : "Confirm Reservation"}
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
  nearbyCard: {
    backgroundColor: "rgba(255, 255, 255, 0.26)",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    gap: 14,
  },
  nearbyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  nearbyTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#0F172A",
  },
  nearbySub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  gpsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  gpsBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#DC2626",
  },
  citySearchRow: {
    flexDirection: "row",
    gap: 10,
  },
  cityInput: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 13,
    color: "#0F172A",
  },
  citySearchBtn: {
    backgroundColor: "#0F172A",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 10,
    padding: 12,
  },
  hospitalCard: {
    width: 250,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.14)",
    borderRadius: 14,
    padding: 14,
    justifyContent: "space-between",
  },
  distanceTag: {
    fontSize: 12,
    fontWeight: "500",
    color: "#0284C7",
  },
  hospitalName: {
    fontSize: 14,
    fontWeight: "500",
    color: "#0F172A",
    marginTop: 10,
  },
  hospitalAddr: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 16,
  },
  hospitalPhone: {
    fontSize: 11,
    color: "#059669",
    fontWeight: "500",
    marginTop: 6,
  },
  bookHereBtn: {
    flex: 1,
    backgroundColor: "#DC2626",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  bookHereText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "500",
  },
  directionsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0F9FF",
    borderWidth: 1,
    borderColor: "#BAE6FD",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  directionsText: {
    color: "#0284C7",
    fontSize: 12,
    fontWeight: "500",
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
    maxWidth: 560,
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
  donorOpt: {
    padding: 6,
    borderRadius: 6,
  },
  centerOption: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 6,
    backgroundColor: "#F8FAFC",
  },
  centerOptionActive: {
    borderColor: "#DC2626",
    backgroundColor: "#FEF2F2",
  },
  centerText: {
    fontSize: 13,
    color: "#334155",
    flex: 1,
  },
  slotPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  slotPillActive: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  slotText: {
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
