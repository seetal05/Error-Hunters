
/* ==========================================
   QUIZCRAFT - STAGE 4
   Registration, Login, Profile, History,
   Creator Analytics
   ========================================== */

(() => {
  "use strict";

  const USERS_KEY = "quizcraft_users";
  const SESSION_KEY = "quizcraft_session";
  const QUIZZES_KEY = "quizcraft_quizzes";
  const ATTEMPTS_KEY = "quizcraft_attempts";

  const readData = (key, fallback = []) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  };

  const saveData = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  const getUsers = () => readData(USERS_KEY);
  const getQuizzes = () => readData(QUIZZES_KEY);
  const getAttempts = () => readData(ATTEMPTS_KEY);

  const getCurrentUser = () => {
    const session = readData(SESSION_KEY, null);
    if (!session || !session.userId) return null;
    return getUsers().find(user => user.id === session.userId) || null;
  };

  const makeId = () => {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "user-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  };

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const showMessage = (elementId, message, type = "error") => {
    const element = document.getElementById(elementId);
    if (!element) return;
    element.textContent = message;
    element.className = "stage4-message " + type;
  };

  // Passwords are hashed for this local prototype.
  // This is NOT a replacement for server-side authentication.
  const hashPassword = async (password, salt) => {
    if (!window.crypto || !crypto.subtle) {
      throw new Error("Password security is unavailable. Open the site through Live Server or HTTPS.");
    }

    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const bits = await crypto.subtle.deriveBits({
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 120000,
      hash: "SHA-256"
    }, keyMaterial, 256);

    return Array.from(new Uint8Array(bits))
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");
  };

  const requireLogin = () => {
    const user = getCurrentUser();
    if (!user) {
      window.location.href = "login.html";
      return null;
    }
    return user;
  };

  const requireRole = role => {
    const user = requireLogin();
    if (!user) return null;

    if (user.role !== role) {
      alert("This page is not available for your account type.");
      window.location.href = "profile.html";
      return null;
    }
    return user;
  };

  // ---------------- Registration ----------------

  const registerForm = document.getElementById("registerForm");

  if (registerForm) {
    registerForm.addEventListener("submit", async event => {
      event.preventDefault();

      const name = document.getElementById("registerName").value.trim();
      const email = document.getElementById("registerEmail").value.trim().toLowerCase();
      const password = document.getElementById("registerPassword").value;
      const role = document.getElementById("registerRole").value;

      if (name.length < 2) {
        showMessage("registerMessage", "Please enter your full name.");
        return;
      }

      if (password.length < 8) {
        showMessage("registerMessage", "Your password must contain at least 8 characters.");
        return;
      }

      if (!["participant", "creator"].includes(role)) {
        showMessage("registerMessage", "Please select a valid account type.");
        return;
      }

      const users = getUsers();

      if (users.some(user => user.email === email)) {
        showMessage("registerMessage", "An account with this email already exists. Please login.");
        return;
      }

      try {
        const salt = makeId();
        const passwordHash = await hashPassword(password, salt);

        const user = {
          id: makeId(),
          name,
          email,
          role,
          salt,
          passwordHash,
          createdAt: new Date().toISOString()
        };

        users.push(user);
        saveData(USERS_KEY, users);
        saveData(SESSION_KEY, { userId: user.id, signedInAt: new Date().toISOString() });

        showMessage("registerMessage", "Account created successfully. Redirecting...", "success");

        setTimeout(() => {
          window.location.href = "profile.html";
        }, 700);
      } catch (error) {
        showMessage("registerMessage", error.message || "Registration failed.");
      }
    });
  }

  // ---------------- Login ----------------

  const loginForm = document.getElementById("loginForm");

  if (loginForm) {
    loginForm.addEventListener("submit", async event => {
      event.preventDefault();

      const email = document.getElementById("loginEmail").value.trim().toLowerCase();
      const password = document.getElementById("loginPassword").value;

      const user = getUsers().find(item => item.email === email);

      if (!user) {
        showMessage("loginMessage", "No account found with this email.");
        return;
      }

      try {
        const enteredHash = await hashPassword(password, user.salt);

        if (enteredHash !== user.passwordHash) {
          showMessage("loginMessage", "Incorrect password. Please try again.");
          return;
        }

        saveData(SESSION_KEY, {
          userId: user.id,
          signedInAt: new Date().toISOString()
        });

        showMessage("loginMessage", "Login successful. Redirecting...", "success");

        setTimeout(() => {
          window.location.href = "profile.html";
        }, 500);
      } catch (error) {
        showMessage("loginMessage", error.message || "Login failed.");
      }
    });
  }

  // ---------------- Logout ----------------

  document.querySelectorAll("#logoutButton").forEach(button => {
    button.addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = "login.html";
    });
  });

  // ---------------- Profile ----------------

  if (document.getElementById("profileName")) {
    const user = requireLogin();

    if (user) {
      document.getElementById("profileName").textContent = user.name;
      document.getElementById("profileEmail").textContent = user.email;
      document.getElementById("profileAvatar").textContent =
        user.name.trim().charAt(0).toUpperCase();
      document.getElementById("profileRole").textContent =
        user.role === "creator" ? "Quiz Creator" : "Participant";
      document.getElementById("profileJoined").textContent =
        "Joined: " + new Date(user.createdAt).toLocaleDateString();

      const historyLink = document.getElementById("profileHistoryLink");
      const analyticsLink = document.getElementById("profileAnalyticsLink");

      if (user.role === "creator") {
        historyLink.hidden = true;
      } else {
        analyticsLink.hidden = true;
      }
    }
  }

  // ---------------- Participant Quiz History ----------------

  if (document.getElementById("historyTableBody")) {
    const user = requireRole("participant");

    if (user) {
      const allAttempts = getAttempts();
      const attempts = allAttempts
        .filter(attempt => attempt.userId === user.id)
        .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

      const percentages = attempts.map(attempt => Number(attempt.percentage) || 0);
      const average = percentages.length
        ? percentages.reduce((sum, value) => sum + value, 0) / percentages.length
        : 0;
      const best = percentages.length ? Math.max(...percentages) : 0;

      document.getElementById("historyAttempts").textContent = attempts.length;
      document.getElementById("historyAverage").textContent = average.toFixed(1) + "%";
      document.getElementById("historyBest").textContent = best.toFixed(1) + "%";

      const tbody = document.getElementById("historyTableBody");
      const empty = document.getElementById("historyEmpty");

      if (attempts.length === 0) {
        empty.hidden = false;
      } else {
        tbody.innerHTML = attempts.map(attempt => {
          const date = attempt.submittedAt
            ? new Date(attempt.submittedAt).toLocaleString()
            : "Not available";

          return `
            <tr>
              <td>${escapeHTML(attempt.quizTitle || "Untitled quiz")}</td>
              <td>${Number(attempt.score) || 0} / ${Number(attempt.totalMarks) || 0}</td>
              <td><span class="stage4-percentage">${(Number(attempt.percentage) || 0).toFixed(1)}%</span></td>
              <td>${escapeHTML(date)}</td>
            </tr>
          `;
        }).join("");
      }

      const unlinked = allAttempts.filter(attempt => !attempt.userId).length;
      if (unlinked > 0) {
        document.getElementById("historyNotice").textContent =
          unlinked + " older attempt(s) were saved before account tracking was added, so they cannot be assigned to your account.";
      }
    }
  }

  // ---------------- Creator Analytics ----------------

  if (document.getElementById("analyticsTableBody")) {
    const user = requireRole("creator");

    if (user) {
      const allQuizzes = getQuizzes();
      const allAttempts = getAttempts();

      // Quizzes without createdBy are older quizzes from before Stage 4.
      const quizzes = allQuizzes.filter(quiz => quiz.createdBy === user.id);

      const tbody = document.getElementById("analyticsTableBody");
      const empty = document.getElementById("analyticsEmpty");

      let totalAttempts = 0;
      let totalPercentage = 0;

      const rows = quizzes.map(quiz => {
        const attempts = allAttempts.filter(attempt => attempt.quizId === quiz.id);
        const scores = attempts.map(attempt => Number(attempt.percentage) || 0);
        const average = scores.length
          ? scores.reduce((sum, value) => sum + value, 0) / scores.length
          : 0;

        totalAttempts += attempts.length;
        totalPercentage += scores.reduce((sum, value) => sum + value, 0);

        return {
          title: quiz.title || "Untitled quiz",
          status: quiz.status || "draft",
          attempts: attempts.length,
          average
        };
      });

      const overallAverage = totalAttempts ? totalPercentage / totalAttempts : 0;

      document.getElementById("analyticsQuizzes").textContent = quizzes.length;
      document.getElementById("analyticsAttempts").textContent = totalAttempts;
      document.getElementById("analyticsAverage").textContent = overallAverage.toFixed(1) + "%";

      if (rows.length === 0) {
        empty.hidden = false;
      } else {
        tbody.innerHTML = rows.map(row => `
          <tr>
            <td>${escapeHTML(row.title)}</td>
            <td><span class="stage4-role">${escapeHTML(row.status)}</span></td>
            <td>${row.attempts}</td>
            <td>${row.average.toFixed(1)}%</td>
          </tr>
        `).join("");
      }

      const legacyCount = allQuizzes.filter(quiz => !quiz.createdBy).length;
      if (legacyCount > 0) {
        document.getElementById("analyticsNotice").textContent =
          legacyCount + " older quiz(es) were created before creator ownership tracking was added and are not included here.";
      }
    }
  }

})();
