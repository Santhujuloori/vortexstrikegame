"use strict";

const STORAGE = {
  profile: "vortex-strike-profile",
  leaderboard: "vortex-strike-leaderboard",
  sound: "vortex-strike-sound"
};

const DEFAULT_PROFILE = {
  name: "Nova",
  tag: "Vector Runner",
  color: "#00f5d4",
  gamesPlayed: 0,
  totalScore: 0,
  bestScore: 0,
  bestWave: 1,
  shots: 0,
  hits: 0
};

const dom = {
  heroCanvas: document.getElementById("heroCanvas"),
  gameCanvas: document.getElementById("gameCanvas"),
  score: document.getElementById("scoreDisplay"),
  best: document.getElementById("bestDisplay"),
  wave: document.getElementById("waveDisplay"),
  shield: document.getElementById("shieldDisplay"),
  overlay: document.getElementById("gameOverlay"),
  overlayKicker: document.getElementById("overlayKicker"),
  overlayTitle: document.getElementById("overlayTitle"),
  overlayText: document.getElementById("overlayText"),
  overlayStart: document.getElementById("overlayStartBtn"),
  start: document.getElementById("startBtn"),
  pause: document.getElementById("pauseBtn"),
  sound: document.getElementById("soundBtn"),
  resetRun: document.getElementById("resetRunBtn"),
  heroStart: document.getElementById("heroStartBtn"),
  quickStart: document.getElementById("quickStartBtn"),
  chargeMeter: document.getElementById("chargeMeter"),
  threatMeter: document.getElementById("threatMeter"),
  miniLeaderboard: document.getElementById("miniLeaderboard"),
  leaderboardBody: document.getElementById("leaderboardBody"),
  clearScores: document.getElementById("clearScoresBtn"),
  profileForm: document.getElementById("profileForm"),
  playerName: document.getElementById("playerName"),
  playerTag: document.getElementById("playerTag"),
  shipColor: document.getElementById("shipColor"),
  pilotAvatar: document.getElementById("pilotAvatar"),
  activePilotName: document.getElementById("activePilotName"),
  activePilotTag: document.getElementById("activePilotTag"),
  heroPilotName: document.getElementById("heroPilotName"),
  heroBestScore: document.getElementById("heroBestScore"),
  heroRank: document.getElementById("heroRank"),
  gamesPlayed: document.getElementById("gamesPlayed"),
  totalScore: document.getElementById("totalScore"),
  bestWave: document.getElementById("bestWave"),
  accuracy: document.getElementById("accuracyDisplay"),
  storageStatus: document.getElementById("storageStatus")
};

let profile = loadProfile();
let leaderboard = loadLeaderboard();

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.profile));
    return { ...DEFAULT_PROFILE, ...(saved || {}) };
  } catch (error) {
    return { ...DEFAULT_PROFILE };
  }
}

function saveProfile() {
  try {
    localStorage.setItem(STORAGE.profile, JSON.stringify(profile));
    dom.storageStatus.textContent = "Local save online";
  } catch (error) {
    dom.storageStatus.textContent = "Local save unavailable";
  }
}

function loadLeaderboard() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.leaderboard));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function saveLeaderboard() {
  localStorage.setItem(STORAGE.leaderboard, JSON.stringify(leaderboard.slice(0, 20)));
}

function initials(name) {
  return (name || "NV")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase() || "NV";
}

