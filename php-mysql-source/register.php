<?php
/**
 * HAMEED ULLAH EARN - Secure User Registration
 */
require_once __DIR__ . '/config.php';

// Redirect if already logged in
if (isset($_SESSION['user_id'])) {
    header("Location: dashboard.php");
    exit();
}

$error_msg = '';
$success_msg = '';

// Pre-populate referral code if present in URL
$ref_code = '';
if (isset($_GET['ref'])) {
    $ref_code = sanitize($_GET['ref']);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security Validation Failed. Please try again.";
    } else {
        $name = sanitize($_POST['name'] ?? '');
        $email = strtolower(sanitize($_POST['email'] ?? ''));
        $password = $_POST['password'] ?? '';
        $confirm_password = $_POST['confirm_password'] ?? '';
        $submitted_ref = strtoupper(sanitize($_POST['referral_code'] ?? ''));

        // Form Validations
        if (empty($name) || empty($email) || empty($password) || empty($confirm_password)) {
            $error_msg = "Please fill in all mandatory fields.";
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $error_msg = "Please enter a valid email address.";
        } elseif (strlen($password) < 6) {
            $error_msg = "Password must be at least 6 characters long.";
        } elseif ($password !== $confirm_password) {
            $error_msg = "Passwords do not match.";
        } else {
            // Check if email already registered
            $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
            $stmt->execute([$email]);
            if ($stmt->fetch()) {
                $error_msg = "This email address is already registered.";
            } else {
                // Verify referred_by code if submitted
                $referred_by_id = null;
                if (!empty($submitted_ref)) {
                    $stmt_ref = $pdo->prepare("SELECT id, name FROM users WHERE UPPER(referral_code) = ?");
                    $stmt_ref->execute([$submitted_ref]);
                    $referrer = $stmt_ref->fetch();
                    if ($referrer) {
                        $referred_by_id = $referrer['id'];
                    }
                }

                // Generate Unique Referral Code for the new user
                $user_ref = strtoupper(substr(preg_replace("/[^A-Za-z0-9]/", "", $name), 0, 4)) . rand(100, 999);
                
                // Ensure unique referral code
                $stmt_chk = $pdo->prepare("SELECT id FROM users WHERE referral_code = ?");
                $stmt_chk->execute([$user_ref]);
                if ($stmt_chk->fetch()) {
                    $user_ref .= rand(10, 99);
                }

                // Hash password securely
                $hashed_pass = password_hash($password, PASSWORD_DEFAULT);

                // Insert new user
                $insert = $pdo->prepare("INSERT INTO users (name, email, password_hash, referral_code, referred_by, level, balance, xp, created_at) VALUES (?, ?, ?, ?, ?, 1, 0.00, 0, NOW())");
                $insert->execute([$name, $email, $hashed_pass, $user_ref, $referred_by_id]);
                
                $new_user_id = $pdo->lastInsertId();

                // If referred, notify the referrer
                if ($referred_by_id) {
                    $notif_stmt = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, ?, ?, NOW())");
                    $notif_stmt->execute([
                        $referred_by_id, 
                        'New Referral Registered!', 
                        "$name registered using your invite link. You will earn 10% cash bonus when they deposit!"
                    ]);
                }

                // Log the user in automatically
                $_SESSION['user_id'] = $new_user_id;
                $_SESSION['user_name'] = $name;
                $_SESSION['user_email'] = $email;

                header("Location: dashboard.php");
                exit();
            }
        }
    }
}

require_once __DIR__ . '/header.php';
?>

<div class="row justify-content-center py-4">
    <div class="col-md-6 col-lg-5">
        <div class="glass-panel p-4">
            <h3 class="text-white fw-bold text-center mb-3" style="font-family: 'Space Grotesk', sans-serif;">Create Free Account</h3>
            <p class="text-secondary text-center small mb-4">Start your risk-free daily earning path today</p>

            <?php if (!empty($error_msg)): ?>
                <div class="alert alert-danger" role="alert" style="border-radius: 10px;">
                    <i class="fa-solid fa-triangle-exclamation me-2"></i> <?= e($error_msg) ?>
                </div>
            <?php endif; ?>

            <form action="register.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">

                <!-- Full Name -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">Full Name</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-user"></i></span>
                        <input type="text" name="name" class="form-control bg-transparent border-secondary text-white" placeholder="Enter Full Name" value="<?= e($_POST['name'] ?? '') ?>" required>
                    </div>
                </div>

                <!-- Email Address -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">Email Address</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-envelope"></i></span>
                        <input type="email" name="email" class="form-control bg-transparent border-secondary text-white" placeholder="example@gmail.com" value="<?= e($_POST['email'] ?? '') ?>" required>
                    </div>
                </div>

                <!-- Password -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">Secure Password</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-key"></i></span>
                        <input type="password" name="password" class="form-control bg-transparent border-secondary text-white" placeholder="At least 6 characters" required>
                    </div>
                </div>

                <!-- Confirm Password -->
                <div class="mb-4">
                    <label class="form-label text-secondary small">Confirm Password</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-circle-check"></i></span>
                        <input type="password" name="confirm_password" class="form-control bg-transparent border-secondary text-white" placeholder="Re-type Password" required>
                    </div>
                </div>

                <!-- Referral Code (Optional) -->
                <div class="mb-4">
                    <label class="form-label text-secondary small">Referral Code (Optional)</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-user-plus"></i></span>
                        <input type="text" name="referral_code" class="form-control bg-transparent border-secondary text-white" placeholder="CODE123" value="<?= e($ref_code) ?>" <?= !empty($ref_code) ? 'readonly' : '' ?>>
                    </div>
                </div>

                <!-- Submit Button -->
                <button type="submit" class="btn btn-warning w-full py-2 mb-3 fw-bold" style="border-radius: 10px;">
                    <i class="fa-solid fa-user-plus me-2"></i> Create Account
                </button>

                <p class="text-secondary text-center small mb-0">
                    Already have an account? <a href="login.php" class="text-warning text-decoration-none fw-semibold">Sign In</a>
                </p>
            </form>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
