const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const winScreen = document.getElementById('win-screen');
const gameOverScreen = document.getElementById('game-over');
const rescuedEl = document.getElementById('rescued');
const statusEl = document.getElementById('status');
const cheetahStatusEl = document.getElementById('cheetah-status');
const failReason = document.getElementById('fail-reason');

let gameRunning = false;
let studentsRescued = 0;
const TOTAL_STUDENTS = 12;
let cheetahRescued = false;
let messageTimer = 0;

// Player (Hunter)
const player = {
  x: 240,
  y: 650,
  radius: 16,
  speed: 3.2,
  color: '#4af'
};

// Rooftop safe zone
const roof = {
  x: 40,
  y: 30,
  w: 400,
  h: 90
};

// Cheetah
const cheetah = {
  x: 240,
  y: 280,
  radius: 20,
  stress: 0,
  maxStress: 100,
  rescued: false,
  vx: 0,
  vy: 0
};

// Students
let students = [];

// Input
const keys = {};
let touchX = null;
let touchY = null;
let isTouching = false;

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    tryAction();
  }
});
window.addEventListener('keyup', e => keys[e.code] = false);

// Touch controls
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (!gameRunning) return;
  const t = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  touchX = (t.clientX - rect.left) * (canvas.width / rect.width);
  touchY = (t.clientY - rect.top) * (canvas.height / rect.height);
  isTouching = true;
  tryAction();
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!isTouching) return;
  const t = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  touchX = (t.clientX - rect.left) * (canvas.width / rect.width);
  touchY = (t.clientY - rect.top) * (canvas.height / rect.height);
}, { passive: false });

canvas.addEventListener('touchend', () => {
  isTouching = false;
  touchX = null;
  touchY = null;
});