function rankFromScore(score) {
  if (score >= 18000) return "Ace";
  if (score >= 10000) return "Striker";
  if (score >= 4500) return "Wing";
  if (score >= 1500) return "Scout";
  return "Rookie";
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function updateProfileUI() {
  dom.playerName.value = profile.name;
  dom.playerTag.value = profile.tag;
  dom.shipColor.value = profile.color;
  dom.pilotAvatar.textContent = initials(profile.name);
  dom.pilotAvatar.style.background = profile.color;
  dom.activePilotName.textContent = profile.name;
  dom.activePilotTag.textContent = profile.tag;
  dom.heroPilotName.textContent = profile.name;
  dom.heroBestScore.textContent = String(profile.bestScore);
  dom.heroRank.textContent = rankFromScore(profile.bestScore);
  dom.gamesPlayed.textContent = String(profile.gamesPlayed);
  dom.totalScore.textContent = String(profile.totalScore);
  dom.bestWave.textContent = String(profile.bestWave);
  const accuracy = profile.shots ? Math.round((profile.hits / profile.shots) * 100) : 0;
  dom.accuracy.textContent = `${accuracy}%`;
  dom.best.textContent = String(profile.bestScore);
}

function updateLeaderboardUI() {
  leaderboard.sort((a, b) => b.score - a.score);
  dom.leaderboardBody.innerHTML = "";
  dom.miniLeaderboard.innerHTML = "";

  const rows = leaderboard.slice(0, 10);
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = "No scores yet.";
    tr.appendChild(td);
    dom.leaderboardBody.appendChild(tr);

    const li = document.createElement("li");
    li.textContent = "Awaiting first run";
    dom.miniLeaderboard.appendChild(li);
    return;
  }

  rows.forEach((entry, index) => {
    const tr = document.createElement("tr");
    [index + 1, entry.name, entry.score, entry.wave, formatDate(entry.date)].forEach((value) => {
      const td = document.createElement("td");
      td.textContent = String(value);
      tr.appendChild(td);
    });
    dom.leaderboardBody.appendChild(tr);

    if (index < 5) {
      const li = document.createElement("li");
      li.innerHTML = "";
      const name = document.createElement("strong");
      name.textContent = entry.name;
      const score = document.createElement("span");
      score.textContent = ` ${entry.score}`;
      li.append(name, score);
      dom.miniLeaderboard.appendChild(li);
    }
  });
}

class SoundEngine {
  constructor() {
    this.enabled = localStorage.getItem(STORAGE.sound) !== "off";
    this.context = null;
  }

  async unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    }
    if (this.context.state === "suspended") {
      await this.context.resume();
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    localStorage.setItem(STORAGE.sound, enabled ? "on" : "off");
    dom.sound.textContent = enabled ? "SFX On" : "SFX Off";
    dom.sound.setAttribute("aria-pressed", String(enabled));
  }

  tone({ frequency, endFrequency, duration = 0.12, type = "sine", gain = 0.08 }) {
    if (!this.enabled || !this.context) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const amp = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency || frequency), now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(amp).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  start() {
    this.tone({ frequency: 220, endFrequency: 660, duration: 0.22, type: "sawtooth", gain: 0.055 });
  }

  shoot() {
    this.tone({ frequency: 720, endFrequency: 180, duration: 0.06, type: "square", gain: 0.035 });
  }

  hit() {
    this.tone({ frequency: 160, endFrequency: 48, duration: 0.18, type: "sawtooth", gain: 0.075 });
  }

  score() {
    this.tone({ frequency: 520, endFrequency: 980, duration: 0.08, type: "triangle", gain: 0.035 });
  }

  level() {
    this.tone({ frequency: 300, endFrequency: 1100, duration: 0.28, type: "triangle", gain: 0.05 });
  }

  gameOver() {
    this.tone({ frequency: 190, endFrequency: 35, duration: 0.55, type: "sawtooth", gain: 0.08 });
  }
}

