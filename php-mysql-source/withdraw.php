<?php
/**
 * HAMEED ULLAH EARN - Secure Withdrawal Page
 */
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$success_msg = '';
$error_msg = '';

// Load Live User Balance
$stmt = $pdo->prepare("SELECT balance FROM users WHERE id = ?");
$stmt->execute([$user_id]);
$user_balance = $stmt->fetch()['balance'] ?? 0.00;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security token validation failed. Reload page.";
    } else {
        $amount = floatval($_POST['amount'] ?? 0);
        $method = sanitize($_POST['method'] ?? '');
        $account_number = sanitize($_POST['account_number'] ?? '');
        $account_name = sanitize($_POST['account_name'] ?? '');

        if ($amount < 10) {
            $error_msg = "Minimum cashout limit is Rs. 10.00 PKR.";
        } elseif ($amount > $user_balance) {
            $error_msg = "Insufficient wallet funds. Your current balance is " . format_pkr($user_balance);
        } elseif (empty($method) || ($method !== 'easypaisa' && $method !== 'jazzcash')) {
            $error_msg = "Please select a valid cashout channel.";
        } elseif (empty($account_number)) {
            $error_msg = "Please specify the mobile account number.";
        } elseif (empty($account_name)) {
            $error_msg = "Please provide the exact account registered title.";
        } else {
            // Process payout request
            // 1. Deduct balance from user wallet immediately to avoid double-spend exploits
            $new_balance = $user_balance - $amount;
            $update = $pdo->prepare("UPDATE users SET balance = ? WHERE id = ?");
            $update->execute([$new_balance, $user_id]);

            // 2. Insert pending transaction log
            $stmt_tx = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, account_number, account_name, status, description, created_at) VALUES (?, 'withdrawal', ?, ?, ?, ?, 'pending', ?, NOW())");
            
            $desc = "Cashout request of " . format_pkr($amount) . " to {$account_name} ({$account_number}) via " . ucfirst($method) . ". Pending Approval.";
            $stmt_tx->execute([$user_id, $amount, $method, $account_number, $account_name, $desc]);

            // 3. Log notification
            $stmt_notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Withdrawal Pending Approval', ?, NOW())");
            $stmt_notif->execute([$user_id, "Your payout request of " . format_pkr($amount) . " has been logged. Admin will process and send funds directly to your wallet shortly."]);

            // Refresh user balance state
            $user_balance = $new_balance;
            $success_msg = "Withdrawal request submitted successfully! Your funds are locked and will be sent shortly.";
        }
    }
}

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

<div class="row g-4 justify-content-center">
    <!-- Balance Summary Card -->
    <div class="col-lg-5">
        <div class="glass-panel p-4 text-center h-100 d-flex flex-column justify-content-center" style="background: linear-gradient(135deg, rgba(239, 68, 68, 0.05) 0%, rgba(10, 15, 29, 0.8) 100%);">
            <span class="text-secondary small fw-bold uppercase">CURRENT WALLET LEDGER</span>
            <h1 class="display-5 text-white fw-extrabold my-2" style="font-family: 'Space Grotesk', sans-serif;">
                <?= format_pkr($user_balance) ?>
            </h1>
            <p class="text-secondary small mb-4">Payout requests are thoroughly audited. Please review your mobile account numbers carefully to ensure funds are sent correctly.</p>

            <div class="d-flex align-items-center justify-content-center gap-3">
                <span class="text-secondary small"><i class="fa-solid fa-clock-rotate-left text-warning me-1"></i> Fast Payouts (1-2 Hours)</span>
                <span class="text-secondary small"><i class="fa-solid fa-shield text-success me-1"></i> Secure Channels</span>
            </div>
        </div>
    </div>

    <!-- Payout Form -->
    <div class="col-lg-7">
        <div class="glass-panel p-4 h-100">
            <h4 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-paper-plane text-warning me-2"></i> Request Wallet Cashout</h4>
            
            <form action="withdraw.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">

                <div class="row">
                    <!-- Cashout Amount -->
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-secondary small">Amount to Cashout (PKR)</label>
                        <div class="input-group">
                            <span class="input-group-text bg-transparent border-secondary text-secondary">Rs.</span>
                            <input type="number" name="amount" min="10" step="any" class="form-control bg-transparent border-secondary text-white" placeholder="Min. Rs. 10" required>
                        </div>
                    </div>

                    <!-- Payment Method -->
                    <div class="col-md-6 mb-3">
                        <label class="form-label text-secondary small">Payment Destination</label>
                        <div class="input-group">
                            <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-mobile-button"></i></span>
                            <select name="method" class="form-select bg-dark border-secondary text-white" required>
                                <option value="" disabled selected>-- Select Destination --</option>
                                <option value="easypaisa">EasyPaisa Account</option>
                                <option value="jazzcash">JazzCash Account</option>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- Account Mobile Number -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">EasyPaisa / JazzCash Account Number</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-phone"></i></span>
                        <input type="text" name="account_number" class="form-control bg-transparent border-secondary text-white" placeholder="e.g. 03XXXXXXXXX" required>
                    </div>
                    <div class="form-text text-secondary small mt-1">Input the correct 11 digit mobile number connected to your wallet.</div>
                </div>

                <!-- Account Registered Name -->
                <div class="mb-4">
                    <label class="form-label text-secondary small">Recipient Account Title</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-signature"></i></span>
                        <input type="text" name="account_name" class="form-control bg-transparent border-secondary text-white" placeholder="Full Account Name" required>
                    </div>
                    <div class="form-text text-secondary small mt-1">Input the exact name displayed in mobile apps (e.g. Ali Khan).</div>
                </div>

                <button type="submit" class="btn btn-warning w-100 py-2.5 fw-bold" style="border-radius: 12px;">
                    <i class="fa-solid fa-paper-plane me-2"></i> Submit Cashout Request
                </button>
            </form>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
