
/* =========================================
   QUIZCRAFT - APPLICATION JAVASCRIPT
========================================= */

const STORAGE_KEY = "quizcraft_quizzes";


// =========================================
// GENERAL HELPER FUNCTIONS
// =========================================

function getQuizzes() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (error) {
        console.error("Could not read saved quizzes:", error);
        return [];
    }
}

function saveQuizzes(quizzes) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(quizzes));
}

function generateId() {
    return window.crypto && crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString() + Math.random().toString(16).slice(2);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function showMessage(elementId, message, color = "#2563eb") {
    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;
    element.style.color = color;
}


// =========================================
// AUTHENTICATION INTERFACE
// =========================================

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const formTitle = document.getElementById("formTitle");
const formDescription = document.getElementById("formDescription");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

function displayRegister() {
    if (!loginForm || !registerForm) return;

    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");

    formTitle.textContent = "Create an Account";

    formDescription.textContent =
        "Join QuizCraft and start your learning journey.";

    showMessage("authMessage", "");
}

function displayLogin() {
    if (!loginForm || !registerForm) return;

    registerForm.classList.add("hidden");
    loginForm.classList.remove("hidden");

    formTitle.textContent = "Welcome Back!";

    formDescription.textContent =
        "Login to continue your learning journey.";

    showMessage("authMessage", "");
}

if (showRegister) {
    showRegister.addEventListener("click", event => {
        event.preventDefault();
        displayRegister();
    });
}

if (showLogin) {
    showLogin.addEventListener("click", event => {
        event.preventDefault();
        displayLogin();
    });
}

if (loginForm && registerForm) {

    const parameters = new URLSearchParams(location.search);

    if (parameters.get("mode") === "register") {
        displayRegister();
    } else {
        displayLogin();
    }

    registerForm.addEventListener("submit", event => {
        event.preventDefault();

        const password =
            document.getElementById("registerPassword").value;

        const confirmation =
            document.getElementById("confirmPassword").value;

        if (password !== confirmation) {
            showMessage("authMessage", "Passwords do not match!", "#dc2626");
            return;
        }

        showMessage(
            "authMessage",
            "Form validated! Real registration will be connected through Firebase."
        );
    });

    loginForm.addEventListener("submit", event => {
        event.preventDefault();

        showMessage(
            "authMessage",
            "Form validated! Firebase login will be connected in the backend stage."
        );
    });
}


// =========================================
// DASHBOARD
// =========================================

function loadDashboard() {

    const quizList = document.getElementById("quizList");

    if (!quizList) return;

    const quizzes = getQuizzes();

    const published = quizzes.filter(
        quiz => quiz.status === "published"
    );

    const drafts = quizzes.filter(
        quiz => quiz.status === "draft"
    );

    const totalQuestions = quizzes.reduce(
        (total, quiz) => total + (quiz.questions || []).length,
        0
    );

    document.getElementById("totalQuizzes").textContent =
        quizzes.length;

    document.getElementById("publishedQuizzes").textContent =
        published.length;

    document.getElementById("draftQuizzes").textContent =
        drafts.length;

    document.getElementById("totalQuestions").textContent =
        totalQuestions;


    if (quizzes.length === 0) {

        quizList.innerHTML = `
            <div class="empty-state">

                <div class="empty-icon">📝</div>

                <h3>No quizzes created yet</h3>

                <p>
                    Start creating your first quiz to see it here.
                </p>

                <a href="create-quiz.html" class="btn-primary">
                    + Create Your First Quiz
                </a>

            </div>
        `;

        return;
    }


    quizList.innerHTML = quizzes.map(quiz => {

        const questionCount = (quiz.questions || []).length;

        const statusClass =
            quiz.status === "published"
                ? "status-published"
                : "status-draft";

        return `

            <div class="quiz-item">

                <div class="quiz-item-info">

                    <h3>${escapeHTML(quiz.title)}</h3>

                    <p>
                        ${escapeHTML(quiz.category)}
                        · ${questionCount} Questions
                        · ${escapeHTML(quiz.difficulty)}
                    </p>

                </div>


                <span class="status ${statusClass}">
                    ${escapeHTML(quiz.status)}
                </span>


                <a
                    href="manage-questions.html?id=${encodeURIComponent(quiz.id)}"
                    class="btn-small"
                >
                    Manage →
                </a>

            </div>

        `;

    }).join("");

}

loadDashboard();


// =========================================
// CREATE QUIZ
// =========================================

const createQuizForm = document.getElementById("createQuizForm");

function createQuiz(status) {

    const title = document.getElementById("quizTitle").value.trim();

    const description =
        document.getElementById("quizDescription").value.trim();

    const category = document.getElementById("quizCategory").value;

    const difficulty =
        document.getElementById("quizDifficulty").value;

    const instructions =
        document.getElementById("quizInstructions").value.trim();


    if (!title || !description || !category) {

        showMessage(
            "createQuizMessage",
            "Please complete all required fields.",
            "#dc2626"
        );

        return;
    }


    const quizzes = getQuizzes();

    const quiz = {
    id: generateId(),
    title: title,
    description: description,
    category: category,
    difficulty: difficulty,
    instructions: instructions,
    status: status,
    questions: [],
    createdAt: new Date().toISOString(),

    createdBy: JSON.parse(
        localStorage.getItem("quizcraft_session") || "null"
    )?.userId || null,

    creatorName: JSON.parse(
        localStorage.getItem("quizcraft_users") || "[]"
    ).find(user =>
        user.id === JSON.parse(
            localStorage.getItem("quizcraft_session") || "null"
        )?.userId
    )?.name || "Unknown Creator"
};

    quizzes.push(quiz);

    saveQuizzes(quizzes);


    if (status === "draft") {

        alert("Quiz saved as draft!");

        window.location.href = "dashboard.html";

    } else {

        window.location.href =
            "manage-questions.html?id=" + encodeURIComponent(quiz.id);

    }

}


if (createQuizForm) {

    createQuizForm.addEventListener("submit", event => {

        event.preventDefault();

        createQuiz("draft");

        // The newly created quiz can now receive questions.
    });

    document.getElementById("saveDraft").addEventListener(
        "click",
        () => {

            if (!createQuizForm.reportValidity()) return;

            createQuiz("draft");

        }
    );

    createQuizForm.addEventListener("submit", event => {
        // The submission above is handled by the main listener.
    });

    // The main submit action will save a draft and open its manager.
    // Change the status to draft initially; publish after adding questions.

}


// =========================================
// QUESTION MANAGER
// =========================================

const questionForm = document.getElementById("questionForm");

let currentQuiz = null;


function getCurrentQuiz() {

    const parameters = new URLSearchParams(location.search);

    const quizId = parameters.get("id");

    if (!quizId) return null;

    return getQuizzes().find(quiz => quiz.id === quizId) || null;
}


function saveCurrentQuiz() {

    if (!currentQuiz) return;

    const quizzes = getQuizzes();

    const index = quizzes.findIndex(
        quiz => quiz.id === currentQuiz.id
    );

    if (index === -1) return;

    quizzes[index] = currentQuiz;

    saveQuizzes(quizzes);

}


function resetQuestionForm() {

    if (!questionForm) return;

    questionForm.reset();

    document.getElementById("editingQuestionId").value = "";

    document.getElementById("questionFormTitle").textContent =
        "Add New Question";

    document.getElementById("questionSubmitButton").textContent =
        "+ Add Question";

    document.getElementById("cancelEdit").classList.add("hidden");

    document.getElementById("questionMarks").value = 1;

}


function loadQuestions() {

    const questionList = document.getElementById("questionList");

    if (!questionList || !currentQuiz) return;

    const questions = currentQuiz.questions || [];

    document.getElementById("questionCount").textContent =
        questions.length + " Questions";


    if (questions.length === 0) {

        questionList.innerHTML = `
            <div class="empty-state">

                <div class="empty-icon">❓</div>

                <h3>No questions added</h3>

                <p>
                    Use the form to add your first MCQ.
                </p>

            </div>
        `;

        return;
    }


    questionList.innerHTML = questions.map((question, index) => {

        return `

            <div class="question-item">

                <div class="question-meta">

                    <span class="question-number">
                        QUESTION ${index + 1}
                    </span>

                    <span class="status status-draft">
                        ${Number(question.marks)} Marks
                    </span>

                </div>


                <h3>${escapeHTML(question.text)}</h3>

                ${["A", "B", "C", "D"].map(option => `

                    <p class="${
                        question.correctAnswer === option
                            ? "correct-answer"
                            : ""
                    }">

                        ${option}. ${escapeHTML(question.options[option])}

                        ${
                            question.correctAnswer === option
                                ? " ✓ Correct"
                                : ""
                        }

                    </p>

                `).join("")}


                <div class="question-actions">

                    <button
                        type="button"
                        class="btn-small"
                        data-action="edit"
                        data-id="${escapeHTML(question.id)}"
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        class="btn-danger"
                        data-action="delete"
                        data-id="${escapeHTML(question.id)}"
                    >
                        Delete
                    </button>

                </div>

            </div>

        `;

    }).join("");

}


