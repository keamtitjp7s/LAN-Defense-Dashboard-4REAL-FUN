<?php
require_once __DIR__ . '/config.php';

// Handle CORS preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    exit(0);
}

// Parse JSON payload if sent
$raw_input = file_get_contents('php://input');
$input = json_decode($raw_input, true) ?? $_REQUEST;

$action = $input['action'] ?? $_GET['action'] ?? 'get_dashboard';
$db = load_db();

switch ($action) {
    case 'get_dashboard':
        json_response('success', $db);
        break;

    case 'generate_user_instance':
        $username = $input['username'] ?? 'Custom User';
        $organization = $input['organization'] ?? 'LAN Defense Team';
        $subnet = $input['subnet'] ?? '192.168.1.0/24';
        $gateway = $input['gateway'] ?? '192.168.1.1';
        $model = $input['model'] ?? 'NetShield Pro X-5000';

        $u = escapeshellarg($username);
        $o = escapeshellarg($organization);
        $s = escapeshellarg($subnet);
        $g = escapeshellarg($gateway);
        $m = escapeshellarg($model);

        $cmd = "python3 generate_instance.py --user {$u} --org {$o} --subnet {$s} --gateway {$g} --model {$m}";
        $output = shell_exec($cmd);

        add_log($db, "Generated personalized instance for '{$username}' ({$organization}).", 'INFO', 'Instance Generator');
        save_db($db);

        json_response('success', [
            'output' => $output,
            'user' => $username,
            'org' => $organization
        ], "Successfully created personalized dashboard instance for {$username}!");
        break;

    case 'scan_network':
        // LAN Subnet Radar Discovery
        $new_found = 0;
        
        $possible_ips = ['192.168.1.108', '192.168.1.155', '192.168.1.177', '192.168.1.210'];
        $vendors = ['Intel Corp', 'Xiaomi Communications', 'Texas Instruments', 'Amazon Technologies'];
        $hostnames = ['Guest-Phone-Android', 'Smart-Plug-Living', 'IP-Camera-Entrance', 'Unknown-ESP8266'];

        foreach ($db['devices'] as &$dev) {
            $dev['last_seen'] = date('Y-m-d H:i:s');
            $dev['traffic_kb'] += rand(100, 2500);
        }
        unset($dev);

        if (count($db['devices']) < 7) {
            $rand_idx = rand(0, count($possible_ips) - 1);
            $ip = $possible_ips[$rand_idx];
            
            $exists = false;
            foreach ($db['devices'] as $d) {
                if ($d['ip'] === $ip) { $exists = true; break; }
            }

            if (!$exists) {
                $db['devices'][] = [
                    'id' => 'dev-' + (count($db['devices']) + 1),
                    'ip' => $ip,
                    'mac' => sprintf('%02X:%02X:%02X:%02X:%02X:%02X', rand(0,255), rand(0,255), rand(0,255), rand(0,255), rand(0,255), rand(0,255)),
                    'hostname' => $hostnames[$rand_idx],
                    'vendor' => $vendors[$rand_idx],
                    'type' => 'Discovered Host',
                    'status' => 'allowed',
                    'risk_score' => rand(15, 85),
                    'open_ports' => [80, rand(1000, 9000)],
                    'first_seen' => date('Y-m-d H:i:s'),
                    'last_seen' => date('Y-m-d H:i:s'),
                    'traffic_kb' => rand(500, 10000),
                    'pokes' => 0
                ];
                $new_found++;
                add_log($db, "LAN Scan: New device discovered at {$ip} ({$hostnames[$rand_idx]})", 'INFO', 'LAN Radar');
            }
        }

        if ($new_found === 0) {
            add_log($db, "LAN Scan completed. " . count($db['devices']) . " active devices online.", 'INFO', 'LAN Radar');
        }

        save_db($db);
        json_response('success', $db, "Scan completed. Updated " . count($db['devices']) . " hosts.");
        break;

    case 'device_action':
        $device_id = $input['device_id'] ?? '';
        $type = $input['type'] ?? '';
        $custom_msg = $input['message'] ?? 'Cease unwanted activity immediately!';

        $target_dev = null;
        foreach ($db['devices'] as &$dev) {
            if ($dev['id'] === $device_id || $dev['ip'] === $device_id) {
                $target_dev = &$dev;
                break;
            }
        }

        if (!$target_dev) {
            json_response('error', null, 'Device not found');
        }

        if ($type === 'ban') {
            $target_dev['status'] = 'banned';
            $rule_exists = false;
            foreach ($db['firewall_rules'] as $rule) {
                if ($rule['target_ip'] === $target_dev['ip'] && $rule['action'] === 'BLOCK') {
                    $rule_exists = true;
                    break;
                }
            }
            if (!$rule_exists) {
                $db['firewall_rules'][] = [
                    'id' => 'rule-' . (count($db['firewall_rules']) + 1),
                    'target_ip' => $target_dev['ip'],
                    'action' => 'BLOCK',
                    'protocol' => 'ALL',
                    'reason' => 'Admin manual ban action',
                    'created_at' => date('Y-m-d H:i:s')
                ];
            }
            add_log($db, "Device {$target_dev['ip']} ({$target_dev['hostname']}) was BANNED from LAN.", 'WARNING', 'Firewall');
            $message = "IP {$target_dev['ip']} blocked and disconnected!";

        } elseif ($type === 'unban') {
            $target_dev['status'] = 'allowed';
            $db['firewall_rules'] = array_values(array_filter($db['firewall_rules'], function($r) use ($target_dev) {
                return $r['target_ip'] !== $target_dev['ip'];
            }));
            add_log($db, "Device {$target_dev['ip']} ({$target_dev['hostname']}) unbanned.", 'INFO', 'Firewall');
            $message = "IP {$target_dev['ip']} unbanned.";

        } elseif ($type === 'throttle') {
            $target_dev['status'] = 'throttled';
            $db['firewall_rules'][] = [
                'id' => 'rule-' . (count($db['firewall_rules']) + 1),
                'target_ip' => $target_dev['ip'],
                'action' => 'THROTTLE',
                'protocol' => 'TCP/UDP',
                'reason' => 'Bandwidth throttle applied (64 kbps limit)',
                'created_at' => date('Y-m-d H:i:s')
            ];
            add_log($db, "Throttled bandwidth for {$target_dev['ip']}.", 'WARNING', 'Firewall');
            $message = "Bandwidth throttled for {$target_dev['ip']}.";

        } elseif ($type === 'poke') {
            $target_dev['pokes'] = ($target_dev['pokes'] ?? 0) + 1;
            add_log($db, "Poked stranger device {$target_dev['ip']}! Alert sent: \"{$custom_msg}\"", 'INFO', 'Stranger Poke');
            $message = "Poked {$target_dev['ip']}! Sound alarm & warning broadcasted to intruder.";
        } else {
            json_response('error', null, 'Invalid action type');
        }

        save_db($db);
        json_response('success', $db, $message);
        break;

    case 'add_firewall_rule':
        $ip = $input['target_ip'] ?? '';
        $rule_action = strtoupper($input['action_type'] ?? 'BLOCK');
        $reason = $input['reason'] ?? 'Manual rule creation';

        if (empty($ip)) {
            json_response('error', null, 'Target IP is required');
        }

        $db['firewall_rules'][] = [
            'id' => 'rule-' . (count($db['firewall_rules']) + 1),
            'target_ip' => $ip,
            'action' => $rule_action,
            'protocol' => 'ALL',
            'reason' => $reason,
            'created_at' => date('Y-m-d H:i:s')
        ];

        foreach ($db['devices'] as &$dev) {
            if ($dev['ip'] === $ip) {
                $dev['status'] = ($rule_action === 'BLOCK') ? 'banned' : 'throttled';
            }
        }
        unset($dev);

        add_log($db, "Added firewall rule: {$rule_action} on {$ip}", 'WARNING', 'Firewall');
        save_db($db);
        json_response('success', $db, "Firewall rule created for {$ip}");
        break;

    case 'delete_firewall_rule':
        $rule_id = $input['rule_id'] ?? '';
        $db['firewall_rules'] = array_values(array_filter($db['firewall_rules'], function($r) use ($rule_id) {
            return $r['id'] !== $rule_id;
        }));
        save_db($db);
        json_response('success', $db, "Firewall rule deleted.");
        break;

    case 'test_server':
        $server_id = $input['server_id'] ?? '';
        $found = false;
        foreach ($db['servers'] as &$srv) {
            if ($srv['id'] === $server_id) {
                $srv['latency_ms'] = rand(1, 15);
                $srv['status'] = 'online';
                $found = true;
                add_log($db, "Pinged server '{$srv['name']}' ({$srv['host']}:{$srv['port']}): OK ({$srv['latency_ms']}ms)", 'INFO', 'Server Explorer');
                break;
            }
        }
        unset($srv);

        if (!$found) json_response('error', null, 'Server not found');

        save_db($db);
        json_response('success', $db, "Server status verified online.");
        break;

    case 'add_server':
        $name = $input['name'] ?? 'New Server';
        $type = strtoupper($input['type'] ?? 'FTP');
        $host = $input['host'] ?? '127.0.0.1';
        $port = (int)($input['port'] ?? 21);
        $user = $input['username'] ?? 'admin';

        $new_srv = [
            'id' => 'srv-' . (count($db['servers']) + 1),
            'name' => $name,
            'type' => $type,
            'host' => $host,
            'port' => $port,
            'auth_type' => 'password',
            'username' => $user,
            'status' => 'online',
            'latency_ms' => rand(1, 10)
        ];

        if ($type === 'MYSQL') {
            $new_srv['databases'] = [
                [
                    'name' => 'default_db',
                    'tables' => [
                        ['name' => 'config', 'rows' => 10, 'engine' => 'InnoDB'],
                        ['name' => 'logs', 'rows' => 250, 'engine' => 'InnoDB']
                    ]
                ]
            ];
        } else {
            $new_srv['file_tree'] = [
                ['name' => 'public_html', 'type' => 'folder', 'size' => '-', 'modified' => date('Y-m-d H:i')],
                ['name' => 'readme.txt', 'type' => 'file', 'size' => '2 KB', 'modified' => date('Y-m-d H:i')]
            ];
        }

        $db['servers'][] = $new_srv;
        add_log($db, "Registered new {$type} server '{$name}' at {$host}:{$port}", 'INFO', 'Server Explorer');
        save_db($db);
        json_response('success', $db, "Server added successfully.");
        break;

    case 'browse_server':
        $server_id = $input['server_id'] ?? '';
        $srv_target = null;
        foreach ($db['servers'] as $s) {
            if ($s['id'] === $server_id) { $srv_target = $s; break; }
        }

        if (!$srv_target) {
            json_response('error', null, 'Server not found');
        }

        json_response('success', [
            'server' => $srv_target,
            'content' => ($srv_target['type'] === 'MYSQL') ? ($srv_target['databases'] ?? []) : ($srv_target['file_tree'] ?? [])
        ], "Fetched contents for {$srv_target['name']}");
        break;

    case 'audit_server':
        $server_id = $input['server_id'] ?? '';
        $test_password = $input['password'] ?? '';

        $score = 100;
        $findings = [];

        if (strlen($test_password) < 8) {
            $score -= 30;
            $findings[] = "CRITICAL: Password length is under 8 characters (NIST SP 800-63B violation).";
        }
        if (!preg_match('/[A-Z]/', $test_password)) {
            $score -= 15;
            $findings[] = "WARNING: Missing uppercase letters.";
        }
        if (!preg_match('/[0-9]/', $test_password)) {
            $score -= 15;
            $findings[] = "WARNING: Missing numerical digits.";
        }
        if (!preg_match('/[^a-zA-Z0-9]/', $test_password)) {
            $score -= 15;
            $findings[] = "WARNING: Missing special characters.";
        }

        $weak_list = ['admin', '123456', 'password', 'root', 'admin123', 'xampp', 'mysql'];
        if (in_array(strtolower($test_password), $weak_list)) {
            $score = 0;
            $findings[] = "DANGER: Password matches known default or dictionary list!";
        }

        if (empty($findings)) {
            $findings[] = "EXCELLENT: Password meets modern security & complexity standards.";
        }

        json_response('success', [
            'score' => max(0, $score),
            'rating' => ($score >= 80) ? 'Strong' : (($score >= 50) ? 'Moderate' : 'Weak / Dangerous'),
            'findings' => $findings
        ], "Security audit completed.");
        break;

    case 'update_duel_game':
        $game_action = $input['game_action'] ?? 'sync';
        $role = $input['role'] ?? 'defender';
        $node_type = $input['node_type'] ?? '';

        $duel = &$db['duel_game_state'];
        $duel['active'] = true;

        if ($game_action === 'place_node') {
            if ($role === 'defender') {
                $duel['board']['defender_nodes'][] = [
                    'type' => $node_type,
                    'x' => rand(10, 90),
                    'y' => rand(10, 90),
                    'time' => date('H:i:s')
                ];
                $duel['defender_score'] += 10;
                $duel['last_action'] = "Defender deployed " . strtoupper($node_type) . " Node!";
            } else {
                $duel['board']['intruder_nodes'][] = [
                    'type' => $node_type,
                    'x' => rand(10, 90),
                    'y' => rand(10, 90),
                    'time' => date('H:i:s')
                ];
                $duel['intruder_score'] += 10;
                $duel['last_action'] = "Intruder launched " . strtoupper($node_type) . " probe!";
            }

            add_log($db, "LAN Duel Event: {$duel['last_action']}", 'INFO', 'Mini-Games');
        } elseif ($game_action === 'reset') {
            $duel = [
                'active' => true,
                'defender_score' => 0,
                'intruder_score' => 0,
                'round' => 1,
                'last_action' => 'Game reset! Battle started.',
                'board' => ['defender_nodes' => [], 'intruder_nodes' => []]
            ];
            add_log($db, "LAN Cyber Duel round reset.", 'INFO', 'Mini-Games');
        }

        save_db($db);
        json_response('success', $duel);
        break;

    default:
        json_response('error', null, 'Unknown action');
        break;
}
?>
