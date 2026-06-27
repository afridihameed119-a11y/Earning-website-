<?php
/**
 * HAMEED ULLAH EARN - Secure User Login
 */
require_once __DIR__ . '/config.php';

// Redirect if already logged in
if (isset($_SESSION['user_id'])) {
    header("Location: dashboard.php");
    exit();
}

$error_msg = '';
$success_msg = '';

// Check URL status parameters
if (isset($_GET['error']) && $_GET['error'] === 'banned') {
    $error_msg = "Your account has been suspended by the administrator.";
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security Validation Failed. Please try again.";
    } else {
        $email = strtolower(sanitize($_POST['email'] ?? ''));
        $password = $_POST['password'] ?? '';

        if (empty($email) || empty($password)) {
            $error_msg = "Please enter both your email and password.";
        } else {
            // Fetch user record
            $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
            $stmt->execute([$email]);
            $user = $stmt->fetch();

            if ($user && password_verify($password, $user['password_hash'])) {
                if ($user['is_banned']) {
                    $error_msg = "Access Denied: Your account has been suspended by the administrator.";
                } else {
                    // Start authenticated session
                    $_SESSION['user_id'] = $user['id'];
                    $_SESSION['user_name'] = $user['name'];
                    $_SESSION['user_email'] = $user['email'];
                    $_SESSION['is_admin'] = $user['is_admin'];

                    header("Location: dashboard.php");
                    exit();
                }
            } else {
                $error_msg = "Invalid email or password.";
            }
        }
    }
}

require_once __DIR__ . '/header.php';
?>

<div class="row justify-content-center py-4">
    <div class="col-md-6 col-lg-5">
        <div class="glass-panel p-4">
            <h3 class="text-white fw-bold text-center mb-3" style="font-family: 'Space Grotesk', sans-serif;">Welcome Back</h3>
            <p class="text-secondary text-center small mb-4">Login to access your wallet and microtasks</p>

            <?php if (!empty($error_msg)): ?>
                <div class="alert alert-danger" role="alert" style="border-radius: 10px;">
                    <i class="fa-solid fa-triangle-exclamation me-2"></i> <?= e($error_msg) ?>
                </div>
            <?php endif; ?>

            <form action="login.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">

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
                    <label class="form-label text-secondary small">Password</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-key"></i></span>
                        <input type="password" name="password" class="form-control bg-transparent border-secondary text-white" placeholder="Enter Password" required>
                    </div>
                </div>

                <!-- Forgot Password Simulator Trigger Link -->
                <div class="text-end mb-4">
                    <a href="forgot-password.php" class="text-warning text-decoration-none small">Forgot Password?</a>
                </div>

                <!-- Submit Button -->
                <button type="submit" class="btn btn-warning w-full py-2 mb-3 fw-bold" style="border-radius: 10px;">
                    <i class="fa-solid fa-right-to-bracket me-2"></i> Sign In
                </button>

                <p class="text-secondary text-center small mb-0">
                    Don't have an account? <a href="register.php" class="text-warning text-decoration-none fw-semibold">Register</a>
                </p>
            </form>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
