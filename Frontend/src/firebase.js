import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getMessaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyAp5ZuNp28bEQOs0wY3wI6YrvsIiMoTz14",
  authDomain: "intelligent-health-monit-cbba8.firebaseapp.com",
  projectId: "intelligent-health-monit-cbba8",
  storageBucket: "intelligent-health-monit-cbba8.firebasestorage.app",
  messagingSenderId: "751289573508",
  appId: "1:751289573508:web:6bb06aebbd3dabd5afe2d1",
  measurementId: "G-M980H49LY9"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export default app;
