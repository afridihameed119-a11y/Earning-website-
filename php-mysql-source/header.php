<?php
/**
 * HAMEED ULLAH EARN - Common Header File
 */
require_once __DIR__ . '/config.php';

// Check if user is logged in
$is_logged_in = isset($_SESSION['user_id']);
$user_name = $is_logged_in ? $_SESSION['user_name'] : '';
$user_balance = 0.00;
$user_level = 1;
$is_admin = false;

if ($is_logged_in) {
    // Fetch live user metrics
    $stmt = $pdo->prepare("SELECT balance, level, is_admin, is_banned FROM users WHERE id = ?");
    $stmt->execute([$_SESSION['user_id']]);
    $user_metrics = $stmt->fetch();
    
    if ($user_metrics) {
        if ($user_metrics['is_banned']) {
            session_destroy();
            header("Location: login.php?error=banned");
            exit();
        }
        $user_balance = $user_metrics['balance'];
        $user_level = $user_metrics['level'];
        $is_admin = $user_metrics['is_admin'];
    }
}
?>
<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HAMEED ULLAH EARN - Premier P2P Income Hub</title>
    <!-- Google Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
    <!-- Bootstrap 5 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/style.css" rel="stylesheet" integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM" crossorigin="anonymous">
    <!-- Standard Bootstrap fallback CDN -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- FontAwesome Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Custom Style assets -->
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>

<!-- Navigation Bar -->
<nav class="navbar navbar-expand-lg navbar-dark sticky-top glass-panel m-2" style="background: rgba(10, 15, 29, 0.7); border-radius: 12px;">
    <div class="container-fluid">
        <a class="navbar-brand d-flex align-items-center" href="index.php" style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; letter-spacing: 1px;">
            <i class="fa-solid fa-fire text-warning me-2 animate-pulse"></i>
            <span class="text-white">HAMEED ULLAH</span> <span class="text-warning ms-1">EARN</span>
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#hameedNavbar" aria-controls="hameedNavbar" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="hameedNavbar">
            <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                <?php if ($is_logged_in): ?>
                    <li class="nav-item"><a class="nav-link custom-nav-link" href="dashboard.php"><i class="fa-solid fa-chart-line me-1"></i> Dashboard</a></li>
                    <li class="nav-item"><a class="nav-link custom-nav-link" href="deposit.php"><i class="fa-solid fa-wallet me-1"></i> Deposit</a></li>
                    <li class="nav-item"><a class="nav-link custom-nav-link" href="withdraw.php"><i class="fa-solid fa-money-bill-transfer me-1"></i> Cashout</a></li>
                    <li class="nav-item"><a class="nav-link custom-nav-link" href="referral.php"><i class="fa-solid fa-users me-1"></i> Referrals</a></li>
                    <li class="nav-item"><a class="nav-link custom-nav-link" href="history.php"><i class="fa-solid fa-clock-rotate-left me-1"></i> Ledger</a></li>
                <?php else: ?>
                    <li class="nav-item"><a class="nav-link custom-nav-link" href="index.php"><i class="fa-solid fa-house me-1"></i> Home</a></li>
                <?php endif; ?>
            </ul>
            <div class="d-flex align-items-center gap-3">
                <button class="theme-toggle-btn" id="theme-toggle" title="Toggle Theme">
                    <i class="fas fa-sun"></i>
                </button>
                
                <?php if ($is_logged_in): ?>
                    <div class="dropdown">
                        <button class="btn btn-warning dropdown-toggle d-flex align-items-center gap-2" type="button" id="userMenu" data-bs-toggle="dropdown" aria-expanded="false" style="border-radius: 10px; font-weight: 600;">
                            <i class="fa-solid fa-circle-user"></i>
                            <span><?= e($user_name) ?></span>
                            <span class="badge bg-dark text-warning">Lvl <?= $user_level ?></span>
                        </button>
                        <ul class="dropdown-menu dropdown-menu-end glass-panel" aria-labelledby="userMenu" style="background: var(--bg-surface-opaque); border-radius: 12px; margin-top: 8px;">
                            <li><div class="px-3 py-2 border-bottom border-secondary text-secondary">Wallet: <strong><?= format_pkr($user_balance) ?></strong></div></li>
                            <li><a class="dropdown-item text-white py-2" href="profile.php"><i class="fa-solid fa-user-gear me-2"></i> Profile Settings</a></li>
                            <?php if ($is_admin): ?>
                                <li><a class="dropdown-item text-warning py-2" href="admin/dashboard.php"><i class="fa-solid fa-user-shield me-2"></i> Admin Panel</a></li>
                            <?php endif; ?>
                            <li><hr class="dropdown-divider bg-secondary"></li>
                            <li><a class="dropdown-item text-danger py-2" href="logout.php"><i class="fa-solid fa-right-from-bracket me-2"></i> Sign Out</a></li>
                        </ul>
                    </div>
                <?php else: ?>
                    <a href="login.php" class="btn btn-outline-light px-4" style="border-radius: 10px; font-weight: 500;">Login</a>
                    <a href="register.php" class="btn btn-warning px-4" style="border-radius: 10px; font-weight: 600;">Get Started</a>
                <?php endif; ?>
            </div>
        </div>
    </div>
</nav>

<div class="container py-4">
