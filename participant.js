
import { auth, db } from "./firebase.js";

import { onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { doc, getDoc } from
    "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// =====================================
// CLOUDFLARE BACKEND CONNECTION
// =====================================

const WORKER_URL =
    "https://quizcraft-backend.seetalmitra2005.workers.dev";

async function workerRequest(path, options = {}) {
    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please log in first.");
    }

    const idToken = await user.getIdToken();

    const response = await fetch(`${WORKER_URL}${path}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${idToken}`,
            ...(options.body
                ? { "Content-Type": "application/json" }
                : {}),
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Backend request failed.");
    }

    return data;
}

// =====================================
// COMMON HELPERS
// =====================================

const safeText = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
})[c]);

const getParameter = name =>
    new URLSearchParams(location.search).get(name);

const totalMarks = questions =>
    questions.reduce((sum, q) => sum + Number(q.marks || 0), 0);

// =====================================
// AUTHENTICATION
// =====================================

let currentUser = null;
let currentRole = null;

onAuthStateChanged(auth, async user => {
    if (!user) {
        location.href = "login.html";
        return;
    }

    try {
        const profile = await getDoc(doc(db, "users", user.uid));

        if (!profile.exists()) {
            alert("Your user profile could not be found.");
            return;
        }

        currentUser = user;
        currentRole = profile.data().role;

        if (currentRole !== "participant") {
            alert("Please log in with a Participant account.");
            location.href = "profile.html";
            return;
        }

        initializeAvailableQuizzes();
        initializeQuizAttempt();
        initializeResults();

    } catch (error) {
        console.error(error);
        alert("Unable to verify your account. Please try again.");
    }
});

// =====================================
// AVAILABLE QUIZZES
// =====================================

async function initializeAvailableQuizzes() {
    const container = document.getElementById("availableQuizList");

    if (!container) return;

    const search = document.getElementById("quizSearch");
    const category = document.getElementById("categoryFilter");
    const difficulty = document.getElementById("difficultyFilter");

    container.innerHTML = "<p>Loading published quizzes...</p>";

    try {
        const response = await workerRequest("/quizzes");
        const quizzes = response.quizzes || [];

        function render() {
            const searchText = search.value.trim().toLowerCase();

            const filtered = quizzes.filter(quiz =>
                (quiz.title || "").toLowerCase().includes(searchText) &&
                (!category.value || quiz.category === category.value) &&
                (!difficulty.value || quiz.difficulty === difficulty.value)
            );

            if (!filtered.length) {
                container.innerHTML = `
                    <div class="empty-state catalog-empty">
                        <div class="empty-icon">📚</div>
                        <h3>No quizzes found</h3>
                        <p>Try another search or check back later.</p>
                    </div>`;
                return;
            }

            container.innerHTML = filtered.map(quiz => `
                <article class="catalog-card">
                    <div class="catalog-card-top">
                        <span class="catalog-category">${safeText(quiz.category)}</span>
                        <span class="status status-published">Published</span>
                    </div>

                    <h2>${safeText(quiz.title)}</h2>

                    <p class="catalog-description">
                        ${safeText(quiz.description)}
                    </p>

                    <div class="catalog-meta">
                        <span>❓ ${quiz.questions.length} Questions</span>
                        <span>🏆 ${totalMarks(quiz.questions)} Marks</span>
                        <span>${safeText(quiz.difficulty)}</span>
                    </div>

                    <a href="take-quiz.html?id=${encodeURIComponent(quiz.id)}"
                       class="btn-primary">Start Quiz →</a>
                </article>
            `).join("");
        }

        search.addEventListener("input", render);
        category.addEventListener("change", render);
        difficulty.addEventListener("change", render);

        render();

    } catch (error) {
        console.error(error);

        container.innerHTML = `
            <div class="empty-state">
                <h3>Unable to load quizzes</h3>
                <p>${safeText(error.message)}</p>
            </div>`;
    }
}

// =====================================
// TAKE QUIZ
// =====================================