class HeroField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.dpr = 1;
    this.stars = [];
    this.last = 0;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    requestAnimationFrame((time) => this.loop(time));
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.width = width;
    this.height = height;
    const count = Math.floor((width * height) / 9500);
    this.stars = Array.from({ length: count }, () => ({
      x: random(0, width),
      y: random(0, height),
      z: random(0.18, 1),
      hue: Math.random() > 0.5 ? "0, 245, 212" : "255, 200, 87"
    }));
  }

  loop(time) {
    const dt = Math.min(0.04, (time - this.last) / 1000 || 0.016);
    this.last = time;
    this.draw(dt);
    requestAnimationFrame((next) => this.loop(next));
  }

  draw(dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = "rgba(7, 7, 10, 0.24)";
    ctx.fillRect(0, 0, this.width, this.height);

    for (const star of this.stars) {
      star.y += (22 + star.z * 90) * dt;
      star.x += Math.sin(star.y * 0.01) * star.z * 0.3;
      if (star.y > this.height + 10) {
        star.y = -10;
        star.x = random(0, this.width);
      }
      ctx.fillStyle = `rgba(${star.hue}, ${0.18 + star.z * 0.65})`;
      ctx.fillRect(star.x, star.y, 1 + star.z * 2, 1 + star.z * 7);
    }

    ctx.strokeStyle = "rgba(0, 245, 212, 0.12)";
    ctx.lineWidth = 1;
    const horizon = this.height * 0.68;
    for (let y = horizon; y < this.height; y += 30) {
      const scale = (y - horizon) / Math.max(1, this.height - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y + scale * scale * 80);
      ctx.lineTo(this.width, y + scale * scale * 80);
      ctx.stroke();
    }
    for (let x = -this.width; x < this.width * 2; x += 80) {
      ctx.beginPath();
      ctx.moveTo(this.width / 2, horizon);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
  }
}

class SpaceShooter {
  constructor(canvas, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.sound = sound;
    this.keys = new Set();
    this.pointer = { active: false, x: 0, y: 0, firing: false };
    this.state = "idle";
    this.last = 0;
    this.dpr = 1;
    this.resize();
    this.reset(false);
    this.bindEvents();
    requestAnimationFrame((time) => this.loop(time));
  }

