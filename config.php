<?php
// LAN Defense Dashboard - PHP Configuration & Storage Engine

define('DATA_FILE', __DIR__ . '/data/database.json');

/**
 * Load database JSON structure
 */
function load_db() {
    if (!file_exists(DATA_FILE)) {
        return [
            'router' => [],
            'devices' => [],
            'firewall_rules' => [],
            'servers' => [],
            'logs' => [],
            'duel_game_state' => []
        ];
    }
    $content = file_get_contents(DATA_FILE);
    $data = json_decode($content, true);
    return is_array($data) ? $data : [];
}

/**
 * Save database JSON structure safely
 */
function save_db($data) {
    if (!is_dir(dirname(DATA_FILE))) {
        mkdir(dirname(DATA_FILE), 0777, true);
    }
    return file_put_contents(DATA_FILE, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
}

/**
 * Add log entry
 */
function add_log(&$db, $message, $level = 'INFO', $source = 'System') {
    $entry = [
        'timestamp' => date('Y-m-d H:i:s'),
        'level' => strtoupper($level),
        'source' => $source,
        'message' => $message
    ];
    array_unshift($db['logs'], $entry);
    // Keep max 100 log entries
    if (count($db['logs']) > 100) {
        $db['logs'] = array_slice($db['logs'], 0, 100);
    }
}

/**
 * Output JSON response
 */
function json_response($status, $data = [], $message = '') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    
    echo json_encode([
        'status' => $status,
        'message' => $message,
        'data' => $data,
        'timestamp' => date('Y-m-d H:i:s')
    ]);
    exit;
}
?>
