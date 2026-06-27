<?php
/**
 * HAMEED ULLAH EARN - Admin Dashboard Analytics
 */
require_once __DIR__ . '/header.php';

// Fetch key metrics
try {
    // Total users count
    $stmt = $pdo->query("SELECT COUNT(*) as u_count FROM users WHERE is_admin = 0");
    $total_users = $stmt->fetch()['u_count'] ?? 0;

    // Total banned users
    $stmt = $pdo->query("SELECT COUNT(*) as b_count FROM users WHERE is_banned = 1");
    $banned_users = $stmt->fetch()['b_count'] ?? 0;

    // Deposits metrics
    $stmt = $pdo->query("SELECT SUM(amount) as total FROM transactions WHERE type='deposit' AND status='approved'");
    $approved_deposits = $stmt->fetch()['total'] ?? 0.00;
    
    $stmt = $pdo->query("SELECT SUM(amount) as total FROM transactions WHERE type='deposit' AND status='pending'");
    $pending_deposits = $stmt->fetch()['total'] ?? 0.00;

    // Withdrawals metrics
    $stmt = $pdo->query("SELECT SUM(amount) as total FROM transactions WHERE type='withdrawal' AND status='approved'");
    $approved_withdrawals = $stmt->fetch()['total'] ?? 0.00;
    
    $stmt = $pdo->query("SELECT SUM(amount) as total FROM transactions WHERE type='withdrawal' AND status='pending'");
    $pending_withdrawals = $stmt->fetch()['total'] ?? 0.00;

    // Referral credits disbursed
    $stmt = $pdo->query("SELECT SUM(amount) as total FROM transactions WHERE type='referral'");
    $referral_disbursed = $stmt->fetch()['total'] ?? 0.00;

    // Recent transactions (latest 5)
    $stmt = $pdo->query("SELECT t.*, u.name as user_name FROM transactions t JOIN users u ON t.user_id = u.id ORDER BY t.created_at DESC LIMIT 5");
    $recent_transactions = $stmt->fetchAll();

    // Recent Users (latest 5)
    $stmt = $pdo->query("SELECT * FROM users WHERE is_admin = 0 ORDER BY created_at DESC LIMIT 5");
    $recent_users = $stmt->fetchAll();

} catch (Exception $e) {
    die("Database audit failed: " . $e->getMessage());
}
?>

<div class="row align-items-center mb-4">
    <div class="col-md-6">
        <h3 class="text-white fw-bold mb-1" style="font-family: 'Space Grotesk', sans-serif;">Admin Control Desk</h3>
        <p class="text-secondary small mb-0">Monitor network users, approve cash transactions and configure application settings.</p>
    </div>
</div>

<!-- Analytics Metrics Row -->
<div class="row g-3 mb-4">
    <!-- Total Users -->
    <div class="col-md-3">
        <div class="glass-panel p-3 text-center">
            <span class="text-secondary small d-block mb-1">REGISTERED USERS</span>
            <h3 class="text-white fw-extrabold mb-1"><?= number_format($total_users) ?></h3>
            <span class="text-danger small" style="font-size: 11px;"><i class="fa-solid fa-user-slash me-1"></i> <?= $banned_users ?> Accounts Banned</span>
        </div>
    </div>
    <!-- Total Deposits -->
    <div class="col-md-3">
        <div class="glass-panel p-3 text-center">
            <span class="text-secondary small d-block mb-1">DEPOSITS APPROVED</span>
            <h3 class="text-success fw-extrabold mb-1"><?= format_pkr($approved_deposits) ?></h3>
            <span class="text-warning small" style="font-size: 11px;"><i class="fa-solid fa-clock me-1"></i> <?= format_pkr($pending_deposits) ?> Pending</span>
        </div>
    </div>
    <!-- Total Payouts -->
    <div class="col-md-3">
        <div class="glass-panel p-3 text-center">
            <span class="text-secondary small d-block mb-1">PAYOUTS APPROVED</span>
            <h3 class="text-primary fw-extrabold mb-1"><?= format_pkr($approved_withdrawals) ?></h3>
            <span class="text-warning small" style="font-size: 11px;"><i class="fa-solid fa-clock me-1"></i> <?= format_pkr($pending_withdrawals) ?> Pending</span>
        </div>
    </div>
    <!-- Total Referral Credits -->
    <div class="col-md-3">
        <div class="glass-panel p-3 text-center">
            <span class="text-secondary small d-block mb-1">REFERRAL CREDITS</span>
            <h3 class="text-warning fw-extrabold mb-1"><?= format_pkr($referral_disbursed) ?></h3>
            <span class="text-success small" style="font-size: 11px;"><i class="fa-solid fa-circle-check me-1"></i> Disbursed Automatically</span>
        </div>
    </div>
