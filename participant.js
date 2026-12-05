
/* =========================================
   QUIZCRAFT - PARTICIPANT MODULE
   Available Quizzes, Attempts and Results
========================================= */

const QUIZ_STORAGE = "quizcraft_quizzes";
const ATTEMPT_STORAGE = "quizcraft_attempts";


// =========================================
// COMMON HELPERS
// =========================================

function readQuizzes() {
    try {
        return JSON.parse(localStorage.getItem(QUIZ_STORAGE)) || [];
    } catch {
        return [];
    }
}

function readAttempts() {
    try {
        return JSON.parse(localStorage.getItem(ATTEMPT_STORAGE)) || [];
    } catch {
        return [];
    }
}

function saveAttempts(attempts) {
    localStorage.setItem(ATTEMPT_STORAGE, JSON.stringify(attempts));
}

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getParameter(name) {
    return new URLSearchParams(location.search).get(name);
}

function calculateTotalMarks(questions) {
    return questions.reduce(
        (total, question) => total + Number(question.marks || 0),
        0
    );
}


// =========================================
// PAGE 1: AVAILABLE QUIZZES
// =========================================

function initializeAvailableQuizzes() {
    const session = JSON.parse(
        localStorage.getItem("quizcraft_session") || "null"
    );

    const users = JSON.parse(
        localStorage.getItem("quizcraft_users") || "[]"
    );

    const loggedInUser = session
        ? users.find(user => user.id === session.userId)
        : null;

    if (!loggedInUser) {
        window.location.href = "login.html";
        return;
    }

    if (loggedInUser.role !== "participant") {
        alert("Please use a Participant account to attempt quizzes.");
        window.location.href = "profile.html";
        return;
    }

    const quizContainer =
        document.getElementById("availableQuizList");

    if (!quizContainer) return;


    const searchInput = document.getElementById("quizSearch");

    const categoryFilter =
        document.getElementById("categoryFilter");

    const difficultyFilter =
        document.getElementById("difficultyFilter");


    function renderAvailableQuizzes() {

        const publishedQuizzes = readQuizzes().filter(quiz => {

            return quiz.status === "published" &&
                   Array.isArray(quiz.questions) &&
                   quiz.questions.length > 0;

        });


        const searchText =
            searchInput.value.trim().toLowerCase();

        const selectedCategory = categoryFilter.value;

        const selectedDifficulty = difficultyFilter.value;


        const filteredQuizzes = publishedQuizzes.filter(quiz => {

            const matchesSearch =
                quiz.title.toLowerCase().includes(searchText);

            const matchesCategory =
                !selectedCategory ||
                quiz.category === selectedCategory;

            const matchesDifficulty =
                !selectedDifficulty ||
                quiz.difficulty === selectedDifficulty;

            return matchesSearch &&
                   matchesCategory &&
                   matchesDifficulty;

        });


        if (filteredQuizzes.length === 0) {

            quizContainer.innerHTML = `

                <div class="empty-state catalog-empty">

                    <div class="empty-icon">📚</div>

                    <h3>No quizzes found</h3>

                    <p>
                        Try another search or check back later
                        for more published quizzes.
                    </p>

                </div>

            `;

            return;
        }


        quizContainer.innerHTML = filteredQuizzes.map(quiz => {

            const totalQuestions = quiz.questions.length;

            const totalMarks =
                calculateTotalMarks(quiz.questions);

            return `

                <article class="catalog-card">

                    <div class="catalog-card-top">

                        <span class="catalog-category">
                            ${safeText(quiz.category)}
                        </span>

                        <span class="status status-published">
                            Published
                        </span>

                    </div>


                    <h2>${safeText(quiz.title)}</h2>

                    <p class="catalog-description">
                        ${safeText(quiz.description)}
                    </p>


                    <div class="catalog-meta">

                        <span>
                            ❓ ${totalQuestions} Questions
                        </span>

                        <span>
                            🏆 ${totalMarks} Marks
                        </span>

                        <span>
                            ${safeText(quiz.difficulty)}
                        </span>

                    </div>


                    <a
                        href="take-quiz.html?id=${encodeURIComponent(quiz.id)}"
                        class="btn-primary"
                    >
                        Start Quiz →
                    </a>

                </article>

            `;

        }).join("");

    }


    searchInput.addEventListener("input", renderAvailableQuizzes);

    categoryFilter.addEventListener("change", renderAvailableQuizzes);

    difficultyFilter.addEventListener("change", renderAvailableQuizzes);


    renderAvailableQuizzes();

}


// =========================================
// PAGE 2: QUIZ ATTEMPT
// =========================================

