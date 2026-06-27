<?php
/**
 * HAMEED ULLAH EARN - Forgot Password & Reset Form
 */
require_once __DIR__ . '/config.php';

$error_msg = '';
$success_msg = '';
$show_reset_form = false;
$reset_email = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security Validation Failed. Please try again.";
    } else {
        if (isset($_POST['action']) && $_POST['action'] === 'request') {
            $email = strtolower(sanitize($_POST['email'] ?? ''));
            if (empty($email)) {
                $error_msg = "Please enter your registered email address.";
            } else {
                $stmt = $pdo->prepare("SELECT id, email FROM users WHERE email = ?");
                $stmt->execute([$email]);
                $user = $stmt->fetch();
                if ($user) {
                    // Pre-verify and render password modification form
                    $show_reset_form = true;
                    $reset_email = $user['email'];
                    $success_msg = "Account identified. Please choose your new password below.";
                } else {
                    $error_msg = "No account found with this email address.";
                }
            }
        } elseif (isset($_POST['action']) && $_POST['action'] === 'reset') {
            $email = strtolower(sanitize($_POST['email'] ?? ''));
            $new_password = $_POST['new_password'] ?? '';
            $confirm_password = $_POST['confirm_password'] ?? '';

            if (empty($email) || empty($new_password) || empty($confirm_password)) {
                $error_msg = "Please fill out all fields.";
                $show_reset_form = true;
                $reset_email = $email;
            } elseif (strlen($new_password) < 6) {
                $error_msg = "Password must be at least 6 characters long.";
                $show_reset_form = true;
                $reset_email = $email;
            } elseif ($new_password !== $confirm_password) {
                $error_msg = "Passwords do not match.";
                $show_reset_form = true;
                $reset_email = $email;
            } else {
                $hashed_pass = password_hash($new_password, PASSWORD_DEFAULT);
                $update = $pdo->prepare("UPDATE users SET password_hash = ? WHERE email = ?");
                $update->execute([$hashed_pass, $email]);

                $success_msg = "Password successfully updated! You can now log in.";
            }
        }
    }
}

require_once __DIR__ . '/header.php';
?>

<div class="row justify-content-center py-4">
    <div class="col-md-6 col-lg-5">
        <div class="glass-panel p-4">
            <h3 class="text-white fw-bold text-center mb-3" style="font-family: 'Space Grotesk', sans-serif;">Reset Password</h3>

            <?php if (!empty($error_msg)): ?>
                <div class="alert alert-danger" role="alert" style="border-radius: 10px;">
                    <i class="fa-solid fa-triangle-exclamation me-2"></i> <?= e($error_msg) ?>
                </div>
            <?php endif; ?>

            <?php if (!empty($success_msg)): ?>
                <div class="alert alert-success" role="alert" style="border-radius: 10px;">
                    <i class="fa-solid fa-circle-check me-2"></i> <?= e($success_msg) ?>
                </div>
            <?php endif; ?>

            <?php if ($show_reset_form): ?>
                <!-- Step 2: Choose New Password -->
                <form action="forgot-password.php" method="POST">
                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                    <input type="hidden" name="action" value="reset">
                    <input type="hidden" name="email" value="<?= e($reset_email) ?>">

                    <p class="text-secondary small">Setting new password for: <strong><?= e($reset_email) ?></strong></p>

                    <div class="mb-3">
                        <label class="form-label text-secondary small">New Secure Password</label>
                        <div class="input-group">
                            <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-key"></i></span>
                            <input type="password" name="new_password" class="form-control bg-transparent border-secondary text-white" placeholder="Minimum 6 characters" required>
                        </div>
                    </div>

                    <div class="mb-4">
                        <label class="form-label text-secondary small">Confirm New Password</label>
                        <div class="input-group">
                            <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-circle-check"></i></span>
                            <input type="password" name="confirm_password" class="form-control bg-transparent border-secondary text-white" placeholder="Confirm Password" required>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-warning w-full py-2 mb-3 fw-bold" style="border-radius: 10px;">
                        <i class="fa-solid fa-shield-halved me-2"></i> Save New Password
                    </button>
                </form>
            <?php else: ?>
                <!-- Step 1: Identify Email -->
                <p class="text-secondary text-center small mb-4">Enter your email address below to identify your account and choose a new password.</p>
                <form action="forgot-password.php" method="POST">
                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                    <input type="hidden" name="action" value="request">

                    <div class="mb-4">
                        <label class="form-label text-secondary small">Registered Email Address</label>
                        <div class="input-group">
                            <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-envelope"></i></span>
                            <input type="email" name="email" class="form-control bg-transparent border-secondary text-white" placeholder="example@gmail.com" required>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-warning w-full py-2 mb-3 fw-bold" style="border-radius: 10px;">
                        <i class="fa-solid fa-magnifying-glass me-2"></i> Identify Account
                    </button>
                </form>
            <?php endif; ?>

            <div class="text-center mt-3">
                <a href="login.php" class="text-secondary text-decoration-none small"><i class="fa-solid fa-arrow-left me-1"></i> Back to Login</a>
            </div>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
