
import { useState, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";


const API_BASE_URL = "https://sqlearn-backend.vercel.app";

const API_URL = `${API_BASE_URL}/api/query`;
const TUTOR_API_URL = `${API_BASE_URL}/api/tutor/chat`;
const LESSONS_API_URL = `${API_BASE_URL}/api/lessons`;
const AUTH_API_URL = `${API_BASE_URL}/api/auth`;
const PROGRESS_API_URL = `${API_BASE_URL}/api/progress`;
const EXERCISES_API_URL = `${API_BASE_URL}/api/exercises`;
const QUIZZES_API_URL = `${API_BASE_URL}/api/quizzes`;
const DASHBOARD_API_URL = `${API_BASE_URL}/api/dashboard`;


const initialQuery = `SELECT name, age
FROM students
WHERE age > 18
ORDER BY age DESC;`;

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "playground", label: "SQL Playground", icon: "⌘" },
  { id: "lessons", label: "Lessons", icon: "▤" },
  { id: "exercises", label: "Exercises", icon: "✎" },
  { id: "quizzes", label: "Quizzes", icon: "✓" },
];

const panelClass =
  "rounded-2xl border border-slate-800/90 bg-slate-900 shadow-sm";

const buttonPrimary =
  "inline-flex items-center justify-center rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800";

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-400">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function StatCard({ label, value, detail, icon, accent = "teal" }) {
  const accentClasses = {
    teal: "bg-teal-500/10 text-teal-400",
    blue: "bg-blue-500/10 text-blue-400",
    amber: "bg-amber-500/10 text-amber-400",
    violet: "bg-violet-500/10 text-violet-400",
  };

  return (
    <div className={`${panelClass} p-5`}>
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-400">{label}</p>
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${
            accentClasses[accent]
          }`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-5 text-3xl font-bold tracking-tight text-white">
        {value ?? 0}
      </p>
      {detail && (
        <p className="mt-2 text-xs text-slate-500">{detail}</p>
      )}
    </div>
  );
}

function EmptyState({ icon = "▤", title, description }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-2xl text-slate-400">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-200">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function App() {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Navigation
  const [activePage, setActivePage] = useState("dashboard");

  // Authentication
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authAccessCode, setAuthAccessCode] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState("");

  // Lessons
  const [lessons, setLessons] = useState([]);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [lessonsError, setLessonsError] = useState("");
  const [completedLessons, setCompletedLessons] = useState([]);

  // Exercises
  const [exercises, setExercises] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [exerciseQuery, setExerciseQuery] = useState("");
  const [exerciseResult, setExerciseResult] = useState(null);
  const [exercisesLoading, setExercisesLoading] = useState(false);
  const [exerciseChecking, setExerciseChecking] = useState(false);
  const [exercisesError, setExercisesError] = useState("");

  // Quizzes
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [quizHistory, setQuizHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Dashboard
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");

  // AI Tutor
  const [tutorInput, setTutorInput] = useState("");
  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const [tutorMessages, setTutorMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your SQLearn AI Tutor. Ask me anything about SQL, or ask me to explain your current query. I'm here to help you learn!",
    },
  ]);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState("");
  const [lastTutorMessage, setLastTutorMessage] = useState("");
  const tutorMessagesEndRef = useRef(null);

  useEffect(() => {
    tutorMessagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [tutorMessages, tutorLoading]);

  // Authentication
  const handleAuthSubmit = async (event) => {
    event.preventDefault();

    setAuthError("");
    setAuthMessage("");
    setAuthLoading(true);

    const endpoint =
      authMode === "register" ? "register" : "login";

    try {
      const response = await fetch(`${AUTH_API_URL}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: authUsername,
          accessCode: authAccessCode,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Authentication failed.");
      }

      if (authMode === "register") {
        setAuthMessage(
          "Account created successfully! You can now log in."
        );
        setAuthMode("login");
        setAuthAccessCode("");
      } else {
        localStorage.setItem("sqlearn_token", data.token);
        localStorage.setItem("sqlearn_user", JSON.stringify(data.user));

        setCurrentUser(data.user);
        setIsAuthenticated(true);
        setActivePage("dashboard");

        await Promise.all([fetchProgress(), fetchDashboard()]);

        setAuthUsername("");
        setAuthAccessCode("");
        setAuthMessage("");
      }
    } catch (err) {
      setAuthError(err.message || "Unable to connect to the server.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("sqlearn_token");
    localStorage.removeItem("sqlearn_user");

    setCurrentUser(null);
    setIsAuthenticated(false);
    setAuthUsername("");
    setAuthAccessCode("");
    setAuthError("");
    setAuthMessage("");
    setAuthMode("login");
    setActivePage("dashboard");

    setDashboardData(null);
    setCompletedLessons([]);
    setSelectedLesson(null);
    setSelectedExercise(null);
  };

  // Dashboard
  const fetchDashboard = async () => {
    setDashboardLoading(true);
    setDashboardError("");

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(DASHBOARD_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load dashboard.");
      }

      setDashboardData(data.dashboard);
    } catch (err) {
      setDashboardError(err.message || "Unable to load dashboard.");
    } finally {
      setDashboardLoading(false);
    }
  };

  // Learning progress
  const fetchProgress = async () => {
    const token = localStorage.getItem("sqlearn_token");
    if (!token) return;

    try {
      const response = await fetch(PROGRESS_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to retrieve learning progress."
        );
      }

      const completedLessonIds = data.progress
        .filter((item) => item.status === "completed")
        .map((item) => Number(item.lesson_id));

      setCompletedLessons(completedLessonIds);
    } catch (err) {
      console.error("Fetch progress error:", err.message);
    }
  };

  const markLessonAsCompleted = async (lessonId) => {
    const token = localStorage.getItem("sqlearn_token");

    try {
      const response = await fetch(PROGRESS_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lessonId,
          status: "completed",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save lesson progress."
        );
      }

      setCompletedLessons((previous) => {
        if (previous.includes(Number(lessonId))) return previous;
        return [...previous, Number(lessonId)];
      });

      await fetchDashboard();
    } catch (err) {
      console.error("Save lesson progress error:", err.message);
      alert("Unable to save your lesson progress. Please try again.");
    }
  };

  const markLessonAsInProgress = async (lessonId) => {
    if (completedLessons.includes(Number(lessonId))) return;

    const token = localStorage.getItem("sqlearn_token");

    try {
      const response = await fetch(PROGRESS_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lessonId,
          status: "in_progress",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save lesson progress."
        );
      }

      await fetchDashboard();
    } catch (err) {
      console.error("Save in-progress lesson error:", err.message);
    }
  };

  // Lessons
  const fetchLessons = async () => {
    setLessonsLoading(true);
    setLessonsError("");

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(LESSONS_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load lessons.");
      }

      setLessons(data.lessons);
    } catch (err) {
      setLessonsError(err.message || "Unable to connect to the Lessons API.");
    } finally {
      setLessonsLoading(false);
    }
  };

  const fetchLessonDetails = async (slug) => {
    setLessonsLoading(true);
    setLessonsError("");
    setSelectedLesson(null);

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(`${LESSONS_API_URL}/${slug}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load lesson.");
      }

      setSelectedLesson(data.lesson);
      await markLessonAsInProgress(data.lesson.id);
    } catch (err) {
      setLessonsError(
        err.message || "Unable to load the selected lesson."
      );
    } finally {
      setLessonsLoading(false);
    }
  };

  // Exercises
  const fetchExercises = async () => {
    setExercisesLoading(true);
    setExercisesError("");

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(EXERCISES_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load exercises.");
      }

      setExercises(data.exercises);
    } catch (err) {
      setExercisesError(
        err.message || "Unable to connect to the Exercises API."
      );
    } finally {
      setExercisesLoading(false);
    }
  };

  const fetchExerciseDetails = async (id) => {
    setExercisesLoading(true);
    setExercisesError("");
    setSelectedExercise(null);
    setExerciseResult(null);
    setExerciseQuery("");

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(`${EXERCISES_API_URL}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load exercise.");
      }

      setSelectedExercise(data.exercise);
    } catch (err) {
      setExercisesError(
        err.message || "Unable to load the selected exercise."
      );
    } finally {
      setExercisesLoading(false);
    }
  };

  const checkExerciseAnswer = async () => {
    if (!selectedExercise || !exerciseQuery.trim()) {
      setExerciseResult({
        success: false,
        isCorrect: false,
        message: "Please enter an SQL query first.",
      });
      return;
    }

    setExerciseChecking(true);
    setExerciseResult(null);

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(
        `${EXERCISES_API_URL}/${selectedExercise.id}/check`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ query: exerciseQuery }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setExerciseResult({
          success: false,
          isCorrect: false,
          message: data.error
            ? `${data.message} ${data.error}`
            : data.message || "Unable to check your answer.",
        });
        return;
      }

      setExerciseResult(data);
    } catch (err) {
      setExerciseResult({
        success: false,
        isCorrect: false,
        message: err.message || "Unable to check your answer.",
      });
    } finally {
      setExerciseChecking(false);
    }
  };

  // Quizzes
  const fetchQuizzes = async () => {
    setQuizLoading(true);
    setQuizError("");
    setQuizResult(null);
    setQuizAnswers({});

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(QUIZZES_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load quizzes.");
      }

      setQuizQuestions(
        data.questions.map((question) => ({
          ...question,
          options:
            typeof question.options === "string"
              ? JSON.parse(question.options)
              : question.options,
        }))
      );
    } catch (err) {
      setQuizError(err.message || "Unable to load quizzes.");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleQuizAnswer = (questionId, answer) => {
    setQuizAnswers((previous) => ({
      ...previous,
      [questionId]: answer,
    }));
  };

  const submitQuiz = async () => {
    if (Object.keys(quizAnswers).length !== quizQuestions.length) {
      setQuizError("Please answer all questions before submitting.");
      return;
    }

    setQuizSubmitting(true);
    setQuizError("");

    try {
      const token = localStorage.getItem("sqlearn_token");

      const answers = quizQuestions.map((question) => ({
        questionId: question.id,
        answer: quizAnswers[question.id],
      }));

      const response = await fetch(`${QUIZZES_API_URL}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ answers }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to submit quiz.");
      }

      setQuizResult(data);
      await fetchQuizHistory();
      await fetchDashboard();
    } catch (err) {
      setQuizError(err.message || "Unable to submit quiz.");
    } finally {
      setQuizSubmitting(false);
    }
  };

  const fetchQuizHistory = async () => {
    setHistoryLoading(true);

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(`${QUIZZES_API_URL}/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Unable to load quiz history.");
      }

      setQuizHistory(data.attempts);
    } catch (err) {
      console.error("Quiz history error:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // SQL Playground
  const runQuery = async () => {
    setLoading(true);
    setError("");
    setResults(null);
    setExplanation(null);

    try {
      const token = localStorage.getItem("sqlearn_token");

      const [executeResponse, explainResponse] = await Promise.all([
        fetch(`${API_URL}/execute`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ query }),
        }),
        fetch(`${API_URL}/explain`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ query }),
        }),
      ]);

      const executeData = await executeResponse.json();
      const explainData = await explainResponse.json();

      if (!executeResponse.ok || !executeData.success) {
        throw new Error(
          executeData.message || "Query execution failed."
        );
      }

      if (!explainResponse.ok || !explainData.success) {
        throw new Error(
          explainData.message || "Query explanation failed."
        );
      }

      setResults(executeData);
      setExplanation(explainData.explanation);
    } catch (err) {
      setError(err.message || "Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  // AI Tutor
  const clearTutorChat = () => {
    if (tutorLoading) return;

    setTutorMessages([
      {
        role: "assistant",
        content:
          "Hello! I'm your SQLearn AI Tutor. Ask me anything about SQL, or ask me to explain your current query. I'm here to help you learn!",
      },
    ]);

    setTutorInput("");
    setTutorError("");
    setLastTutorMessage("");
  };

  const retryTutorMessage = () => {
    if (!lastTutorMessage || tutorLoading) return;
    setTutorInput(lastTutorMessage);
    setTutorError("");
  };

  const sendTutorMessage = async () => {
    const message = tutorInput.trim();

    if (!message || tutorLoading) return;

    setLastTutorMessage(message);
    setTutorError("");
    setTutorInput("");

    const conversationHistory = tutorMessages.slice(-10).map((item) => ({
      role: item.role,
      content: item.content,
    }));

    setTutorMessages((previous) => [
      ...previous,
      { role: "user", content: message },
    ]);

    setTutorLoading(true);

    try {
      const token = localStorage.getItem("sqlearn_token");

      const response = await fetch(TUTOR_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          query,
          history: conversationHistory,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to get a response from the AI Tutor."
        );
      }

      setTutorMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.reply },
      ]);
    } catch (err) {
      setTutorError(
        err.message || "Unable to connect to the AI Tutor."
      );
    } finally {
      setTutorLoading(false);
    }
  };

  // Restore login session
  useEffect(() => {
    const savedToken = localStorage.getItem("sqlearn_token");
    const savedUser = localStorage.getItem("sqlearn_user");

    if (savedToken && savedUser) {
      try {
        const user = JSON.parse(savedUser);

        setCurrentUser(user);
        setIsAuthenticated(true);
        fetchProgress();
        fetchDashboard();
      } catch {
        localStorage.removeItem("sqlearn_token");
        localStorage.removeItem("sqlearn_user");
      }
    }
  }, []);

  // Navigation actions
  const navigateTo = (page) => {
    setActivePage(page);

    if (page === "dashboard") {
      fetchDashboard();
    }

    if (page === "lessons") {
      setSelectedLesson(null);
      fetchLessons();
    }

    if (page === "exercises") {
      setSelectedExercise(null);
      setExerciseResult(null);
      fetchExercises();
    }

    if (page === "quizzes") {
      fetchQuizzes();
      fetchQuizHistory();
    }
  };

  const pageTitles = {
    dashboard: "Dashboard",
    playground: "SQL Playground",
    lessons: "Lessons",
    exercises: "Exercises",
    quizzes: "Quizzes",
  };

  // Login and registration screen
  if (!isAuthenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b1120] px-4 py-10 text-slate-100">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-teal-600/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl" />

        <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl md:grid-cols-2">
          <div className="hidden flex-col justify-between bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 p-12 md:flex">
            <div>
              <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500 text-xl font-bold text-white">
                S
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-400">
                Learn by doing
              </p>
              <h1 className="mt-5 text-4xl font-bold leading-tight text-white">
                Your journey to mastering SQL starts here.
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
                Practice real queries, understand how SQL works, and build
                confidence one lesson at a time.
              </p>
            </div>

            <div className="space-y-3 text-sm text-slate-400">
              <p>✓ Interactive SQL playground</p>
              <p>✓ Guided lessons and exercises</p>
              <p>✓ AI-powered learning support</p>
            </div>
          </div>

          <div className="p-7 sm:p-10 md:p-12">
            <div className="mb-9">
              <p className="text-2xl font-bold tracking-tight text-white">
                <span className="text-teal-400">SQL</span>earn
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Interactive SQL Learning Platform
              </p>
            </div>

            <h2 className="text-2xl font-bold text-white">
              {authMode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {authMode === "login"
                ? "Log in to continue your SQL learning journey."
                : "Create an account to start learning SQL."}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-8 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Nickname
                </label>
                <input
                  type="text"
                  value={authUsername}
                  onChange={(event) => setAuthUsername(event.target.value)}
                  placeholder="Enter your nickname"
                  required
                  minLength={3}
                  maxLength={30}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Access Code
                </label>
                <input
                  type="password"
                  value={authAccessCode}
                  onChange={(event) => setAuthAccessCode(event.target.value)}
                  placeholder="Enter your access code"
                  required
                  minLength={6}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                />
              </div>

              {authError && (
                <div className="rounded-xl border border-red-900 bg-red-950/50 p-3 text-sm text-red-300">
                  {authError}
                </div>
              )}

              {authMessage && (
                <div className="rounded-xl border border-emerald-900 bg-emerald-950/50 p-3 text-sm text-emerald-300">
                  {authMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className={`${buttonPrimary} w-full py-3`}
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "login"
                    ? "Log In"
                    : "Create Account"}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-400">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === "login" ? "register" : "login");
                  setAuthError("");
                  setAuthMessage("");
                }}
                className="ml-2 font-semibold text-teal-400 hover:text-teal-300"
              >
                {authMode === "login" ? "Register" : "Log In"}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
<div className="min-h-screen min-w-0 overflow-x-hidden bg-[#0b1120] text-slate-100">
  <div className="flex min-h-screen min-w-0 flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#101827] md:sticky md:top-0 md:flex md:h-screen">
<div className="flex items-center gap-3 border-b border-slate-800 px-4 py-4 sm:px-6 sm:py-6">            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-lg font-bold text-white shadow-lg shadow-teal-950/40">
              S
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                SQL<span className="text-teal-400">earn</span>
              </h1>
              <p className="text-[11px] text-slate-500">
                Learning platform
              </p>
            </div>
          </div>

          <div className="px-3 pt-3 sm:px-4 sm:pt-6">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Learning menu
            </p>

<nav className="flex gap-2 overflow-x-auto pb-3 md:flex-col md:overflow-visible md:pb-0">              {navigation.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                    activePage === item.id
                      ? "bg-teal-500/10 text-teal-300 ring-1 ring-inset ring-teal-500/20"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800/80 text-base">
                    {item.icon}
                  </span>
                  {item.label}
                  {activePage === item.id && (
                    <span className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-teal-400 md:block" />
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="mt-auto hidden p-4 md:block">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs font-semibold text-slate-300">
                Keep learning
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Small steps every day can help you become more confident
                with SQL.
              </p>
              <button
                onClick={() => navigateTo("playground")}
                className="mt-4 w-full rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-500"
              >
                Open Playground →
              </button>
            </div>
            <p className="mt-5 text-center text-[10px] text-slate-600">
              SQLearn · Interactive SQL Learning
            </p>
          </div>
        </aside>

        {/* Main application */}
        <div className="min-w-0 flex-1">
          {/* Mobile header */}
<div className="flex items-center justify-between border-b border-slate-800 bg-[#101827] px-4 py-3 md:hidden">
  <div className="flex items-center gap-2.5">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 font-bold text-white">
      S
    </div>
    <span className="text-lg font-bold text-white">
      SQL<span className="text-teal-400">earn</span>
    </span>
  </div>

  <div className="flex items-center gap-2">
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-500/10 text-sm font-bold text-teal-300">
      {currentUser?.username?.charAt(0)?.toUpperCase() || "L"}
    </div>
    <span className="max-w-[100px] truncate text-xs font-medium text-slate-300">
      {currentUser?.username || "Learner"}
    </span>
    <button
      onClick={handleLogout}
      className="rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-300"
    >
      <span className="hidden min-[360px]:inline">Log out</span>
      <span className="min-[360px]:hidden">↪</span>
    </button>
  </div>
</div>
          {/* Top bar */}
          <header className="sticky top-0 z-20 flex flex-col gap-3 border-b border-slate-800 bg-[#0b1120]/95 px-5 py-4 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <p className="text-xs text-slate-500">Workspace</p>
              <h2 className="mt-0.5 text-lg font-semibold text-white">
                {pageTitles[activePage]}
              </h2>
            </div>

            <div className="hidden items-center justify-between gap-4 sm:flex sm:justify-end">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-teal-500/20 bg-teal-500/10 text-sm font-bold text-teal-300">
                  {currentUser?.username?.charAt(0)?.toUpperCase() || "L"}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">
                    {currentUser?.username || "Learner"}
                  </p>
                  <p className="text-[11px] text-slate-500">Learner account</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-red-800 hover:bg-red-950/30 hover:text-red-300"
              >
                Log out
              </button>
            </div>
          </header>

<main className="mx-auto w-full max-w-[1500px] px-4 pt-5 pb-28 sm:p-7 lg:p-9">
              {activePage === "dashboard" && (
              <section>
                <PageHeading
                  eyebrow="Your learning overview"
                  title={`Welcome back${currentUser?.username ? `, ${currentUser.username}` : ""}!`}
                  description="Here's an overview of your SQL learning progress and recent activity."
                  action={
                    <button
                      onClick={() => navigateTo("playground")}
                      className={buttonPrimary}
                    >
                      Start practicing <span className="ml-2">→</span>
                    </button>
                  }
                />

                {dashboardLoading ? (
                  <div className={`${panelClass} p-10 text-center text-sm text-slate-400`}>
                    Loading your dashboard...
                  </div>
                ) : dashboardError ? (
                  <div className="rounded-xl border border-red-900 bg-red-950/30 p-5 text-sm text-red-300">
                    {dashboardError}
                    <button
                      onClick={fetchDashboard}
                      className="ml-3 font-semibold underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : dashboardData ? (
                  <>
                    <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      <StatCard
                        label="Total lessons"
                        value={dashboardData.totalLessons}
                        detail="Available learning materials"
                        icon="▤"
                        accent="blue"
                      />
                      <StatCard
                        label="Completed lessons"
                        value={dashboardData.completedLessons}
                        detail="Lessons you've finished"
                        icon="✓"
                        accent="teal"
                      />
                      <StatCard
                        label="Lessons in progress"
                        value={dashboardData.lessonsInProgress}
                        detail="Lessons you've started"
                        icon="◷"
                        accent="amber"
                      />
                      <StatCard
                        label="Quiz attempts"
                        value={dashboardData.totalQuizzes}
                        detail="Total submitted quizzes"
                        icon="✎"
                        accent="violet"
                      />
                      <StatCard
                        label="Average quiz score"
                        value={`${dashboardData.averageQuizScore}%`}
                        detail="Your average quiz performance"
                        icon="↗"
                        accent="teal"
                      />

                      <div className={`${panelClass} p-5`}>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-slate-400">
                            Learning progress
                          </p>
                          <span className="rounded-lg bg-teal-500/10 px-2.5 py-1 text-xs font-semibold text-teal-300">
                            {dashboardData.learningProgress}%
                          </span>
                        </div>
                        <p className="mt-5 text-3xl font-bold text-white">
                          {dashboardData.learningProgress}%
                        </p>
                        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-teal-500 transition-all duration-500"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, Number(dashboardData.learningProgress) || 0)
                              )}%`,
                            }}
                          />
                        </div>
                        <p className="mt-3 text-xs text-slate-500">
                          {dashboardData.completedLessons} of{" "}
                          {dashboardData.totalLessons} lessons completed
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
                      {/* Recent activity */}
                      <section className={panelClass}>
                        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
                          <div>
                            <h3 className="font-semibold text-white">
                              Recent quiz activity
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                              Your latest quiz attempts
                            </p>
                          </div>
                          <button
                            onClick={() => navigateTo("quizzes")}
                            className="text-xs font-semibold text-teal-400 hover:text-teal-300"
                          >
                            View quizzes →
                          </button>
                        </div>

                        {dashboardData.recentQuizzes?.length > 0 ? (
                          <div className="divide-y divide-slate-800">
                            {dashboardData.recentQuizzes.map((attempt) => (
                              <div
                                key={attempt.id}
                                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-sm text-teal-300">
                                    ✓
                                  </div>
                                  <div>
                                    <p className="text-sm font-semibold text-slate-200">
                                      Quiz Attempt #{attempt.id}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                      {new Date(
                                        attempt.completed_at
                                      ).toLocaleString()}
                                    </p>
                                  </div>
                                </div>
                                <div className="sm:text-right">
                                  <p className="text-sm font-bold text-teal-300">
                                    {attempt.score}/{attempt.total}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {attempt.total
                                      ? Math.round(
                                          (attempt.score / attempt.total) * 100
                                        )
                                      : 0}
                                    % score
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <EmptyState
                            icon="◷"
                            title="No quiz activity yet"
                            description="Your completed quiz attempts will appear here."
                          />
                        )}
                      </section>

                      {/* Quick actions */}
                      <section className={`${panelClass} p-5 sm:p-6`}>
                        <h3 className="font-semibold text-white">
                          Continue learning
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Choose where you want to continue.
                        </p>

                        <div className="mt-5 space-y-3">
                          {[
                            {
                              page: "playground",
                              icon: "⌘",
                              title: "SQL Playground",
                              description: "Write and run SQL queries",
                            },
                            {
                              page: "lessons",
                              icon: "▤",
                              title: "Explore lessons",
                              description: "Learn SQL concepts step by step",
                            },
                            {
                              page: "exercises",
                              icon: "✎",
                              title: "Practice exercises",
                              description: "Apply what you've learned",
                            },
                            {
                              page: "quizzes",
                              icon: "✓",
                              title: "Take a quiz",
                              description: "Check your understanding",
                            },
                          ].map((item) => (
                            <button
                              key={item.page}
                              onClick={() => navigateTo(item.page)}
                              className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-left transition hover:border-teal-700/70 hover:bg-slate-800/70"
                            >
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-lg text-teal-300">
                                {item.icon}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold text-slate-200">
                                  {item.title}
                                </span>
                                <span className="mt-1 block text-xs text-slate-500">
                                  {item.description}
                                </span>
                              </span>
                              <span className="text-slate-500">→</span>
                            </button>
                          ))}
                        </div>
                      </section>
                    </div>
                  </>
                ) : (
                  <div className={panelClass}>
                    <EmptyState
                      title="No dashboard data available"
                      description="Your learning statistics will appear here."
                    />
                  </div>
                )}
              </section>
            )}

            {/* SQL Playground */}
            {activePage === "playground" && (
              <section>
                <PageHeading
                  eyebrow="Hands-on practice"
                  title="SQL Playground"
                  description="Write SQL queries, run them against the sample database, and understand what each clause does."
                  action={
                    <span className="rounded-lg border border-teal-800/60 bg-teal-950/30 px-3 py-2 text-xs font-medium text-teal-300">
                      ● Practice environment
                    </span>
                  }
                />

                <section className={`${panelClass} overflow-hidden`}>
                  <div className="flex flex-col gap-3 border-b border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Query editor
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Write your SQL statement below
                      </p>
                    </div>
                    <button
                      onClick={runQuery}
                      disabled={loading}
                      className={buttonPrimary}
                    >
                      {loading ? "Running query..." : "▶ Run query"}
                    </button>
                  </div>

                  <Editor
                  height="clamp(220px, 42vh, 320px)"
                    language="sql"
                    theme="vs-dark"
                    value={query}
                    onChange={(value) => setQuery(value ?? "")}
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: "on",
                      roundedSelection: true,
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      tabSize: 2,
                      wordWrap: "on",
                      padding: { top: 16, bottom: 16 },
                      suggestOnTriggerCharacters: true,
                    }}
                  />
                  <div className="flex items-center justify-between border-t border-slate-800 px-5 py-3">
                    <p className="text-xs text-slate-500">
                      SQL editor · MySQL-compatible syntax
                    </p>
                    <button
                      onClick={() => {
                        setQuery(initialQuery);
                        setResults(null);
                        setExplanation(null);
                        setError("");
                      }}
                      className="text-xs font-medium text-slate-400 transition hover:text-white"
                    >
                      Reset query
                    </button>
                  </div>
                </section>

                {error && (
                  <div className="mt-5 rounded-xl border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
                    <strong>Query error:</strong> {error}
                  </div>
                )}

                <div className="mt-6 grid gap-6 xl:grid-cols-2">
                  <section className={`${panelClass} overflow-hidden`}>
                    <div className="border-b border-slate-800 px-5 py-4">
                      <h3 className="font-semibold text-white">
                        Query results
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Output from your executed query
                      </p>
                    </div>

                    {results ? (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-max text-left text-sm">
                            <thead className="bg-slate-800/80 text-xs uppercase tracking-wide text-slate-400">
                              <tr>
                                {results.columns.map((column, index) => (
                                  <th key={index} className="px-4 py-3 font-semibold">
                                    {column}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {results.rows.map((row, rowIndex) => (
                                <tr
                                  key={rowIndex}
                                  className="border-t border-slate-800 transition hover:bg-slate-800/40"
                                >
                                  {results.columns.map((column, columnIndex) => (
                                    <td
                                      key={columnIndex}
                                      className="px-4 py-3 text-slate-300"
                                    >
                                      {row[column] === null
                                        ? "NULL"
                                        : String(row[column])}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">
                          {results.rowCount} row(s) returned
                        </div>
                      </>
                    ) : (
                      <EmptyState
                        icon="▦"
                        title="No results yet"
                        description="Run a SQL query to see the returned rows here."
                      />
                    )}
                  </section>

                  <section className={`${panelClass} overflow-hidden`}>
                    <div className="border-b border-slate-800 px-5 py-4">
                      <h3 className="font-semibold text-white">
                        Query explanation
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Plain-language explanation generated by the SQL parser
                      </p>
                    </div>

                    {explanation ? (
                      <div className="space-y-4 p-5">
                        <div className="rounded-xl border border-teal-900/50 bg-teal-950/20 p-4">
                          <p className="text-sm leading-6 text-slate-200">
                            {explanation.summary}
                          </p>
                        </div>

                        {explanation.clauses.map((item, index) => (
                          <div
                            key={index}
                            className="flex flex-col gap-3 rounded-xl border border-slate-800 p-4 sm:flex-row"
                          >
                            <span className="h-fit shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 font-mono text-xs font-bold text-teal-300">
                              {item.clause}
                            </span>
                            <p className="text-sm leading-6 text-slate-300">
                              {item.explanation}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        icon="☷"
                        title="No explanation yet"
                        description="Run a supported SQL query to see its clause-by-clause explanation."
                      />
                    )}
                  </section>
                </div>

               
              </section>
            )}

            {/* Lessons */}
            {activePage === "lessons" && (
              <section>
                {selectedLesson ? (
                  <>
                    <button
                      onClick={() => {
                        setSelectedLesson(null);
                        setLessonsError("");
                      }}
                      className={`${buttonSecondary} mb-6`}
                    >
                      ← Back to lessons
                    </button>

                    <div className={`${panelClass} mb-5 p-6 sm:p-8`}>
                      <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                        {selectedLesson.topic.replaceAll("_", " ")}
                      </p>
                      <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                        {selectedLesson.title}
                      </h1>
                      <p className="mt-3 text-sm capitalize text-slate-500">
                        Difficulty: {selectedLesson.difficulty}
                      </p>
                    </div>

                    <article className={`${panelClass} min-w-0 overflow-hidden p-4 sm:p-8`}>
                      <div className="prose prose-invert max-w-none break-words text-sm leading-7 text-slate-300">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            h1: ({ ...props }) => (
                              <h1 className="mb-4 mt-6 text-2xl font-bold text-white" {...props} />
                            ),
                            h2: ({ ...props }) => (
                              <h2 className="mb-3 mt-6 text-xl font-bold text-teal-300" {...props} />
                            ),
                            h3: ({ ...props }) => (
                              <h3 className="mb-2 mt-4 text-lg font-semibold text-white" {...props} />
                            ),
                            p: ({ ...props }) => (
                              <p className="mb-3 leading-7" {...props} />
                            ),
                            ul: ({ ...props }) => (
                              <ul className="mb-4 list-disc space-y-2 pl-6" {...props} />
                            ),
                            ol: ({ ...props }) => (
                              <ol className="mb-4 list-decimal space-y-2 pl-6" {...props} />
                            ),
                            li: ({ ...props }) => (
                              <li className="pl-1" {...props} />
                            ),
                            strong: ({ ...props }) => (
                              <strong className="font-bold text-white" {...props} />
                            ),
                            code: ({ ...props }) => (
                              <code className="rounded bg-slate-800 px-2 py-1 text-teal-300" {...props} />
                            ),
                            pre: ({ ...props }) => (
                              <pre className="my-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-teal-300" {...props} />
                            ),
                            blockquote: ({ ...props }) => (
                              <blockquote className="border-l-4 border-teal-600 pl-4 italic text-slate-400" {...props} />
                            ),
                            table: ({ ...props }) => (
                              <div className="my-4 overflow-x-auto">
                                <table className="w-full border-collapse text-left" {...props} />
                              </div>
                            ),
                            th: ({ ...props }) => (
                              <th className="border border-slate-700 bg-slate-800 px-4 py-2 text-teal-300" {...props} />
                            ),
                            td: ({ ...props }) => (
                              <td className="border border-slate-700 px-4 py-2" {...props} />
                            ),
                          }}
                        >
                          {selectedLesson.content}
                        </ReactMarkdown>
                      </div>
                    </article>

                    <div className={`${panelClass} mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between`}>
                      <div>
                        <p className="font-semibold text-white">
                          Lesson completion
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Mark this lesson as completed when you're done.
                        </p>
                      </div>

                      {completedLessons.includes(selectedLesson.id) ? (
                        <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-400">
                          ✓ Completed
                        </span>
                      ) : (
                        <button
                          onClick={() =>
                            markLessonAsCompleted(selectedLesson.id)
                          }
                          className={buttonPrimary}
                        >
                          Mark as completed ✓
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <PageHeading
                      eyebrow="Structured learning"
                      title="SQL Lessons"
                      description="Build your SQL knowledge step by step, from the fundamentals to more advanced concepts."
                    />

                    {lessonsLoading ? (
                      <div className={`${panelClass} p-10 text-center text-sm text-slate-400`}>
                        Loading lessons...
                      </div>
                    ) : lessonsError ? (
                      <div className="rounded-xl border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
                        {lessonsError}
                      </div>
                    ) : lessons.length > 0 ? (
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {lessons.map((lesson, index) => {
                          const isCompleted = completedLessons.includes(
                            Number(lesson.id)
                          );

                          return (
                            <button
                              key={lesson.id}
                              onClick={() => fetchLessonDetails(lesson.slug)}
                              className={`${panelClass} group p-5 text-left transition hover:-translate-y-0.5 hover:border-teal-700/70`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="rounded-lg bg-teal-500/10 px-2.5 py-1 text-[11px] font-semibold text-teal-300">
                                  LESSON {index + 1}
                                </span>
                                {isCompleted ? (
                                  <span className="text-xs font-semibold text-emerald-400">
                                    ✓ Completed
                                  </span>
                                ) : (
                                  <span className="text-xs text-slate-500">
                                    {lesson.difficulty || "Lesson"}
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-5 text-lg font-semibold text-white transition group-hover:text-teal-300">
                                {lesson.title}
                              </h3>
                              <p className="mt-2 text-sm capitalize text-slate-500">
                                {lesson.topic.replaceAll("_", " ")}
                              </p>
                              <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                                <span className="text-xs font-semibold text-teal-400">
                                  {isCompleted ? "Review lesson" : "Start learning"}
                                </span>
                                <span className="text-slate-500 transition group-hover:translate-x-1 group-hover:text-teal-400">
                                  →
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className={panelClass}>
                        <EmptyState
                          title="No lessons available"
                          description="Lessons will appear here when they are available."
                        />
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {/* Exercises */}
            {activePage === "exercises" && (
              <section>
                <PageHeading
                  eyebrow="Apply your knowledge"
                  title="SQL Exercises"
                  description="Practice writing SQL queries and check your answers against the expected results."
                />

                {exercisesLoading && (
                  <p className="mb-4 text-sm text-teal-300">
                    Loading exercises...
                  </p>
                )}

                {exercisesError && (
                  <div className="mb-5 rounded-xl border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
                    {exercisesError}
                  </div>
                )}

                {selectedExercise ? (
                  <div className="space-y-5">
                    <button
                      onClick={() => {
                        setSelectedExercise(null);
                        setExerciseResult(null);
                        setExerciseQuery("");
                        setExercisesError("");
                      }}
                      className={buttonSecondary}
                    >
                      ← Back to exercises
                    </button>

                    <div className={`${panelClass} p-6`}>
                      <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                        {selectedExercise.topic}
                      </p>
                      <h2 className="mt-3 text-2xl font-bold text-white">
                        {selectedExercise.title}
                      </h2>
                      <p className="mt-3 text-sm leading-6 text-slate-400">
                        {selectedExercise.description}
                      </p>
                      <p className="mt-4 text-xs capitalize text-slate-500">
                        Difficulty: {selectedExercise.difficulty}
                      </p>
                    </div>

                    {selectedExercise.hint && (
                      <div className="rounded-xl border border-amber-900/60 bg-amber-950/20 p-5">
                        <p className="text-sm font-semibold text-amber-300">
                          💡 Helpful hint
                        </p>
                        <p className="mt-2 text-sm leading-6 text-amber-100/80">
                          {selectedExercise.hint}
                        </p>
                      </div>
                    )}

                    <section className={`${panelClass} overflow-hidden`}>
                      <div className="border-b border-slate-800 px-5 py-4">
                        <h3 className="font-semibold text-white">
                          Your SQL solution
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Write your query in the editor.
                        </p>
                      </div>

                      <Editor
                       height="clamp(220px, 38vh, 280px)"
                        language="sql"
                        theme="vs-dark"
                        value={exerciseQuery}
                        onChange={(value) => setExerciseQuery(value ?? "")}
                        options={{
                          minimap: { enabled: false },
                          fontSize: 14,
                          automaticLayout: true,
                          scrollBeyondLastLine: false,
                          wordWrap: "on",
                          padding: { top: 16, bottom: 16 },
                        }}
                      />

                      <div className="border-t border-slate-800 p-5">
                        <button
                          onClick={checkExerciseAnswer}
                          disabled={exerciseChecking}
                          className={buttonPrimary}
                        >
                          {exerciseChecking ? "Checking answer..." : "Check answer →"}
                        </button>
                      </div>
                    </section>

                    {exerciseResult && (
                      <div
                        className={`rounded-xl border p-5 ${
                          exerciseResult.isCorrect
                            ? "border-emerald-900 bg-emerald-950/20"
                            : "border-red-900 bg-red-950/20"
                        }`}
                      >
                        <h3
                          className={`font-semibold ${
                            exerciseResult.isCorrect
                              ? "text-emerald-300"
                              : "text-red-300"
                          }`}
                        >
                          {exerciseResult.isCorrect
                            ? "✓ Correct answer!"
                            : "Not quite. Try again."}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-slate-300">
                          {exerciseResult.message}
                        </p>
                        {exerciseResult.explanation && (
                          <p className="mt-3 text-sm leading-6 text-slate-400">
                            {exerciseResult.explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : !exercisesLoading && !exercisesError && exercises.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {exercises.map((exercise, index) => (
                      <button
                        key={exercise.id}
                        onClick={() => fetchExerciseDetails(exercise.id)}
                        className={`${panelClass} group p-5 text-left transition hover:-translate-y-0.5 hover:border-teal-700/70`}
                      >
                        <span className="rounded-lg bg-teal-500/10 px-2.5 py-1 text-[11px] font-semibold text-teal-300">
                          EXERCISE {index + 1}
                        </span>
                        <h3 className="mt-5 text-lg font-semibold text-white transition group-hover:text-teal-300">
                          {exercise.title}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-slate-400">
                          {exercise.description}
                        </p>
                        <p className="mt-4 text-xs capitalize text-slate-500">
                          {exercise.topic} · {exercise.difficulty}
                        </p>
                        <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                          <span className="text-xs font-semibold text-teal-400">
                            Start exercise
                          </span>
                          <span className="text-slate-500 group-hover:translate-x-1 group-hover:text-teal-400">
                            →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : !exercisesLoading && !exercisesError ? (
                  <div className={panelClass}>
                    <EmptyState
                      icon="✎"
                      title="No exercises available"
                      description="Practice exercises will appear here when they are available."
                    />
                  </div>
                ) : null}
              </section>
            )}

            {/* Quizzes */}
            {activePage === "quizzes" && (
              <section>
                <PageHeading
                  eyebrow="Check your understanding"
                  title="SQL Quizzes"
                  description="Answer questions about SQL concepts and review your results to strengthen your understanding."
                  action={
                    <button
                      onClick={() => {
                        fetchQuizzes();
                        fetchQuizHistory();
                      }}
                      className={buttonSecondary}
                    >
                      ↻ Refresh
                    </button>
                  }
                />

                {quizError && (
                  <div className="mb-5 rounded-xl border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
                    {quizError}
                  </div>
                )}

                {/* Quiz history */}
                <section className={`${panelClass} mb-7 overflow-hidden`}>
                  <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                    <div>
                      <h3 className="font-semibold text-white">
                        Quiz history
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Review your previous attempts
                      </p>
                    </div>
                    <button
                      onClick={fetchQuizHistory}
                      disabled={historyLoading}
                      className="text-xs font-semibold text-teal-400 hover:text-teal-300 disabled:opacity-50"
                    >
                      {historyLoading ? "Refreshing..." : "Refresh"}
                    </button>
                  </div>

                  {historyLoading ? (
                    <p className="p-5 text-sm text-slate-400">
                      Loading quiz history...
                    </p>
                  ) : quizHistory.length > 0 ? (
                    <div className="divide-y divide-slate-800">
                      {quizHistory.map((attempt) => (
                        <div
                          key={attempt.id}
                          className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-200">
                              Quiz Attempt #{attempt.id}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {new Date(
                                attempt.completed_at
                              ).toLocaleString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-sm text-slate-400">
                              {attempt.score}/{attempt.total}
                            </span>
                            <span
                              className={`text-sm font-bold ${
                                attempt.score === attempt.total
                                  ? "text-emerald-400"
                                  : "text-teal-300"
                              }`}
                            >
                              {attempt.total
                                ? Math.round(
                                    (attempt.score / attempt.total) * 100
                                  )
                                : 0}
                              %
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon="◷"
                      title="No quiz attempts yet"
                      description="Your quiz history will appear here after you submit a quiz."
                    />
                  )}
                </section>

                {quizLoading ? (
                  <div className={`${panelClass} p-10 text-center text-sm text-slate-400`}>
                    Loading quiz questions...
                  </div>
                ) : quizResult ? (
                  <div className="space-y-5">
                    <div className={`${panelClass} p-8 text-center`}>
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/10 text-2xl text-teal-300">
                        ✓
                      </div>
                      <h3 className="mt-4 text-xl font-bold text-white">
                        Quiz completed!
                      </h3>
                      <p className="mt-4 text-4xl font-bold text-teal-300">
                        {quizResult.score}/{quizResult.total}
                      </p>
                      <p className="mt-2 text-sm text-slate-400">
                        Your score: {quizResult.percentage}%
                      </p>
                      <button
                        onClick={fetchQuizzes}
                        className={`${buttonPrimary} mt-6`}
                      >
                        Try again
                      </button>
                    </div>

                    {quizResult.results.map((result, index) => (
                      <div
                        key={result.questionId}
                        className={`${panelClass} p-5`}
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Question {index + 1}
                        </p>
                        <p className="mt-3 text-sm text-slate-300">
                          Your answer: {result.userAnswer}
                        </p>
                        <p className="mt-2 text-sm text-slate-300">
                          Correct answer: {result.correctAnswer}
                        </p>
                        <p
                          className={`mt-3 text-sm font-semibold ${
                            result.isCorrect
                              ? "text-emerald-400"
                              : "text-red-400"
                          }`}
                        >
                          {result.isCorrect ? "✓ Correct" : "✕ Incorrect"}
                        </p>
                        {result.explanation && (
                          <p className="mt-3 border-t border-slate-800 pt-3 text-sm leading-6 text-slate-400">
                            {result.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : quizQuestions.length > 0 ? (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-400">
                        {Object.keys(quizAnswers).length} of{" "}
                        {quizQuestions.length} questions answered
                      </p>
                      <p className="text-xs text-slate-500">
                        {Math.round(
                          (Object.keys(quizAnswers).length /
                            quizQuestions.length) *
                            100
                        )}
                        % complete
                      </p>
                    </div>

                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-teal-500 transition-all"
                        style={{
                          width: `${
                            (Object.keys(quizAnswers).length /
                              quizQuestions.length) *
                            100
                          }%`,
                        }}
                      />
                    </div>

                    {quizQuestions.map((question, index) => (
                      <div
                        key={question.id}
                        className={`${panelClass} p-5 sm:p-6`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-teal-500/10 px-2.5 py-1 text-[11px] font-semibold text-teal-300">
                            QUESTION {index + 1}
                          </span>
                          <span className="text-xs text-slate-500">
                            {question.topic}
                          </span>
                        </div>

                        <h3 className="mt-4 text-base font-semibold leading-7 text-white">
                          {question.question_text}
                        </h3>

                        <div className="mt-5 space-y-3">
                          {question.options.map((option, optionIndex) => {
                            const selected =
                              quizAnswers[question.id] === option;

                            return (
                              <label
                                key={optionIndex}
                                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition ${
                                  selected
                                    ? "border-teal-600 bg-teal-500/10 text-teal-200"
                                    : "border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-600 hover:bg-slate-800/60"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`question-${question.id}`}
                                  value={option}
                                  checked={selected}
                                  onChange={() =>
                                    handleQuizAnswer(question.id, option)
                                  }
                                  className="h-4 w-4 accent-teal-500"
                                />
                                <span>{option}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-slate-500">
                        Make sure you've answered every question before submitting.
                      </p>
                      <button
                        onClick={submitQuiz}
                        disabled={quizSubmitting}
                        className={buttonPrimary}
                      >
                        {quizSubmitting ? "Submitting..." : "Submit quiz →"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={panelClass}>
                    <EmptyState
                      icon="✓"
                      title="No quiz questions available"
                      description="Quiz questions will appear here when they are available."
                    />
                  </div>
                )}
              </section>
            )}
          </main>


{/* Mobile bottom navigation */}
<nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800 bg-[#101827]/95 px-2 pt-2 pb-[env(safe-area-inset-bottom)] shadow-2xl backdrop-blur-xl md:hidden">
  <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
    {navigation.map((item) => (
      <button
        key={item.id}
        onClick={() => navigateTo(item.id)}
        className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 transition ${
          activePage === item.id
            ? "bg-teal-500/10 text-teal-300"
            : "text-slate-500 hover:bg-slate-800 hover:text-slate-200"
        }`}
      >
        <span className="text-lg leading-none">
          {item.icon}
        </span>
        <span className="w-full truncate text-center text-[10px] font-medium">
          {item.id === "playground"
            ? "SQL"
            : item.id === "exercises"
              ? "Practice"
              : item.label}
        </span>
      </button>
    ))}
  </div>
</nav>


          {/* Floating AI Tutor */}
          <div className="fixed bottom-24 right-4 z-50 sm:bottom-5 sm:right-5">
            {isTutorOpen && (
              <div className="mb-4 flex h-[min(520px,calc(100dvh-180px))] w-[calc(100vw-32px)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/50">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 text-lg text-teal-300">
                      ✦
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        SQLearn AI Tutor
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Here to help you learn SQL
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={clearTutorChat}
                      disabled={tutorLoading}
                      title="Clear conversation"
                      className="rounded-lg px-2.5 py-2 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
                    >
                      Clear
                    </button>
                    <button
                      onClick={() => setIsTutorOpen(false)}
                      title="Minimize chat"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
                    >
                      −
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 space-y-4 overflow-y-auto p-4">
                  {tutorMessages.map((item, index) => (
                    <div
                      key={index}
                      className={`flex ${
                        item.role === "user"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl p-3 ${
                          item.role === "user"
                            ? "bg-teal-700 text-white"
                            : "border border-slate-800 bg-slate-950 text-slate-300"
                        }`}
                      >
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider opacity-60">
                          {item.role === "user" ? "You" : "SQLearn AI Tutor"}
                        </p>

                        <div className="space-y-2 text-sm leading-6">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              h1: ({ ...props }) => (
                                <h1 className="mb-2 mt-3 text-lg font-bold text-white" {...props} />
                              ),
                              h2: ({ ...props }) => (
                                <h2 className="mb-2 mt-3 text-base font-bold text-white" {...props} />
                              ),
                              h3: ({ ...props }) => (
                                <h3 className="mb-1 mt-3 font-bold text-white" {...props} />
                              ),
                              p: ({ ...props }) => (
                                <p className="mb-2" {...props} />
                              ),
                              strong: ({ ...props }) => (
                                <strong className="font-bold text-white" {...props} />
                              ),
                              ul: ({ ...props }) => (
                                <ul className="mb-2 list-disc space-y-1 pl-5" {...props} />
                              ),
                              ol: ({ ...props }) => (
                                <ol className="mb-2 list-decimal space-y-1 pl-5" {...props} />
                              ),
                              li: ({ ...props }) => (
                                <li className="pl-1" {...props} />
                              ),
                              code: ({ ...props }) => (
                                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-teal-300" {...props} />
                              ),
                              pre: ({ ...props }) => (
                                <pre className="mb-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs" {...props} />
                              ),
                              table: ({ ...props }) => (
                                <div className="my-3 overflow-x-auto">
                                  <table className="w-full border-collapse text-left text-xs" {...props} />
                                </div>
                              ),
                              th: ({ ...props }) => (
                                <th className="border border-slate-700 bg-slate-800 px-3 py-2 text-white" {...props} />
                              ),
                              td: ({ ...props }) => (
                                <td className="border border-slate-700 px-3 py-2" {...props} />
                              ),
                            }}
                          >
                            {item.content}
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  ))}

                  {tutorLoading && (
                    <div className="flex justify-start">
                      <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-teal-300">
                        AI Tutor is thinking...
                      </div>
                    </div>
                  )}

                  <div ref={tutorMessagesEndRef} />
                </div>

                {/* Error message */}
                {tutorError && (
                  <div className="mx-4 mb-2 rounded-xl border border-red-900 bg-red-950/30 p-3">
                    <p className="text-xs text-red-300">{tutorError}</p>
                    <button
                      onClick={retryTutorMessage}
                      disabled={tutorLoading || !lastTutorMessage}
                      className="mt-2 text-xs font-semibold text-red-300 underline disabled:opacity-40"
                    >
                      Restore message
                    </button>
                  </div>
                )}

                {/* Input */}
                <div className="border-t border-slate-800 bg-slate-950 p-3">
                  <div className="flex items-end gap-2">
                    <textarea
                      value={tutorInput}
                      onChange={(event) => setTutorInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          sendTutorMessage();
                        }
                      }}
                      placeholder="Ask your SQL question..."
                      rows={2}
                      maxLength={3000}
                      disabled={tutorLoading}
                      className="min-w-0 flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-teal-600 disabled:opacity-50"
                    />

                    <button
                      onClick={sendTutorMessage}
                      disabled={!tutorInput.trim() || tutorLoading}
                      className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 px-3 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Send
                    </button>
                  </div>

                  <p className="mt-2 text-[10px] text-slate-600">
                    Enter to send · Shift + Enter for a new line
                  </p>
                </div>
              </div>
            )}

            {/* Floating chat button */}
            <button
              onClick={() => setIsTutorOpen((previous) => !previous)}
              title={isTutorOpen ? "Close AI Tutor" : "Open AI Tutor"}
             className="relative ml-auto flex h-14 w-14 items-center justify-center rounded-full border border-teal-400/30 bg-teal-600 text-2xl text-white shadow-xl shadow-teal-950/50 transition hover:scale-105 hover:bg-teal-500"
            >
              {isTutorOpen ? "×" : "✦"}
              {!isTutorOpen && (
                <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-[#0b1120] bg-emerald-400" />
              )}
            </button>
          </div>

          <footer className="border-t border-slate-800 px-5 py-5 text-center text-xs text-slate-600 sm:px-8">
            SQLearn · Interactive SQL Learning Platform
          </footer>
        </div>
      </div>
    </div>
  );
}

export default App;
