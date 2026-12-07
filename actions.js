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
});
