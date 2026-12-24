import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { 
    getAuth, 
    GoogleAuthProvider, 
    signInWithPopup, 
    signOut, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    updateProfile 
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const googleProvider = new GoogleAuthProvider();

const requireAuth = () => {
    if (!auth) {
        throw new Error("Firebase is not configured. Add the VITE_FIREBASE_* values to frontend/.env to enable sign-in.");
    }
    return auth;
};

export const loginWithGoogle = async () => {
    try {
        const result = await signInWithPopup(requireAuth(), googleProvider);
        return result.user;
    } catch (error) {
        console.error("Login failed:", error);
        throw error;
    }
};

export const signUpWithEmail = (email, password) => createUserWithEmailAndPassword(requireAuth(), email, password);
export const loginWithEmail = (email, password) => signInWithEmailAndPassword(requireAuth(), email, password);
export const resetPassword = (email) => sendPasswordResetEmail(requireAuth(), email);
export const updateUserProfile = (user, data) => updateProfile(user, data);

export const logout = () => signOut(requireAuth());
