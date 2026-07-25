/**
 * Animated LAN Network Radar Visualization Engine
 */
class LanRadar {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.devices = [];
    this.angle = 0;
    this.hoveredDevice = null;

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('click', (e) => this.handleClick(e));

    this.animate();
  }

  resizeCanvas() {
    const parent = this.canvas.parentElement;
    this.canvas.width = parent.clientWidth;
    this.canvas.height = parent.clientHeight;
    this.centerX = this.canvas.width / 2;
    this.centerY = this.canvas.height / 2;
    this.maxRadius = Math.min(this.centerX, this.centerY) * 0.85;
  }

  setDevices(devices) {
    this.devices = devices || [];
  }

  handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    this.hoveredDevice = null;
    this.devices.forEach(dev => {
      const pos = this.getDeviceCoords(dev);
      const dist = Math.hypot(mouseX - pos.x, mouseY - pos.y);
      if (dist < 15) {
        this.hoveredDevice = dev;
      }
    });

    this.canvas.style.cursor = this.hoveredDevice ? 'pointer' : 'default';
  }

  handleClick(e) {
    if (this.hoveredDevice && window.app) {
      window.app.openDeviceModal(this.hoveredDevice);
    }
  }

  getDeviceCoords(dev) {
    // Generate fixed deterministic position based on IP string hash
    let hash = 0;
    for (let i = 0; i < dev.ip.length; i++) {
      hash = (hash << 5) - hash + dev.ip.charCodeAt(i);
      hash |= 0;
    }
    const devAngle = Math.abs(hash % 360) * (Math.PI / 180);
    // Radius proportional to risk or index
    const riskFactor = (dev.risk_score || 20) / 100;
    const r = this.maxRadius * (0.25 + riskFactor * 0.65);

    return {
      x: this.centerX + r * Math.cos(devAngle),
      y: this.centerY + r * Math.sin(devAngle)
    };
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 1. Draw concentric radar grid rings
    this.ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
    this.ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const r = (this.maxRadius / 4) * i;
      this.ctx.beginPath();
      this.ctx.arc(this.centerX, this.centerY, r, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    // Crosshairs
    this.ctx.strokeStyle = 'rgba(6, 182, 212, 0.15)';
    this.ctx.beginPath();
    this.ctx.moveTo(this.centerX - this.maxRadius, this.centerY);
    this.ctx.lineTo(this.centerX + this.maxRadius, this.centerY);
    this.ctx.moveTo(this.centerX, this.centerY - this.maxRadius);
    this.ctx.lineTo(this.centerX, this.centerY + this.maxRadius);
    this.ctx.stroke();

    // 2. Draw Gateway (Center)
    this.ctx.fillStyle = '#06b6d4';
    this.ctx.shadowColor = '#06b6d4';
    this.ctx.shadowBlur = 15;
    this.ctx.beginPath();
    this.ctx.arc(this.centerX, this.centerY, 8, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.shadowBlur = 0;

    this.ctx.fillStyle = '#9ca3af';
    this.ctx.font = '10px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('ROUTER (192.168.1.1)', this.centerX, this.centerY + 22);

    // 3. Draw Radar Sweep Line
    this.angle += 0.02;
    const sweepX = this.centerX + this.maxRadius * Math.cos(this.angle);
    const sweepY = this.centerY + this.maxRadius * Math.sin(this.angle);

    // Sweep gradient cone
    const grad = this.ctx.createConicGradient(this.angle - Math.PI / 2, this.centerX, this.centerY);
    grad.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
    grad.addColorStop(0.15, 'rgba(6, 182, 212, 0.05)');
    grad.addColorStop(1, 'rgba(6, 182, 212, 0)');

    this.ctx.fillStyle = grad;
    this.ctx.beginPath();
    this.ctx.moveTo(this.centerX, this.centerY);
    this.ctx.arc(this.centerX, this.centerY, this.maxRadius, this.angle - 0.4, this.angle);
    this.ctx.closePath();
    this.ctx.fill();

    // Main line
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(this.centerX, this.centerY);
    this.ctx.lineTo(sweepX, sweepY);
    this.ctx.stroke();

    // 4. Draw Device Blips
    this.devices.forEach(dev => {
      const pos = this.getDeviceCoords(dev);
      const isBanned = dev.status === 'banned';
      const isThrottled = dev.status === 'throttled';

      let color = '#10b981'; // Allowed - Green
      if (isBanned) color = '#ef4444'; // Banned - Red
      else if (isThrottled) color = '#f59e0b'; // Throttled - Amber

      // Blip pulse ring
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      const pulseR = 8 + (Math.sin(Date.now() / 200) * 3);
      this.ctx.arc(pos.x, pos.y, pulseR, 0, Math.PI * 2);
      this.ctx.stroke();

      // Blip core
      this.ctx.fillStyle = color;
      this.ctx.shadowColor = color;
      this.ctx.shadowBlur = 10;
      this.ctx.beginPath();
      this.ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;

      // Label
      this.ctx.fillStyle = '#f3f4f6';
      this.ctx.font = '10px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${dev.hostname}`, pos.x, pos.y - 12);
      this.ctx.fillStyle = '#9ca3af';
      this.ctx.fillText(`${dev.ip}`, pos.x, pos.y + 16);
    });

    // Tooltip overlay
    if (this.hoveredDevice) {
      const pos = this.getDeviceCoords(this.hoveredDevice);
      const text = `${this.hoveredDevice.hostname} [${this.hoveredDevice.ip}] - Risk: ${this.hoveredDevice.risk_score}%`;
      this.ctx.fillStyle = 'rgba(17, 24, 39, 0.9)';
      this.ctx.strokeStyle = '#06b6d4';
      this.ctx.lineWidth = 1;

      const padding = 8;
      this.ctx.font = '12px sans-serif';
      const textWidth = this.ctx.measureText(text).width;

      this.ctx.fillRect(pos.x - textWidth / 2 - padding, pos.y - 45, textWidth + padding * 2, 26);
      this.ctx.strokeRect(pos.x - textWidth / 2 - padding, pos.y - 45, textWidth + padding * 2, 26);

      this.ctx.fillStyle = '#38bdf8';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(text, pos.x, pos.y - 28);
    }

    requestAnimationFrame(() => this.animate());
  }
}