</div>

<div class="row g-4">
    <!-- Recent Transaction Log -->
    <div class="col-lg-7">
        <div class="glass-panel p-4 h-100">
            <div class="d-flex align-items-center justify-content-between mb-3">
                <h5 class="text-white fw-bold mb-0" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-receipt text-warning me-2"></i> Recent Transaction Ledger</h5>
                <a href="deposits.php" class="btn btn-outline-warning btn-sm" style="font-size: 11px;">View All</a>
            </div>

            <?php if (empty($recent_transactions)): ?>
                <p class="text-secondary text-center py-4 mb-0">No transaction records logged on system database yet.</p>
            <?php else: ?>
                <div class="table-responsive">
                    <table class="table table-dark table-striped align-middle mb-0" style="font-size: 13px;">
                        <thead>
                            <tr class="text-secondary small">
                                <th>User</th>
                                <th>Type</th>
                                <th>Amount</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($recent_transactions as $tx): ?>
                                <tr>
                                    <td>
                                        <strong class="text-white"><?= e($tx['user_name']) ?></strong>
                                        <div class="text-secondary small" style="font-size: 10px;"><?= e($tx['transaction_id'] ?? 'N/A') ?></div>
                                    </td>
                                    <td><span class="badge bg-secondary text-capitalize"><?= e($tx['type']) ?></span></td>
                                    <td class="fw-bold <?= $tx['type'] === 'withdrawal' ? 'text-danger' : 'text-success' ?>"><?= format_pkr($tx['amount']) ?></td>
                                    <td>
                                        <?php
                                        $st = $tx['status'];
                                        $st_class = 'bg-secondary';
                                        if ($st === 'approved') $st_class = 'bg-success';
                                        elseif ($st === 'pending') $st_class = 'bg-warning text-dark';
                                        elseif ($st === 'rejected') $st_class = 'bg-danger';
                                        ?>
                                        <span class="badge <?= $st_class ?>"><?= e($st) ?></span>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </div>
    </div>

    <!-- Recent Registration Log -->
    <div class="col-lg-5">
        <div class="glass-panel p-4 h-100">
            <h5 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-users text-warning me-2"></i> Recent User Registration</h5>
            
            <?php if (empty($recent_users)): ?>
                <p class="text-secondary text-center py-4 mb-0">No users registered on system yet.</p>
            <?php else: ?>
                <div class="d-flex flex-column gap-3">
                    <?php foreach ($recent_users as $ru): ?>
                        <div class="d-flex align-items-center justify-content-between pb-2 border-bottom border-secondary last-border-none">
                            <div>
                                <strong class="text-white d-block" style="font-size: 14px;"><?= e($ru['name']) ?></strong>
                                <span class="text-secondary small" style="font-size: 11px;"><?= e($ru['email']) ?></span>
                            </div>
                            <div class="text-end">
                                <span class="badge bg-warning text-dark">Lvl <?= $ru['level'] ?></span>
                                <div class="text-muted small" style="font-size: 9px;"><i class="fa-solid fa-clock me-1"></i> <?= date('d M', strtotime($ru['created_at'])) ?></div>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
