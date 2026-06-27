<?php
/**
 * HAMEED ULLAH EARN - Secure Database & Config Configuration
 * @license Apache-2.0
 */

// Start secure session if not already started
if (session_status() == PHP_SESSION_NONE) {
    ini_set('session.cookie_httponly', 1);
    ini_set('session.use_only_cookies', 1);
    ini_set('session.cookie_secure', isset($_SERVER['HTTPS']) ? 1 : 0);
    session_start();
}

// Database Connection Settings
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'hameed_ullah_earn');

try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4", DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $e) {
    die("Database Connection Failure: " . $e->getMessage());
}

// Generate CSRF Token for security
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

/**
 * Validate CSRF Token
 */
function validate_csrf($token) {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

/**
 * Escape/Sanitize Output to prevent XSS
 */
function e($string) {
    return htmlspecialchars($string ?? '', ENT_QUOTES, 'UTF-8');
}

/**
 * Clean & Sanitize Input String
 */
function sanitize($data) {
    return trim(strip_tags($data));
}

/**
 * Format Cash Value to PKR
 */
function format_pkr($amount) {
    return "Rs. " . number_format($amount, 2);
}

/**
 * Fetch System Settings
 */
function get_system_settings($pdo) {
    $stmt = $pdo->query("SELECT * FROM settings LIMIT 1");
    $settings = $stmt->fetch();
    if (!$settings) {
        // Fallback defaults
        return [
            'maintenance_mode' => 0,
            'daily_bonus_amount' => 5.00,
            'referral_bonus_percent' => 10.00,
            'easypaisa_number' => '03081234567',
            'easypaisa_name' => 'HAMEED ULLAH',
            'jazzcash_number' => '03129876543',
            'jazzcash_name' => 'HAMEED ULLAH OFFICIAL'
        ];
    }
    return $settings;
}

// Check maintenance mode
$settings = get_system_settings($pdo);
if ($settings['maintenance_mode'] && !isset($_SESSION['admin_logged_in']) && basename($_SERVER['PHP_SELF']) !== 'maintenance.php' && !str_contains($_SERVER['PHP_SELF'], '/admin/')) {
    header("Location: maintenance.php");
    exit();
}
?>
