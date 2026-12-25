import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import { initializeAuth } from "firebase/auth";

// Firebase exposes this persistence adapter in its React Native runtime entry.
const getReactNativePersistence = (FirebaseAuth as any).getReactNativePersistence;
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB2xFTHpCu5XOUs4sgQBnjrbHqPiLe7EW4",
  authDomain: "with-u-cde23.firebaseapp.com",
  projectId: "with-u-cde23",
  storageBucket: "with-u-cde23.firebasestorage.app",
  messagingSenderId: "855712804818",
  appId: "1:855712804818:web:4000846a5b60c7cda9620b",
  measurementId: "G-ZCXQ2CR4QZ"
};

const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
export const db = getFirestore(app);
