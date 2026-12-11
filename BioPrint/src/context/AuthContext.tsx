import React, {
  createContext,
  useEffect,
  useState,
} from "react";

import {
  User,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { auth, db } from "../config/firebase";
import { UserRole } from "../types/donor";
import { seedDemoData, resolveRoleFromEmail, getDonors, registerDonor, updateDonor } from "../services/donorService";

export interface AuthContextType {
  user: User | null;
  authLoading: boolean;
  isLoggedIn: boolean;
  role: UserRole;
  setRole: (role: UserRole) => Promise<void>;
  donorId?: string;
  hospitalName?: string;
  loginAsDemoRole: (role: UserRole) => Promise<void>;
  applyRoleForEmail: (email: string, explicitRole?: UserRole) => Promise<UserRole>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | any>(null);

const ROLE_STORAGE_KEY = "@bioprint_current_role";

export default function AuthProvider({
  children,
}: any) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [role, setRoleState] = useState<UserRole>("donor");
  const [donorId, setDonorId] = useState<string>("DNR-1001");
  const [hospitalName, setHospitalName] = useState<string>("Apollo Multispecialty Hospital");

  const syncDonorProfileForUser = async (currentUser: User) => {
    try {
      const donors = await getDonors();
      const emailLower = currentUser.email?.toLowerCase();
      const matched = donors.find(
        (d) =>
          d.userId === currentUser.uid ||
          (emailLower && d.email?.toLowerCase() === emailLower)
      );

      if (matched) {
        const displayName = currentUser.displayName?.trim();
        const needsSync =
          matched.userId !== currentUser.uid ||
          (currentUser.email && matched.email !== currentUser.email) ||
          (displayName && (!matched.fullName || matched.fullName === emailLower?.split("@")[0]));

        if (needsSync) {
          await updateDonor(matched.id, {
            userId: currentUser.uid,
            email: currentUser.email || matched.email,
            fullName: displayName || matched.fullName,
          });
        }
        setDonorId(matched.id);
        return;
      }

      const fallbackName =
        currentUser.displayName?.trim() ||
        currentUser.email?.split("@")[0] ||
        "Registered Donor";

      const created = await registerDonor({
        userId: currentUser.uid,
        fullName: fallbackName,
        email: currentUser.email || "",
        phone: "",
        dob: "1998-01-01",
        age: 27,
        gender: "Male",
        address: "",
        city: "",
        state: "",
        pincode: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        isLabVerified: false,
        medicalConditions: [],
        medicalConsent: true,
        eligibilityStatus: "ELIGIBLE",
      });
      setDonorId(created.id);
    } catch (_) {}
  };

  const setRole = async (newRole: UserRole) => {
    setRoleState(newRole);
    if (newRole === "donor" && !auth.currentUser) {
      setDonorId("DNR-1001");
    } else if (newRole === "hospital") {
      setHospitalName("Apollo Multispecialty Hospital");
    }
    await AsyncStorage.setItem(ROLE_STORAGE_KEY, newRole);
  };

  const applyRoleForEmail = async (email: string, explicitRole?: UserRole): Promise<UserRole> => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists() && userDoc.data()?.role) {
          const storedRole = userDoc.data().role as UserRole;
          await setRole(storedRole);
          if (storedRole === "donor") {
            await syncDonorProfileForUser(currentUser);
          }
          return storedRole;
        }
      } catch (_) {}
    }
    const determinedRole = resolveRoleFromEmail(email, explicitRole);
    await setRole(determinedRole);
    if (determinedRole === "donor" && currentUser) {
      await syncDonorProfileForUser(currentUser);
    }
    return determinedRole;
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn("Sign out error:", err);
    }
    setUser(null);
    await AsyncStorage.removeItem(ROLE_STORAGE_KEY);
  };

  useEffect(() => {
    seedDemoData();

    AsyncStorage.getItem(ROLE_STORAGE_KEY).then((saved) => {
      if (saved && ["admin", "staff", "donor", "hospital"].includes(saved)) {
        setRoleState(saved as UserRole);
      }
    });

    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        setUser(currentUser);
        if (currentUser && currentUser.email) {
          let finalRole: UserRole = resolveRoleFromEmail(currentUser.email);
          try {
            const userDoc = await getDoc(doc(db, "users", currentUser.uid));
            if (userDoc.exists()) {
              const data = userDoc.data();
              if (data?.role && ["admin", "staff", "donor", "hospital"].includes(data.role)) {
                finalRole = data.role as UserRole;
              } else {
                await setDoc(doc(db, "users", currentUser.uid), { role: finalRole }, { merge: true });
              }
              if (finalRole === "hospital" && data?.organizationName) {
                setHospitalName(data.organizationName);
              }
            } else {
              await setDoc(doc(db, "users", currentUser.uid), {
                name: currentUser.displayName || currentUser.email.split("@")[0],
                email: currentUser.email,
                role: finalRole,
                createdAt: new Date().toISOString(),
              }, { merge: true });
            }
          } catch (_) {
            // Fallback to email-inferred role
          }

          await setRole(finalRole);

          if (finalRole === "donor") {
            await syncDonorProfileForUser(currentUser);
          }
        }
        setAuthLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const loginAsDemoRole = async (newRole: UserRole) => {
    await setRole(newRole);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isLoggedIn: !!user,
        role,
        setRole,
        donorId,
        hospitalName,
        loginAsDemoRole,
        applyRoleForEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
