(() => {
  const $ = (id) => document.getElementById(id);
  const yearEl = $("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
  const textEl = $("typeText");
  const hiddenInput = $("hiddenInput");
  if (!textEl || !hiddenInput) return;
  const wpmEl = $("wpm");
  const accEl = $("accuracy");
  const timerEl = $("timer");
  const restartBtn = $("restartBtn");
  const newTextBtn = $("newTextBtn");
  const modeEl = $("mode");
  const durationEl = $("duration");
  const customTimeWrap = $("customTimeWrap");
  const customDurationEl = $("customDuration");
  const applyCustomTimeBtn = $("applyCustomTime");
  const customWrap = $("customWrap");
  const customTextEl = $("customText");
  const focusHint = $("focusHint");
  const typeboxEl = document.querySelector(".typebox");
  const resultModal = $("resultModal");
  const closeResult = $("closeResult");
  const resultRestart = $("resultRestart");
  const resultNew = $("resultNew");
  const rWpm = $("rWpm");
  const rAcc = $("rAcc");
  const rTyped = $("rTyped");
  const rCorrect = $("rCorrect");
  const rWrong = $("rWrong");
  const rMode = $("rMode");
  const rTime = $("rTime");
  const PARAS = [
    "Learning to type faster is a skill built through small daily practice. Focus on accuracy first, keep your hands relaxed, and maintain a steady rhythm. Over time, your speed will improve naturally as your fingers learn the keyboard patterns.",
    "Typing is less about rushing and more about consistency. Keep your eyes on the text, not the keyboard, and let your fingers move with a smooth rhythm. Small improvements every day add up quickly.",
    "Accuracy builds speed. When you type correctly, your brain forms cleaner patterns and you waste less time fixing mistakes. Practice slowly, then increase pace while staying relaxed."
  ];
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  const seq = (chars, len, group = 0) => {
    let out = "";
    for (let i = 0; i < len; i++) {
      out += chars[rand(chars.length)];
      if (group && (i + 1) % group === 0 && i !== len - 1) out += " ";
    }
    return out;
  };
  const words = (chars, count) => Array.from({ length: count }, () => seq(chars, 3 + rand(6))).join(" ");
  let TEXT = pick(PARAS);
  let durationSec = 60;
  let started = false;
  let endTime = 0;
  let tickId = 0;
  let finished = false;
  let lastStats = { wpm: 0, acc: 100, typed: 0, correct: 0, wrong: 0, elapsed: 0 };
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const modeLabels = {
    paragraph: "Paragraph",
    lower: "Lowercase",
    upper: "Uppercase",
    mixed: "Upper + lower",
    numbers: "Numbers",
    alnum: "Numbers + letters",
    custom: "Custom",
  };
  const render = (typed) => {
    const len = TEXT.length;
    let correct = 0;
    for (let i = 0; i < typed.length && i < len; i++) if (typed[i] === TEXT[i]) correct++;
    const wrong = Math.max(0, typed.length - correct);
    textEl.querySelectorAll("span").forEach((sp, i) => {
      sp.classList.remove("correct", "wrong", "current");
      if (i < typed.length) sp.classList.add(typed[i] === TEXT[i] ? "correct" : "wrong");
      else if (!finished && i === Math.min(typed.length, len)) sp.classList.add("current");
    });
    const remaining = started ? Math.max(0, Math.ceil((endTime - Date.now()) / 1000)) : durationSec;
    const elapsed = started ? Math.max(0, durationSec - remaining) : 0;
    timerEl.textContent = fmt(remaining);
    const wpm = elapsed ? Math.round((typed.length / 5) / (elapsed / 60)) : 0;
    wpmEl.textContent = String(wpm);
    const acc = typed.length ? Math.round((correct / typed.length) * 100) : 100;
    accEl.textContent = `${acc}%`;
    lastStats = { wpm, acc, typed: typed.length, correct, wrong, elapsed };
    if (!finished && ((started && remaining === 0) || typed.length >= len)) finish();
  };
  const start = () => {
    if (started) return;
    started = true;
    endTime = Date.now() + durationSec * 1000;
    tickId = setInterval(() => render(hiddenInput.value), 250);
  };
  const hideResults = () => {
    resultModal.classList.remove("show");
    resultModal.setAttribute("aria-hidden", "true");
  };
  const showResults = () => {
    rWpm.textContent = String(lastStats.wpm);
    rAcc.textContent = `${lastStats.acc}%`;
    rTyped.textContent = String(lastStats.typed);
    rCorrect.textContent = String(lastStats.correct);
    rWrong.textContent = String(lastStats.wrong);
    rMode.textContent = modeLabels[modeEl.value] || "Paragraph";
    rTime.textContent = `${durationSec}s`;
    resultModal.classList.add("show");
    resultModal.setAttribute("aria-hidden", "false");
  };
  const finish = () => {
    finished = true;
    if (tickId) clearInterval(tickId);
    tickId = 0;
    hiddenInput.readOnly = true;
    hiddenInput.blur();
    focusHint.textContent = Date.now() >= endTime && started ? "Time's up. Press Tab to restart" : "Completed. Press Tab to restart";
    render(hiddenInput.value);
    saveResult();
    showResults();
  };
  const saveResult = async () => {
    try {
      await fetch("save_result.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: modeEl.value || "paragraph",
          duration_sec: durationSec,
          wpm: lastStats.wpm,
          accuracy: lastStats.acc,
          typed_chars: lastStats.typed,
          correct_chars: lastStats.correct,
          wrong_chars: lastStats.wrong,
        }),
      });
    } catch {}
  };
  const reset = () => {
    started = false;
    finished = false;
    if (tickId) clearInterval(tickId);
    tickId = 0;
    hiddenInput.readOnly = false;
    hideResults();
    hiddenInput.value = "";
    timerEl.textContent = fmt(durationSec);
    wpmEl.textContent = "0";
    accEl.textContent = "100%";
    render("");
    hiddenInput.focus();
    focusHint.textContent = "Click the text and start typing";
  };
  const setText = (text) => {
    TEXT = String(text || "").replace(/\s+/g, " ").trim() || pick(PARAS);
    textEl.innerHTML = "";
    TEXT.split("").forEach((ch) => {
      const span = document.createElement("span");
      span.textContent = ch === " " ? "\u00A0" : ch;
      textEl.appendChild(span);
    });
  };
  const updateModeUI = () => {
    customWrap.style.display = modeEl.value === "custom" ? "grid" : "none";
  };
  const updateTimeUI = () => {
    customTimeWrap.style.display = durationEl.value === "custom" ? "grid" : "none";
  };
  const makeText = () => {
    const mode = modeEl.value || "paragraph";
    if (mode === "custom") return customTextEl.value;
    if (mode === "paragraph") return pick(PARAS);
    if (mode === "numbers") return seq("0123456789", 140, 5);
    if (mode === "lower") return words("abcdefghijklmnopqrstuvwxyz", 32);
    if (mode === "upper") return words("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 32);
    if (mode === "mixed") return words("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", 32);
    if (mode === "alnum") return words("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", 34);
    return pick(PARAS);
  };
  const applySettings = (regen = false) => {
    const sel = durationEl.value || "60";
    durationSec = sel === "custom" ? Math.max(5, Math.min(3600, Number(customDurationEl.value) || 60)) : Math.max(5, Number(sel) || 60);
    if (regen) setText(makeText());
    reset();
  };
  const clamp = () => {
    if (hiddenInput.value.length > TEXT.length) hiddenInput.value = hiddenInput.value.slice(0, TEXT.length);
  };
  hiddenInput.addEventListener("input", () => {
    clamp();
    if (hiddenInput.value.length === 1) start();
    render(hiddenInput.value);
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      const t = e.target;
      const isControl = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || (t instanceof HTMLElement && t.closest(".controls"));
      if (isControl && t !== hiddenInput) return;
      e.preventDefault();
      reset();
    }
    if (e.key === "Escape") hideResults();
  });
  restartBtn.addEventListener("click", () => applySettings(false));
  newTextBtn.addEventListener("click", () => applySettings(true));
  closeResult.addEventListener("click", hideResults);
  resultRestart.addEventListener("click", () => applySettings(false));
  resultNew.addEventListener("click", () => applySettings(true));
  resultModal.addEventListener("click", (e) => { if (e.target === resultModal) hideResults(); });
  durationEl.addEventListener("change", () => { updateTimeUI(); applySettings(false); });
  applyCustomTimeBtn.addEventListener("click", () => { if (durationEl.value === "custom") applySettings(false); });
  customDurationEl.addEventListener("keydown", (e) => { if (e.key === "Enter" && durationEl.value === "custom") { e.preventDefault(); applySettings(false); } });
  modeEl.addEventListener("change", () => { updateModeUI(); applySettings(true); });
  customTextEl.addEventListener("input", () => { if (modeEl.value === "custom") applySettings(true); });
  typeboxEl.addEventListener("click", (e) => { if (e.target instanceof HTMLElement && e.target.closest(".controls")) return; if (!finished) hiddenInput.focus(); });
  textEl.addEventListener("click", () => { if (!finished) hiddenInput.focus(); });
  hiddenInput.addEventListener("focus", () => { focusHint.textContent = "Typing… (Tab to restart)"; });
  hiddenInput.addEventListener("blur", () => { if (!finished) focusHint.textContent = "Click the text and start typing"; });
  updateModeUI();
  updateTimeUI();
  setText(makeText());
  applySettings(false);
})();