function initializeQuizAttempt() {

    const startButton =
        document.getElementById("startQuizButton");

    if (!startButton) return;


    const quizId = getParameter("id");

    const quiz = readQuizzes().find(item => item.id === quizId);


    const instructionScreen =
        document.getElementById("instructionScreen");

    const examScreen =
        document.getElementById("examScreen");


    if (
        !quiz ||
        quiz.status !== "published" ||
        !Array.isArray(quiz.questions) ||
        quiz.questions.length === 0
    ) {

        instructionScreen.innerHTML = `

            <div class="content-card empty-state">

                <div class="empty-icon">⚠️</div>

                <h3>Quiz unavailable</h3>

                <p>
                    This quiz does not exist or has not been published.
                </p>

                <a href="available-quizzes.html"
                   class="btn-primary">
                    Back to Available Quizzes
                </a>

            </div>

        `;

        return;

    }


    const questions = quiz.questions;

    let currentQuestion = 0;

    let answers = new Array(questions.length).fill(null);

    let submitted = false;


    // QUIZ INFORMATION

    document.getElementById("startQuizTitle").textContent =
        quiz.title;

    document.getElementById("startQuizDescription").textContent =
        quiz.description;

    document.getElementById("quizInstructionText").textContent =
        quiz.instructions || "Answer all questions carefully.";

    document.getElementById("startQuestionCount").textContent =
        questions.length;

    document.getElementById("startTotalMarks").textContent =
        calculateTotalMarks(questions);


    // START EXAMINATION

    startButton.addEventListener("click", () => {

        instructionScreen.classList.add("hidden");

        examScreen.classList.remove("hidden");

        document.getElementById("attemptQuizTitle").textContent =
            quiz.title;

        renderQuestion();

    });


    // RENDER QUESTION

    function renderQuestion() {

        if (submitted) return;

        const question = questions[currentQuestion];

        const answeredCount =
            answers.filter(answer => answer !== null).length;


        document.getElementById("questionLabel").textContent =
            "QUESTION " + String(currentQuestion + 1).padStart(2, "0") +
            " · " + question.marks + " MARKS";


        document.getElementById("attemptQuestionProgress").textContent =
            "Question " + (currentQuestion + 1) +
            " of " + questions.length;


        document.getElementById("attemptQuestionText").textContent =
            question.text;


        const progress =
            ((currentQuestion + 1) / questions.length) * 100;

        document.getElementById("attemptProgressBar").style.width =
            progress + "%";


        const optionsContainer =
            document.getElementById("answerOptions");


        optionsContainer.innerHTML =
            ["A", "B", "C", "D"].map(option => {

                const selected =
                    answers[currentQuestion] === option;

                return `

                    <label class="answer-option ${selected ? "selected" : ""}">

                        <input
                            type="radio"
                            name="quizAnswer"
                            value="${option}"
                            ${selected ? "checked" : ""}
                        >

                        <span>
                            <strong>${option}.</strong>
                            ${safeText(question.options[option])}
                        </span>

                    </label>

                `;

            }).join("");


        // SAVE SELECTED ANSWER

        optionsContainer.querySelectorAll(
            'input[name="quizAnswer"]'
        ).forEach(input => {

            input.addEventListener("change", () => {

                answers[currentQuestion] = input.value;

                renderQuestion();

            });

        });


        // PREVIOUS / NEXT BUTTONS

        const previousButton =
            document.getElementById("previousQuestion");

        const nextButton =
            document.getElementById("nextQuestion");


        previousButton.disabled = currentQuestion === 0;

        previousButton.style.opacity =
            currentQuestion === 0 ? "0.5" : "1";


        nextButton.textContent =
            currentQuestion === questions.length - 1
                ? "Last Question"
                : "Next →";


        nextButton.disabled =
            currentQuestion === questions.length - 1;

        nextButton.style.opacity =
            currentQuestion === questions.length - 1 ? "0.5" : "1";


        // QUESTION NAVIGATION

        renderQuestionNavigation();


        // ANSWER SUMMARY

        document.getElementById("answeredSummary").textContent =
            "Answered: " + answeredCount +
            " / " + questions.length;

    }


    // QUESTION NUMBER NAVIGATION

    function renderQuestionNavigation() {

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
                    aria-label="Go to question ${index + 1}"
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


    // PREVIOUS QUESTION

    document.getElementById("previousQuestion")
        .addEventListener("click", () => {

            if (currentQuestion > 0) {

                currentQuestion--;

                renderQuestion();

            }

        });


    // NEXT QUESTION

    document.getElementById("nextQuestion")
        .addEventListener("click", () => {

            if (currentQuestion < questions.length - 1) {

                currentQuestion++;

                renderQuestion();

            }

        });


    // SUBMIT QUIZ

    document.getElementById("submitQuiz")
        .addEventListener("click", () => {

            if (submitted) return;


            const unanswered =
                answers.filter(answer => answer === null).length;


            const confirmation = unanswered > 0

                ? "You have " + unanswered +
                  " unanswered question(s). Submit anyway?"

                : "Are you sure you want to submit your quiz?";


            if (!confirm(confirmation)) return;


            submitted = true;


            let score = 0;

            let correct = 0;

            let incorrect = 0;


            const totalMarks =
                calculateTotalMarks(questions);


            const review = questions.map((question, index) => {

                const selectedAnswer = answers[index];

                const isCorrect =
                    selectedAnswer === question.correctAnswer;

                if (selectedAnswer === null) {

                    // Unanswered questions receive zero marks.

                } else if (isCorrect) {

                    correct++;

                    score += Number(question.marks);

                } else {

                    incorrect++;

                }


                return {

                    question: question.text,

                    options: question.options,

                    selectedAnswer: selectedAnswer,

                    correctAnswer: question.correctAnswer,

                    marks: Number(question.marks),

                    earnedMarks: isCorrect
                        ? Number(question.marks)
                        : 0

                };

            });


            const percentage = totalMarks > 0

                ? Math.round((score / totalMarks) * 10000) / 100

                : 0;


            // GET CURRENT PARTICIPANT SESSION

            const currentSession = JSON.parse(
                localStorage.getItem("quizcraft_session") || "null"
            );


            // GENERATE UNIQUE ATTEMPT ID

            const attemptId =
                window.crypto && typeof window.crypto.randomUUID === "function"
                    ? window.crypto.randomUUID()
                    : Date.now().toString() +
                      Math.random().toString(16).slice(2);


            // CREATE ATTEMPT

            const attempt = {
                id: attemptId,
                quizId: quiz.id,
                quizTitle: quiz.title,
                userId: currentSession ? currentSession.userId : null,
                score,
                totalMarks,
                percentage,
                correct,
                incorrect,
                unanswered,
                review,
                submittedAt: new Date().toISOString()
            };


            // SAVE ATTEMPT

            const attempts = readAttempts();

            attempts.push(attempt);

            saveAttempts(attempts);


            // OPEN RESULTS PAGE

            window.location.href =
                "results.html?attempt=" +
                encodeURIComponent(attempt.id);

        });

}


// =========================================
// PAGE 3: RESULTS AND EVALUATION
// =========================================

function initializeResults() {

    const reviewContainer =
        document.getElementById("answerReview");

    if (!reviewContainer) return;


    const attemptId = getParameter("attempt");

    const attempt = readAttempts().find(
        item => item.id === attemptId
    );


    if (!attempt) {

        document.getElementById("resultsContainer").innerHTML = `

            <div class="content-card empty-state">

                <div class="empty-icon">⚠️</div>

                <h3>Results not found</h3>

                <p>
                    This result is unavailable on this browser.
                </p>

                <a href="available-quizzes.html"
                   class="btn-primary">
                    Explore Quizzes
                </a>

            </div>

        `;

        return;

    }


    // RESULT SUMMARY

    document.getElementById("resultQuizTitle").textContent =
        attempt.quizTitle;


    document.getElementById("resultScore").textContent =
        attempt.score + " / " + attempt.totalMarks;


    document.getElementById("resultPercentage").textContent =
        attempt.percentage + "%";


    document.getElementById("correctCount").textContent =
        attempt.correct;


    document.getElementById("incorrectCount").textContent =
        attempt.incorrect;


    document.getElementById("unansweredCount").textContent =
        attempt.unanswered;


    // RESULT FEEDBACK

    let feedback = "";

    if (attempt.percentage >= 80) {

        feedback = "Excellent performance! Keep it up! 🎉";

    } else if (attempt.percentage >= 60) {

        feedback = "Good work! You are making progress.";

    } else if (attempt.percentage >= 40) {

        feedback = "Nice attempt! Keep practising to improve.";

    } else {

        feedback = "Don't give up! Learn from your mistakes and try again.";

    }


    document.getElementById("resultFeedback").textContent =
        feedback;


    // ANSWER REVIEW

    reviewContainer.innerHTML = attempt.review.map(
        (item, index) => {

            const isCorrect =
                item.selectedAnswer === item.correctAnswer;

            const isUnanswered =
                item.selectedAnswer === null;


            const reviewClass =
                isCorrect
                    ? "review-correct"
                    : "review-incorrect";


            const statusText =
                isCorrect
                    ? "✓ Correct Answer"
                    : isUnanswered
                        ? "○ Not Answered"
                        : "✗ Incorrect Answer";


            const selectedText =
                isUnanswered
                    ? "Not answered"
                    : item.selectedAnswer + ". " +
                      (item.options[item.selectedAnswer] || "");


            const correctText =
                item.correctAnswer + ". " +
                (item.options[item.correctAnswer] || "");


            return `

                <article class="review-item ${reviewClass}">

                    <div class="review-status">

                        ${statusText}

                    </div>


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
                        <strong>Marks Obtained:</strong>
                        ${item.earnedMarks} / ${item.marks}
                    </p>

                </article>

            `;

        }

    ).join("");

}


// =========================================
// INITIALIZE CURRENT PAGE
// =========================================

initializeAvailableQuizzes();

initializeQuizAttempt();

initializeResults();


console.log("QuizCraft Participant Module Loaded!");