// =========================================
// INITIALIZE QUESTION MANAGER
// =========================================

if (questionForm) {

    currentQuiz = getCurrentQuiz();

    if (!currentQuiz) {

        document.getElementById("managerQuizTitle").textContent =
            "Quiz Not Found";

        document.getElementById("managerQuizInfo").textContent =
            "Please return to the dashboard and select a quiz.";

        questionForm.classList.add("hidden");

        document.getElementById("questionList").innerHTML = `
            <div class="empty-state">
                <h3>Quiz not found</h3>
                <a href="dashboard.html" class="btn-primary">
                    Back to Dashboard
                </a>
            </div>
        `;

        document.getElementById("publishQuiz").disabled = true;

    } else {

        document.getElementById("managerQuizTitle").textContent =
            currentQuiz.title;

        document.getElementById("managerQuizInfo").textContent =
            currentQuiz.category + " · " +
            currentQuiz.difficulty + " · " +
            currentQuiz.status;

        loadQuestions();

    }


    // ADD OR UPDATE QUESTION

    questionForm.addEventListener("submit", event => {

        event.preventDefault();

        if (!currentQuiz) return;

        const questionText =
            document.getElementById("questionText").value.trim();

        const options = {
            A: document.getElementById("optionA").value.trim(),
            B: document.getElementById("optionB").value.trim(),
            C: document.getElementById("optionC").value.trim(),
            D: document.getElementById("optionD").value.trim()
        };

        const correctAnswer =
            document.getElementById("correctAnswer").value;

        const marks = Number(
            document.getElementById("questionMarks").value
        );

        const editingId =
            document.getElementById("editingQuestionId").value;


        if (
            !questionText ||
            !options.A ||
            !options.B ||
            !options.C ||
            !options.D ||
            !correctAnswer ||
            !Number.isInteger(marks) ||
            marks < 1 ||
            marks > 100
        ) {

            showMessage(
                "questionMessage",
                "Please complete all fields correctly.",
                "#dc2626"
            );

            return;
        }


        if (editingId) {

            const question = currentQuiz.questions.find(
                item => item.id === editingId
            );

            if (question) {

                question.text = questionText;
                question.options = options;
                question.correctAnswer = correctAnswer;
                question.marks = marks;

            }

            showMessage(
                "questionMessage",
                "Question updated successfully!",
                "#16a34a"
            );

        } else {

            currentQuiz.questions.push({

                id: generateId(),

                text: questionText,

                options: options,

                correctAnswer: correctAnswer,

                marks: marks

            });

            showMessage(
                "questionMessage",
                "Question added successfully!",
                "#16a34a"
            );

        }


        saveCurrentQuiz();

        loadQuestions();

        resetQuestionForm();

    });


    // EDIT AND DELETE QUESTION

    document.getElementById("questionList").addEventListener(
        "click",
        event => {

            const button = event.target.closest("button[data-action]");

            if (!button || !currentQuiz) return;

            const action = button.dataset.action;

            const questionId = button.dataset.id;

            const question = currentQuiz.questions.find(
                item => item.id === questionId
            );

            if (!question) return;


            if (action === "delete") {

                if (!confirm("Are you sure you want to delete this question?")) {
                    return;
                }

                currentQuiz.questions =
                    currentQuiz.questions.filter(
                        item => item.id !== questionId
                    );

                saveCurrentQuiz();

                loadQuestions();

                showMessage(
                    "questionMessage",
                    "Question deleted successfully!",
                    "#16a34a"
                );

            }


            if (action === "edit") {

                document.getElementById("editingQuestionId").value =
                    question.id;

                document.getElementById("questionText").value =
                    question.text;

                document.getElementById("optionA").value =
                    question.options.A;

                document.getElementById("optionB").value =
                    question.options.B;

                document.getElementById("optionC").value =
                    question.options.C;

                document.getElementById("optionD").value =
                    question.options.D;

                document.getElementById("correctAnswer").value =
                    question.correctAnswer;

                document.getElementById("questionMarks").value =
                    question.marks;


                document.getElementById("questionFormTitle").textContent =
                    "Edit Question";

                document.getElementById("questionSubmitButton").textContent =
                    "Update Question";

                document.getElementById("cancelEdit").classList.remove("hidden");

                document.getElementById("questionText").focus();

            }

        }
    );


    // CANCEL EDITING

    document.getElementById("cancelEdit").addEventListener(
        "click",
        resetQuestionForm
    );


    // SAVE QUESTIONS

    document.getElementById("saveQuestions").addEventListener(
        "click",
        () => {

            saveCurrentQuiz();

            showMessage(
                "publishMessage",
                "All changes saved successfully!",
                "#16a34a"
            );

        }
    );


    // PUBLISH QUIZ

    document.getElementById("publishQuiz").addEventListener(
        "click",
        () => {

            if (!currentQuiz) return;

            if (currentQuiz.questions.length === 0) {

                showMessage(
                    "publishMessage",
                    "Add at least one question before publishing.",
                    "#dc2626"
                );

                return;
            }


            if (!confirm("Are you sure you want to publish this quiz?")) {
                return;
            }


            currentQuiz.status = "published";

            saveCurrentQuiz();

            alert("Quiz published successfully!");

            window.location.href = "dashboard.html";

        }
    );

}

console.log("QuizCraft application loaded successfully!");
