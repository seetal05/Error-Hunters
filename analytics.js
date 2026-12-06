
import { auth } from "./firebase.js";

import { onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const WORKER_URL =
    "https://quizcraft-backend.seetalmitra2005.workers.dev";

const $ = id => document.getElementById(id);

async function loadCreatorAnalytics(user) {
    const tableBody = $("analyticsTableBody");
    const emptyMessage = $("analyticsEmpty");
    const notice = $("analyticsNotice");

    tableBody.innerHTML = "";
    emptyMessage.hidden = true;
    notice.textContent = "Loading creator analytics...";

    try {
        const token = await user.getIdToken();

        const response = await fetch(`${WORKER_URL}/analytics`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load creator analytics."
            );
        }

        const quizzes = data.quizzes || [];

        $("analyticsQuizzes").textContent =
            data.totalQuizzes ?? quizzes.length;

        $("analyticsAttempts").textContent =
            data.totalAttempts ?? 0;

        $("analyticsAverage").textContent =
            `${Number(data.averageScore || 0).toFixed(2)}%`;

        if (quizzes.length === 0) {
            emptyMessage.hidden = false;
            notice.textContent = "";
            return;
        }

        quizzes.forEach(quiz => {
            const row = document.createElement("tr");

            const titleCell = document.createElement("td");
            titleCell.textContent = quiz.title || "Untitled Quiz";

            const statusCell = document.createElement("td");
            statusCell.textContent = quiz.status || "Unknown";

            const attemptsCell = document.createElement("td");
            attemptsCell.textContent = quiz.attempts ?? 0;

            const averageCell = document.createElement("td");
            averageCell.textContent =
                `${Number(quiz.averageScore || 0).toFixed(2)}%`;

            row.append(
                titleCell,
                statusCell,
                attemptsCell,
                averageCell
            );

            tableBody.appendChild(row);
        });

        notice.textContent =
            `Showing performance for ${quizzes.length} quiz(es).`;

    } catch (error) {
        console.error("Creator analytics error:", error);

        notice.textContent =
            error.message || "Unable to load creator analytics.";

        $("analyticsQuizzes").textContent = "—";
        $("analyticsAttempts").textContent = "—";
        $("analyticsAverage").textContent = "—";
    }
}

onAuthStateChanged(auth, user => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    loadCreatorAnalytics(user);
});
