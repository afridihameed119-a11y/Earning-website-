<?php
/**
 * HAMEED ULLAH EARN - Secure Deposit Page
 */
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$success_msg = '';
$error_msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security token validation failed.";
    } else {
        $amount = floatval($_POST['amount'] ?? 0);
        $method = sanitize($_POST['method'] ?? '');
        $txid = sanitize($_POST['transaction_id'] ?? '');

        if ($amount < 10) {
            $error_msg = "Minimum deposit amount is Rs. 10.00 PKR.";
        } elseif (empty($method) || ($method !== 'easypaisa' && $method !== 'jazzcash')) {
            $error_msg = "Please select a valid payment channel.";
        } elseif (empty($txid)) {
            $error_msg = "Please submit the payment Transaction ID (TXID).";
        } else {
            // Verify if TXID is already submitted to avoid duplicates
            $stmt_chk = $pdo->prepare("SELECT id FROM transactions WHERE transaction_id = ?");
            $stmt_chk->execute([$txid]);
            if ($stmt_chk->fetch()) {
                $error_msg = "This Transaction ID (TXID) has already been submitted for review.";
            } else {
                // Register pending deposit transaction request
                $stmt_tx = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, transaction_id, status, description, created_at) VALUES (?, 'deposit', ?, ?, ?, 'pending', ?, NOW())");
                
                $desc = "Manual Deposit Request of " . format_pkr($amount) . " via " . ucfirst($method) . ". Pending Verification.";
                $stmt_tx->execute([$user_id, $amount, $method, $txid, $desc]);

                // Create system alert notification
                $stmt_notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Deposit Pending verification', ?, NOW())");
                $stmt_notif->execute([$user_id, "Your deposit request of " . format_pkr($amount) . " with TXID '{$txid}' has been registered. Our admin team will verify it within 1-2 hours."]);

                $success_msg = "Deposit Request registered successfully! Your transaction ID is being verified.";
            }
        }
    }
}

// Fetch active settings for numbers
$settings = get_system_settings($pdo);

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
    <div class="col-lg-6">
        <div class="glass-panel p-4 h-100">
            <h4 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-building-columns text-warning me-2"></i> Cash Transfer Details</h4>
            <p class="text-secondary small mb-4">Please transfer the desired amount to one of the mobile wallets listed below, copy your Transaction Receipt ID (TXID), and submit the form on the right side.</p>

            <!-- EasyPaisa Wallet details -->
            <div class="glass-panel p-3 mb-3 border-warning" style="background: rgba(245, 158, 11, 0.04); border-color: rgba(245, 158, 11, 0.25);">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <span class="badge bg-success px-3 py-1 text-white fw-bold"><i class="fa-solid fa-mobile-screen-button me-1"></i> EasyPaisa Wallet</span>
                    <span class="text-success fw-bold small">Direct P2P Transfer</span>
                </div>
                <div class="text-white mb-1">Number: <strong class="fs-5 text-warning"><?= e($settings['easypaisa_number']) ?></strong></div>
                <div class="text-secondary small">Account Title: <strong><?= e($settings['easypaisa_name']) ?></strong></div>
            </div>

            <!-- JazzCash Wallet details -->
            <div class="glass-panel p-3 mb-4" style="background: rgba(59, 130, 246, 0.04); border-color: rgba(59, 130, 246, 0.2);">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <span class="badge bg-danger px-3 py-1 text-white fw-bold"><i class="fa-solid fa-mobile-screen-button me-1"></i> JazzCash Wallet</span>
                    <span class="text-primary fw-bold small">Direct P2P Transfer</span>
                </div>
                <div class="text-white mb-1">Number: <strong class="fs-5 text-warning"><?= e($settings['jazzcash_number']) ?></strong></div>
                <div class="text-secondary small">Account Title: <strong><?= e($settings['jazzcash_name']) ?></strong></div>
            </div>

            <div class="alert alert-dark border-secondary text-secondary small py-2 px-3 mb-0" style="border-radius: 10px;">
                <i class="fa-solid fa-circle-info text-warning me-2"></i> <strong>Important:</strong> Minimum deposit is Rs. 10.00 PKR. Please do not submit fake Transaction IDs, otherwise your account will be instantly banned by our automated firewalls.
            </div>
        </div>
    </div>

    <!-- Deposit Verification Form -->
    <div class="col-lg-6">
        <div class="glass-panel p-4 h-100">
            <h4 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-file-invoice-dollar text-warning me-2"></i> Submit Payment Receipt</h4>
            
            <form action="deposit.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">

                <!-- Amount -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">Deposit Amount (PKR)</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary">Rs.</span>
                        <input type="number" name="amount" min="10" step="any" class="form-control bg-transparent border-secondary text-white" placeholder="Minimum Rs. 10" value="<?= e($_POST['amount'] ?? '') ?>" required>
                    </div>
                </div>

                <!-- Payment Method -->
                <div class="mb-3">
                    <label class="form-label text-secondary small">Payment Gateway used</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-building"></i></span>
                        <select name="method" class="form-select bg-dark border-secondary text-white" required>
                            <option value="" disabled selected>-- Select Method --</option>
                            <option value="easypaisa">EasyPaisa (Mobile Wallet)</option>
                            <option value="jazzcash">JazzCash (Mobile Wallet)</option>
                        </select>
                    </div>
                </div>

                <!-- Transaction ID (TXID) -->
                <div class="mb-4">
                    <label class="form-label text-secondary small">Transaction ID (TXID)</label>
                    <div class="input-group">
                        <span class="input-group-text bg-transparent border-secondary text-secondary"><i class="fa-solid fa-hashtag"></i></span>
                        <input type="text" name="transaction_id" class="form-control bg-transparent border-secondary text-white" placeholder="Enter Receipt TXID" value="<?= e($_POST['transaction_id'] ?? '') ?>" required>
                    </div>
                    <div class="form-text text-secondary small mt-1">Submit the unique transaction serial key received in SMS (e.g., 9012847161).</div>
                </div>

                <button type="submit" class="btn btn-warning w-100 py-2.5 fw-bold" style="border-radius: 12px;">
                    <i class="fa-solid fa-circle-check me-2"></i> Verify Receipt ID
                </button>
            </form>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