  bindEvents() {
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowup", "arrowdown", " ", "a", "d", "w", "s"].includes(key)) {
        event.preventDefault();
      }
      if (key === "p") this.togglePause();
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.key.toLowerCase());
    });

    this.canvas.addEventListener("pointerdown", (event) => {
      this.pointer.active = true;
      this.pointer.firing = true;
      this.setPointer(event);
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (this.pointer.active) this.setPointer(event);
    });
    this.canvas.addEventListener("pointerup", (event) => {
      this.pointer.active = false;
      this.pointer.firing = false;
      this.canvas.releasePointerCapture(event.pointerId);
    });
    this.canvas.addEventListener("pointercancel", () => {
      this.pointer.active = false;
      this.pointer.firing = false;
    });
  }

  setPointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = clamp(event.clientX - rect.left, 0, this.width);
    this.pointer.y = clamp(event.clientY - rect.top, 0, this.height);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, rect.width || 960);
    this.height = Math.max(220, rect.height || 540);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.player) {
      this.player.x = clamp(this.player.x, 24, this.width - 24);
      this.player.y = this.height - 64;
    }
    this.stars = Array.from({ length: Math.floor((this.width * this.height) / 7800) }, () => ({
      x: random(0, this.width),
      y: random(0, this.height),
      speed: random(40, 190),
      size: random(0.8, 2.6)
    }));
  }

  reset(showOverlay = true) {
    this.score = 0;
    this.wave = 1;
    this.shield = 3;
    this.charge = 1;
    this.threat = 0;
    this.spawnTimer = 0.75;
    this.fireTimer = 0;
    this.comboTimer = 0;
    this.combo = 1;
    this.elapsed = 0;
    this.shots = 0;
    this.hits = 0;
    this.player = {
      x: this.width / 2,
      y: this.height - 64,
      vx: 0,
      size: clamp(this.width * 0.03, 18, 30),
      invulnerable: 0
    };
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.floaters = [];
    this.state = "idle";
    this.updateHud();
    if (showOverlay) {
      this.showOverlay("Ready", "Awaiting Launch", "Press start when your pilot is loaded.", "Start Game");
    }
  }

  async start() {
    await this.sound.unlock();
    if (this.state === "running") return;
    if (this.state === "over" || this.state === "idle") {
      this.reset(false);
    }
    this.state = "running";
    this.hideOverlay();
    this.sound.start();
  }

  togglePause() {
    if (this.state === "running") {
      this.state = "paused";
      this.showOverlay("Paused", "Run Suspended", "Resume when ready.", "Resume");
    } else if (this.state === "paused") {
      this.state = "running";
      this.hideOverlay();
    }
  }

  endGame() {
    if (this.state === "over") return;
    this.state = "over";
    this.sound.gameOver();
    profile.gamesPlayed += 1;
    profile.totalScore += this.score;
    profile.bestScore = Math.max(profile.bestScore, this.score);
    profile.bestWave = Math.max(profile.bestWave, this.wave);
    profile.shots += this.shots;
    profile.hits += this.hits;
    saveProfile();

    leaderboard.push({
      name: profile.name,
      score: this.score,
      wave: this.wave,
      color: profile.color,
      date: new Date().toISOString()
    });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 20);
    saveLeaderboard();
    updateProfileUI();
    updateLeaderboardUI();
    this.showOverlay("Game Over", `${this.score} Points`, `Wave ${this.wave} logged for ${profile.name}.`, "Run Again");
  }

  showOverlay(kicker, title, text, buttonText) {
    dom.overlayKicker.textContent = kicker;
    dom.overlayTitle.textContent = title;
    dom.overlayText.textContent = text;
    dom.overlayStart.textContent = buttonText;
    dom.overlay.classList.remove("is-hidden");
  }

  hideOverlay() {
    dom.overlay.classList.add("is-hidden");
  }

  loop(time) {
    const dt = Math.min(0.04, (time - this.last) / 1000 || 0.016);
    this.last = time;
    this.update(dt);
    this.draw();
    requestAnimationFrame((next) => this.loop(next));
  }

  update(dt) {
    this.updateStars(dt);
    this.updateParticles(dt);
    if (this.state !== "running") return;

    this.elapsed += dt;
    this.threat = clamp(this.elapsed / 120 + this.wave * 0.045, 0, 1);
    this.charge = clamp(this.charge + dt * 0.58, 0, 1);
    this.fireTimer -= dt;
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 1;
    if (this.player.invulnerable > 0) this.player.invulnerable -= dt;

    this.updatePlayer(dt);
    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.spawnEnemies(dt);
    this.checkCollisions();
    this.updateHud();
  }

  updateStars(dt) {
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > this.height + 10) {
        star.y = -10;
        star.x = random(0, this.width);
      }
    }
  }

  updateParticles(dt) {
    this.particles = this.particles.filter((particle) => {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 30 * dt;
      return particle.life > 0;
    });
    this.floaters = this.floaters.filter((floater) => {
      floater.life -= dt;
      floater.y -= 42 * dt;
      return floater.life > 0;
    });
  }

  updatePlayer(dt) {
    let axisX = 0;
    let axisY = 0;
    if (this.keys.has("arrowleft") || this.keys.has("a")) axisX -= 1;
    if (this.keys.has("arrowright") || this.keys.has("d")) axisX += 1;
    if (this.keys.has("arrowup") || this.keys.has("w")) axisY -= 1;
    if (this.keys.has("arrowdown") || this.keys.has("s")) axisY += 1;

    const speed = clamp(this.width * 0.72, 340, 620);
    if (this.pointer.active) {
      const dx = this.pointer.x - this.player.x;
      const dy = this.pointer.y - this.player.y;
      this.player.x += dx * clamp(dt * 10, 0, 1);
      this.player.y += dy * clamp(dt * 10, 0, 1);
    } else {
      this.player.x += axisX * speed * dt;
      this.player.y += axisY * speed * 0.72 * dt;
    }

    this.player.x = clamp(this.player.x, 24, this.width - 24);
    this.player.y = clamp(this.player.y, this.height * 0.52, this.height - 38);

    const wantsFire = this.keys.has(" ") || this.pointer.firing;
    if (wantsFire) this.fire();
  }

  fire() {
    if (this.fireTimer > 0 || this.charge < 0.16) return;
    const spread = this.charge > 0.88 ? 9 : 0;
    this.bullets.push({ x: this.player.x - spread, y: this.player.y - this.player.size, vy: -720, r: 4 });
    if (spread) this.bullets.push({ x: this.player.x + spread, y: this.player.y - this.player.size, vy: -720, r: 4 });
    this.fireTimer = 0.13;
    this.charge = Math.max(0, this.charge - 0.12);
    this.shots += spread ? 2 : 1;
    this.sound.shoot();
  }

  updateBullets(dt) {
    this.bullets = this.bullets.filter((bullet) => {
      bullet.y += bullet.vy * dt;
      return bullet.y > -20;
    });
  }

  spawnEnemies(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const difficulty = 1 + this.elapsed / 40;
    const count = Math.random() < 0.18 + this.wave * 0.03 ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      const typeRoll = Math.random();
      const tank = typeRoll > 0.84;
      const scout = typeRoll < 0.22;
      const size = tank ? 34 : scout ? 20 : 26;
      this.enemies.push({
        x: random(size, this.width - size),
        y: -size - i * 42,
        size,
        hp: tank ? 3 : 1,
        maxHp: tank ? 3 : 1,
        speed: (tank ? 55 : scout ? 155 : 95) + difficulty * 18,
        drift: random(-1.2, 1.2),
        wobble: random(0, Math.PI * 2),
        type: tank ? "tank" : scout ? "scout" : "raider"
      });
    }

    const base = clamp(0.9 - this.elapsed * 0.006 - this.wave * 0.045, 0.26, 0.9);
    this.spawnTimer = random(base * 0.65, base * 1.2);
  }

  updateEnemies(dt) {
    this.enemies = this.enemies.filter((enemy) => {
      enemy.wobble += dt * 3;
      enemy.x += Math.sin(enemy.wobble) * enemy.drift * 60 * dt;
      enemy.y += enemy.speed * dt;
      if (enemy.y > this.height + 46) {
        this.damagePlayer(1, enemy.x, this.height - 24);
        return false;
      }
      return true;
    });
  }

  checkCollisions() {
    for (let b = this.bullets.length - 1; b >= 0; b -= 1) {
      const bullet = this.bullets[b];
      for (let e = this.enemies.length - 1; e >= 0; e -= 1) {
        const enemy = this.enemies[e];
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        if (Math.hypot(dx, dy) < enemy.size + bullet.r) {
          this.bullets.splice(b, 1);
          enemy.hp -= 1;
          this.hits += 1;
          this.burst(bullet.x, bullet.y, profile.color, 8);
          if (enemy.hp <= 0) {
            this.destroyEnemy(enemy, e);
          } else {
            this.sound.hit();
          }
          break;
        }
      }
    }

    for (let e = this.enemies.length - 1; e >= 0; e -= 1) {
      const enemy = this.enemies[e];
      if (Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) < enemy.size + this.player.size * 0.8) {
        this.enemies.splice(e, 1);
        this.burst(enemy.x, enemy.y, "#ff4f79", 22);
        this.damagePlayer(1, enemy.x, enemy.y);
      }
    }
  }

  destroyEnemy(enemy, index) {
    this.enemies.splice(index, 1);
    const base = enemy.type === "tank" ? 280 : enemy.type === "scout" ? 140 : 190;
    const points = Math.round(base * this.combo);
    this.score += points;
    this.combo = clamp(this.combo + 0.12, 1, 3);
    this.comboTimer = 1.8;
    this.burst(enemy.x, enemy.y, enemy.type === "tank" ? "#ffc857" : "#00f5d4", enemy.type === "tank" ? 30 : 18);
    this.floaters.push({ x: enemy.x, y: enemy.y, text: `+${points}`, life: 0.78 });
    this.sound.score();

    const nextWave = Math.floor(this.score / 2400) + 1;
    if (nextWave > this.wave) {
      this.wave = nextWave;
      this.shield = Math.min(5, this.shield + 1);
      this.sound.level();
    }
  }

  damagePlayer(amount, x, y) {
    if (this.player.invulnerable > 0) return;
    this.shield -= amount;
    this.player.invulnerable = 1.2;
    this.combo = 1;
    this.comboTimer = 0;
    this.burst(x, y, "#ff4f79", 24);
    this.sound.hit();
    if (this.shield <= 0) this.endGame();
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random(0, Math.PI * 2);
      const speed = random(40, 260);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: random(1.2, 4),
        color,
        life: random(0.26, 0.76),
        maxLife: 0.76
      });
    }
  }

  updateHud() {
    dom.score.textContent = String(this.score);
    dom.best.textContent = String(Math.max(profile.bestScore, this.score));
    dom.wave.textContent = String(this.wave);
    dom.shield.textContent = String(Math.max(0, this.shield));
    dom.chargeMeter.style.width = `${Math.round(this.charge * 100)}%`;
    dom.threatMeter.style.width = `${Math.round(this.threat * 100)}%`;
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.drawBackground(ctx);
    this.drawBullets(ctx);
    this.drawEnemies(ctx);
    this.drawPlayer(ctx);
    this.drawParticles(ctx);
    this.drawFloaters(ctx);
  }

  drawBackground(ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, "#07070c");
    gradient.addColorStop(0.58, "#11101a");
    gradient.addColorStop(1, "#20100f");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    for (const star of this.stars) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + star.size * 0.12})`;
      ctx.fillRect(star.x, star.y, star.size, star.size * 2.8);
    }

    ctx.strokeStyle = "rgba(0, 245, 212, 0.11)";
    ctx.lineWidth = 1;
    for (let y = this.height * 0.62; y < this.height; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
  }

  drawPlayer(ctx) {
    const { x, y, size, invulnerable } = this.player;
    if (invulnerable > 0 && Math.floor(invulnerable * 16) % 2 === 0) return;

    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = profile.color;
    ctx.shadowBlur = 22;
    ctx.fillStyle = profile.color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.72, size * 0.82);
    ctx.lineTo(0, size * 0.42);
    ctx.lineTo(-size * 0.72, size * 0.82);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#f7f4ff";
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.45);
    ctx.lineTo(size * 0.22, size * 0.24);
    ctx.lineTo(-size * 0.22, size * 0.24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ff4f79";
    ctx.beginPath();
    ctx.moveTo(-size * 0.22, size * 0.82);
    ctx.lineTo(0, size * 1.22 + Math.sin(this.elapsed * 20) * 3);
    ctx.lineTo(size * 0.22, size * 0.82);
    ctx.closePath();
    ctx.fill();

    if (this.shield > 0) {
      ctx.strokeStyle = `rgba(0, 245, 212, ${0.22 + this.shield * 0.08})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.45, -Math.PI * 0.9, Math.PI * 0.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBullets(ctx) {
    ctx.save();
    ctx.shadowColor = "#a8ff3e";
    ctx.shadowBlur = 16;
    for (const bullet of this.bullets) {
      const gradient = ctx.createLinearGradient(bullet.x, bullet.y + 18, bullet.x, bullet.y - 18);
      gradient.addColorStop(0, "rgba(168, 255, 62, 0)");
      gradient.addColorStop(1, "#a8ff3e");
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bullet.x, bullet.y + 14);
      ctx.lineTo(bullet.x, bullet.y - 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawEnemies(ctx) {
    for (const enemy of this.enemies) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.rotate(Math.sin(enemy.wobble) * 0.12);
      ctx.shadowColor = enemy.type === "tank" ? "#ffc857" : "#ff4f79";
      ctx.shadowBlur = 18;
      ctx.fillStyle = enemy.type === "tank" ? "#ffc857" : enemy.type === "scout" ? "#ad7dff" : "#ff4f79";
      ctx.beginPath();
      ctx.moveTo(0, enemy.size);
      ctx.lineTo(enemy.size * 0.86, -enemy.size * 0.24);
      ctx.lineTo(enemy.size * 0.32, -enemy.size);
      ctx.lineTo(0, -enemy.size * 0.62);
      ctx.lineTo(-enemy.size * 0.32, -enemy.size);
      ctx.lineTo(-enemy.size * 0.86, -enemy.size * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
      if (enemy.maxHp > 1) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fillRect(-enemy.size, enemy.size + 8, enemy.size * 2, 4);
        ctx.fillStyle = "#a8ff3e";
        ctx.fillRect(-enemy.size, enemy.size + 8, enemy.size * 2 * (enemy.hp / enemy.maxHp), 4);
      }
      ctx.restore();
    }
  }

  drawParticles(ctx) {
    for (const particle of this.particles) {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "900 16px ui-sans-serif, system-ui";
    for (const floater of this.floaters) {
      ctx.globalAlpha = clamp(floater.life / 0.78, 0, 1);
      ctx.fillStyle = "#a8ff3e";
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.restore();
  }
}

function setTouchControl(control, active) {
  if (control === "left") {
    active ? game.keys.add("arrowleft") : game.keys.delete("arrowleft");
  }
  if (control === "right") {
    active ? game.keys.add("arrowright") : game.keys.delete("arrowright");
  }
  if (control === "fire") {
    active ? game.keys.add(" ") : game.keys.delete(" ");
  }
}

function scrollToGame() {
  const headerHeight = document.querySelector(".site-header")?.offsetHeight || 0;
  const gameTop = document.getElementById("game").getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: Math.max(0, gameTop - headerHeight - 12), behavior: "smooth" });
}

