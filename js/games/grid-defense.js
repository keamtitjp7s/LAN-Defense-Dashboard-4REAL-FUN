/**
 * Mini-Game 1: Cyber Sentinel - Grid Defense (Arcade Defender)
 */
class GridDefenseGame {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');

    this.isPlaying = false;
    this.score = 0;
    this.health = 100;
    this.wave = 1;

    this.lasers = [];
    this.threats = [];
    this.explosions = [];
    this.empCount = 2;
    this.shieldActive = false;

    this.turretX = 0;
    this.mouseX = 0;
    this.mouseY = 0;

    this.initEvents();
  }

  initEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
      this.turretX = this.mouseX;
    });

    this.canvas.addEventListener('click', () => {
      if (this.isPlaying) this.fireLaser();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.isPlaying) return;
      if (e.code === 'Space') {
        this.fireLaser();
      } else if (e.code === 'KeyE') {
        this.triggerEmp();
      }
    });
  }

  start() {
    this.resize();
    this.isPlaying = true;
    this.score = 0;
    this.health = 100;
    this.wave = 1;
    this.empCount = 2;
    this.lasers = [];
    this.threats = [];
    this.explosions = [];

    this.spawnInterval = setInterval(() => this.spawnThreat(), 1200);
    this.gameLoop();
  }

  stop() {
    this.isPlaying = false;
    clearInterval(this.spawnInterval);
  }

  resize() {
    const parent = this.canvas.parentElement;
    this.canvas.width = parent.clientWidth;
    this.canvas.height = parent.clientHeight || 450;
    this.turretX = this.canvas.width / 2;
  }

  fireLaser() {
    this.lasers.push({
      x: this.turretX,
      y: this.canvas.height - 40,
      targetX: this.mouseX,
      targetY: this.mouseY,
      speed: 14
    });
    this.playSound(880, 0.05); // Synth laser beep
  }

  triggerEmp() {
    if (this.empCount <= 0) return;
    this.empCount--;
    this.playSound(200, 0.3, 'sawtooth');

    // Destroy all current threats
    this.threats.forEach(t => {
      this.addExplosion(t.x, t.y);
      this.score += 20;
    });
    this.threats = [];
    if (window.app) window.app.showNotification("⚡ EMP Shockwave triggered! Cleared all intruder threats.");
  }

  spawnThreat() {
    if (!this.isPlaying) return;
    const types = [
      { name: 'SYN Flood', color: '#ef4444', speed: 2, hp: 1, points: 10, ip: '192.168.1.189' },
      { name: 'Port Probe', color: '#f59e0b', speed: 3, hp: 1, points: 15, ip: '192.168.1.142' },
      { name: 'Ransomware', color: '#a855f7', speed: 1.5, hp: 3, points: 30, ip: '192.168.1.205' },
      { name: 'Botnet Probe', color: '#06b6d4', speed: 2.5, hp: 2, points: 20, ip: '192.168.1.119' }
    ];

    const type = types[Math.floor(Math.random() * types.length)];
    this.threats.push({
      ...type,
      x: Math.random() * (this.canvas.width - 60) + 30,
      y: -20
    });
  }

  addExplosion(x, y) {
    this.explosions.push({ x, y, radius: 5, maxRadius: 25, opacity: 1 });
  }

  playSound(freq, duration, type = 'sine') {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Audio fallback
    }
  }

  gameLoop() {
    if (!this.isPlaying) return;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Background Grid
    this.ctx.strokeStyle = 'rgba(6, 182, 212, 0.08)';
    this.ctx.lineWidth = 1;
    for (let x = 0; x < this.canvas.width; x += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.canvas.height; y += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }

    // 1. Draw Defense Gateway Base
    this.ctx.fillStyle = '#1e293b';
    this.ctx.fillRect(0, this.canvas.height - 25, this.canvas.width, 25);
    this.ctx.fillStyle = '#06b6d4';
    this.ctx.fillRect(0, this.canvas.height - 25, (this.health / 100) * this.canvas.width, 4);

    // 2. Draw Defender Cannon
    const turretY = this.canvas.height - 25;
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.beginPath();
    this.ctx.arc(this.turretX, turretY, 18, Math.PI, 0);
    this.ctx.fill();

    // Cannon Barrel
    const angle = Math.atan2(this.mouseY - turretY, this.mouseX - this.turretX);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 6;
    this.ctx.beginPath();
    this.ctx.moveTo(this.turretX, turretY);
    this.ctx.lineTo(this.turretX + Math.cos(angle) * 30, turretY + Math.sin(angle) * 30);
    this.ctx.stroke();

    // 3. Update & Draw Lasers
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      const lAngle = Math.atan2(l.targetY - l.y, l.targetX - l.x);
      l.x += Math.cos(lAngle) * l.speed;
      l.y += Math.sin(lAngle) * l.speed;

      this.ctx.strokeStyle = '#00e676';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(l.x, l.y);
      this.ctx.lineTo(l.x - Math.cos(lAngle) * 12, l.y - Math.sin(lAngle) * 12);
      this.ctx.stroke();

      // Offscreen check
      if (l.y < 0 || l.x < 0 || l.x > this.canvas.width) {
        this.lasers.splice(i, 1);
      }
    }

    // 4. Update & Draw Threat Nodes
    for (let i = this.threats.length - 1; i >= 0; i--) {
      const t = this.threats[i];
      t.y += t.speed;

      // Draw Threat shape
      this.ctx.fillStyle = t.color;
      this.ctx.shadowColor = t.color;
      this.ctx.shadowBlur = 10;
      this.ctx.beginPath();
      this.ctx.arc(t.x, t.y, 14, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      // Label
      this.ctx.fillStyle = '#fff';
      this.ctx.font = '10px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(t.name, t.x, t.y - 18);

      // Hit Gateway
      if (t.y >= this.canvas.height - 25) {
        this.health -= 15;
        this.addExplosion(t.x, t.y);
        this.threats.splice(i, 1);
        this.playSound(120, 0.2, 'sawtooth');

        if (this.health <= 0) {
          this.gameOver();
          return;
        }
        continue;
      }

      // Hit by Laser
      for (let j = this.lasers.length - 1; j >= 0; j--) {
        const l = this.lasers[j];
        const dist = Math.hypot(l.x - t.x, l.y - t.y);
        if (dist < 18) {
          t.hp--;
          this.lasers.splice(j, 1);
          if (t.hp <= 0) {
            this.addExplosion(t.x, t.y);
            this.score += t.points;
            this.playSound(440, 0.1);

            // REAL EFFECT: Trigger auto-ban recommendation on 100+ score
            if (this.score % 100 === 0 && window.app) {
              window.app.triggerGameBan(t.ip, t.name);
            }

            this.threats.splice(i, 1);
            break;
          }
        }
      }
    }

    // 5. Update & Draw Explosions
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.radius += 1.5;
      ex.opacity -= 0.05;

      this.ctx.strokeStyle = `rgba(239, 68, 68, ${ex.opacity})`;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(ex.x, ex.y, ex.radius, 0, Math.PI * 2);
      this.ctx.stroke();

      if (ex.opacity <= 0) {
        this.explosions.splice(i, 1);
      }
    }

    // 6. Draw HUD
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = '14px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`SCORE: ${this.score}`, 15, 25);
    this.ctx.fillText(`HEALTH: ${this.health}%`, 15, 45);
    this.ctx.fillText(`EMP SHOCKWAVES [E]: ${this.empCount}`, 15, 65);

    requestAnimationFrame(() => this.gameLoop());
  }

  gameOver() {
    this.stop();
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.fillStyle = '#ef4444';
    this.ctx.font = 'bold 28px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('GATEWAY OVERRUN!', this.canvas.width / 2, this.canvas.height / 2 - 20);

    this.ctx.fillStyle = '#fff';
    this.ctx.font = '16px monospace';
    this.ctx.fillText(`FINAL DEFENSE SCORE: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 15);
    this.ctx.fillText(`Click "Start Arcade Defense" to Play Again`, this.canvas.width / 2, this.canvas.height / 2 + 45);

    if (window.app) {
      window.app.showNotification(`🎮 Defense Round Finished! Score: ${this.score}. Banned intruder IPs automatically logged.`, "warning");
    }
  }
}
