<?php
/**
 * HAMEED ULLAH EARN - User Profile & Security Settings
 */
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$success_msg = '';
$error_msg = '';

// Process security update request
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security token validation failed.";
    } else {
        $current_pass = $_POST['current_password'] ?? '';
        $new_pass = $_POST['new_password'] ?? '';
        $confirm_pass = $_POST['confirm_password'] ?? '';

        if (empty($current_pass) || empty($new_pass) || empty($confirm_pass)) {
            $error_msg = "Please fill in all security fields.";
        } elseif (strlen($new_pass) < 6) {
            $error_msg = "New password must be at least 6 characters long.";
        } elseif ($new_pass !== $confirm_pass) {
            $error_msg = "Passwords do not match.";
        } else {
            // Verify current password
            $stmt = $pdo->prepare("SELECT password_hash FROM users WHERE id = ?");
            $stmt->execute([$user_id]);
            $hash = $stmt->fetch()['password_hash'] ?? '';

            if (password_verify($current_pass, $hash)) {
                // Update password securely
                $new_hash = password_hash($new_pass, PASSWORD_DEFAULT);
                $update = $pdo->prepare("UPDATE users SET password_hash = ? WHERE id = ?");
                $update->execute([$new_hash, $user_id]);
                $success_msg = "Security credentials updated successfully!";
            } else {
                $error_msg = "Incorrect current password credentials.";
            }
        }
    }
}

// Fetch fresh User Profile details
$stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
$stmt->execute([$user_id]);
$user = $stmt->fetch();

if (!$user) {
    header("Location: logout.php");
    exit();
}

// Map Badges depending on user levels
$badges = ['New Member'];
if ($user['level'] >= 2) $badges[] = 'Bronze Partner';
if ($user['level'] >= 5) $badges[] = 'Silver Star';
if ($user['level'] >= 8) $badges[] = 'Gold Champion';
if ($user['level'] >= 10) $badges[] = 'Hameed Legend';
if ($user['is_admin']) $badges[] = 'System Admin';

require_once __DIR__ . '/header.php';
?>

<?php if (!empty($success_msg)): ?>
    <div class="alert alert-success" role="alert" style="border-radius: 12px;">
        <i class="fa-solid fa-circle-check me-2"></i> <?= e($success_msg) ?>
    </div>
<?php endif; ?>
<?php if (!empty($error_msg)): ?>
    <div class="alert alert-danger" role="alert" style="border-radius: 12px;">
        <i class="fa-solid fa-circle-exclamation me-2"></i> <?= e($error_msg) ?>
    </div>
<?php endif; ?>

<div class="row g-4">
    <!-- Profile & Achievements Info Card -->
    <div class="col-lg-6">
        <div class="glass-panel p-4 h-100">
            <h4 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-id-card text-warning me-2"></i> User Overview</h4>
            
            <div class="d-flex align-items-center gap-3 mb-4 pb-3 border-bottom border-secondary">
                <div class="fs-1 text-warning"><i class="fa-solid fa-circle-user"></i></div>
                <div>
                    <h5 class="text-white fw-bold mb-0"><?= e($user['name']) ?></h5>
                    <span class="text-secondary small"><?= e($user['email']) ?></span>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-sm-6">
                    <span class="text-secondary small d-block">Account Status</span>
                    <strong class="text-success"><i class="fa-solid fa-circle-check me-1"></i> Active Verified</strong>
                </div>
                <div class="col-sm-6">
                    <span class="text-secondary small d-block">Joined Date</span>
                    <strong class="text-white"><?= date('d M, Y', strtotime($user['created_at'])) ?></strong>
                </div>
                <div class="col-sm-6">
                    <span class="text-secondary small d-block">Level Progress</span>
                    <strong class="text-warning">Lvl <?= $user['level'] ?> (XP: <?= $user['xp'] ?>)</strong>
                </div>
                <div class="col-sm-6">
                    <span class="text-secondary small d-block">Wallet Funds</span>
                    <strong class="text-white"><?= format_pkr($user['balance']) ?></strong>
                </div>
            </div>

            <!-- Achievement Badges -->
            <h5 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-award text-warning me-1"></i> Earned Badges</h5>
            <div class="d-flex flex-wrap gap-2">
                <?php foreach ($badges as $badge): ?>
                    <span class="achievement-badge"><i class="fa-solid fa-medal"></i> <?= e($badge) ?></span>
                <?php endforeach; ?>
            </div>
        </div>
    </div>

    <!-- Security Credentials Form -->
    <div class="col-lg-6">
        <div class="glass-panel p-4 h-100">
            <h4 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-user-shield text-warning me-2"></i> Security Settings</h4>
            
            <form action="profile.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">

                <!-- Current Password -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">Current Password</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-lock"></i></span>
                        <input type="password" name="current_password" class="form-control bg-transparent border-secondary text-white" placeholder="Current Password" required>
                    </div>
                </div>

                <!-- New Password -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">New Secure Password</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-key"></i></span>
                        <input type="password" name="new_password" class="form-control bg-transparent border-secondary text-white" placeholder="Minimum 6 characters" required>
                    </div>
                </div>

                <!-- Confirm Password -->
                <div class="mb-4">
                    <label class="form-label text-secondary small">Re-Type New Password</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-key"></i></span>
                        <input type="password" name="confirm_password" class="form-control bg-transparent border-secondary text-white" placeholder="Confirm Password" required>
                    </div>
                </div>

                <button type="submit" class="btn btn-warning w-100 py-2.5 fw-bold" style="border-radius: 12px;">
                    <i class="fa-solid fa-shield-halved me-2"></i> Update Password
                </button>
            </form>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
