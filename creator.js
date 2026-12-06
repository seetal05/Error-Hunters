
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where,
    setDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const $ = id => document.getElementById(id);

let currentUser = null;
let currentQuiz = null;

function message(id, text, color = "#2563eb") {
    const element = $(id);
    if (!element) return;
    element.textContent = text;
    element.style.color = color;
}

function makeId() {
    return crypto.randomUUID();
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    })[char]);
}

async function requireCreator(user) {
    if (!user) {
        location.href = "login.html";
        return false;
    }

    const profile = await getDoc(doc(db, "users", user.uid));

    if (!profile.exists() || profile.data().role !== "creator") {
        alert("This page is only available to quiz creators.");
        location.href = "profile.html";
        return false;
    }

    currentUser = {
        uid: user.uid,
        name: profile.data().name || user.displayName || "Quiz Creator"
    };

    return true;
}

// ---------------- DASHBOARD ----------------

async function loadDashboard() {
    const list = $("quizList");
    if (!list) return;

    const q = query(
        collection(db, "quizzes"),
        where("creatorUid", "==", currentUser.uid)
    );

    const snapshot = await getDocs(q);
    const quizzes = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
    }));

    const published = quizzes.filter(q => q.status === "published");
    const drafts = quizzes.filter(q => q.status === "draft");

    $("totalQuizzes").textContent = quizzes.length;
    $("publishedQuizzes").textContent = published.length;
    $("draftQuizzes").textContent = drafts.length;

    $("totalQuestions").textContent = quizzes.reduce(
        (total, quiz) => total + (quiz.questions || []).length, 0
    );

    if (!quizzes.length) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <h3>No quizzes created yet</h3>
                <p>Start creating your first quiz.</p>
                <a href="create-quiz.html" class="btn-primary">
                    + Create Your First Quiz
                </a>
            </div>`;
        return;
    }

    quizzes.sort((a, b) =>
        (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
    );

    list.innerHTML = quizzes.map(quiz => `
        <div class="quiz-item">
            <div class="quiz-item-info">
                <h3>${escapeHTML(quiz.title)}</h3>
                <p>
                    ${escapeHTML(quiz.category)}
                    · ${(quiz.questions || []).length} Questions
                    · ${escapeHTML(quiz.difficulty)}
                </p>
            </div>
            <span class="status ${
                quiz.status === "published"
                    ? "status-published" : "status-draft"
            }">${escapeHTML(quiz.status)}</span>
            <a href="manage-questions.html?id=${encodeURIComponent(quiz.id)}"
               class="btn-small">Manage →</a>
        </div>
    `).join("");
}

// ---------------- CREATE QUIZ ----------------

const createForm = $("createQuizForm");

if (createForm) {
    createForm.addEventListener("submit", async event => {
        event.preventDefault();
        await createQuizAndContinue();
    });

    $("saveDraft").addEventListener("click", async () => {
        if (!createForm.reportValidity()) return;
        await createQuizAndContinue(true);
    });
}

async function createQuizAndContinue(saveOnly = false) {
    const title = $("quizTitle").value.trim();
    const description = $("quizDescription").value.trim();
    const category = $("quizCategory").value;

    if (!title || !description || !category) {
        message("createQuizMessage", "Please complete all required fields.", "#dc2626");
        return;
    }

    const quizId = makeId();

    const quiz = {
        title,
        description,
        category,
        difficulty: $("quizDifficulty").value,
        instructions: $("quizInstructions").value.trim(),
        status: "draft",
        questions: [],
        creatorUid: currentUser.uid,
        creatorName: currentUser.name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    };

    try {
        await setDoc(doc(db, "quizzes", quizId), quiz);

        if (saveOnly) {
            alert("Quiz saved as a draft!");
            location.href = "dashboard.html";
        } else {
            location.href = "manage-questions.html?id=" +
                encodeURIComponent(quizId);
        }
    } catch (error) {
        console.error(error);
        message("createQuizMessage",
            "Unable to save quiz: " + error.message, "#dc2626");
    }
}

// ---------------- QUESTION MANAGER ----------------

async function getCurrentQuiz() {
    const quizId = new URLSearchParams(location.search).get("id");
    if (!quizId) return null;

    const snapshot = await getDoc(doc(db, "quizzes", quizId));
    if (!snapshot.exists()) return null;

    const quiz = { id: snapshot.id, ...snapshot.data() };

    if (quiz.creatorUid !== currentUser.uid) return null;

    return quiz;
}

function renderQuestions() {
    const list = $("questionList");
    if (!list || !currentQuiz) return;

    const questions = currentQuiz.questions || [];
    $("questionCount").textContent = questions.length + " Questions";

    if (!questions.length) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">❓</div>
                <h3>No questions added</h3>
                <p>Use the form to add your first MCQ.</p>
            </div>`;
        return;
    }

    list.innerHTML = questions.map((question, index) => `
        <div class="question-item">
            <div class="question-meta">
                <span class="question-number">QUESTION ${index + 1}</span>
                <span class="status status-draft">${Number(question.marks)} Marks</span>
            </div>
            <h3>${escapeHTML(question.text)}</h3>
            ${["A", "B", "C", "D"].map(option => `
                <p class="${question.correctAnswer === option ? "correct-answer" : ""}">
                    ${option}. ${escapeHTML(question.options[option])}
                    ${question.correctAnswer === option ? " ✓ Correct" : ""}
                </p>
            `).join("")}
            <div class="question-actions">
                <button type="button" class="btn-small"
                    data-action="edit" data-id="${escapeHTML(question.id)}">Edit</button>
                <button type="button" class="btn-danger"
                    data-action="delete" data-id="${escapeHTML(question.id)}">Delete</button>
            </div>
        </div>
    `).join("");
}