async function initializeQuizAttempt() {
    const startButton = document.getElementById("startQuizButton");

    if (!startButton) return;

    const quizId = getParameter("id");
    const instructionScreen =
        document.getElementById("instructionScreen");
    const examScreen =
        document.getElementById("examScreen");

    let quiz;

    try {
        const response = await workerRequest("/quizzes");

        quiz = (response.quizzes || []).find(
            item => item.id === quizId
        );

    } catch (error) {
        console.error(error);

        instructionScreen.innerHTML = `
            <div class="content-card empty-state">
                <h3>Unable to load quiz</h3>
                <p>${safeText(error.message)}</p>
            </div>`;

        return;
    }

    if (!quiz || !quiz.questions?.length) {
        instructionScreen.innerHTML = `
            <div class="content-card empty-state">
                <h3>Quiz unavailable</h3>
                <p>This quiz does not exist or is not published.</p>
                <a href="available-quizzes.html" class="btn-primary">
                    Back to Quizzes
                </a>
            </div>`;

        return;
    }

    const questions = quiz.questions;

    let currentQuestion = 0;
    const answers = new Array(questions.length).fill(null);
    let submitted = false;

    document.getElementById("startQuizTitle").textContent =
        quiz.title;

    document.getElementById("startQuizDescription").textContent =
        quiz.description || "";

    document.getElementById("quizInstructionText").textContent =
        quiz.instructions || "Answer all questions carefully.";

    document.getElementById("startQuestionCount").textContent =
        questions.length;

    document.getElementById("startTotalMarks").textContent =
        totalMarks(questions);

    startButton.addEventListener("click", () => {
        instructionScreen.classList.add("hidden");
        examScreen.classList.remove("hidden");

        document.getElementById("attemptQuizTitle").textContent =
            quiz.title;

        renderQuestion();
    });

    function renderQuestion() {
        if (submitted) return;

        const question = questions[currentQuestion];

        const answered = answers.filter(
            value => value !== null
        ).length;

        document.getElementById("questionLabel").textContent =
            `QUESTION ${String(currentQuestion + 1).padStart(2, "0")} · ${question.marks} MARKS`;

        document.getElementById("attemptQuestionProgress").textContent =
            `Question ${currentQuestion + 1} of ${questions.length}`;

        document.getElementById("attemptQuestionText").textContent =
            question.text;

        document.getElementById("attemptProgressBar").style.width =
            `${((currentQuestion + 1) / questions.length) * 100}%`;

        const optionsContainer =
            document.getElementById("answerOptions");

        optionsContainer.innerHTML = ["A", "B", "C", "D"].map(option => `
            <label class="answer-option ${
                answers[currentQuestion] === option ? "selected" : ""
            }">
                <input
                    type="radio"
                    name="quizAnswer"
                    value="${option}"
                    ${answers[currentQuestion] === option ? "checked" : ""}
                >
                <span>
                    <strong>${option}.</strong>
                    ${safeText(question.options?.[option])}
                </span>
            </label>
        `).join("");

        optionsContainer
            .querySelectorAll('input[name="quizAnswer"]')
            .forEach(input => {
                input.addEventListener("change", () => {
                    answers[currentQuestion] = input.value;
                    renderQuestion();
                });
            });

        const previous =
            document.getElementById("previousQuestion");

        const next =
            document.getElementById("nextQuestion");

        previous.disabled = currentQuestion === 0;

        next.disabled =
            currentQuestion === questions.length - 1;

        next.textContent =
            currentQuestion === questions.length - 1
                ? "Last Question"
                : "Next →";

        document.getElementById("answeredSummary").textContent =
            `Answered: ${answered} / ${questions.length}`;

        renderNavigation();
    }

    function renderNavigation() {
        const grid =
            document.getElementById("questionNumberGrid");

        grid.innerHTML = questions.map((question, index) => {
            let classes = "question-number-button";

            if (index === currentQuestion) {
                classes += " current";
            } else if (answers[index] !== null) {
                classes += " answered";
            }

            return `
                <button
                    type="button"
                    class="${classes}"
                    data-index="${index}"
                >
                    ${index + 1}
                </button>
            `;
        }).join("");

        grid.querySelectorAll("button").forEach(button => {
            button.addEventListener("click", () => {
                currentQuestion = Number(button.dataset.index);
                renderQuestion();
            });
        });
    }

    document.getElementById("previousQuestion")
        .addEventListener("click", () => {
            if (currentQuestion > 0) {
                currentQuestion--;
                renderQuestion();
            }
        });

    document.getElementById("nextQuestion")
        .addEventListener("click", () => {
            if (currentQuestion < questions.length - 1) {
                currentQuestion++;
                renderQuestion();
            }
        });

    document.getElementById("submitQuiz")
        .addEventListener("click", async event => {
            if (submitted) return;

            const unanswered = answers.filter(
                value => value === null
            ).length;

            const confirmation = unanswered
                ? `You have ${unanswered} unanswered question(s). Submit anyway?`
                : "Are you sure you want to submit your quiz?";

            if (!confirm(confirmation)) return;

            submitted = true;

            const button = event.currentTarget;

            button.disabled = true;
            button.textContent = "Submitting...";

            try {
                const formattedAnswers = questions.map(
                    (question, index) => ({
                        questionId: question.id,
                        selectedAnswer: answers[index]
                    })
                ).filter(answer =>
                    answer.selectedAnswer !== null
                );

                const response = await workerRequest("/submit", {
                    method: "POST",
                    body: JSON.stringify({
                        quizId,
                        answers: formattedAnswers
                    })
                });

                sessionStorage.setItem(
                    "quizcraft_latest_result",
                    JSON.stringify(response)
                );

                location.href =
                    "results.html?attempt=" +
                    encodeURIComponent(response.attemptId);

            } catch (error) {
                console.error(error);

                submitted = false;
                button.disabled = false;
                button.textContent = "Submit Quiz";

                alert(
                    "Unable to submit your quiz: " + error.message
                );
            }
        });
}

