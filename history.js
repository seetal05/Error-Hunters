
import { auth } from "./firebase.js";

import { onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const WORKER_URL =
    "https://quizcraft-backend.seetalmitra2005.workers.dev";

const $ = id => document.getElementById(id);

async function loadQuizHistory(user) {
    const tableBody = $("historyTableBody");
    const emptyMessage = $("historyEmpty");
    const notice = $("historyNotice");

    tableBody.innerHTML = "";
    emptyMessage.hidden = true;
    notice.textContent = "Loading your quiz history...";

    try {
        const token = await user.getIdToken();

        const response = await fetch(`${WORKER_URL}/history`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load quiz history.");
        }

        const attempts = data.attempts || [];

        $("historyAttempts").textContent = attempts.length;

        if (attempts.length === 0) {
            $("historyAverage").textContent = "0%";
            $("historyBest").textContent = "0%";
            emptyMessage.hidden = false;
            notice.textContent = "";
            return;
        }

        const percentages = attempts.map(attempt =>
            Number(attempt.percentage) || 0
        );

        const average =
            percentages.reduce((sum, value) => sum + value, 0) /
            percentages.length;

        const best = Math.max(...percentages);

        $("historyAverage").textContent =
            average.toFixed(2) + "%";

        $("historyBest").textContent =
            best.toFixed(2) + "%";

        attempts.forEach(attempt => {
            const row = document.createElement("tr");

            const quizCell = document.createElement("td");
            quizCell.textContent = attempt.quizTitle || "Untitled Quiz";

            const scoreCell = document.createElement("td");
            scoreCell.textContent =
                `${attempt.score} / ${attempt.totalMarks}`;

            const percentageCell = document.createElement("td");
            percentageCell.textContent =
                `${Number(attempt.percentage).toFixed(2)}%`;

            const dateCell = document.createElement("td");

            const date = attempt.submittedAt
                ? new Date(attempt.submittedAt)
                : null;

            dateCell.textContent =
                date && !Number.isNaN(date.getTime())
                    ? date.toLocaleString()
                    : "Date unavailable";

            row.append(
                quizCell,
                scoreCell,
                percentageCell,
                dateCell
            );

            tableBody.appendChild(row);
        });

        notice.textContent =
            `Showing ${attempts.length} completed quiz attempt(s).`;

    } catch (error) {
        console.error("Quiz history error:", error);

        notice.textContent =
            error.message || "Unable to load quiz history.";

        $("historyAttempts").textContent = "—";
        $("historyAverage").textContent = "—";
        $("historyBest").textContent = "—";
    }
}

onAuthStateChanged(auth, user => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    loadQuizHistory(user);
});
