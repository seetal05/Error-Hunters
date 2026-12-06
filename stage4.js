
import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    setDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const $ = id => document.getElementById(id);
let resolveInitialAuthState;

const initialAuthState = new Promise(resolve => {
    resolveInitialAuthState = resolve;
});

let initialAuthStateResolved = false;
let authSubmissionInProgress = false;

function showMessage(id, message, type = "error") {
    const element = $(id);
    if (!element) return;

    element.textContent = message;
    element.className = "stage4-message " + type;
}

function friendlyError(error) {
    const errors = {
        "auth/email-already-in-use": "This email is already registered. Please login.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/weak-password": "Your password must contain at least 6 characters.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/user-not-found": "No account found. Please register first.",
        "auth/wrong-password": "Incorrect password.",
        "auth/network-request-failed": "Network error. Check your internet connection."
    };

    return errors[error.code] || error.message || "Something went wrong. Please try again.";
}

// ---------------- REGISTRATION ----------------

const registerForm = $("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async event => {
        event.preventDefault();
        const existingUser = await initialAuthState;

        if (existingUser) {
            window.location.replace("profile.html");
            return;
        }

        const name = $("registerName").value.trim();
        const email = $("registerEmail").value.trim().toLowerCase();
        const password = $("registerPassword").value;
        const role = $("registerRole").value;

        if (name.length < 2) {
            showMessage("registerMessage", "Please enter your full name.");
            return;
        }

        if (password.length < 6) {
            showMessage("registerMessage", "Password must contain at least 6 characters.");
            return;
        }

        if (!["participant", "creator"].includes(role)) {
            showMessage("registerMessage", "Please select a valid account type.");
            return;
        }

        const button = registerForm.querySelector('button[type="submit"]');
        button.disabled = true;
        button.textContent = "Creating account...";

        try {
            authSubmissionInProgress = true;
            const credential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            await updateProfile(credential.user, {
                displayName: name
            });

            await setDoc(doc(db, "users", credential.user.uid), {
                name,
                email,
                role,
                createdAt: serverTimestamp()
            });
            authSubmissionInProgress = false;
            showMessage(
                "registerMessage",
                "Account created successfully! Redirecting...",
                "success"
            );

            window.location.href = "profile.html";

        } catch (error) {
            authSubmissionInProgress = false;
            showMessage("registerMessage", friendlyError(error));
            button.disabled = false;
            button.textContent = "Create Account";
        }
    });
}

// ---------------- LOGIN ----------------

const loginForm = $("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        const existingUser = await initialAuthState;

        if (existingUser) {
            window.location.replace("profile.html");
            return;
        }

        const email = $("loginEmail").value.trim().toLowerCase();
        const password = $("loginPassword").value;

        const button = loginForm.querySelector('button[type="submit"]');
        button.disabled = true;
        button.textContent = "Logging in...";

        try {
            authSubmissionInProgress = true;

            await signInWithEmailAndPassword(auth, email, password);

            authSubmissionInProgress = false;

            showMessage(
                "loginMessage",
                "Login successful! Redirecting...",
                "success"
            );

            window.location.href = "profile.html";

        } catch (error) {
            authSubmissionInProgress = false;
            showMessage("loginMessage", friendlyError(error));

            button.disabled = false;
            button.textContent = "Login";
        }
    });
}

// ---------------- LOGOUT ----------------

document.querySelectorAll("#logoutButton").forEach(button => {
    button.addEventListener("click", async () => {
        try {
            await signOut(auth);
            window.location.href = "login.html";
        } catch (error) {
            alert(friendlyError(error));
        }
    });
});

// ---------------- AUTHENTICATION STATE ----------------

onAuthStateChanged(auth, async user => {
    if (!initialAuthStateResolved) {
    initialAuthStateResolved = true;
    resolveInitialAuthState(user);
    }

    const isAuthPage = Boolean(loginForm || registerForm);

    if (user && isAuthPage && !authSubmissionInProgress) {
        window.location.replace("profile.html");
        return;
    }
    const isProfilePage = Boolean($("profileName"));
    const isHistoryPage = Boolean($("historyTableBody"));
    const isAnalyticsPage = Boolean($("analyticsTableBody"));

    if (!user) {
        if (isProfilePage || isHistoryPage || isAnalyticsPage) {
            window.location.href = "login.html";
        }
        return;
    }

    if (isProfilePage || isHistoryPage || isAnalyticsPage) {
        try {
            const userSnapshot = await getDoc(doc(db, "users", user.uid));

            if (!userSnapshot.exists()) {
                await signOut(auth);
                window.location.href = "login.html";
                return;
            }

            const userData = userSnapshot.data();

            // PROFILE

            if (isProfilePage) {
                $("profileName").textContent = userData.name || user.displayName || "User";
                $("profileEmail").textContent = user.email || "";
                $("profileAvatar").textContent =
                    (userData.name || "Q").trim().charAt(0).toUpperCase();

                $("profileRole").textContent =
                    userData.role === "creator" ? "Quiz Creator" : "Participant";

                const joined = userData.createdAt?.toDate
                    ? userData.createdAt.toDate()
                    : null;

                $("profileJoined").textContent = joined
                    ? "Joined: " + joined.toLocaleDateString()
                    : "Account created";

                if (userData.role === "creator") {
                    $("profileHistoryLink").hidden = true;
                } else {
                    $("profileAnalyticsLink").hidden = true;
                }
            }

            // ROLE PROTECTION

            if (isHistoryPage && userData.role !== "participant") {
                alert("This page is only available to participants.");
                window.location.href = "profile.html";
                return;
            }

            if (isAnalyticsPage && userData.role !== "creator") {
                alert("This page is only available to quiz creators.");
                window.location.href = "profile.html";
                return;
            }

        } catch (error) {
            console.error("Profile loading error:", error);
            alert("Unable to load your account information. Please try again.");
        }
    }
});