// =====================================
// RESULTS
// =====================================

function initializeResults() {
    const reviewContainer =
        document.getElementById("answerReview");

    if (!reviewContainer) return;

    const attemptId = getParameter("attempt");

    let attempt;

    try {
        attempt = JSON.parse(
            sessionStorage.getItem("quizcraft_latest_result") || "null"
        );
    } catch {
        attempt = null;
    }

    if (!attempt || attempt.attemptId !== attemptId) {
        document.getElementById("resultsContainer").innerHTML = `
            <div class="content-card empty-state">
                <h3>Result not available</h3>
                <p>Please submit a quiz to view its result.</p>
                <a href="available-quizzes.html" class="btn-primary">
                    Explore Quizzes
                </a>
            </div>`;

        return;
    }

    document.getElementById("resultQuizTitle").textContent =
        attempt.quizTitle;

    document.getElementById("resultScore").textContent =
        `${attempt.score} / ${attempt.totalMarks}`;

    document.getElementById("resultPercentage").textContent =
        `${attempt.percentage}%`;

    document.getElementById("correctCount").textContent =
        attempt.correct;

    document.getElementById("incorrectCount").textContent =
        attempt.incorrect;

    document.getElementById("unansweredCount").textContent =
        attempt.unanswered;

    let feedback =
        "Don't give up! Learn from your mistakes and try again.";

    if (attempt.percentage >= 80) {
        feedback = "Excellent performance! Keep it up! 🎉";
    } else if (attempt.percentage >= 60) {
        feedback = "Good work! You are making progress.";
    } else if (attempt.percentage >= 40) {
        feedback = "Nice attempt! Keep practising to improve.";
    }

    document.getElementById("resultFeedback").textContent =
        feedback;

    reviewContainer.innerHTML =
        (attempt.review || []).map((item, index) => {
            const correct = item.isCorrect;
            const unanswered = !item.selectedAnswer;

            const status = correct
                ? "✓ Correct Answer"
                : unanswered
                    ? "○ Not Answered"
                    : "✗ Incorrect Answer";

            const selectedText = unanswered
                ? "Not answered"
                : `${item.selectedAnswer}. ${
                    item.options?.[item.selectedAnswer] || ""
                }`;

            const correctText =
                `${item.correctAnswer}. ${
                    item.options?.[item.correctAnswer] || ""
                }`;

            return `
                <article class="review-item ${
                    correct ? "review-correct" : "review-incorrect"
                }">
                    <div class="review-status">${status}</div>

                    <h3>
                        ${index + 1}. ${safeText(item.question)}
                    </h3>

                    <p>
                        <strong>Your Answer:</strong>
                        ${safeText(selectedText)}
                    </p>

                    <p style="color:#15803d">
                        <strong>Correct Answer:</strong>
                        ${safeText(correctText)}
                    </p>

                    <p>
                        <strong>Marks:</strong>
                        ${correct ? item.marks : 0} / ${item.marks}
                    </p>
                </article>
            `;
        }).join("");
}
