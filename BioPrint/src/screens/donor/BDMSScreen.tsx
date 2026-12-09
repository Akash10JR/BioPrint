import React, { useState, useContext, useEffect } from "react";
import { ScrollView } from "react-native";
import { AuthContext } from "../../context/AuthContext";
import DonorAppShell from "../../components/donor/DonorAppShell";
import DashboardView from "../../components/donor/views/DashboardView";
import DonorsView from "../../components/donor/views/DonorsView";
import RegisterDonorView from "../../components/donor/views/RegisterDonorView";
import DonorProfileView from "../../components/donor/views/DonorProfileView";
import DonationHistoryView from "../../components/donor/views/DonationHistoryView";
import EligibilityView from "../../components/donor/views/EligibilityView";
import AppointmentsView from "../../components/donor/views/AppointmentsView";
import InventoryView from "../../components/donor/views/InventoryView";
import RequestsView from "../../components/donor/views/RequestsView";
import DonorMatchingView from "../../components/donor/views/DonorMatchingView";
import ReportsView from "../../components/donor/views/ReportsView";
import NotificationsView from "../../components/donor/views/NotificationsView";
import SettingsScreen from "../settings/SettingsScreen";
import ScannerScreen from "../scanner/ScannerScreen";
import { DonorProfile, BloodGroup } from "../../types/donor";
import { useFloatingTabBarScroll } from "../../utils/tabBarEvents";

export default function BDMSScreen({ navigation, route }: any) {
  const { role, donorId, hospitalName, user, logout } = useContext(AuthContext);
  const handleScroll = useFloatingTabBarScroll();

  const initialTab = route?.params?.initialTab || "Dashboard";
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [selectedDonor, setSelectedDonor] = useState<DonorProfile | null>(null);

  const initialPredictedGroup = route?.params?.initialBloodGroup as BloodGroup | undefined;
  const initialConfidence = route?.params?.confidence as string | undefined;

  useEffect(() => {
    if (route?.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab]);

  const handleOpenPrediction = () => {
    setActiveTab("Scanner");
  };

  const handleLogout = async () => {
    if (logout) await logout();
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  const renderActiveView = () => {
    const isAdminOrStaff = role === "admin" || role === "staff";
    const isAdmin = role === "admin";

    switch (activeTab) {
      case "Dashboard":
        return (
          <DashboardView
            role={role}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenPrediction={handleOpenPrediction}
          />
        );

      case "Donors":
        if (!isAdminOrStaff) break;
        return (
          <DonorsView
            onSelectDonor={(donor) => {
              setSelectedDonor(donor);
              setActiveTab("Donor Profile");
            }}
            onRegisterClick={() => setActiveTab("Register Donor")}
          />
        );

      case "Register Donor":
      case "Register as Donor":
        if (!isAdminOrStaff && role !== "donor") break;
        return (
          <RegisterDonorView
            initialPredictedGroup={initialPredictedGroup}
            initialConfidence={initialConfidence}
            initialName={role === "donor" ? (user?.displayName || user?.email?.split("@")[0]) : undefined}
            initialEmail={role === "donor" ? (user?.email || undefined) : undefined}
            userId={role === "donor" ? user?.uid : undefined}
            onSuccess={(newId) => {
              if (role === "donor") {
                setSelectedDonor({ id: newId } as DonorProfile);
                setActiveTab("My Profile");
              } else {
                setActiveTab("Donors");
              }
            }}
          />
        );

      case "Donor Profile":
      case "My Profile":
        return (
          <DonorProfileView
            donorId={selectedDonor?.id || donorId || "DNR-1001"}
            onBack={isAdminOrStaff ? () => {
              setSelectedDonor(null);
              setActiveTab("Donors");
            } : undefined}
            onScheduleClick={() => setActiveTab("Appointments")}
            onRegisterClick={() => setActiveTab(role === "donor" ? "Register as Donor" : "Register Donor")}
          />
        );

      case "Donation History":
      case "My Donations":
        return <DonationHistoryView role={role} />;

      case "Eligibility Check":
      case "Eligibility Status":
        return (
          <EligibilityView
            onScheduleClick={() => setActiveTab("Appointments")}
          />
        );

      case "Appointments":
      case "Donate Blood":
        return <AppointmentsView role={role} donorId={donorId} />;

      case "Blood Inventory":
      case "Blood Availability":
        return <InventoryView role={role} />;

      case "Blood Requests":
      case "My Requests":
      case "New Blood Request":
      case "Request History":
        return <RequestsView role={role} emergencyOnly={false} hospitalName={hospitalName} />;

      case "Emergency Requests":
        if (!isAdminOrStaff) break;
        return <RequestsView role={role} emergencyOnly={true} hospitalName={hospitalName} />;

      case "Donor Matching":
        if (!isAdminOrStaff) break;
        return <DonorMatchingView />;

      case "Reports":
        if (!isAdmin) break;
        return <ReportsView />;

      case "Notifications":
        return <NotificationsView role={role} />;

      case "Settings":
        return <SettingsScreen navigation={navigation} />;

      case "Scanner":
        return <ScannerScreen navigation={navigation} route={route} />;

      default:
        break;
    }

    return (
      <DashboardView
        role={role}
        onNavigate={(tab) => setActiveTab(tab)}
        onOpenPrediction={handleOpenPrediction}
      />
    );
  };

  return (
    <DonorAppShell
      activeTab={activeTab}
      onSelectTab={(tab) => setActiveTab(tab)}
      onOpenPrediction={handleOpenPrediction}
      onLogout={handleLogout}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 115 }}
      >
        {renderActiveView()}
      </ScrollView>
    </DonorAppShell>
  );
}
