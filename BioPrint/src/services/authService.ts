import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Platform } from "react-native";

import { auth, db } from "../config/firebase";

export const registerUser = async ({
  name,
  email,
  password,
}: {
  name: string;
  email: string;
  password: string;
}) => {
  try {
    const userCredential =
      await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

    return {
      success: true,
      user: userCredential.user,
    };
  } catch (error: any) {
    console.log("Signup Error:", error);

    return {
      success: false,
      message:
        "Signup failed. Please try again.",
    };
  }
};

export const loginUser = async ({
  email,
  password,
}: {
  email: string;
  password: string;
}) => {
  try {
    const userCredential =
      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

    return {
      success: true,
      user: userCredential.user,
    };
  } catch (error: any) {
    console.log("Login Error:", error);

    return {
      success: false,
      message:
        "Invalid email or password.",
    };
  }
};

export const resetPassword = async (
  email: string
) => {
  try {
    const trimmedEmail = email.trim().toLowerCase();
    await sendPasswordResetEmail(
      auth,
      trimmedEmail
    );

    return {
      success: true,
      message:
        "Password reset link sent successfully.",
    };
  } catch (error: any) {
    console.log(
      "Password Reset Error:",
      error
    );

    return {
      success: false,
      message:
        error.message || "Unable to send reset link.",
    };
  }
};

export const forgotPassword = resetPassword;

export const verifyResetCode = async (code: string) => {
  try {
    const email = await verifyPasswordResetCode(auth, code);
    return { success: true, email };
  } catch (error: any) {
    console.log("Verify Code Error:", error);
    return {
      success: false,
      message: error.message || "Invalid or expired reset code.",
    };
  }
};

export const confirmNewPassword = async (code: string, newPassword: string) => {
  try {
    await confirmPasswordReset(auth, code, newPassword);
    return {
      success: true,
      message: "Password reset successfully.",
    };
  } catch (error: any) {
    console.log("Confirm Password Error:", error);
    return {
      success: false,
      message: error.message || "Failed to reset password.",
    };
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);

    return {
      success: true,
    };
  } catch (error: any) {
    console.log("Logout Error:", error);

    return {
      success: false,
      message:
        "Logout failed.",
    };
  }
};

export const signInWithGoogle = async () => {
  try {
    if (Platform.OS !== "web" || typeof signInWithPopup !== "function") {
      return {
        success: false,
        message: "Google Sign-In popup is only supported on web. Please use email and password on mobile.",
      };
    }

    const provider = new GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
    provider.setCustomParameters({ prompt: "select_account" });

    let userCredential;
    try {
      userCredential = await signInWithPopup(auth, provider);
    } catch (popupErr: any) {
      if (popupErr?.code === "auth/popup-blocked") {
        await signInWithRedirect(auth, provider);
        return { success: false, message: "Redirecting to Google Sign-In..." };
      }
      throw popupErr;
    }
    const user = userCredential.user;

    if (user) {
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          name: user.displayName || user.email?.split("@")[0] || "User",
          email: user.email,
          createdAt: new Date().toISOString(),
          authProvider: "google",
          photoURL: user.photoURL || null,
        });
      }
    }

    return {
      success: true,
      user,
    };
  } catch (error: any) {
    console.log("Google Sign-In Error:", error);
    // Ignore popup closed by user gracefully
    if (error.code === "auth/popup-closed-by-user") {
      return { success: false, message: "Sign-in cancelled." };
    }
    return {
      success: false,
      message: error.message || "Google Authentication failed.",
    };
  }
};