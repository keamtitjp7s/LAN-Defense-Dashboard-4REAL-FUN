# 🛡️ LAN Defense Dashboard 4REAL FUN

An interactive, real-time **LAN Defense Dashboard** designed for local network monitoring, router/firewall policy enforcement, server management (FTP, SFTP, MySQL), and gamified cyber defense mini-games.

Built for deployment in **XAMPP (Apache + PHP)** or standalone **Node.js**.

---

## 🚀 Quick Start Guide

### Option 1: Running in XAMPP (Apache + PHP)
1. Download or clone this repository into your XAMPP `htdocs` directory:
   ```bash
   C:\xampp\htdocs\LAN-Defense-Dashboard-4REAL-FUN
   ```
2. Start **Apache** in the XAMPP Control Panel.
3. Open your browser and navigate to:
   ```
   http://localhost/LAN-Defense-Dashboard-4REAL-FUN/index.php
   ```

### Option 2: Running Standalone with Node.js
1. Open a terminal in the project directory.
2. Install dependencies (Express & WS):
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open your browser and navigate to:
   ```
   http://localhost:8000
   ```

---

## ✨ Key Features

### 1. 🌐 LAN Network Radar & Device Command Center
- **360° Animated Radar Canvas**: Real-time visualization of all hosts connected to your local subnet (`192.168.1.0/24`).
- **Dynamic Device Profiles**: Displays IP address, MAC address, Vendor, Hostname, Risk Score meter, and active status (Allowed, Throttled, Banned).
- **Subnet Scanner**: Triggers ping/ARP discovery sweeps across local subnet ranges.

### 2. ⚡ Simple Way vs 🎮 Fun Way Intruder Controls
- **The Simple Way (One-Click Administration)**:
  - **Quick Ban**: One-click instant IP ban that injects a `BLOCK` rule into the router firewall.
  - **Bandwidth Throttle**: Enforces rate limiting on aggressive LAN devices.
  - **Stranger Poke**: Broadcasts a warning alert tone to intruder devices with counter tracking.
- **The Fun Way (Gamified Defense Mini-Games)**:
  - **Game 1: Cyber Sentinel (Grid Defense)**: Arcade space/network defender game. Blast incoming threat packets (SYN Floods, Port Scanners, Ransomware Nodes) with countermeasure lasers and EMP Shockwaves. Neutralizing threats in-game automatically applies real firewall bans on the dashboard!
  - **Game 2: LAN Cyber Duel (2-Player Real-Time Tactical Game)**: Supports 2 roles (**Defender** vs **Infiltrator**). Two users on the same LAN or in separate tabs can deploy counter-nodes in real time!

### 3. 🗄️ Connected Server Explorer (FTP / SFTP / MySQL)
- **Server Registry**: Manage connected FTP, SFTP, and MySQL servers across your local network.
- **Connection Health Check**: Ping latency test to verify server availability.
- **File & Database Browser**:
  - **FTP / SFTP**: Interactively browse remote directory trees, view file sizes, and preview text files.
  - **MySQL**: Inspect database schemas, view tables, row counts, and query sample rows.

### 4. 🛡️ Credential Security & Password Compliance Auditor
- **Security Policy Audit Tool**: Audits password strength, complexity requirements (NIST SP 800-63B standards), character diversity, and checks against common weak default dictionary lists.

---

## 🛠️ Project Architecture

```
LAN-Defense-Dashboard-4REAL-FUN/
├── index.php                # Main Dashboard interface (XAMPP / PHP)
├── index.html               # Main Dashboard interface (Node.js / Static)
├── api.php                  # PHP REST API handler for XAMPP
├── config.php               # PHP configuration & data store helpers
├── server.js                # Express & WebSocket server for Node.js
├── package.json             # Node.js project manifest & dependencies
├── css/
│   └── style.css            # Cyberpunk dark dashboard styling
├── js/
│   ├── app.js               # Main Dashboard UI controller & auto-polling
│   ├── radar.js             # Canvas Radar sweep visualization engine
│   ├── server-browser.js    # FTP/SFTP/MySQL explorer & security auditor logic
│   └── games/
│       ├── grid-defense.js  # Arcade Grid Defense game engine
│       └── lan-duel.js      # 2-Player Real-time LAN Cyber Duel game
├── data/
│   └── database.json        # Data store for devices, firewall rules, servers, logs
└── README.md                # Documentation & installation guide
```

---

## 🔒 Security & Administrative Policy

This dashboard is designed for legitimate local network defense, network administration, and educational cyber defense exercises. It provides legitimate credential-based management for FTP/SFTP/MySQL servers and security auditing features.

---

## 📄 License

MIT License. Free for local network administration and security training.
