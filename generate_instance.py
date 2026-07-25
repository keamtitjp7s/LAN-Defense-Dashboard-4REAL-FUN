#!/usr/bin/env python3
"""
LAN Defense Dashboard Generator & Personalizer

Generates personalized, cryptographically signed LAN Defense Dashboard instances
for users with custom branding, subnet settings, admin credentials, and digital signatures.
Can be run via CLI or used programmatically.
"""

import os
import sys
import json
import time
import shutil
import hashlib
import hmac
import zipfile
import argparse

VERSION = "1.0.0"
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "generated_instances")

def generate_user_signature(username, organization, subnet, timestamp, secret_key="LAN_DEFENSE_MASTER_KEY"):
    """
    Generate a cryptographic signature (HMAC-SHA256) verifying instance authenticity.
    """
    payload = f"{username}|{organization}|{subnet}|{timestamp}"
    signature = hmac.new(secret_key.encode('utf-8'), payload.encode('utf-8'), hashlib.sha256).hexdigest()
    return signature

def create_personalized_dashboard(username, organization, subnet="192.168.1.0/24", gateway_ip="192.168.1.1", router_model="NetShield Pro X-5000"):
    """
    Creates a customized instance of the LAN Defense Dashboard.
    """
    timestamp = int(time.time())
    sig = generate_user_signature(username, organization, subnet, timestamp)
    instance_id = f"landefense-{username.lower().replace(' ', '_')}-{timestamp}"
    target_path = os.path.join(OUTPUT_DIR, instance_id)

    if os.path.exists(target_path):
        shutil.rmtree(target_path)
    os.makedirs(target_path, exist_ok=True)

    # 1. Copy template directories and files
    items_to_copy = ['css', 'js', 'api.php', 'config.php', 'server.js', 'package.json', 'LICENSE']
    for item in items_to_copy:
        src = os.path.join(BASE_DIR, item)
        dst = os.path.join(target_path, item)
        if os.path.isdir(src):
            shutil.copytree(src, dst)
        elif os.path.isfile(src):
            shutil.copy2(src, dst)

    # 2. Build personalized database.json
    os.makedirs(os.path.join(target_path, 'data'), exist_ok=True)
    subnet_prefix = gateway_ip.rsplit('.', 1)[0]

    personalized_db = {
        "instance_info": {
            "instance_id": instance_id,
            "owner": username,
            "organization": organization,
            "subnet": subnet,
            "issued_at": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(timestamp)),
            "digital_signature": sig
        },
        "router": {
            "gateway_ip": gateway_ip,
            "mac": "00:11:22:33:44:55",
            "model": router_model,
            "firmware": "v3.4.1-Personalized",
            "status": "Online",
            "uptime_seconds": 348200,
            "bandwidth_in_kbps": 1420,
            "bandwidth_out_kbps": 890
        },
        "devices": [
            {
                "id": "dev-1",
                "ip": f"{subnet_prefix}.100",
                "mac": "F4:0F:24:A1:8B:02",
                "hostname": f"{username.replace(' ', '')}-Workstation",
                "vendor": "Apple Inc.",
                "type": "Workstation",
                "status": "allowed",
                "risk_score": 5,
                "open_ports": [22, 80, 443, 8080],
                "first_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "last_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "traffic_kb": 85400,
                "pokes": 0
            },
            {
                "id": "dev-2",
                "ip": f"{subnet_prefix}.105",
                "mac": "DC:A6:32:11:4F:99",
                "hostname": f"{organization.replace(' ', '')}-DNS-Server",
                "vendor": "Raspberry Pi Foundation",
                "type": "Server",
                "status": "allowed",
                "risk_score": 10,
                "open_ports": [53, 80, 22],
                "first_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "last_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "traffic_kb": 124000,
                "pokes": 0
            },
            {
                "id": "dev-3",
                "ip": f"{subnet_prefix}.142",
                "mac": "70:85:C2:E4:11:AA",
                "hostname": "Unknown-Device-X",
                "vendor": "Espressif Inc.",
                "type": "IoT / Unknown",
                "status": "allowed",
                "risk_score": 78,
                "open_ports": [23, 80, 8080, 554],
                "first_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "last_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "traffic_kb": 43200,
                "pokes": 2
            },
            {
                "id": "dev-4",
                "ip": f"{subnet_prefix}.189",
                "mac": "00:0C:29:8B:D3:4E",
                "hostname": "Kali-Infiltrator-Node",
                "vendor": "VMware Inc.",
                "type": "Suspicious Host",
                "status": "banned",
                "risk_score": 95,
                "open_ports": [21, 22, 80, 139, 445, 3306],
                "first_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "last_seen": time.strftime('%Y-%m-%d %H:%M:%S'),
                "traffic_kb": 298000,
                "pokes": 5
            }
        ],
        "firewall_rules": [
            {
                "id": "rule-1",
                "target_ip": f"{subnet_prefix}.189",
                "action": "BLOCK",
                "protocol": "ALL",
                "reason": "Intrusion attempt / Port scanning surge",
                "created_at": time.strftime('%Y-%m-%d %H:%M:%S')
            }
        ],
        "servers": [
            {
                "id": "srv-1",
                "name": f"{organization} FTP Storage",
                "type": "FTP",
                "host": f"{subnet_prefix}.105",
                "port": 21,
                "auth_type": "password",
                "username": username.lower().replace(' ', '_'),
                "status": "online",
                "latency_ms": 4,
                "file_tree": [
                    { "name": "backups", "type": "folder", "size": "-", "modified": time.strftime('%Y-%m-%d %H:%M') },
                    { "name": "firmware.bin", "type": "file", "size": "14.2 MB", "modified": time.strftime('%Y-%m-%d %H:%M') },
                    { "name": "lan_config.json", "type": "file", "size": "12 KB", "modified": time.strftime('%Y-%m-%d %H:%M') }
                ]
            },
            {
                "id": "srv-2",
                "name": f"{organization} MySQL Database",
                "type": "MySQL",
                "host": "127.0.0.1",
                "port": 3306,
                "auth_type": "password",
                "username": "root",
                "status": "online",
                "latency_ms": 1,
                "databases": [
                    {
                        "name": "lan_defense_db",
                        "tables": [
                            { "name": "audit_logs", "rows": 1420, "engine": "InnoDB" },
                            { "name": "intruder_blacklist", "rows": 18, "engine": "InnoDB" }
                        ]
                    }
                ]
            }
        ],
        "logs": [
            {
                "timestamp": time.strftime('%Y-%m-%d %H:%M:%S'),
                "level": "INFO",
                "source": "License Manager",
                "message": f"Personalized Instance issued for {username} ({organization}). Digital Sig: {sig[:12]}..."
            },
            {
                "timestamp": time.strftime('%Y-%m-%d %H:%M:%S'),
                "level": "INFO",
                "source": "LAN Radar",
                "message": f"Subnet radar calibrated to {subnet}."
            }
        ],
        "duel_game_state": {
            "active": False,
            "defender_score": 0,
            "intruder_score": 0,
            "round": 1,
            "last_action": "Waiting for players to connect...",
            "board": {
                "defender_nodes": [],
                "intruder_nodes": []
            }
        }
    }

    with open(os.path.join(target_path, 'data', 'database.json'), 'w', encoding='utf-8') as f:
        json.dump(personalized_db, f, indent=2)

    # 3. Personalize index.php and index.html
    for tmpl in ['index.php', 'index.html']:
        tmpl_path = os.path.join(BASE_DIR, tmpl)
        if os.path.exists(tmpl_path):
            with open(tmpl_path, 'r', encoding='utf-8') as f:
                content = f.read()

            # Insert personalized header badge
            brand_replace = f'''
            <div class="brand-title">{organization.upper()} DEFENSE</div>
            <div style="font-size:0.75rem; color:var(--text-muted);">Licensed to: {username}</div>
            <div style="font-size:0.65rem; color:var(--color-cyan); font-family:monospace; word-break:break-all;">Sig: {sig[:16]}...</div>
            '''
            content = content.replace('<div class="brand-title">LAN DEFENSE</div>\n        <div style="font-size:0.75rem; color:var(--text-muted);">4REAL FUN Dashboard</div>', brand_replace)
            content = content.replace('<div style="margin-top:4px; font-size:0.75rem;">Subnet: 192.168.1.0/24</div>', f'<div style="margin-top:4px; font-size:0.75rem;">Subnet: {subnet}</div>')

            with open(os.path.join(target_path, tmpl), 'w', encoding='utf-8') as f:
                f.write(content)

    # 4. Create personalized README.md
    readme_content = f"""# 🛡️ LAN Defense Dashboard - Personalized Instance

**Licensed Owner:** {username}  
**Organization:** {organization}  
**Target Subnet:** {subnet}  
**Gateway Router:** {gateway_ip} ({router_model})  
**Digital Instance Signature:** `{sig}`  

---

## 🚀 Quick Launch Instructions

### Option 1: XAMPP Deployment
Copy the entire `{instance_id}` directory into your `xampp/htdocs/` folder:
```
http://localhost/{instance_id}/index.php
```

### Option 2: Standalone Node.js
```bash
cd {instance_id}
npm install
npm start
```
Access in browser: `http://localhost:8000`
"""
    with open(os.path.join(target_path, 'README.md'), 'w', encoding='utf-8') as f:
        f.write(readme_content)

    # 5. Pack instance into a ZIP archive for distribution
    zip_path = os.path.join(OUTPUT_DIR, f"{instance_id}.zip")
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(target_path):
            for file in files:
                abs_file = os.path.join(root, file)
                rel_file = os.path.relpath(abs_file, target_path)
                zipf.write(abs_file, os.path.join(instance_id, rel_file))

    print(f"✅ Successfully created personalized instance for '{username}'!")
    print(f"   📁 Directory: {target_path}")
    print(f"   📦 Package ZIP: {zip_path}")
    print(f"   🔏 Digital Signature: {sig}")

    return {
        "instance_id": instance_id,
        "target_path": target_path,
        "zip_path": zip_path,
        "signature": sig
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="LAN Defense Dashboard Generator & Personalizer")
    parser.add_argument("--user", required=True, help="Username of the licensee")
    parser.add_argument("--org", required=True, help="Organization / Team Name")
    parser.add_argument("--subnet", default="192.168.1.0/24", help="Local Subnet CIDR")
    parser.add_argument("--gateway", default="192.168.1.1", help="Router Gateway IP")
    parser.add_argument("--model", default="NetShield Pro X-5000", help="Router Model Name")

    args = parser.parse_args()
    create_personalized_dashboard(
        username=args.user,
        organization=args.org,
        subnet=args.subnet,
        gateway_ip=args.gateway,
        router_model=args.model
    )
