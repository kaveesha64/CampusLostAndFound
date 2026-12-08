import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCIbT2zGNf4TzdBxNj99LEHPajUv1dBIIU",
  authDomain: "campuslostandfound-8ef1f.firebaseapp.com",
  projectId: "campuslostandfound-8ef1f",
  storageBucket: "campuslostandfound-8ef1f.firebasestorage.app",
  messagingSenderId: "78433551790",
  appId: "1:78433551790:web:7e910d25d373e0a3fb743f"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);