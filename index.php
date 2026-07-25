<?php
// LAN Defense Dashboard - Main Entry Point for XAMPP / Apache
require_once __DIR__ . '/config.php';
$db = load_db();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LAN Defense Dashboard 4REAL FUN</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>

  <!-- Sidebar -->
  <aside class="sidebar">
    <div class="brand-header">
      <i class="fas fa-shield-halved brand-logo"></i>
      <div>
        <div class="brand-title">LAN DEFENSE</div>
        <div style="font-size:0.75rem; color:var(--text-muted);">4REAL FUN Dashboard</div>
      </div>
    </div>

    <ul class="nav-list">
      <li class="nav-item active" data-tab="lan-radar">
        <i class="fas fa-radar"></i> LAN Network Radar
      </li>
      <li class="nav-item" data-tab="firewall">
        <i class="fas fa-fire-wall"></i> Router & Firewall
      </li>
      <li class="nav-item" data-tab="servers">
        <i class="fas fa-server"></i> Servers & Explorer
      </li>
      <li class="nav-item" data-tab="games">
        <i class="fas fa-gamepad"></i> Gamified Defense
      </li>
      <li class="nav-item" data-tab="logs">
        <i class="fas fa-terminal"></i> Terminal Security Logs
      </li>
    </ul>

    <div class="sys-status-badge">
      <div><span class="status-indicator"></span> LAN Defense Active</div>
      <div style="margin-top:4px; font-size:0.75rem;">Subnet: 192.168.1.0/24</div>
    </div>
  </aside>

  <!-- Main Content -->
  <main class="main-content">
    <div class="top-bar">
      <h1 class="page-title" id="pageTitle">LAN Network Radar & Device Command Center</h1>
      <div class="top-actions">
        <div class="sound-toggle" id="soundToggle">
          <i class="fas fa-volume-up"></i> Sound: ON
        </div>
        <button class="btn btn-outline btn-sm" onclick="app.triggerScan()">
          <i class="fas fa-sync-alt"></i> Scan Subnet
        </button>
        <button class="btn btn-cyan btn-sm" onclick="app.addFirewallRulePrompt()">
          <i class="fas fa-plus-circle"></i> Add Firewall Rule
        </button>
      </div>
    </div>

    <!-- TAB 1: LAN RADAR & DEVICES -->
    <div class="tab-page active" id="tab-lan-radar">
      <div class="grid-4">
        <div class="card">
          <div class="card-title"><i class="fas fa-network-wired"></i> Total Devices</div>
          <div class="stat-val" id="statTotalDevices"><?= count($db['devices'] ?? []) ?></div>
          <div class="stat-desc">Discovered on 192.168.1.x</div>
        </div>
        <div class="card">
          <div class="card-title"><i class="fas fa-user-slash"></i> Banned Hosts</div>
          <div class="stat-val" style="color:var(--color-crimson)" id="statBannedDevices">
            <?= count(array_filter($db['devices'] ?? [], fn($d)=>$d['status']==='banned')) ?>
          </div>
          <div class="stat-desc">Blocked from network access</div>
        </div>
        <div class="card">
          <div class="card-title"><i class="fas fa-shield-alt"></i> Active Rules</div>
          <div class="stat-val" style="color:var(--color-amber)" id="statFirewallRules"><?= count($db['firewall_rules'] ?? []) ?></div>
          <div class="stat-desc">Router firewall policies</div>
        </div>
        <div class="card">
          <div class="card-title"><i class="fas fa-database"></i> LAN Servers</div>
          <div class="stat-val" style="color:var(--color-cyan)" id="statServers"><?= count($db['servers'] ?? []) ?></div>
          <div class="stat-desc">FTP, SFTP, MySQL connections</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:1.5rem;">
        <div class="card-header">
          <div class="card-title"><i class="fas fa-crosshairs"></i> Live Interactive LAN Radar Sweep</div>
          <span class="badge badge-cyan">Real-Time Subnet Sweep</span>
        </div>
        <div class="radar-wrapper">
          <canvas id="radarCanvas"></canvas>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fas fa-desktop"></i> Connected LAN Devices & Intruder Controls</div>
          <button class="btn btn-outline btn-sm" onclick="app.triggerScan()"><i class="fas fa-redo"></i> Refresh</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Device Hostname</th>
                <th>IP Address</th>
                <th>MAC Address</th>
                <th>Status</th>
                <th>Threat Risk</th>
                <th>Stranger Pokes</th>
                <th>Simple Action</th>
              </tr>
            </thead>
            <tbody id="devicesTableBody">
              <!-- Dynamically populated by app.js -->
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB 2: FIREWALL & ROUTER -->
    <div class="tab-page" id="tab-firewall">
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class="fas fa-router"></i> Gateway Router Status</div>
            <span class="badge badge-emerald">Online</span>
          </div>
          <div style="font-size:0.9rem; line-height:1.8; color:var(--text-muted);">
            <div><strong>Gateway IP:</strong> <span class="code-font"><?= $db['router']['gateway_ip'] ?? '192.168.1.1' ?></span></div>
            <div><strong>MAC Address:</strong> <span class="code-font"><?= $db['router']['mac'] ?? '00:11:22:33:44:55' ?></span></div>
            <div><strong>Model:</strong> <?= $db['router']['model'] ?? 'NetShield Pro X-5000' ?></div>
            <div><strong>Firmware:</strong> <?= $db['router']['firmware'] ?? 'v3.4.1-Defense' ?></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class="fas fa-chart-line"></i> Real-Time Bandwidth Usage</div>
          </div>
          <div style="display:flex; justify-content:space-around; align-items:center; height:120px;">
            <div style="text-align:center;">
              <div style="font-size:0.8rem; color:var(--text-muted);">DOWNLOAD (IN)</div>
              <div class="stat-val" style="color:var(--color-cyan);" id="statBandwidthIn">1420 KB/s</div>
            </div>
            <div style="text-align:center;">
              <div style="font-size:0.8rem; color:var(--text-muted);">UPLOAD (OUT)</div>
              <div class="stat-val" style="color:var(--color-emerald);" id="statBandwidthOut">890 KB/s</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:1.5rem;">
        <div class="card-header">
          <div class="card-title"><i class="fas fa-fire"></i> Router Firewall Rules Table</div>
          <button class="btn btn-cyan btn-sm" onclick="app.addFirewallRulePrompt()"><i class="fas fa-plus"></i> New Policy</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Rule ID</th>
                <th>Target IP</th>
                <th>Action</th>
                <th>Protocol</th>
                <th>Reason</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody id="firewallRulesBody">
              <!-- Dynamically populated -->
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB 3: SERVER MANAGER & EXPLORER -->
    <div class="tab-page" id="tab-servers">
      <div class="card-header" style="margin-bottom:1rem;">
        <div class="card-title"><i class="fas fa-server"></i> Connected FTP, SFTP & MySQL Servers</div>
        <button class="btn btn-cyan btn-sm" onclick="app.showNotification('Register Server modal: Enter Host, Port, Username')">
          <i class="fas fa-plus"></i> Register Server
        </button>
      </div>

      <div class="grid-4" id="serverCardsGrid">
        <!-- Dynamically rendered by server-browser.js -->
      </div>

      <div class="card" id="serverExplorerBox">
        <div class="stat-desc">Select a server card above and click "Browse" to inspect directory tree or database tables.</div>
      </div>
    </div>

    <!-- TAB 4: GAMIFIED DEFENSE CENTER -->
    <div class="tab-page" id="tab-games">
      <div class="grid-2">
        <!-- Game 1: Arcade Grid Defense -->
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class="fas fa-crosshairs"></i> Arcade Game: Cyber Sentinel (Grid Defense)</div>
            <span class="badge badge-crimson">1-Player Arcade</span>
          </div>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1rem;">
            Control the Firewall Turret at the bottom. Aim with mouse and click / press <span class="code-font">SPACE</span> to shoot countermeasure lasers at incoming intruder packets!
            Press <span class="code-font">E</span> to fire an EMP shockwave. Winning automatically applies real firewall bans!
          </p>
          <div style="display:flex; gap:0.5rem; margin-bottom:1rem;">
            <button class="btn btn-cyan btn-sm" onclick="app.gridGame.start()">
              <i class="fas fa-play"></i> Start Arcade Defense
            </button>
            <button class="btn btn-amber btn-sm" onclick="app.gridGame.triggerEmp()">
              <i class="fas fa-bolt"></i> Trigger EMP Shockwave (E)
            </button>
          </div>
          <div class="radar-wrapper" style="aspect-ratio:16/10;">
            <canvas id="gridGameCanvas"></canvas>
          </div>
        </div>

        <!-- Game 2: 2-Player Cyber Duel -->
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class="fas fa-swords"></i> Multiplayer Game: Real-Time LAN Cyber Duel</div>
            <span class="badge badge-cyan">2-Player Real-Time</span>
          </div>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1rem;">
            Play in 2 browser tabs or over local LAN! One player acts as <strong>Defender (Admin)</strong> and the other as <strong>Infiltrator (Stranger)</strong>. Deploy counter-nodes in real time!
          </p>
          <div style="display:flex; gap:0.5rem; margin-bottom:1rem; flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm" onclick="app.lanDuel.setRole('defender'); app.showNotification('Switched role to DEFENDER (Admin)')">
              <i class="fas fa-user-shield"></i> Play as Defender
            </button>
            <button class="btn btn-outline btn-sm" onclick="app.lanDuel.setRole('intruder'); app.showNotification('Switched role to INFILTRATOR (Stranger)')">
              <i class="fas fa-user-ninja"></i> Play as Infiltrator
            </button>
            <button class="btn btn-cyan btn-sm" onclick="app.lanDuel.placeNode('filter')">
              + Filter Node
            </button>
            <button class="btn btn-amber btn-sm" onclick="app.lanDuel.placeNode('honeypot')">
              + Honeypot
            </button>
            <button class="btn btn-crimson btn-sm" onclick="app.lanDuel.placeNode('probe')">
              + Probe
            </button>
            <button class="btn btn-outline btn-sm" onclick="app.lanDuel.resetGame()">
              <i class="fas fa-undo"></i> Reset Duel
            </button>
          </div>
          <div class="radar-wrapper" style="aspect-ratio:16/10;">
            <canvas id="lanDuelCanvas"></canvas>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 5: TERMINAL LOGS -->
    <div class="tab-page" id="tab-logs">
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fas fa-terminal"></i> Live Security Events & Intrusion Logs</div>
          <button class="btn btn-outline btn-sm" onclick="app.fetchData()"><i class="fas fa-sync"></i> Refresh Feed</button>
        </div>
        <div class="terminal-console" id="terminalLogs" style="height:480px;">
          <!-- Dynamically populated -->
        </div>
      </div>
    </div>

    <!-- SECURITY AUDIT MODAL -->
    <div class="modal-overlay" id="auditModal">
      <div class="modal-box">
        <div class="modal-header">
          <h3 style="color:var(--color-amber);"><i class="fas fa-shield-alt"></i> Password & Security Compliance Auditor</h3>
          <button class="modal-close" onclick="app.closeAuditModal()">&times;</button>
        </div>
        <div class="form-group">
          <label class="form-label">Check Credential Strength & Security Policies:</label>
          <input type="password" id="auditPasswordInput" class="form-input" placeholder="Enter target server account password to test complexity...">
        </div>
        <button class="btn btn-amber" style="width:100%;" onclick="app.runSecurityAudit()">
          <i class="fas fa-check-double"></i> Run Compliance Audit
        </button>
        <div id="auditResultsBox"></div>
      </div>
    </div>

  </main>

  <script src="js/radar.js"></script>
  <script src="js/games/grid-defense.js"></script>
  <script src="js/games/lan-duel.js"></script>
  <script src="js/server-browser.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
