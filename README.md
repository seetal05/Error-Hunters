# QuizCraft – Online Quiz Creation & Assessment Platform

QuizCraft is a responsive, web-based quiz platform that allows users to create, publish, attempt, and evaluate quizzes online. It provides separate experiences for quiz creators and participants, making online assessments easier to manage and access.

The platform automatically evaluates submitted answers, calculates scores, and maintains quiz attempt history. Creators can also monitor the performance of their quizzes through an analytics dashboard.

## 🌟 Live Website

**[Visit QuizCraft](https://seetal05.github.io/Error-Hunters/)**

## 🎯 Project Objectives

- Provide a simple platform for creating and conducting online quizzes.
- Allow users to register as either quiz creators or participants.
- Automate quiz evaluation and score calculation.
- Maintain participant quiz history and results.
- Help creators understand quiz performance through analytics.
- Provide a responsive and user-friendly interface.

## ✨ Key Features

### 1. User Authentication
- User registration and login.
- Firebase Authentication using email and password.
- Separate creator and participant roles.
- User profile management.
- Role-based access to platform features.

### 2. Quiz Creation (Creator)
- Create quizzes with titles, descriptions, categories, and difficulty levels.
- Add multiple-choice questions.
- Provide four answer options for each question.
- Set the correct answer and marks for each question.
- Save quizzes as drafts.
- Publish quizzes for participants.

### 3. Quiz Participation
- View available published quizzes.
- Browse quizzes and select one to attempt.
- Answer multiple-choice questions.
- Submit completed quizzes.
- Receive automatically calculated results.

### 4. Automatic Evaluation
- Answers are evaluated by the backend.
- Scores are calculated based on the correct answers and assigned marks.
- Participants receive their results after submission.
- Correct answers are not exposed in the published quiz data delivered to participants.

### 5. Quiz History
- View previously attempted quizzes.
- Check scores and percentages.
- Track previous quiz performance.
- View overall attempt statistics.

### 6. Creator Analytics
- View quizzes created by the logged-in creator.
- Monitor the number of attempts for each quiz.
- View average scores.
- Track overall quiz performance through an analytics dashboard.

### 7. User Profile
- View account information.
- Access role-specific platform features.
- Manage account sessions through login and logout.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript (ES Modules) | Frontend functionality and application logic |
| Firebase Authentication | User registration and login |
| Cloud Firestore | Database and data storage |
| Cloudflare Workers | Server-side backend API |
| Firestore REST API | Backend communication with Firestore |
| Git & GitHub | Version control and source code hosting |
| GitHub Pages | Website hosting |

## 🏗️ System Architecture

QuizCraft uses a frontend-backend architecture.

### Frontend
The frontend is built using HTML, CSS, and JavaScript. It handles the user interface, authentication interactions, quiz creation, quiz participation, and displaying results.

### Authentication
Firebase Authentication manages user registration and login. Authenticated users receive Firebase ID tokens, which are sent to the backend for verification.

### Database
Cloud Firestore stores:
- User profiles
- Quiz information
- Quiz questions
- Quiz attempts and results

### Backend
Cloudflare Workers provides the backend API. It verifies Firebase authentication tokens, checks user roles, retrieves published quizzes, evaluates submitted answers, stores quiz attempts, and generates creator analytics.

The backend uses a Google Cloud service account to securely communicate with Firestore through its REST API.

### Hosting
- Frontend: GitHub Pages
- Backend: Cloudflare Workers
- Authentication and database: Firebase

## 🔄 Application Workflow

1. A user visits QuizCraft.
2. The user registers or logs in.
3. The user accesses the platform according to their account role.
4. A creator creates a quiz, adds questions, and publishes it.
5. A participant views the available published quizzes.
6. The participant attempts a quiz and submits answers.
7. The backend evaluates the answers and calculates the score.
8. The result is displayed to the participant and stored in Firestore.
9. Participants can view their quiz history.
10. Creators can view analytics for their quizzes.

## 📁 Project Structure

The main project files are organized as follows:

```text
QuizCraft/
│
├── index.html
├── login.html
├── register.html
├── dashboard.html
├── profile.html
│
├── create-quiz.html
├── manage-questions.html
├── available-quizzes.html
├── take-quiz.html
├── results.html
│
├── quiz-history.html
├── creator-analytics.html
│
├── style.css
├── script.js
├── stage4.js
├── firebase.js
├── creator.js
├── participant.js
├── history.js
├── analytics.js
│
└── README.md
```

## 🚀 Running the Project Locally

### Prerequisites

Install the following tools:

- [Visual Studio Code](https://code.visualstudio.com/)
- [Node.js](https://nodejs.org/) (only needed if using Node-based development tools)
- A modern web browser
- A Firebase project with Authentication and Cloud Firestore enabled

### Steps

1. Clone the repository:

   ```bash
   git clone https://github.com/seetal05/Error-Hunters.git
   ```

2. Open the project folder in Visual Studio Code:

   ```bash
   cd Error-Hunters
   code .
   ```

3. Install the **Live Server** extension in Visual Studio Code.

4. Open `index.html`.

5. Right-click the file and select **Open with Live Server**.

6. The website should open in your browser.

### Backend Configuration

The backend is deployed separately using Cloudflare Workers.

The frontend communicates with the deployed backend API. To run the backend locally or deploy your own instance, configure the required Cloudflare Worker environment secrets and Firebase service account credentials.

**Important:** Never upload service account JSON files, private keys, or other backend secrets to GitHub.

## 🔐 Security

QuizCraft uses multiple security measures:

- Firebase Authentication for verifying user identity.
- Role-based access for creators and participants.
- Firestore security rules to restrict unauthorized database operations.
- Backend token verification before processing protected API requests.
- Server-side answer evaluation to prevent participants from receiving correct answers before submission.
- Private service account credentials stored as Cloudflare Worker secrets.

## 🌐 Deployment

QuizCraft uses the following deployment services:

| Component | Deployment Platform |
|---|---|
| Frontend | GitHub Pages |
| Backend API | Cloudflare Workers |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |

**Live Frontend:**  
https://seetal05.github.io/Error-Hunters/

**Backend Health Endpoint:**  
https://quizcraft-backend.seetalmitra2005.workers.dev/health

## 💡 Future Improvements

Potential future enhancements include:

- Quiz timers and automatic submission.
- Negative marking support.
- Randomized questions and answer options.
- Leaderboards and rankings.
- More detailed performance charts.
- Quiz editing and deletion controls.
- Search and filtering for available quizzes.
- Improved mobile experience.
- Prevention of duplicate quiz attempts.

## 👨‍💻 Project Information

**Project Name:** QuizCraft  
**Project Type:** Full-Stack Web Application  
**Category:** Online Quiz and Assessment Platform  
**Frontend:** HTML, CSS, JavaScript  
**Backend:** Cloudflare Workers  
**Database:** Firebase Cloud Firestore  
**Authentication:** Firebase Authentication  
**Hosting:** GitHub Pages and Cloudflare Workers

## 📜 License

This project was developed as an educational and hackathon project. You may add an open-source license if you intend to distribute the project for reuse.
