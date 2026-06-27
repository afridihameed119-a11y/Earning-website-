<?php
/**
 * HAMEED ULLAH EARN - Admin Manual Deposits Approver
 */
require_once __DIR__ . '/header.php';

$success_msg = '';
$error_msg = '';

// Process manual approval/rejection request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['deposit_tx_id'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security token validation failed.";
    } else {
        $tx_id = intval($_POST['deposit_tx_id']);
        $action = sanitize($_POST['action'] ?? ''); // 'approve' or 'reject'

        // Load transaction detail
        $stmt = $pdo->prepare("SELECT * FROM transactions WHERE id = ? AND type = 'deposit' AND status = 'pending'");
        $stmt->execute([$tx_id]);
        $tx = $stmt->fetch();

        if (!$tx) {
            $error_msg = "Pending deposit request not found or already verified.";
        } else {
            $u_id = $tx['user_id'];
            $amt = $tx['amount'];
            
            // Fetch User detail
            $stmt_usr = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt_usr->execute([$u_id]);
            $user_record = $stmt_usr->fetch();

            if ($action === 'approve') {
                if ($user_record) {
                    $pdo->beginTransaction();
                    try {
                        // 1. Mark deposit transaction as approved
                        $update_tx = $pdo->prepare("UPDATE transactions SET status = 'approved', description = 'Verified and Approved by Admin' WHERE id = ?");
                        $update_tx->execute([$tx_id]);

                        // 2. Add deposit cash to user wallet, award +100 XP
                        $new_bal = $user_record['balance'] + $amt;
                        $new_xp = $user_record['xp'] + 100;
                        
                        // Level progression
                        $new_lvl = $user_record['level'];
                        $xp_req = $new_lvl * 100;
                        if ($new_xp >= $xp_req) {
                            $new_xp -= $xp_req;
                            $new_lvl += 1;
                            $level_reward = $new_lvl * 5;
                            $new_bal += $level_reward;

                            // Level up tx logging
                            $tx_lvl = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'bonus', ?, 'system', 'approved', ?, NOW())");
                            $tx_lvl->execute([$u_id, $level_reward, "Level Up Reward! Reached Lvl $new_lvl"]);
                        }

                        $update_usr = $pdo->prepare("UPDATE users SET balance = ?, xp = ?, level = ? WHERE id = ?");
                        $update_usr->execute([$new_bal, $new_xp, $new_lvl, $u_id]);

                        // 3. User Success Notification
                        $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Deposit Approved! Rs. ' + ?, ?, NOW())");
                        $not_msg = "Your manual transfer receipt of Rs. " . number_format($amt, 2) . " via " . ucfirst($tx['method']) . " has been verified. Funds and +100 XP added to your wallet.";
                        $notif->execute([$u_id, $amt, $not_msg]);

                        // 4. Referral Affiliate commissions (10%)
                        if ($user_record['referred_by'] !== null) {
                            $referrer_id = $user_record['referred_by'];
                            
                            // Load referrer details
                            $stmt_ref = $pdo->prepare("SELECT balance, referral_earnings, level, xp, name FROM users WHERE id = ?");
                            $stmt_ref->execute([$referrer_id]);
                            $referrer = $stmt_ref->fetch();

                            if ($referrer) {
                                $bonus_p = $settings['referral_bonus_percent'];
                                $referral_bonus = floatval((($amt * $bonus_p) / 100));

                                $ref_new_bal = $referrer['balance'] + $referral_bonus;
                                $ref_new_earn = $referrer['referral_earnings'] + $referral_bonus;
                                $ref_new_xp = $referrer['xp'] + 50; // Referrer receives +50 XP on referred user's deposit

                                // Level progression for referrer
                                $ref_lvl = $referrer['level'];
                                $ref_xp_req = $ref_lvl * 100;
                                if ($ref_new_xp >= $ref_xp_req) {
                                    $ref_new_xp -= $ref_xp_req;
                                    $ref_lvl += 1;
                                    $ref_level_reward = $ref_lvl * 5;
                                    $ref_new_bal += $ref_level_reward;

                                    $tx_lvl = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'bonus', ?, 'system', 'approved', ?, NOW())");
                                    $tx_lvl->execute([$referrer_id, $ref_level_reward, "Level Up Reward! Reached Lvl $ref_lvl"]);
                                }

                                // Update Referrer
                                $update_ref = $pdo->prepare("UPDATE users SET balance = ?, referral_earnings = ?, xp = ?, level = ? WHERE id = ?");
                                $update_ref->execute([$ref_new_bal, $ref_new_earn, $ref_new_xp, $ref_lvl, $referrer_id]);

                                // Log referral credit transaction
                                $tx_ref_log = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'referral', ?, 'system', 'approved', ?, NOW())");
                                $tx_ref_log->execute([$referrer_id, $referral_bonus, "Referral Bonus: {$bonus_p}% of deposit made by {$user_record['name']}"]);

                                // Notify Referrer
                                $notif_ref = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Affiliate Reward Credited!', ?, NOW())");
                                $notif_ref->execute([$referrer_id, "You received a Rs. " . number_format($referral_bonus, 2) . " cash reward (10% commission) and +50 XP because your referral {$user_record['name']} verified their deposit!"]);
                            }
                        }

                        $pdo->commit();
                        $success_msg = "Deposit Request approved successfully! Users wallet credited.";
                    } catch (Exception $e) {
                        $pdo->rollBack();
                        $error_msg = "Database failure: " . $e->getMessage();
                    }
                } else {
                    $error_msg = "Depositing user record no longer exists on database.";
                }
            } elseif ($action === 'reject') {
                // Mark deposit as rejected
                $update_tx = $pdo->prepare("UPDATE transactions SET status = 'rejected', description = 'Receipt unverified or invalid. Rejected by Admin.' WHERE id = ?");
                $update_tx->execute([$tx_id]);

                // User Notification of rejection
                $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Deposit Rejected', ?, NOW())");
                $not_msg = "Your transfer receipt of Rs. " . number_format($amt, 2) . " via " . ucfirst($tx['method']) . " with TXID '{$tx['transaction_id']}' was rejected. Please verify the receipt details or contact support.";
                $notif->execute([$u_id, $not_msg]);

                $success_msg = "Deposit Request rejected. Notification sent to user.";
            }
        }
    }
}

