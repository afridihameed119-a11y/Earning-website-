<?php
/**
 * HAMEED ULLAH EARN - Admin Users Manager
 */
require_once __DIR__ . '/header.php';

$success_msg = '';
$error_msg = '';

// 1. Process Ban/Unban Toggle request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['toggle_ban_user_id'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "CSRF Security validation failed.";
    } else {
        $u_id = intval($_POST['toggle_ban_user_id']);
        
        // Fetch user ban state
        $stmt = $pdo->prepare("SELECT is_banned, name FROM users WHERE id = ? AND is_admin = 0");
        $stmt->execute([$u_id]);
        $user_chk = $stmt->fetch();
        
        if (!$user_chk) {
            $error_msg = "User record not found.";
        } else {
            $new_ban_state = $user_chk['is_banned'] ? 0 : 1;
            $update = $pdo->prepare("UPDATE users SET is_banned = ? WHERE id = ?");
            $update->execute([$new_ban_state, $u_id]);
            
            $success_msg = "User '{$user_chk['name']}' has been successfully " . ($new_ban_state ? 'Suspended (Banned)' : 'Re-activated (Unbanned)') . ".";
        }
    }
}

// 2. Process Balance Edit Request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['edit_balance_user_id'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "CSRF verification failed.";
    } else {
        $u_id = intval($_POST['edit_balance_user_id']);
        $new_bal = floatval($_POST['new_balance'] ?? 0);

        // Fetch user current balance
        $stmt = $pdo->prepare("SELECT balance, name FROM users WHERE id = ? AND is_admin = 0");
        $stmt->execute([$u_id]);
        $user_chk = $stmt->fetch();

        if (!$user_chk) {
            $error_msg = "User record not found.";
        } else {
            $old_bal = $user_chk['balance'];
            
            // Update balance
            $update = $pdo->prepare("UPDATE users SET balance = ? WHERE id = ?");
            $update->execute([$new_bal, $u_id]);

            // Add Balance Adjustment ledger log
            $diff = $new_bal - $old_bal;
            $desc = "Admin balance adjustment: Rs. " . number_format($old_bal, 2) . " modified to Rs. " . number_format($new_bal, 2);
            
            $tx_stmt = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'bonus', ?, 'system', 'approved', ?, NOW())");
            $tx_stmt->execute([$u_id, $diff, $desc]);

            // Notify user
            $not_stmt = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Wallet Adjusted by Admin', ?, NOW())");
            $not_stmt->execute([$u_id, "Your wallet balance was updated from Rs. " . number_format($old_bal, 2) . " to Rs. " . number_format($new_bal, 2) . " by Administrator."]);

            $success_msg = "Wallet Balance for user '{$user_chk['name']}' successfully adjusted to " . format_pkr($new_bal);
        }
    }
}

