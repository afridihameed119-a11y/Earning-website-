<?php
/**
 * HAMEED ULLAH EARN - Admin Manual Withdrawals Approver
 */
require_once __DIR__ . '/header.php';

$success_msg = '';
$error_msg = '';

// Process manual payout action
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['withdraw_tx_id'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security token validation failed.";
    } else {
        $tx_id = intval($_POST['withdraw_tx_id']);
        $action = sanitize($_POST['action'] ?? ''); // 'approve' or 'reject'

        // Load transaction details
        $stmt = $pdo->prepare("SELECT * FROM transactions WHERE id = ? AND type = 'withdrawal' AND status = 'pending'");
        $stmt->execute([$tx_id]);
        $tx = $stmt->fetch();

        if (!$tx) {
            $error_msg = "Pending withdrawal request not found or already verified.";
        } else {
            $u_id = $tx['user_id'];
            $amt = $tx['amount'];

            // Fetch User details
            $stmt_usr = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt_usr->execute([$u_id]);
            $user_record = $stmt_usr->fetch();

            if ($action === 'approve') {
                // Confirm payout delivery
                $update_tx = $pdo->prepare("UPDATE transactions SET status = 'approved', description = 'Payout processed and transferred successfully' WHERE id = ?");
                $update_tx->execute([$tx_id]);

                // Create success notification
                $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Withdrawal Approved!', ?, NOW())");
                $not_msg = "Your withdrawal payout of Rs. " . number_format($amt, 2) . " has been successfully approved and transferred to your " . ucfirst($tx['method']) . " account.";
                $notif->execute([$u_id, $not_msg]);

                $success_msg = "Payout request marked as Approved! Receipt status updated.";
            } elseif ($action === 'reject') {
                if ($user_record) {
                    $pdo->beginTransaction();
                    try {
                        // 1. Mark transaction as rejected
                        $update_tx = $pdo->prepare("UPDATE transactions SET status = 'rejected', description = 'Payout Rejected. Funds returned to wallet balance.' WHERE id = ?");
                        $update_tx->execute([$tx_id]);

                        // 2. Return locked funds to user's wallet
                        $returned_bal = $user_record['balance'] + $amt;
                        $update_usr = $pdo->prepare("UPDATE users SET balance = ? WHERE id = ?");
                        $update_usr->execute([$returned_bal, $u_id]);

                        // 3. User notification
                        $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Withdrawal Rejected: Rs. ' + ?, ?, NOW())");
                        $not_msg = "Your withdrawal request of Rs. " . number_format($amt, 2) . " was rejected by Administrator. Locked funds have been safely returned to your wallet balance.";
                        $notif->execute([$u_id, $amt, $not_msg]);

                        $pdo->commit();
                        $success_msg = "Payout request successfully rejected. Locked funds have been returned to user's wallet.";
                    } catch (Exception $e) {
                        $pdo->rollBack();
                        $error_msg = "Database failure: " . $e->getMessage();
                    }
                } else {
                    $error_msg = "Recipient user record no longer exists. Could not return funds.";
                }
            }
        }
    }
}

// Fetch all pending withdrawal payout requests
$stmt_all_pends = $pdo->query("SELECT t.*, u.name as user_name, u.email as user_email FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.type = 'withdrawal' AND t.status = 'pending' ORDER BY t.created_at ASC");
$pending_withdrawals = $stmt_all_pends->fetchAll();
?>

<?php if (!empty($success_msg)): ?>
    <div class="alert alert-success alert-dismissible fade show" role="alert" style="border-radius: 12px;">
        <i class="fa-solid fa-circle-check me-2"></i> <?= e($success_msg) ?>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
<?php endif; ?>
<?php if (!empty($error_msg)): ?>
    <div class="alert alert-danger alert-dismissible fade show" role="alert" style="border-radius: 12px;">
        <i class="fa-solid fa-triangle-exclamation me-2"></i> <?= e($error_msg) ?>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
<?php endif; ?>

<div class="glass-panel p-4 mb-4">
    <h4 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-circle-minus text-primary me-2"></i> Audit Pending Withdrawals</h4>
    <p class="text-secondary small mb-4">Transfer the requested amount directly to the user's specified Easypaisa/Jazzcash account title, copy your sender receipt, and click approve to complete the transaction.</p>

    <?php if (empty($pending_withdrawals)): ?>
        <div class="text-center py-5">
            <div class="fs-1 text-secondary mb-3"><i class="fa-solid fa-circle-check text-success"></i></div>
            <p class="text-secondary mb-0">No pending withdrawals currently require verification. Excellent work!</p>
        </div>
    <?php else: ?>
        <div class="table-responsive">
            <table class="table table-dark table-striped align-middle mb-0" style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-color); font-size: 13px;">
                <thead>
                    <tr class="table-dark text-secondary small">
                        <th scope="col" class="ps-3">Recipient & Contact</th>
                        <th scope="col">Payment Mode</th>
                        <th scope="col">Mobile Number</th>
                        <th scope="col">Account Title</th>
                        <th scope="col">Payout Amount</th>
                        <th scope="col">Date Submitted</th>
                        <th scope="col" class="pe-3 text-end">Audit Payout</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($pending_withdrawals as $pw): ?>
                        <tr style="border-color: var(--border-color);">
                            <td class="ps-3">
                                <span class="fw-bold text-white"><?= e($pw['user_name']) ?></span>
                                <div class="text-secondary small" style="font-size: 11px;"><?= e($pw['user_email']) ?></div>
                            </td>
                            <td class="text-capitalize fw-bold"><?= e($pw['method']) ?></td>
                            <td class="text-warning fw-bold"><?= e($pw['account_number']) ?></td>
                            <td class="fw-bold text-white"><?= e($pw['account_name']) ?></td>
                            <td class="fw-bold text-danger"><?= format_pkr($pw['amount']) ?></td>
                            <td class="text-secondary small"><?= date('d M, Y H:i', strtotime($pw['created_at'])) ?></td>
                            <td class="pe-3 text-end">
                                <!-- Approve payout form -->
                                <form action="withdrawals.php" method="POST" class="d-inline" onsubmit="return confirm('Confirm you sent PKR <?= number_format($pw['amount'], 2) ?> to this user via EasyPaisa/JazzCash?');">
                                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                    <input type="hidden" name="withdraw_tx_id" value="<?= $pw['id'] ?>">
                                    <input type="hidden" name="action" value="approve">
                                    <button type="submit" class="btn btn-success btn-sm me-2" style="font-size: 11.5px; border-radius: 8px;">
                                        <i class="fa-solid fa-circle-check me-1"></i> Sent
                                    </button>
                                </form>

                                <!-- Reject payout form -->
                                <form action="withdrawals.php" method="POST" class="d-inline" onsubmit="return confirm('Reject this withdrawal request? Funds will return to user wallet.');">
                                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                    <input type="hidden" name="withdraw_tx_id" value="<?= $pw['id'] ?>">
                                    <input type="hidden" name="action" value="reject">
                                    <button type="submit" class="btn btn-outline-danger btn-sm" style="font-size: 11.5px; border-radius: 8px;">
                                        <i class="fa-solid fa-circle-xmark me-1"></i> Reject
                                    </button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
