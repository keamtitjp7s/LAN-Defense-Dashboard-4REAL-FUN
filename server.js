const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 8000;
const DATA_FILE = path.join(__dirname, 'data', 'database.json');

app.use(express.json());
app.use(express.static(__dirname));

// Helper: Read DB
function loadDb() {
  try {
    if (!fs.existsSync(DATA_FILE)) return {};
    const content = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error("Error reading database:", err);
    return {};
  }
}

// Helper: Save DB
function saveDb(data) {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    broadcastWS({ type: 'DB_UPDATE', data });
  } catch (err) {
    console.error("Error saving database:", err);
  }
}

// Helper: Add Log
function addLog(db, message, level = 'INFO', source = 'System') {
  if (!db.logs) db.logs = [];
  db.logs.unshift({
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    level: level.toUpperCase(),
    source,
    message
  });
  if (db.logs.length > 100) db.logs = db.logs.slice(0, 100);
}

// WebSocket broadcast
function broadcastWS(payload) {
  const msg = JSON.stringify(payload);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

// Express API Router matching api.php functionality
app.all('/api.php', handleApi);
app.all('/api', handleApi);

function handleApi(req, res) {
  const input = req.method === 'POST' ? req.body : req.query;
  const action = input.action || req.query.action || 'get_dashboard';
  const db = loadDb();

  if (action === 'get_dashboard') {
    return res.json({ status: 'success', data: db, timestamp: new Date() });
  }

  // GENERATE PERSONALIZED INSTANCE ENDPOINT
  if (action === 'generate_user_instance') {
    const username = input.username || 'Custom User';
    const organization = input.organization || 'LAN Defense Team';
    const subnet = input.subnet || '192.168.1.0/24';
    const gateway = input.gateway || '192.168.1.1';
    const model = input.model || 'NetShield Pro X-5000';

    const cmd = `python3 generate_instance.py --user "${username}" --org "${organization}" --subnet "${subnet}" --gateway "${gateway}" --model "${model}"`;
    
    exec(cmd, { cwd: __dirname }, (error, stdout, stderr) => {
      if (error) {
        console.error("Generator error:", error);
        return res.json({ status: 'error', message: 'Failed to generate instance: ' + error.message });
      }

      // Read output
      const generatedDir = path.join(__dirname, 'generated_instances');
      const files = fs.readdirSync(generatedDir).filter(f => f.endsWith('.zip'));
      const latestZip = files[files.length - 1];

      addLog(db, `Generated personalized instance for '${username}' (${organization}).`, 'INFO', 'Instance Generator');
      saveDb(db);

      return res.json({
        status: 'success',
        message: `Successfully generated personalized instance for ${username}!`,
        data: {
          zip_file: latestZip,
          download_url: `/generated_instances/${latestZip}`,
          output_log: stdout
        }
      });
    });
    return;
  }

  if (action === 'scan_network') {
    const gatewayPrefix = (db.router?.gateway_ip || '192.168.1.1').rsplit ? db.router.gateway_ip.rsplit('.', 1)[0] : '192.168.1';
    const possibleIps = [`${gatewayPrefix}.108`, `${gatewayPrefix}.155`, `${gatewayPrefix}.177`, `${gatewayPrefix}.210`];
    const vendors = ['Intel Corp', 'Xiaomi Communications', 'Texas Instruments', 'Amazon Technologies'];
    const hostnames = ['Guest-Phone-Android', 'Smart-Plug-Living', 'IP-Camera-Entrance', 'Unknown-ESP8266'];

    db.devices.forEach(dev => {
      dev.last_seen = new Date().toISOString().replace('T', ' ').substring(0, 19);
      dev.traffic_kb += Math.floor(Math.random() * 2000) + 100;
    });

    if (db.devices.length < 7) {
      const idx = Math.floor(Math.random() * possibleIps.length);
      const ip = possibleIps[idx];
      if (!db.devices.some(d => d.ip === ip)) {
        db.devices.push({
          id: 'dev-' + (db.devices.length + 1),
          ip,
          mac: Array.from({length:6}, () => Math.floor(Math.random()*256).toString(16).padStart(2,'0').toUpperCase()).join(':'),
          hostname: hostnames[idx],
          vendor: vendors[idx],
          type: 'Discovered Host',
          status: 'allowed',
          risk_score: Math.floor(Math.random() * 70) + 15,
          open_ports: [80, Math.floor(Math.random() * 8000) + 1000],
          first_seen: new Date().toISOString().replace('T', ' ').substring(0, 19),
          last_seen: new Date().toISOString().replace('T', ' ').substring(0, 19),
          traffic_kb: Math.floor(Math.random() * 5000) + 500,
          pokes: 0
        });
        addLog(db, `LAN Scan: New device discovered at ${ip} (${hostnames[idx]})`, 'INFO', 'LAN Radar');
      }
    }
    addLog(db, `LAN Scan completed. ${db.devices.length} active devices online.`, 'INFO', 'LAN Radar');
    saveDb(db);
    return res.json({ status: 'success', data: db, message: 'Scan complete.' });
  }

  if (action === 'device_action') {
    const device_id = input.device_id;
    const type = input.type;
    const customMsg = input.message || 'Cease unwanted activity!';

    const dev = db.devices.find(d => d.id === device_id || d.ip === device_id);
    if (!dev) return res.json({ status: 'error', message: 'Device not found' });

    if (type === 'ban') {
      dev.status = 'banned';
      if (!db.firewall_rules.some(r => r.target_ip === dev.ip && r.action === 'BLOCK')) {
        db.firewall_rules.push({
          id: 'rule-' + (db.firewall_rules.length + 1),
          target_ip: dev.ip,
          action: 'BLOCK',
          protocol: 'ALL',
          reason: 'Admin manual ban action',
          created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        });
      }
      addLog(db, `Device ${dev.ip} (${dev.hostname}) BANNED from LAN.`, 'WARNING', 'Firewall');
    } else if (type === 'unban') {
      dev.status = 'allowed';
      db.firewall_rules = db.firewall_rules.filter(r => r.target_ip !== dev.ip);
      addLog(db, `Device ${dev.ip} unbanned.`, 'INFO', 'Firewall');
    } else if (type === 'throttle') {
      dev.status = 'throttled';
      db.firewall_rules.push({
        id: 'rule-' + (db.firewall_rules.length + 1),
        target_ip: dev.ip,
        action: 'THROTTLE',
        protocol: 'TCP/UDP',
        reason: 'Bandwidth throttle applied',
        created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
      });
      addLog(db, `Throttled bandwidth for ${dev.ip}.`, 'WARNING', 'Firewall');
    } else if (type === 'poke') {
      dev.pokes = (dev.pokes || 0) + 1;
      addLog(db, `Poked stranger device ${dev.ip}! Alert sent: "${customMsg}"`, 'INFO', 'Stranger Poke');
    }

    saveDb(db);
    return res.json({ status: 'success', data: db, message: `Action '${type}' applied to ${dev.ip}.` });
  }

  if (action === 'add_firewall_rule') {
    const ip = input.target_ip;
    const ruleAction = (input.action_type || 'BLOCK').toUpperCase();
    const reason = input.reason || 'Manual rule creation';

    if (!ip) return res.json({ status: 'error', message: 'Target IP is required' });

    db.firewall_rules.push({
      id: 'rule-' + (db.firewall_rules.length + 1),
      target_ip: ip,
      action: ruleAction,
      protocol: 'ALL',
      reason,
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
    });

    const targetDev = db.devices.find(d => d.ip === ip);
    if (targetDev) {
      targetDev.status = ruleAction === 'BLOCK' ? 'banned' : 'throttled';
    }

    addLog(db, `Added firewall rule: ${ruleAction} on ${ip}`, 'WARNING', 'Firewall');
    saveDb(db);
    return res.json({ status: 'success', data: db, message: `Rule created for ${ip}` });
  }

  if (action === 'delete_firewall_rule') {
    const rule_id = input.rule_id;
    db.firewall_rules = db.firewall_rules.filter(r => r.id !== rule_id);
    saveDb(db);
    return res.json({ status: 'success', data: db, message: 'Firewall rule removed.' });
  }

  if (action === 'test_server') {
    const server_id = input.server_id;
    const srv = db.servers.find(s => s.id === server_id);
    if (!srv) return res.json({ status: 'error', message: 'Server not found' });

    srv.latency_ms = Math.floor(Math.random() * 12) + 1;
    srv.status = 'online';
    addLog(db, `Pinged server '${srv.name}' (${srv.host}:${srv.port}): OK (${srv.latency_ms}ms)`, 'INFO', 'Server Explorer');
    saveDb(db);
    return res.json({ status: 'success', data: db, message: 'Server online.' });
  }

  if (action === 'add_server') {
    const name = input.name || 'New Server';
    const type = (input.type || 'FTP').toUpperCase();
    const host = input.host || '127.0.0.1';
    const port = parseInt(input.port || 21);
    const user = input.username || 'admin';

    const newSrv = {
      id: 'srv-' + (db.servers.length + 1),
      name,
      type,
      host,
      port,
      auth_type: 'password',
      username: user,
      status: 'online',
      latency_ms: Math.floor(Math.random() * 8) + 1
    };

    if (type === 'MYSQL') {
      newSrv.databases = [
        {
          name: 'default_db',
          tables: [
            { name: 'config', rows: 10, engine: 'InnoDB' },
            { name: 'logs', rows: 250, engine: 'InnoDB' }
          ]
        }
      ];
    } else {
      newSrv.file_tree = [
        { name: 'public_html', type: 'folder', size: '-', modified: new Date().toISOString().substring(0, 16) },
        { name: 'readme.txt', type: 'file', size: '2 KB', modified: new Date().toISOString().substring(0, 16) }
      ];
    }

    db.servers.push(newSrv);
    addLog(db, `Registered new ${type} server '${name}' at ${host}:${port}`, 'INFO', 'Server Explorer');
    saveDb(db);
    return res.json({ status: 'success', data: db, message: 'Server added.' });
  }

  if (action === 'browse_server') {
    const server_id = input.server_id;
    const srv = db.servers.find(s => s.id === server_id);
    if (!srv) return res.json({ status: 'error', message: 'Server not found' });

    return res.json({
      status: 'success',
      data: {
        server: srv,
        content: srv.type === 'MYSQL' ? srv.databases || [] : srv.file_tree || []
      }
    });
  }

  if (action === 'audit_server') {
    const pwd = input.password || '';
    let score = 100;
    const findings = [];

    if (pwd.length < 8) {
      score -= 30;
      findings.push("CRITICAL: Password length under 8 characters (NIST SP 800-63B standard requirement).");
    }
    if (!/[A-Z]/.test(pwd)) {
      score -= 15;
      findings.push("WARNING: Missing uppercase characters.");
    }
    if (!/[0-9]/.test(pwd)) {
      score -= 15;
      findings.push("WARNING: Missing numerical digits.");
    }
    if (!/[^a-zA-Z0-9]/.test(pwd)) {
      score -= 15;
      findings.push("WARNING: Missing special symbols.");
    }

    const commonWeak = ['admin', '123456', 'password', 'root', 'admin123', 'xampp', 'mysql'];
    if (commonWeak.includes(pwd.toLowerCase())) {
      score = 0;
      findings.push("DANGER: Password matches known default/dictionary credential!");
    }

    if (findings.length === 0) {
      findings.push("EXCELLENT: Password meets enterprise complexity requirements.");
    }

    return res.json({
      status: 'success',
      data: {
        score: Math.max(0, score),
        rating: score >= 80 ? 'Strong' : score >= 50 ? 'Moderate' : 'Weak / Vulnerable',
        findings
      }
    });
  }

  if (action === 'update_duel_game') {
    const game_action = input.game_action || 'sync';
    const role = input.role || 'defender';
    const node_type = input.node_type || '';

    let duel = db.duel_game_state || {};
    duel.active = true;

    if (game_action === 'place_node') {
      if (role === 'defender') {
        if (!duel.board.defender_nodes) duel.board.defender_nodes = [];
        duel.board.defender_nodes.push({
          type: node_type,
          x: Math.floor(Math.random() * 80) + 10,
          y: Math.floor(Math.random() * 80) + 10,
          time: new Date().toTimeString().split(' ')[0]
        });
        duel.defender_score = (duel.defender_score || 0) + 10;
        duel.last_action = `Defender deployed ${node_type.toUpperCase()} Node!`;
      } else {
        if (!duel.board.intruder_nodes) duel.board.intruder_nodes = [];
        duel.board.intruder_nodes.push({
          type: node_type,
          x: Math.floor(Math.random() * 80) + 10,
          y: Math.floor(Math.random() * 80) + 10,
          time: new Date().toTimeString().split(' ')[0]
        });
        duel.intruder_score = (duel.intruder_score || 0) + 10;
        duel.last_action = `Intruder launched ${node_type.toUpperCase()} probe!`;
      }
      addLog(db, `LAN Duel Event: ${duel.last_action}`, 'INFO', 'Mini-Games');
    } else if (game_action === 'reset') {
      duel = {
        active: true,
        defender_score: 0,
        intruder_score: 0,
        round: 1,
        last_action: 'Game reset! Battle started.',
        board: { defender_nodes: [], intruder_nodes: [] }
      };
      addLog(db, "LAN Cyber Duel round reset.", 'INFO', 'Mini-Games');
    }

    db.duel_game_state = duel;
    saveDb(db);
    return res.json({ status: 'success', data: duel });
  }

  return res.json({ status: 'error', message: 'Unknown action' });
}

// WebSocket Connection handling
wss.on('connection', (socket) => {
  console.log('Client connected to WebSocket feed.');
  socket.send(JSON.stringify({ type: 'CONNECTED', message: 'LAN Defense Dashboard Live Feed Connected' }));

  socket.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      if (data.type === 'GAME_NODE_PLACED') {
        broadcastWS({ type: 'GAME_SYNC', data: data.payload });
      }
    } catch (e) {
      console.error("WS Message Error:", e);
    }
  });
});

server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🛡️  LAN DEFENSE DASHBOARD IS RUNNING!`);
  console.log(`🌐 Local Web Server URL: http://localhost:${PORT}`);
  console.log(`====================================================`);
});
