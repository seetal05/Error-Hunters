
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getFunctions } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js";

const firebaseConfig = {
    apiKey: "AIzaSyBFAHs68hGkoZxSpmqdAKkko80TC_97P9Q",
    authDomain: "quizcraft-4e963.firebaseapp.com",
    projectId: "quizcraft-4e963",
    storageBucket: "quizcraft-4e963.firebasestorage.app",
    messagingSenderId: "762768990400",
    appId: "1:762768990400:web:7b8d80f52a522ddc050d25",
    measurementId: "G-LDPRE4PBS8"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);