function createStudents() {
  students = [];
  for (let i = 0; i < TOTAL_STUDENTS; i++) {
    students.push({
      x: 60 + Math.random() * 360,
      y: 150 + Math.random() * 450,
      radius: 11,
      rescued: false,
      scared: true,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      color: `hsl(${Math.random() * 40 + 20}, 70%, 60%)`
    });
  }
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function tryAction() {
  if (!gameRunning) return;

  // Try to evacuate nearby student
  for (let s of students) {
    if (!s.rescued && dist(player, s) < 40) {
      // Guide student toward roof
      s.vx = (roof.x + roof.w / 2 - s.x) * 0.02;
      s.vy = (roof.y + roof.h / 2 - s.y) * 0.02;
      s.scared = false;
      statusEl.textContent = 'Guiding student to roof...';
      messageTimer = 90;
      return;
    }
  }

  // Try to rescue cheetah
  if (!cheetah.rescued && dist(player, cheetah) < 50) {
    if (cheetah.stress < 40) {
      cheetah.rescued = true;
      cheetahRescued = true;
      cheetahStatusEl.textContent = 'Cheetah: RESCUED ✓';
      cheetahStatusEl.style.color = '#8f8';
      statusEl.textContent = 'Cheetah safely rescued!';
      messageTimer = 120;
      checkWin();
    } else {
      statusEl.textContent = 'Cheetah is too stressed! Stay calm...';
      messageTimer = 90;
      cheetah.stress += 15;
    }
  }
}

function checkWin() {
  if (studentsRescued >= TOTAL_STUDENTS && cheetahRescued) {
    gameRunning = false;
    winScreen.style.display = 'flex';
  }
}

function update() {
  if (!gameRunning) return;

  // Player movement
  let dx = 0, dy = 0;
  if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
  if (keys['ArrowRight'] || keys['KeyD']) dx += 1;
  if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
  if (keys['ArrowDown'] || keys['KeyS']) dy += 1;

  if (isTouching && touchX !== null) {
    const tx = touchX - player.x;
    const ty = touchY - player.y;
    const len = Math.hypot(tx, ty) || 1;
    if (len > 10) {
      dx = tx / len;
      dy = ty / len;
    }
  }

  if (dx || dy) {
    const len = Math.hypot(dx, dy) || 1;
    player.x += (dx / len) * player.speed;
    player.y += (dy / len) * player.speed;
  }

  // Boundaries
  player.x = Math.max(20, Math.min(canvas.width - 20, player.x));
  player.y = Math.max(20, Math.min(canvas.height - 20, player.y));

  // Students AI
  students.forEach(s => {
    if (s.rescued) return;

    // Move
    s.x += s.vx;
    s.y += s.vy;

    // Bounce off walls
    if (s.x < 20 || s.x > canvas.width - 20) s.vx *= -1;
    if (s.y < 130 || s.y > canvas.height - 20) s.vy *= -1;
    s.x = Math.max(20, Math.min(canvas.width - 20, s.x));
    s.y = Math.max(130, Math.min(canvas.height - 20, s.y));

    // Friction when being guided
    if (!s.scared) {
      s.vx *= 0.98;
      s.vy *= 0.98;
    }

    // Random jitter when scared
    if (s.scared && Math.random() < 0.02) {
      s.vx = (Math.random() - 0.5) * 2;
      s.vy = (Math.random() - 0.5) * 2;
    }

    // Check if reached roof
    if (s.x > roof.x && s.x < roof.x + roof.w &&
        s.y > roof.y && s.y < roof.y + roof.h) {
      s.rescued = true;
      studentsRescued++;
      rescuedEl.textContent = `Students Safe: ${studentsRescued}/${TOTAL_STUDENTS}`;
      statusEl.textContent = 'Student reached the roof!';
      messageTimer = 60;
      checkWin();
    }
  });

  // Cheetah behavior
  if (!cheetah.rescued) {
    // Move randomly slowly
    if (Math.random() < 0.01) {
      cheetah.vx = (Math.random() - 0.5) * 1.2;
      cheetah.vy = (Math.random() - 0.5) * 1.2;
    }
    cheetah.x += cheetah.vx;
    cheetah.y += cheetah.vy;
    cheetah.vx *= 0.96;
    cheetah.vy *= 0.96;

    // Stay in bounds (not on roof)
    cheetah.x = Math.max(40, Math.min(canvas.width - 40, cheetah.x));
    cheetah.y = Math.max(140, Math.min(canvas.height - 40, cheetah.y));

    // Stress increases if player is too close and moving fast
    const d = dist(player, cheetah);
    if (d < 80) {
      cheetah.stress += 0.3;
    } else if (d > 150) {
      cheetah.stress = Math.max(0, cheetah.stress - 0.15);
    }

    if (cheetah.stress >= cheetah.maxStress) {
      gameRunning = false;
      failReason.textContent = 'Cheetah became too stressed and ran away!';
      gameOverScreen.style.display = 'flex';
    }
  }

  if (messageTimer > 0) messageTimer--;
  else if (gameRunning) {
    if (studentsRescued < TOTAL_STUDENTS) {
      statusEl.textContent = 'Guide students to the green roof';
    } else if (!cheetahRescued) {
      statusEl.textContent = 'Now calmly rescue the cheetah';
    }
  }
}

function draw() {
  // Background (college ground)
  ctx.fillStyle = '#2d4a2d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Grid / paths
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < canvas.width; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, canvas.height);
    ctx.stroke();
  }
  for (let i = 0; i < canvas.height; i += 40) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(canvas.width, i);
    ctx.stroke();
  }

  // Rooftop safe zone
  ctx.fillStyle = 'rgba(50, 200, 80, 0.35)';
  ctx.fillRect(roof.x, roof.y, roof.w, roof.h);
  ctx.strokeStyle = '#4c4';
  ctx.lineWidth = 3;
  ctx.strokeRect(roof.x, roof.y, roof.w, roof.h);
  ctx.fillStyle = '#8f8';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROOFTOP SAFE ZONE', roof.x + roof.w / 2, roof.y + 30);

  // Students
  students.forEach(s => {
    if (s.rescued) return;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fillStyle = s.color;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s.x - 3, s.y - 2, 2, 0, Math.PI * 2);
    ctx.arc(s.x + 3, s.y - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cheetah
  if (!cheetah.rescued) {
    ctx.save();
    ctx.translate(cheetah.x, cheetah.y);

    // Body
    ctx.fillStyle = '#e8a010';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spots
    ctx.fillStyle = '#333';
    [[-8, -3], [5, -4], [-3, 4], [10, 2], [-12, 2]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Head
    ctx.fillStyle = '#e8a010';
    ctx.beginPath();
    ctx.arc(18, -2, 9, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.beginPath();
    ctx.arc(22, -9, 4, 0, Math.PI * 2);
    ctx.arc(14, -9, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Stress bar
    const barW = 40;
    ctx.fillStyle = '#333';
    ctx.fillRect(cheetah.x - barW / 2, cheetah.y - 32, barW, 6);
    ctx.fillStyle = cheetah.stress > 60 ? '#f44' : '#fa0';
    ctx.fillRect(cheetah.x - barW / 2, cheetah.y - 32, barW * (cheetah.stress / cheetah.maxStress), 6);
  }

  // Player (Hunter)
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(player.x - 5, player.y - 3, 3, 0, Math.PI * 2);
  ctx.arc(player.x + 5, player.y - 3, 3, 0, Math.PI * 2);
  ctx.fill();

  // Direction indicator
  ctx.strokeStyle = 'rgba(100,200,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x, player.y - 22);
  ctx.stroke();
}

function startGame() {
  overlay.style.display = 'none';
  winScreen.style.display = 'none';
  gameOverScreen.style.display = 'none';
  studentsRescued = 0;
  cheetahRescued = false;
  cheetah.rescued = false;
  cheetah.stress = 0;
  cheetah.x = 200 + Math.random() * 80;
  cheetah.y = 250 + Math.random() * 100;
  player.x = 240;
  player.y = 650;
  createStudents();
  rescuedEl.textContent = `Students Safe: 0/${TOTAL_STUDENTS}`;
  cheetahStatusEl.textContent = 'Cheetah: Not Rescued';
  cheetahStatusEl.style.color = '#f96';
  statusEl.textContent = 'Find and guide the students!';
  gameRunning = true;
}

document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);
document.getElementById('retry-btn').addEventListener('click', startGame);

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loop();
