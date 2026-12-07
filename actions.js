"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const DEFAULT_TITLE = "Bolívar Study & Focus Hub";

  const modes = {
    focus: { label: "Enfoque Profundo", seconds: 25 * 60 },
    short: { label: "Descanso Corto", seconds: 5 * 60 },
    long: { label: "Descanso Largo", seconds: 15 * 60 },
    demo: { label: "Demo Rápida", seconds: 10 },
  };

  let currentMode = "focus";
  let totalSeconds = modes[currentMode].seconds;
  let remainingSeconds = totalSeconds;
  let intervalId = null;
  let audioCtx = null;

  const timerDisplay = document.getElementById("timer-display");
  const modeLabel = document.getElementById("timer-mode-label");
  const statusBadge = document.getElementById("timer-status-badge");
  const progressBar = document.getElementById("timer-progressbar");
  const progressFill = document.getElementById("progress-fill");
  const progressPercent = document.getElementById("progress-percent");
  const timerFeedback = document.getElementById("timer-feedback");

  const startBtn = document.getElementById("start-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const resetBtn = document.getElementById("reset-btn");
  const modeButtons = document.querySelectorAll(".mode-btn");

  const configFocus = document.getElementById("config-focus");
  const configShort = document.getElementById("config-short");
  const configLong = document.getElementById("config-long");
  const applyConfigBtn = document.getElementById("apply-config-btn");

  function ensureAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playCompletionAlert() {
    const ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + index * 0.16;
      const duration = 0.28;

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.22, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    });
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function setStatus(text, stateClass) {
    statusBadge.textContent = text;
    statusBadge.className = "status-pill";
    if (stateClass) {
      statusBadge.classList.add(stateClass);
    }
  }

  function updateDisplay() {
    const formatted = formatTime(remainingSeconds);
    timerDisplay.textContent = formatted;
    document.title = intervalId ? `${formatted} · ${DEFAULT_TITLE}` : DEFAULT_TITLE;

    const elapsed = Math.max(0, totalSeconds - remainingSeconds);
    const percent = totalSeconds > 0 ? Math.round((elapsed / totalSeconds) * 100) : 0;

    progressFill.style.width = `${percent}%`;
    progressBar.setAttribute("aria-valuenow", String(percent));
    progressPercent.textContent = `${percent}% completado`;
  }

  function updateModeButtonsText() {
    modeButtons.forEach((btn) => {
      const modeKey = btn.dataset.mode;
      if (modeKey === "demo") {
        btn.textContent = `Demo Rápida (${modes.demo.seconds} seg)`;
      } else {
        const mins = Math.round(modes[modeKey].seconds / 60);
        btn.textContent = `${modes[modeKey].label} (${mins} min)`;
      }
      btn.classList.toggle("active", modeKey === currentMode);
    });
  }

  function stopInterval() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function selectMode(modeKey) {
    if (!modes[modeKey]) {
      return;
    }
    stopInterval();
    currentMode = modeKey;
    totalSeconds = modes[modeKey].seconds;
    remainingSeconds = totalSeconds;

    modeLabel.textContent = `Modo actual: ${modes[modeKey].label}`;
    timerFeedback.textContent = "";
    setStatus("Listo", "");
    startBtn.disabled = false;
    pauseBtn.disabled = true;

    updateModeButtonsText();
    updateDisplay();
  }

  function handleTimerComplete() {
    stopInterval();
    remainingSeconds = 0;
    updateDisplay();
    setStatus("Completado", "finished");
    timerFeedback.textContent = `¡Bloque "${modes[currentMode].label}" finalizado!`;
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    playCompletionAlert();

    if (currentMode === "focus" || currentMode === "demo") {
      recordStudySession(totalSeconds);
    }
  }

  function startTimer() {
    ensureAudioContext();
    if (intervalId !== null) {
      return;
    }
    if (remainingSeconds <= 0) {
      remainingSeconds = totalSeconds;
    }

    timerFeedback.textContent = "";
    setStatus("En curso", "running");
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    updateDisplay();

    intervalId = setInterval(() => {
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        handleTimerComplete();
        return;
      }
      updateDisplay();
    }, 1000);
  }

  function pauseTimer() {
    if (intervalId === null) {
      return;
    }
    stopInterval();
    setStatus("Pausado", "");
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    updateDisplay();
  }

  function resetTimer() {
    stopInterval();
    remainingSeconds = totalSeconds;
    timerFeedback.textContent = "";
    setStatus("Listo", "");
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    updateDisplay();
  }

  function applyCustomConfig() {
    const focusMins = Math.min(120, Math.max(1, Number.parseInt(configFocus.value, 10) || 25));
    const shortMins = Math.min(60, Math.max(1, Number.parseInt(configShort.value, 10) || 5));
    const longMins = Math.min(90, Math.max(1, Number.parseInt(configLong.value, 10) || 15));

    configFocus.value = String(focusMins);
    configShort.value = String(shortMins);
    configLong.value = String(longMins);

    modes.focus.seconds = focusMins * 60;
    modes.short.seconds = shortMins * 60;
    modes.long.seconds = longMins * 60;

    selectMode(currentMode);
    timerFeedback.textContent = "Duraciones actualizadas.";
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => selectMode(btn.dataset.mode));
  });

  startBtn.addEventListener("click", startTimer);
  pauseBtn.addEventListener("click", pauseTimer);
  resetBtn.addEventListener("click", resetTimer);
  applyConfigBtn.addEventListener("click", applyCustomConfig);

  updateModeButtonsText();
  updateDisplay();

  // --- Gestor de Tareas Académicas con localStorage ---
  const TASKS_STORAGE_KEY = "bolivar_focus_hub_tasks_v1";
  const taskForm = document.getElementById("task-form");
  const taskInput = document.getElementById("task-input");
  const taskSubject = document.getElementById("task-subject");
  const taskList = document.getElementById("task-list");
  const tasksEmpty = document.getElementById("tasks-empty");
  const tasksSummary = document.getElementById("tasks-summary");

  let tasks = loadTasks();

  function loadTasks() {
    try {
      const raw = localStorage.getItem(TASKS_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  function updateTasksSummary() {
    const pendingCount = tasks.filter((t) => !t.completed).length;
    const completedCount = tasks.length - pendingCount;
    tasksSummary.textContent = `${pendingCount} pendientes · ${completedCount} completadas`;
    tasksEmpty.classList.toggle("hidden", tasks.length > 0);
  }

  function toggleTask(taskId) {
    tasks = tasks.map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    renderTasks();
  }

  function deleteTask(taskId) {
    tasks = tasks.filter((task) => task.id !== taskId);
    saveTasks();
    renderTasks();
  }

  function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = "task-item";
    if (task.completed) {
      li.classList.add("completed");
    }

    const main = document.createElement("div");
    main.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", `Marcar "${task.title}" como completada`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const textSpan = document.createElement("span");
    textSpan.className = "task-text";
    textSpan.textContent = task.title;

    main.appendChild(checkbox);
    main.appendChild(textSpan);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const badge = document.createElement("span");
    badge.className = `subject-badge subject-${task.subject}`;
    badge.textContent = task.subject;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "task-delete-btn";
    deleteBtn.textContent = "Eliminar";
    deleteBtn.setAttribute("aria-label", `Eliminar "${task.title}"`);
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actions.appendChild(badge);
    actions.appendChild(deleteBtn);

    li.appendChild(main);
    li.appendChild(actions);
    return li;
  }

  function renderTasks() {
    taskList.innerHTML = "";
    tasks.forEach((task) => {
      taskList.appendChild(createTaskElement(task));
    });
    updateTasksSummary();
  }

  function addTask(event) {
    event.preventDefault();
    const title = taskInput.value.trim();
    if (!title) {
      return;
    }

    const newTask = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      subject: taskSubject.value,
      completed: false,
    };

    tasks.unshift(newTask);
    saveTasks();
    renderTasks();
    taskInput.value = "";
    taskInput.focus();
  }

  taskForm.addEventListener("submit", addTask);
  renderTasks();

  // --- Estadísticas de Estudio hoy (localStorage) ---
  const STATS_STORAGE_KEY = "bolivar_focus_hub_stats_v1";
  const statSessionsEl = document.getElementById("stat-sessions");
  const statMinutesEl = document.getElementById("stat-minutes");
  const resetStatsBtn = document.getElementById("reset-stats-btn");

  function getTodayKey() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function loadTodayStats() {
    const today = getTodayKey();
    try {
      const raw = localStorage.getItem(STATS_STORAGE_KEY);
      if (!raw) {
        return { date: today, sessions: 0, studySeconds: 0 };
      }
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date === today) {
        return {
          date: today,
          sessions: Number(parsed.sessions) || 0,
          studySeconds: Number(parsed.studySeconds) || 0,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { date: today, sessions: 0, studySeconds: 0 };
  }

  let todayStats = loadTodayStats();

  function saveTodayStats() {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(todayStats));
    } catch {
      // Ignore storage errors
    }
  }

  function formatStudiedMinutes(seconds) {
    if (seconds <= 0) {
      return "0";
    }
    if (seconds % 60 === 0) {
      return String(seconds / 60);
    }
    return (seconds / 60).toFixed(1);
  }

  function renderStats() {
    const currentDay = getTodayKey();
    if (todayStats.date !== currentDay) {
      todayStats = { date: currentDay, sessions: 0, studySeconds: 0 };
      saveTodayStats();
    }
    statSessionsEl.textContent = String(todayStats.sessions);
    statMinutesEl.textContent = formatStudiedMinutes(todayStats.studySeconds);
  }

  function recordStudySession(durationSeconds) {
    const currentDay = getTodayKey();
    if (todayStats.date !== currentDay) {
      todayStats = { date: currentDay, sessions: 0, studySeconds: 0 };
    }
    todayStats.sessions += 1;
    todayStats.studySeconds += Math.max(0, durationSeconds);
    saveTodayStats();
    renderStats();
  }

  function resetTodayStats() {
    todayStats = { date: getTodayKey(), sessions: 0, studySeconds: 0 };
    saveTodayStats();
    renderStats();
  }

  resetStatsBtn.addEventListener("click", resetTodayStats);
  renderStats();

  // --- Tema Visual: Modo Claro / Modo Oscuro ---
  const THEME_STORAGE_KEY = "bolivar_focus_hub_theme_v1";
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const themeIcon = document.getElementById("theme-icon");
  const themeLabel = document.getElementById("theme-label");

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return "light";
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    themeIcon.textContent = isDark ? "☀️" : "🌙";
    themeLabel.textContent = isDark ? "Modo Claro" : "Modo Oscuro";
  }

  let currentTheme = getSavedTheme();
  applyTheme(currentTheme);

  themeToggleBtn.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
    } catch {
      // Ignore storage errors
    }
    applyTheme(currentTheme);
  });
});