// Fetch all pending manual deposit requests
$stmt_all_pend = $pdo->query("SELECT t.*, u.name as user_name, u.email as user_email FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.type = 'deposit' AND t.status = 'pending' ORDER BY t.created_at ASC");
$pending_deposits = $stmt_all_pend->fetchAll();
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
    <h4 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-circle-plus text-success me-2"></i> Audit Pending Deposits</h4>
    <p class="text-secondary small mb-4">Please log in to your EasyPaisa and JazzCash business applications to check and match the unique transaction reference IDs (TXID) before executing approvals.</p>

    <?php if (empty($pending_deposits)): ?>
        <div class="text-center py-5">
            <div class="fs-1 text-secondary mb-3"><i class="fa-solid fa-circle-check text-success"></i></div>
            <p class="text-secondary mb-0">No pending deposits currently require review. Great job!</p>
        </div>
    <?php else: ?>
        <div class="table-responsive">
            <table class="table table-dark table-striped align-middle mb-0" style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-color); font-size: 13.5px;">
                <thead>
                    <tr class="table-dark text-secondary small">
                        <th scope="col" class="ps-3">User & Contact</th>
                        <th scope="col">Mode</th>
                        <th scope="col">Receipt TXID</th>
                        <th scope="col">Transfer Amount</th>
                        <th scope="col">Date Submitted</th>
                        <th scope="col" class="pe-3 text-end">Audit Action</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($pending_deposits as $pd): ?>
                        <tr style="border-color: var(--border-color);">
                            <td class="ps-3">
                                <span class="fw-bold text-white"><?= e($pd['user_name']) ?></span>
                                <div class="text-secondary small" style="font-size: 11px;"><?= e($pd['user_email']) ?></div>
                            </td>
                            <td class="text-capitalize fw-bold"><?= e($pd['method']) ?></td>
                            <td class="text-warning fw-bold"><?= e($pd['transaction_id']) ?></td>
                            <td class="fw-bold text-success"><?= format_pkr($pd['amount']) ?></td>
                            <td class="text-secondary small"><?= date('d M, Y H:i', strtotime($pd['created_at'])) ?></td>
                            <td class="pe-3 text-end">
                                <!-- Approve form -->
                                <form action="deposits.php" method="POST" class="d-inline" onsubmit="return confirm('Confirm you verified this payment directly in your wallet app?');">
                                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                    <input type="hidden" name="deposit_tx_id" value="<?= $pd['id'] ?>">
                                    <input type="hidden" name="action" value="approve">
                                    <button type="submit" class="btn btn-success btn-sm me-2" style="font-size: 11.5px; border-radius: 8px;">
                                        <i class="fa-solid fa-circle-check me-1"></i> Approve
                                    </button>
                                </form>

                                <!-- Reject form -->
                                <form action="deposits.php" method="POST" class="d-inline" onsubmit="return confirm('Reject this deposit receipt? User will be notified.');">
                                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                    <input type="hidden" name="deposit_tx_id" value="<?= $pd['id'] ?>">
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