async function saveCurrentQuiz() {
    await updateDoc(doc(db, "quizzes", currentQuiz.id), {
        questions: currentQuiz.questions,
        updatedAt: serverTimestamp()
    });
}

function resetQuestionForm() {
    $("questionForm").reset();
    $("editingQuestionId").value = "";
    $("questionFormTitle").textContent = "Add New Question";
    $("questionSubmitButton").textContent = "+ Add Question";
    $("cancelEdit").classList.add("hidden");
    $("questionMarks").value = 1;
}

const questionForm = $("questionForm");

if (questionForm) {
    questionForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!currentQuiz) return;

        const text = $("questionText").value.trim();
        const options = {
            A: $("optionA").value.trim(),
            B: $("optionB").value.trim(),
            C: $("optionC").value.trim(),
            D: $("optionD").value.trim()
        };
        const correctAnswer = $("correctAnswer").value;
        const marks = Number($("questionMarks").value);
        const editingId = $("editingQuestionId").value;

        if (!text || Object.values(options).some(value => !value) ||
            !["A", "B", "C", "D"].includes(correctAnswer) ||
            !Number.isInteger(marks) || marks < 1 || marks > 100) {
            message("questionMessage", "Please complete all fields correctly.", "#dc2626");
            return;
        }

        if (editingId) {
            const question = currentQuiz.questions.find(q => q.id === editingId);
            if (question) Object.assign(question, {
                text, options, correctAnswer, marks
            });
        } else {
            currentQuiz.questions.push({
                id: makeId(), text, options, correctAnswer, marks
            });
        }

        try {
            await saveCurrentQuiz();
            renderQuestions();
            resetQuestionForm();
            message("questionMessage", "Question saved successfully!", "#16a34a");
        } catch (error) {
            console.error(error);
            message("questionMessage", "Could not save question: " + error.message, "#dc2626");
        }
    });

    $("questionList").addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button || !currentQuiz) return;

        const question = currentQuiz.questions.find(
            q => q.id === button.dataset.id
        );
        if (!question) return;

        if (button.dataset.action === "delete") {
            if (!confirm("Delete this question?")) return;

            currentQuiz.questions = currentQuiz.questions.filter(
                q => q.id !== question.id
            );

            try {
                await saveCurrentQuiz();
                renderQuestions();
                message("questionMessage", "Question deleted.", "#16a34a");
            } catch (error) {
                message("questionMessage", error.message, "#dc2626");
            }
        }

        if (button.dataset.action === "edit") {
            $("editingQuestionId").value = question.id;
            $("questionText").value = question.text;
            $("optionA").value = question.options.A;
            $("optionB").value = question.options.B;
            $("optionC").value = question.options.C;
            $("optionD").value = question.options.D;
            $("correctAnswer").value = question.correctAnswer;
            $("questionMarks").value = question.marks;
            $("questionFormTitle").textContent = "Edit Question";
            $("questionSubmitButton").textContent = "Update Question";
            $("cancelEdit").classList.remove("hidden");
            $("questionText").focus();
        }
    });

    $("cancelEdit").addEventListener("click", resetQuestionForm);

    $("saveQuestions").addEventListener("click", async () => {
        try {
            await saveCurrentQuiz();
            message("publishMessage", "All changes saved!", "#16a34a");
        } catch (error) {
            message("publishMessage", error.message, "#dc2626");
        }
    });

    $("publishQuiz").addEventListener("click", async () => {
        if (!currentQuiz || !currentQuiz.questions.length) {
            message("publishMessage", "Add at least one question first.", "#dc2626");
            return;
        }

        if (!confirm("Publish this quiz?")) return;

        try {
            await updateDoc(doc(db, "quizzes", currentQuiz.id), {
                status: "published",
                questions: currentQuiz.questions,
                updatedAt: serverTimestamp()
            });
            alert("Quiz published successfully!");
            location.href = "dashboard.html";
        } catch (error) {
            message("publishMessage", "Unable to publish: " + error.message, "#dc2626");
        }
    });
}

// ---------------- STARTUP ----------------

onAuthStateChanged(auth, async user => {
    try {
        const allowed = await requireCreator(user);
        if (!allowed) return;

        if ($("quizList")) await loadDashboard();

        if (questionForm) {
            currentQuiz = await getCurrentQuiz();

            if (!currentQuiz) {
                $("managerQuizTitle").textContent = "Quiz Not Found";
                $("managerQuizInfo").textContent =
                    "This quiz does not exist or does not belong to your account.";
                questionForm.classList.add("hidden");
                $("publishQuiz").disabled = true;
                $("questionList").innerHTML = `
                    <div class="empty-state">
                        <h3>Quiz not found</h3>
                        <a href="dashboard.html" class="btn-primary">Back to Dashboard</a>
                    </div>`;
                return;
            }

            $("managerQuizTitle").textContent = currentQuiz.title;
            $("managerQuizInfo").textContent =
                currentQuiz.category + " · " +
                currentQuiz.difficulty + " · " + currentQuiz.status;

            renderQuestions();
        }
    } catch (error) {
        console.error(error);
        alert("Unable to load creator workspace: " + error.message);
    }
});
