(() => {
  const canvas = document.getElementById("battle");
  const ctx = canvas.getContext("2d");
  const startBtn = document.getElementById("startBtn");
  const practiceBtn = document.getElementById("practiceBtn");
  const stateTag = document.getElementById("battleState");
  const hint = document.getElementById("canvasHint");
  const saveStatus = document.getElementById("saveStatus");
  const W = canvas.width, H = canvas.height;
  const keys = new Set();
  const arena = { x: 155, y: 112, w: 330, h: 218 };
  let mode = "ready", last = 0, elapsed = 0, spawnClock = 0, attackClock = 0;
  let hp = 3, maxHp = 3, hits = 0, score = 0, practice = false;
  let player = { x: W / 2, y: arena.y + arena.h - 28, r: 7, speed: 190, invuln: 0 };
  let bullets = [], particles = [], animationId = 0;

  function setMode(next) {
    mode = next;
    const labels = { ready:"READY", fight:"IN BATTLE", won:"CLEARED", lost:"DEFEATED" };
    stateTag.textContent = labels[next] || next.toUpperCase();
    stateTag.style.color = next === "fight" ? "#f2d17b" : next === "lost" ? "#f29aa8" : "#a8e0bc";
    stateTag.style.borderColor = next === "fight" ? "#826b3d" : next === "lost" ? "#7a414c" : "#426b51";
    hint.hidden = next === "fight";
    startBtn.textContent = next === "fight" ? "RESTART FIGHT ↻" : next === "won" || next === "lost" ? "TRY AGAIN ↻" : "START FIGHT ↗";
  }
  function reset(isPractice = false) {
    practice = isPractice; hp = maxHp; hits = 0; score = 0; elapsed = 0;
    spawnClock = 0; attackClock = 0; bullets = []; particles = [];
    player.x = W / 2; player.y = arena.y + arena.h - 28; player.invuln = 0;
    setMode("fight");
    saveStatus.textContent = practice ? "PRACTICE MODE · RESULTS NOT SAVED" : "BATTLE IN PROGRESS";
  }
  function endFight(won) {
    setMode(won ? "won" : "lost");
    if (!practice && won) {
      const best = Math.max(Number(localStorage.getItem("fightArchiveBest") || 0), Math.floor(score));
      localStorage.setItem("fightArchiveBest", String(best));
      saveStatus.textContent = "BEST SCORE SAVED · " + best;
    } else saveStatus.textContent = practice ? "PRACTICE COMPLETE" : "TRY AGAIN WHEN READY";
  }
  function spawnPattern() {
    const count = 3 + Math.min(4, Math.floor(elapsed / 12));
    const gap = arena.w / (count + 1);
    const aimed = Math.floor(elapsed / 7) % 2 === 1;
    for (let i = 1; i <= count; i++) {
      const x = arena.x + gap * i;
      if (aimed) {
        const dx = player.x - x, dy = player.y - (arena.y - 5), len = Math.hypot(dx, dy) || 1;
        bullets.push({ x, y: arena.y - 5, vx: dx / len * 105, vy: dy / len * 105, r: 5, color:"#d3a9ff" });
      } else {
        bullets.push({ x, y: arena.y - 5, vx: Math.sin(i * 1.4) * 18, vy: 105 + (i % 2) * 25, r: 5, color: i % 2 ? "#f3d17b" : "#d3a9ff" });
      }
    }
  }
  function burst(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 2 * i / 8;
      particles.push({ x, y, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, life:.35, color });
    }
  }
  function update(dt) {
    if (mode !== "fight") return;
    elapsed += dt; score += dt * 10; spawnClock += dt; attackClock += dt;
    player.invuln = Math.max(0, player.invuln - dt);
    let dx = 0, dy = 0;
    if (keys.has("ArrowLeft") || keys.has("a")) dx--;
    if (keys.has("ArrowRight") || keys.has("d")) dx++;
    if (keys.has("ArrowUp") || keys.has("w")) dy--;
    if (keys.has("ArrowDown") || keys.has("s")) dy++;
    const mag = Math.hypot(dx, dy) || 1;
    player.x = Math.max(arena.x + player.r + 4, Math.min(arena.x + arena.w - player.r - 4, player.x + dx / mag * player.speed * dt));
    player.y = Math.max(arena.y + player.r + 4, Math.min(arena.y + arena.h - player.r - 4, player.y + dy / mag * player.speed * dt));
    if (spawnClock > Math.max(.42, .92 - elapsed * .012)) { spawnClock = 0; spawnPattern(); }
    for (const b of bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (player.invuln <= 0 && Math.hypot(player.x - b.x, player.y - b.y) < player.r + b.r - 1) {
        hp--; hits++; player.invuln = 1.05; burst(player.x, player.y, "#ff8b9d");
        if (hp <= 0) endFight(false);
      }
    }
    bullets = bullets.filter(b => b.y < arena.y + arena.h + 14 && b.x > arena.x - 20 && b.x < arena.x + arena.w + 20);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    if (elapsed >= 25) endFight(true);
  }
  function text(str, x, y, size = 12, color = "#fff", align = "left") {
    ctx.font = `bold ${size}px "DM Mono", monospace`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(str, x, y);
  }
  function drawHeart(x, y, scale, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.bezierCurveTo(-17, -5, -10, -16, 0, -8); ctx.bezierCurveTo(10, -16, 17, -5, 0, 5); ctx.fill(); ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#08060d"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 55; i++) {
      const x = (i * 83 + 19) % W, y = (i * 47 + 11) % H;
      ctx.fillStyle = i % 4 === 0 ? "#59456e" : "#282033"; ctx.fillRect(x, y, 2, 2);
    }
    text("THE HOLLOW", W / 2, 38, 15, "#e8dafa", "center");
    text("AN ORIGINAL DEMO ENCOUNTER", W / 2, 55, 8, "#82738f", "center");
    // Enemy silhouette, drawn from simple geometric shapes.
    ctx.save(); ctx.translate(W / 2, 83);
    ctx.fillStyle = "#b69ad9"; ctx.fillRect(-15, -7, 30, 20); ctx.fillRect(-21, -2, 6, 11); ctx.fillRect(15, -2, 6, 11);
    ctx.fillStyle = "#0a0710"; ctx.fillRect(-8, 0, 4, 4); ctx.fillRect(5, 0, 4, 4);
    ctx.fillStyle = "#e8dafa"; ctx.fillRect(-4, 8, 8, 2); ctx.restore();
    // Arena frame.
    ctx.fillStyle = "#08060d"; ctx.fillRect(arena.x, arena.y, arena.w, arena.h);
    ctx.strokeStyle = "#e8e1ef"; ctx.lineWidth = 3; ctx.strokeRect(arena.x, arena.y, arena.w, arena.h);
    ctx.strokeStyle = "#574667"; ctx.lineWidth = 1; ctx.strokeRect(arena.x + 6, arena.y + 6, arena.w - 12, arena.h - 12);
    // Bullets.
    for (const b of bullets) { ctx.fillStyle = b.color; ctx.fillRect(Math.round(b.x - b.r), Math.round(b.y - b.r), b.r * 2, b.r * 2); ctx.fillStyle = "#fff"; ctx.fillRect(b.x - 1, b.y - 1, 2, 2); }
    for (const p of particles) { ctx.globalAlpha = Math.max(0, p.life / .35); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); ctx.globalAlpha = 1; }
    if (mode === "fight" || mode === "ready") {
      if (player.invuln <= 0 || Math.floor(performance.now() / 90) % 2 === 0) drawHeart(player.x, player.y, 1.05, "#ff405e");
    }
    // HUD.
    text("HP", 155, 365, 11, "#f4d4e0");
    for (let i = 0; i < maxHp; i++) drawHeart(190 + i * 23, 361, .65, i < hp ? "#ff405e" : "#49313e");
    text("SCORE " + String(Math.floor(score)).padStart(4, "0"), 485, 365, 10, "#bca8d0", "right");
    if (mode === "ready") { text("A QUIET PRESENCE WAITS.", W / 2, 397, 10, "#9b8ba8", "center"); }
    if (mode === "won" || mode === "lost") {
      ctx.fillStyle = "#08060ddc"; ctx.fillRect(arena.x + 18, arena.y + 76, arena.w - 36, 66);
      text(mode === "won" ? "YOU HELD ON." : "THE LIGHT FADES.", W / 2, arena.y + 104, 15, mode === "won" ? "#f2d17b" : "#f29aa8", "center");
      text("PRESS ENTER TO TRY AGAIN", W / 2, arena.y + 125, 8, "#c3b5ce", "center");
    }
    if (mode === "fight") text(practice ? "PRACTICE" : "SURVIVE FOR 25 SECONDS", W / 2, 405, 8, "#83758f", "center");
  }
  function frame(now) {
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now;
    update(dt); draw(); animationId = requestAnimationFrame(frame);
  }
  function start(isPractice = false) { reset(isPractice); if (!animationId) animationId = requestAnimationFrame(frame); }
  startBtn.addEventListener("click", () => start(false));
  practiceBtn.addEventListener("click", () => start(true));
  document.getElementById("demoFight").addEventListener("click", () => {
    if (mode !== "fight") { setMode("ready"); bullets = []; score = 0; hp = maxHp; draw(); }
  });
  window.addEventListener("keydown", e => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
    keys.add(key);
    if ((key === "z" || key === "Enter") && mode !== "fight") start(practice && mode === "ready");
    if ((key === "x" || key === "Escape") && mode === "fight") { setMode("ready"); bullets = []; saveStatus.textContent = "BATTLE EXITED"; draw(); }
  });
  window.addEventListener("keyup", e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  window.addEventListener("blur", () => keys.clear());
  draw();
})();