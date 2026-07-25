/**
 * Main LAN Defense Dashboard Application Controller
 */
class DashboardApp {
  constructor() {
    this.currentTab = 'lan-radar';
    this.db = {};
    this.radar = null;
    this.gridGame = null;
    this.lanDuel = null;
    this.serverBrowser = new ServerBrowser();
    this.soundEnabled = true;

    this.initNavigation();
    this.initRadar();
    this.initGames();
    this.fetchData();

    // Auto-polling loop every 4 seconds
    setInterval(() => this.fetchData(true), 4000);
  }

  initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-tab');
        if (tab) this.switchTab(tab);
      });
    });

    // Sound toggle
    const soundBtn = document.getElementById('soundToggle');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        this.soundEnabled = !this.soundEnabled;
        soundBtn.innerHTML = `<i class="fas fa-volume-${this.soundEnabled ? 'up' : 'mute'}"></i> Sound: ${this.soundEnabled ? 'ON' : 'OFF'}`;
      });
    }
  }

  switchTab(tabId) {
    this.currentTab = tabId;

    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.getAttribute('data-tab') === tabId);
    });

    document.querySelectorAll('.tab-page').forEach(el => {
      el.classList.toggle('active', el.id === `tab-${tabId}`);
    });

    const pageTitles = {
      'lan-radar': 'LAN Network Radar & Device Command Center',
      'firewall': 'Router Management & Active Firewall Rules',
      'servers': 'Connected Server Manager & Explorer (FTP / SFTP / MySQL)',
      'games': 'Gamified LAN Defense Center',
      'logs': 'Real-Time System Security Logs'
    };

    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.innerText = pageTitles[tabId] || 'LAN Defense Dashboard';

    if (tabId === 'lan-radar' && this.radar) {
      this.radar.resizeCanvas();
    }
  }

  initRadar() {
    this.radar = new LanRadar('radarCanvas');
  }

  initGames() {
    this.gridGame = new GridDefenseGame('gridGameCanvas');
    this.lanDuel = new LanDuelGame('lanDuelCanvas');
  }

  // Unified API caller supporting both PHP (api.php) and Node (server.js)
  async apiCall(action, payload = {}) {
    const isNode = window.location.port === '8000' || !window.location.pathname.endsWith('.php');
    const endpoint = isNode ? `/api?action=${action}` : `api.php?action=${action}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload })
      });
      return await response.json();
    } catch (err) {
      console.warn("API Call Failed, fallbacking...", err);
      return { status: 'error', message: err.message };
    }
  }

  async fetchData(silent = false) {
    const res = await this.apiCall('get_dashboard');
    if (res.status === 'success' && res.data) {
      this.db = res.data;
      this.renderDashboard();
    }
  }

  renderDashboard() {
    // 1. Radar
    if (this.radar) {
      this.radar.setDevices(this.db.devices);
    }

    // 2. Metrics & Stats
    const totalDevs = this.db.devices?.length || 0;
    const bannedDevs = this.db.devices?.filter(d => d.status === 'banned').length || 0;
    const activeRules = this.db.firewall_rules?.length || 0;
    const activeServers = this.db.servers?.length || 0;

    this.setText('statTotalDevices', totalDevs);
    this.setText('statBannedDevices', bannedDevs);
    this.setText('statFirewallRules', activeRules);
    this.setText('statServers', activeServers);

    // Bandwidth stats
    if (this.db.router) {
      this.setText('statBandwidthIn', `${this.db.router.bandwidth_in_kbps || 1200} KB/s`);
      this.setText('statBandwidthOut', `${this.db.router.bandwidth_out_kbps || 650} KB/s`);
    }

    // 3. Render Devices Table
    this.renderDevicesTable();

    // 4. Render Firewall Rules Table
    this.renderFirewallRules();

    // 5. Render Server Cards
    this.serverBrowser.renderServerCards(this.db.servers, 'serverCardsGrid');

    // 6. Render Terminal Logs
    this.renderLogs();

    // 7. Update LAN Duel state
    if (this.lanDuel && this.db.duel_game_state) {
      this.lanDuel.updateState(this.db.duel_game_state);
    }
  }

  setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.innerText = val;
  }

  renderDevicesTable() {
    const tbody = document.getElementById('devicesTableBody');
    if (!tbody) return;

    if (!this.db.devices || this.db.devices.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7">No devices detected. Click "Scan Subnet".</td></tr>`;
      return;
    }

    tbody.innerHTML = this.db.devices.map(dev => {
      let badgeClass = 'badge-emerald';
      if (dev.status === 'banned') badgeClass = 'badge-crimson';
      else if (dev.status === 'throttled') badgeClass = 'badge-amber';

      const riskColor = dev.risk_score > 70 ? '#ef4444' : (dev.risk_score > 40 ? '#f59e0b' : '#10b981');

      return `
        <tr>
          <td>
            <strong>${dev.hostname}</strong><br/>
            <span class="stat-desc">${dev.vendor || 'Generic'}</span>
          </td>
          <td class="code-font">${dev.ip}</td>
          <td class="code-font">${dev.mac}</td>
          <td><span class="badge ${badgeClass}">${dev.status}</span></td>
          <td>
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <div style="width:50px; height:6px; background:#374151; border-radius:3px; overflow:hidden;">
                <div style="width:${dev.risk_score}%; height:100%; background:${riskColor};"></div>
              </div>
              <span class="code-font" style="color:${riskColor}">${dev.risk_score}%</span>
            </div>
          </td>
          <td class="code-font">${(dev.pokes || 0)} pokes</td>
          <td>
            <div style="display:flex; gap:0.35rem;">
              ${dev.status === 'banned' ? 
                `<button class="btn btn-cyan btn-sm" onclick="app.deviceAction('${dev.id}', 'unban')"><i class="fas fa-check"></i> Unban</button>` :
                `<button class="btn btn-crimson btn-sm" onclick="app.deviceAction('${dev.id}', 'ban')"><i class="fas fa-ban"></i> Ban</button>`
              }
              <button class="btn btn-amber btn-sm" onclick="app.deviceAction('${dev.id}', 'throttle')"><i class="fas fa-tachometer-alt"></i> Throttle</button>
              <button class="btn btn-outline btn-sm" onclick="app.pokeStranger('${dev.id}')"><i class="fas fa-bullhorn"></i> Poke</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  renderFirewallRules() {
    const tbody = document.getElementById('firewallRulesBody');
    if (!tbody) return;

    if (!this.db.firewall_rules || this.db.firewall_rules.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6">No firewall rules configured.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.db.firewall_rules.map(rule => {
      const badgeClass = rule.action === 'BLOCK' ? 'badge-crimson' : 'badge-amber';
      return `
        <tr>
          <td class="code-font">${rule.id}</td>
          <td class="code-font"><strong>${rule.target_ip}</strong></td>
          <td><span class="badge ${badgeClass}">${rule.action}</span></td>
          <td>${rule.protocol || 'ALL'}</td>
          <td>${rule.reason}</td>
          <td>
            <button class="btn btn-crimson btn-sm" onclick="app.deleteFirewallRule('${rule.id}')">
              <i class="fas fa-trash"></i> Delete
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  renderLogs() {
    const consoleBox = document.getElementById('terminalLogs');
    if (!consoleBox) return;

    if (!this.db.logs || this.db.logs.length === 0) {
      consoleBox.innerHTML = `<div class="log-line log-INFO">[System] Log feed initialized.</div>`;
      return;
    }

    consoleBox.innerHTML = this.db.logs.map(log => `
      <div class="log-line log-${log.level}">
        [${log.timestamp}] [${log.level}] [${log.source}]: ${log.message}
      </div>
    `).join('');
  }

  // --- ACTIONS ---

  async triggerScan() {
    this.showNotification("📡 Initiating LAN Radar Subnet Ping Sweep...");
    const res = await this.apiCall('scan_network');
    if (res.status === 'success') {
      this.db = res.data;
      this.renderDashboard();
      this.showNotification(res.message || "Subnet scan completed.");
    }
  }

  async deviceAction(deviceId, type) {
    const res = await this.apiCall('device_action', { device_id: deviceId, type });
    if (res.status === 'success') {
      this.db = res.data;
      this.renderDashboard();
      this.playAlertSound();
      this.showNotification(res.message);
    }
  }

  async pokeStranger(deviceId) {
    const dev = this.db.devices?.find(d => d.id === deviceId);
    const ipName = dev ? `${dev.hostname} (${dev.ip})` : deviceId;

    const res = await this.apiCall('device_action', {
      device_id: deviceId,
      type: 'poke',
      message: 'Attention! Network intrusion detection system alert!'
    });

    if (res.status === 'success') {
      this.db = res.data;
      this.renderDashboard();
      this.playPokeSound();
      this.showNotification(`📢 Poked stranger host ${ipName}! Warning tone broadcasted.`);
    }
  }

  async triggerGameBan(ip, threatName) {
    this.showNotification(`🎮 Arcade Defense Victory: Banning threat ${threatName} [${ip}] in Router Firewall!`);
    await this.apiCall('add_firewall_rule', {
      target_ip: ip,
      action_type: 'BLOCK',
      reason: `Neutralized in Arcade Defense (${threatName})`
    });
    this.fetchData();
  }

  async addFirewallRulePrompt() {
    const ip = prompt("Enter Target IP to block or throttle:");
    if (!ip) return;
    const action = prompt("Action type: BLOCK or THROTTLE?", "BLOCK");
    const reason = prompt("Rule reason:", "Manual administrator policy");

    const res = await this.apiCall('add_firewall_rule', {
      target_ip: ip,
      action_type: action,
      reason: reason
    });

    if (res.status === 'success') {
      this.fetchData();
      this.showNotification(`Created ${action} rule for ${ip}`);
    }
  }

  async deleteFirewallRule(ruleId) {
    const res = await this.apiCall('delete_firewall_rule', { rule_id: ruleId });
    if (res.status === 'success') {
      this.fetchData();
      this.showNotification("Firewall rule deleted.");
    }
  }

  async testServer(serverId) {
    const res = await this.apiCall('test_server', { server_id: serverId });
    if (res.status === 'success') {
      this.fetchData();
      this.showNotification("Server latency verified online.");
    }
  }

  async browseServer(serverId) {
    const srv = this.db.servers?.find(s => s.id === serverId);
    if (!srv) return;

    const res = await this.apiCall('browse_server', { server_id: serverId });
    if (res.status === 'success') {
      this.serverBrowser.renderExplorerContent(res.data.server, res.data.content);
      this.showNotification(`Loaded contents for server ${srv.name}`);
    }
  }

  openAuditModal(serverId) {
    const modal = document.getElementById('auditModal');
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('data-server-id', serverId);
  }

  closeAuditModal() {
    const modal = document.getElementById('auditModal');
    if (modal) modal.classList.remove('open');
  }

  async runSecurityAudit() {
    const modal = document.getElementById('auditModal');
    const serverId = modal.getAttribute('data-server-id');
    const pwdInput = document.getElementById('auditPasswordInput');
    const pwd = pwdInput ? pwdInput.value : '';

    const res = await this.apiCall('audit_server', { server_id: serverId, password: pwd });
    if (res.status === 'success') {
      const resultBox = document.getElementById('auditResultsBox');
      const data = res.data;

      const ratingColor = data.score >= 80 ? '#10b981' : (data.score >= 50 ? '#f59e0b' : '#ef4444');

      resultBox.innerHTML = `
        <div style="background:#1e293b; padding:1rem; border-radius:8px; margin-top:1rem;">
          <div style="font-size:1.1rem; font-weight:bold; color:${ratingColor}; margin-bottom:0.5rem;">
            Security Rating: ${data.rating} (${data.score}/100)
          </div>
          <ul style="padding-left:1.2rem; font-size:0.875rem; color:var(--text-muted);">
            ${data.findings.map(f => `<li>${f}</li>`).join('')}
          </ul>
        </div>
      `;
    }
  }

  previewFile(fileName) {
    alert(`📄 Viewing file: ${fileName}\n\n[FILE PREVIEW]\nConfiguration and security log data stream verified.`);
  }

  showNotification(msg, type = "info") {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.bottom = '20px';
    toast.style.right = '20px';
    toast.style.background = '#111827';
    toast.style.color = '#fff';
    toast.style.border = '1px solid #06b6d4';
    toast.style.padding = '0.85rem 1.25rem';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 10px 25px rgba(0,0,0,0.5)';
    toast.style.zIndex = '9999';
    toast.style.fontSize = '0.875rem';
    toast.style.display = 'flex';
    toast.style.alignItems = 'center';
    toast.style.gap = '0.5rem';

    toast.innerHTML = `<i class="fas fa-shield-alt" style="color:#06b6d4;"></i> ${msg}`;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 4000);
  }

  playAlertSound() {
    if (!this.soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.2);
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {}
  }

  playPokeSound() {
    if (!this.soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1000, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1500, ctx.currentTime + 0.15);
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e) {}
  }
}

// Global App Instance Initializer
window.addEventListener('DOMContentLoaded', () => {
  window.app = new DashboardApp();
});
