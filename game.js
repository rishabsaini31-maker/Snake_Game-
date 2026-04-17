(function () {
  "use strict";

  const STORAGE_KEY = "snake-game-best";
  const GRID = 20;
  const CELL = 20;
  const INITIAL_TICK = 140;
  const MIN_TICK = 70;
  const SPEED_STEP = 4;

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const elScore = document.getElementById("score");
  const elBest = document.getElementById("best");
  const overlay = document.getElementById("overlay");
  const overlayMsg = document.getElementById("overlay-msg");
  const overlayTitle = document.getElementById("overlay-title");
  const btnStart = document.getElementById("btn-start");
  const btnRestart = document.getElementById("btn-restart");
  const btnPause = document.getElementById("btn-pause");

  let best = 0;
  try {
    best = Math.max(0, parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10) || 0);
  } catch {
    best = 0;
  }
  elBest.textContent = String(best);

  let snake = [];
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let food = { x: 0, y: 0 };
  let score = 0;
  let tickMs = INITIAL_TICK;
  let timer = null;
  let running = false;
  let paused = false;

  function resizeCanvas() {
    const wrap = canvas.parentElement;
    const max = Math.min(400, wrap.clientWidth - 2);
    const size = GRID * CELL;
    const scale = max / size;
    canvas.style.width = `${Math.floor(size * scale)}px`;
  }

  function emptyCell() {
    const taken = new Set(snake.map((s) => `${s.x},${s.y}`));
    const free = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!taken.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (free.length === 0) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  function placeFood() {
    const cell = emptyCell();
    if (!cell) {
      win();
      return;
    }
    food = cell;
  }

  function resetGame() {
    snake = [
      { x: 6, y: 10 },
      { x: 5, y: 10 },
      { x: 4, y: 10 },
    ];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    tickMs = INITIAL_TICK;
    elScore.textContent = "0";
    placeFood();
  }

  function showOverlay(title, msg, showStart, showRestart) {
    overlayTitle.textContent = title;
    overlayMsg.textContent = msg;
    overlay.classList.remove("hidden");
    btnStart.classList.toggle("hidden", !showStart);
    btnRestart.classList.toggle("hidden", !showRestart);
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function schedule() {
    if (timer) clearInterval(timer);
    if (!running || paused) return;
    timer = setInterval(tick, tickMs);
  }

  function setPaused(p) {
    paused = p;
    btnPause.setAttribute("aria-pressed", paused ? "true" : "false");
    btnPause.textContent = paused ? "Resume" : "Pause";
    if (running && paused) {
      if (timer) clearInterval(timer);
      timer = null;
      showOverlay("Paused", "Press Resume or Space to continue.", false, false);
      btnStart.classList.add("hidden");
      btnRestart.classList.remove("hidden");
      btnRestart.textContent = "Resume";
    } else if (running && !paused) {
      hideOverlay();
      btnRestart.textContent = "Play again";
      schedule();
    }
  }

  function gameOver() {
    running = false;
    if (timer) clearInterval(timer);
    timer = null;
    if (score > best) {
      best = score;
      elBest.textContent = String(best);
      try {
        localStorage.setItem(STORAGE_KEY, String(best));
      } catch {
        /* ignore */
      }
    }
    showOverlay("Game over", `Score: ${score}. ${score === best && score > 0 ? "New best!" : ""}`, false, true);
  }

  function win() {
    running = false;
    if (timer) clearInterval(timer);
    timer = null;
    if (score > best) {
      best = score;
      elBest.textContent = String(best);
      try {
        localStorage.setItem(STORAGE_KEY, String(best));
      } catch {
        /* ignore */
      }
    }
    showOverlay("You win", "You filled the grid!", false, true);
  }

  function tick() {
    dir = nextDir;
    const head = snake[0];
    const nx = head.x + dir.x;
    const ny = head.y + dir.y;

    if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
      gameOver();
      return;
    }

    if (snake.some((s) => s.x === nx && s.y === ny)) {
      gameOver();
      return;
    }

    snake.unshift({ x: nx, y: ny });

    if (nx === food.x && ny === food.y) {
      score += 1;
      elScore.textContent = String(score);
      tickMs = Math.max(MIN_TICK, tickMs - SPEED_STEP);
      schedule();
      placeFood();
    } else {
      snake.pop();
    }

    draw();
  }

  function draw() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim() || "#151a22";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i++) {
      const p = i * CELL;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }

    ctx.fillStyle = "#f87171";
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.35, 0, Math.PI * 2);
    ctx.fill();

    snake.forEach((seg, i) => {
      const pad = i === 0 ? 2 : 3;
      const s = CELL - pad * 2;
      const g = ctx.createLinearGradient(
        seg.x * CELL,
        seg.y * CELL,
        (seg.x + 1) * CELL,
        (seg.y + 1) * CELL
      );
      if (i === 0) {
        g.addColorStop(0, "#5ee9a8");
        g.addColorStop(1, "#3ecf8e");
      } else {
        const t = i / Math.max(snake.length - 1, 1);
        g.addColorStop(0, `rgba(62, 207, 142, ${0.45 + 0.35 * (1 - t)})`);
        g.addColorStop(1, `rgba(47, 183, 122, ${0.35 + 0.3 * (1 - t)})`);
      }
      ctx.fillStyle = g;
      ctx.fillRect(seg.x * CELL + pad, seg.y * CELL + pad, s, s);
      if (i === 0) {
        ctx.fillStyle = "rgba(12,15,20,0.45)";
        const eye = 3;
        const ox = dir.x !== 0 ? dir.x * 4 : 0;
        const oy = dir.y !== 0 ? dir.y * 4 : 0;
        ctx.fillRect(seg.x * CELL + CELL / 2 - 5 + ox, seg.y * CELL + 5 + oy, eye, eye);
        ctx.fillRect(seg.x * CELL + CELL / 2 + 2 + ox, seg.y * CELL + 5 + oy, eye, eye);
      }
    });
  }

  function tryDir(dx, dy) {
    if (!running || paused) return;
    if (dx === -dir.x && dy === -dir.y) return;
    nextDir = { x: dx, y: dy };
  }

  function start() {
    resetGame();
    running = true;
    paused = false;
    btnPause.textContent = "Pause";
    btnPause.setAttribute("aria-pressed", "false");
    hideOverlay();
    draw();
    schedule();
  }

  btnStart.addEventListener("click", start);
  btnRestart.addEventListener("click", () => {
    if (paused && running) {
      setPaused(false);
      return;
    }
    start();
  });

  btnPause.addEventListener("click", () => {
    if (!running) return;
    setPaused(!paused);
  });

  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "spacebar") {
      e.preventDefault();
      if (!running && !overlay.classList.contains("hidden") && !btnStart.classList.contains("hidden")) {
        start();
        return;
      }
      if (running) setPaused(!paused);
      return;
    }
    if (!running || paused) return;
    if (k === "arrowup" || k === "w") tryDir(0, -1);
    else if (k === "arrowdown" || k === "s") tryDir(0, 1);
    else if (k === "arrowleft" || k === "a") tryDir(-1, 0);
    else if (k === "arrowright" || k === "d") tryDir(1, 0);
  });

  document.querySelectorAll(".pad[data-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = btn.getAttribute("data-dir");
      if (d === "up") tryDir(0, -1);
      if (d === "down") tryDir(0, 1);
      if (d === "left") tryDir(-1, 0);
      if (d === "right") tryDir(1, 0);
    });
  });

  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  resetGame();
  draw();
  showOverlay("Snake", "Press Start or Space to play.", true, false);
})();