// Fetch all standard users list
$stmt_all = $pdo->query("SELECT * FROM users WHERE is_admin = 0 ORDER BY created_at DESC");
$users_list = $stmt_all->fetchAll();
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
    <h4 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-users text-warning me-2"></i> Manage Network Users</h4>
    <p class="text-secondary small mb-4">Search, audit and manage users' status, level milestones, wallet balances, or toggle block states.</p>

    <?php if (empty($users_list)): ?>
        <p class="text-secondary text-center py-5 mb-0">No users registered on the system yet.</p>
    <?php else: ?>
        <div class="table-responsive">
            <table class="table table-dark table-striped align-middle mb-0" style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-color); font-size: 13.5px;">
                <thead>
                    <tr class="table-dark text-secondary small">
                        <th scope="col" class="ps-3">Name & Email</th>
                        <th scope="col">Invite Code</th>
                        <th scope="col">Level</th>
                        <th scope="col">Balance</th>
                        <th scope="col">Joined Date</th>
                        <th scope="col" class="pe-3 text-end">Administrative Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($users_list as $usr): ?>
                        <tr style="border-color: var(--border-color);">
                            <td class="ps-3">
                                <span class="fw-bold text-white"><?= e($usr['name']) ?></span>
                                <?php if ($usr['is_banned']): ?>
                                    <span class="badge bg-danger ms-1">Suspended</span>
                                <?php endif; ?>
                                <div class="text-secondary small" style="font-size: 11px;"><?= e($usr['email']) ?></div>
                            </td>
                            <td class="text-warning fw-bold"><?= e($usr['referral_code']) ?></td>
                            <td><span class="badge bg-warning text-dark px-2.5 py-1">Lvl <?= $usr['level'] ?></span></td>
                            <td class="fw-bold text-success"><?= format_pkr($usr['balance']) ?></td>
                            <td class="text-secondary small"><?= date('d M, Y', strtotime($usr['created_at'])) ?></td>
                            <td class="pe-3 text-end">
                                <!-- Edit Balance Trigger Modal -->
                                <button type="button" class="btn btn-outline-warning btn-sm me-2" data-bs-toggle="modal" data-bs-target="#editBalModal_<?= $usr['id'] ?>" style="font-size: 11px; border-radius: 8px;">
                                    <i class="fa-solid fa-wallet me-1"></i> Adjust Cash
                                </button>

                                <!-- Ban/Unban Trigger Toggle Form -->
                                <form action="users.php" method="POST" class="d-inline" onsubmit="return confirm('Are you sure you want to change user active status?');">
                                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                    <input type="hidden" name="toggle_ban_user_id" value="<?= $usr['id'] ?>">
                                    <button type="submit" class="btn <?= $usr['is_banned'] ? 'btn-success' : 'btn-danger' ?> btn-sm" style="font-size: 11px; border-radius: 8px;">
                                        <i class="fa-solid <?= $usr['is_banned'] ? 'fa-user-check' : 'fa-user-slash' ?> me-1"></i> <?= $usr['is_banned'] ? 'Unban' : 'Suspend' ?>
                                    </button>
                                </form>

                                <!-- Balance Adjust Modal -->
                                <div class="modal fade" id="editBalModal_<?= $usr['id'] ?>" tabindex="-1" aria-labelledby="editModalLabel" aria-hidden="true">
                                    <div class="modal-dialog modal-dialog-centered">
                                        <div class="modal-content text-start bg-dark text-white border border-secondary" style="border-radius: 16px;">
                                            <div class="modal-header border-secondary">
                                                <h5 class="modal-title fw-bold" id="editModalLabel">Adjust Cash: <?= e($usr['name']) ?></h5>
                                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                                            </div>
                                            <form action="users.php" method="POST">
                                                <div class="modal-body">
                                                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                                    <input type="hidden" name="edit_balance_user_id" value="<?= $usr['id'] ?>">
                                                    
                                                    <p class="text-secondary small">Current Balance: <strong><?= format_pkr($usr['balance']) ?></strong></p>
                                                    <div class="mb-3">
                                                        <label class="form-label text-secondary small">Specify New Balance (PKR)</label>
                                                        <div class="input-group">
                                                            <span class="input-group-text bg-transparent border-secondary text-secondary">Rs.</span>
                                                            <input type="number" name="new_balance" min="0" step="any" class="form-control bg-transparent border-secondary text-white" value="<?= floatval($usr['balance']) ?>" required>
                                                        </div>
                                                        <div class="form-text text-secondary small">Entering a value will rewrite the balance directly. The system automatically logs credit or debit adjustments.</div>
                                                    </div>
                                                </div>
                                                <div class="modal-footer border-secondary">
                                                    <button type="button" class="btn btn-outline-light" data-bs-dismiss="modal">Cancel</button>
                                                    <button type="submit" class="btn btn-warning fw-bold">Apply Changes</button>
                                                </div>
                                            </form>
                                        </div>
                                    </div>
                                </div>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