function bindUI() {
  dom.profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    profile.name = dom.playerName.value.trim().slice(0, 18) || DEFAULT_PROFILE.name;
    profile.tag = dom.playerTag.value.trim().slice(0, 24) || DEFAULT_PROFILE.tag;
    profile.color = dom.shipColor.value || DEFAULT_PROFILE.color;
    saveProfile();
    updateProfileUI();
  });

  [dom.playerName, dom.playerTag, dom.shipColor].forEach((input) => {
    input.addEventListener("input", () => {
      const tempName = dom.playerName.value.trim() || DEFAULT_PROFILE.name;
      dom.pilotAvatar.textContent = initials(tempName);
      dom.pilotAvatar.style.background = dom.shipColor.value;
      dom.activePilotName.textContent = tempName;
      dom.activePilotTag.textContent = dom.playerTag.value.trim() || DEFAULT_PROFILE.tag;
      profile.color = dom.shipColor.value;
    });
  });

  dom.start.addEventListener("click", () => game.start());
  dom.overlayStart.addEventListener("click", () => game.start());
  dom.heroStart.addEventListener("click", () => {
    scrollToGame();
    game.start();
  });
  dom.quickStart.addEventListener("click", () => {
    scrollToGame();
    game.start();
  });
  dom.pause.addEventListener("click", () => game.togglePause());
  dom.resetRun.addEventListener("click", () => {
    game.reset();
  });
  dom.sound.addEventListener("click", async () => {
    await sound.unlock();
    sound.setEnabled(!sound.enabled);
  });
  dom.clearScores.addEventListener("click", () => {
    if (!leaderboard.length || !window.confirm("Clear all local scores?")) return;
    leaderboard = [];
    saveLeaderboard();
    updateLeaderboardUI();
  });

  document.querySelectorAll("[data-control]").forEach((button) => {
    const control = button.getAttribute("data-control");
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      setTouchControl(control, true);
    });
    button.addEventListener("pointerup", (event) => {
      button.releasePointerCapture(event.pointerId);
      setTouchControl(control, false);
    });
    button.addEventListener("pointercancel", () => setTouchControl(control, false));
    button.addEventListener("pointerleave", () => setTouchControl(control, false));
  });
}

const sound = new SoundEngine();
const hero = new HeroField(dom.heroCanvas);
const game = new SpaceShooter(dom.gameCanvas, sound);

sound.setEnabled(sound.enabled);
updateProfileUI();
updateLeaderboardUI();
bindUI();
