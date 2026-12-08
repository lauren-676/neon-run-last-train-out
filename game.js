const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.querySelector('#score');
const livesEl = document.querySelector('#lives');
const timeEl = document.querySelector('#time');
const message = document.querySelector('#message');
const messageTitle = document.querySelector('#message-title');
const messageCopy = document.querySelector('#message-copy');
const startButton = document.querySelector('#start-button');
const soundToggle = document.querySelector('#sound-toggle');

const W = canvas.width, H = canvas.height;
let score = 0, lives = 3, timeLeft = 45, running = false, lastTime = 0, spawnTimer = 0, clockTimer;
let basket, objects = [], keys = new Set(), soundOn = true, audio;

function makeAudio() { if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); }
function beep(freq, duration = .08, type = 'sine') {
  if (!soundOn || !audio) return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type; osc.frequency.value = freq; gain.gain.setValueAtTime(.055, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
  osc.connect(gain).connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration);
}
function reset() { score = 0; lives = 3; timeLeft = 45; objects = []; basket = { x: W / 2 - 48, y: H - 45, w: 96, h: 22, speed: 390 }; updateHud(); }
function updateHud() { scoreEl.textContent = score; livesEl.textContent = lives; timeEl.textContent = timeLeft; }
function startGame() { makeAudio(); reset(); running = true; message.classList.add('hidden'); lastTime = performance.now(); clearInterval(clockTimer); clockTimer = setInterval(() => { if (!running) return; timeLeft--; updateHud(); if (timeLeft <= 0) endGame(false); }, 1000); requestAnimationFrame(loop); }
function endGame(won) { running = false; clearInterval(clockTimer); message.classList.remove('hidden'); messageTitle.textContent = won ? 'You caught them all!' : (lives <= 0 ? 'Out of lives!' : 'Time is up!'); messageCopy.textContent = won ? `Fantastic work—you scored ${score} points.` : `You caught ${score} star${score === 1 ? '' : 's'}. Try again and beat your score!`; startButton.textContent = 'Play again'; beep(won ? 880 : 180, .2, won ? 'triangle' : 'sawtooth'); }
function spawn() { const bomb = Math.random() < .22; objects.push({ x: 22 + Math.random() * (W - 44), y: -24, r: bomb ? 15 : 14, speed: 125 + Math.random() * 75 + score * 4, bomb, spin: Math.random() * 6.28 }); }
function update(dt) {
  if (keys.has('arrowleft') || keys.has('a')) basket.x -= basket.speed * dt;
  if (keys.has('arrowright') || keys.has('d')) basket.x += basket.speed * dt;
  basket.x = Math.max(8, Math.min(W - basket.w - 8, basket.x));
  spawnTimer -= dt; if (spawnTimer <= 0) { spawn(); spawnTimer = Math.max(.32, .75 - score * .012); }
  objects.forEach(o => { o.y += o.speed * dt; o.spin += dt * 4; });
  objects = objects.filter(o => { const caught = o.y + o.r >= basket.y && o.y - o.r <= basket.y + basket.h && o.x >= basket.x && o.x <= basket.x + basket.w; if (caught) { if (o.bomb) { lives--; beep(110, .16, 'sawtooth'); } else { score++; beep(520 + score * 12, .09, 'triangle'); } updateHud(); if (lives <= 0) endGame(false); if (score >= 15) endGame(true); return false; } return o.y < H + 30; });
}
function drawStar(x, y, r, spin) { ctx.save(); ctx.translate(x, y); ctx.rotate(spin); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#ffd45c'; ctx.shadowColor = '#ffb52e'; ctx.shadowBlur = 14; ctx.fill(); ctx.restore(); }
function drawBomb(x, y, r, spin) { ctx.save(); ctx.translate(x, y); ctx.rotate(spin * .2); ctx.fillStyle = '#ff5470'; ctx.shadowColor = '#ff385f'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(0, 2, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#252040'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, -11); ctx.quadraticCurveTo(1, -21, 8, -18); ctx.stroke(); ctx.fillStyle = '#ffe16a'; ctx.beginPath(); ctx.arc(9, -18, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function draw() { const grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#172050'); grad.addColorStop(1, '#101532'); ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 45; i++) { const x = (i * 97) % W, y = (i * 53) % (H - 70); ctx.globalAlpha = (i % 3) / 4 + .15; ctx.fillRect(x, y, 2, 2); } ctx.globalAlpha = 1; objects.forEach(o => o.bomb ? drawBomb(o.x, o.y, o.r, o.spin) : drawStar(o.x, o.y, o.r, o.spin)); ctx.fillStyle = '#74e0d0'; ctx.shadowColor = '#39c6b5'; ctx.shadowBlur = 18; ctx.beginPath(); ctx.roundRect(basket.x, basket.y, basket.w, basket.h, 10); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#b8fff2'; ctx.fillRect(basket.x + 13, basket.y + 5, basket.w - 26, 4); }
function loop(now) { if (!running) { draw(); return; } const dt = Math.min(.035, (now - lastTime) / 1000); lastTime = now; update(dt); draw(); if (running) requestAnimationFrame(loop); }
startButton.addEventListener('click', startGame);
soundToggle.addEventListener('click', () => { soundOn = !soundOn; soundToggle.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off'; soundToggle.setAttribute('aria-pressed', String(!soundOn)); if (soundOn) { makeAudio(); beep(660); } });
window.addEventListener('keydown', e => { const key = e.key.toLowerCase(); if (['arrowleft', 'arrowright', 'a', 'd', ' '].includes(key)) e.preventDefault(); keys.add(key); if (key === ' ' && !running) startGame(); });
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
reset(); draw();
