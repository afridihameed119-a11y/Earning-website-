<?php
/**
 * HAMEED ULLAH EARN - Transaction ledger logs
 */
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];

// Fetch transaction history of this user
$stmt = $pdo->prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC");
$stmt->execute([$user_id]);
$transactions = $stmt->fetchAll();
$tx_count = count($transactions);

require_once __DIR__ . '/header.php';
?>

<div class="glass-panel p-4 mb-4">
    <h4 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-clock-rotate-left text-warning me-2"></i> Financial Transaction History</h4>
    <p class="text-secondary small mb-4">View and track all deposit receipts, withdrawal payouts, microtask credits, level bonuses, and spin rewards on your account.</p>

    <?php if ($tx_count === 0): ?>
        <div class="text-center py-5">
            <div class="fs-1 text-secondary mb-3"><i class="fa-solid fa-wallet"></i></div>
            <p class="text-secondary mb-0">No financial history recorded on your wallet yet.</p>
        </div>
    <?php else: ?>
        <div class="table-responsive">
            <table class="table table-dark table-striped align-middle mb-0" style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-color);">
                <thead>
                    <tr class="table-dark text-secondary small">
                        <th scope="col" class="ps-3">Transaction ID</th>
                        <th scope="col">Type</th>
                        <th scope="col">Payment Mode</th>
                        <th scope="col">Amount</th>
                        <th scope="col">Status</th>
                        <th scope="col" class="pe-3">Date</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($transactions as $tx): ?>
                        <tr style="border-color: var(--border-color);">
                            <td class="ps-3">
                                <span class="fw-bold text-white"><?= e($tx['transaction_id'] ?? 'TXN_' . $tx['id']) ?></span>
                                <div class="text-secondary small" style="font-size: 11px;"><?= e($tx['description']) ?></div>
                            </td>
                            <td>
                                <?php
                                $type = $tx['type'];
                                $badge_class = 'bg-secondary text-white';
                                if ($type === 'deposit') $badge_class = 'bg-info text-dark';
                                elseif ($type === 'withdrawal') $badge_class = 'bg-primary text-white';
                                elseif ($type === 'bonus') $badge_class = 'bg-success text-white';
                                elseif ($type === 'task') $badge_class = 'bg-warning text-dark';
                                elseif ($type === 'spin') $badge_class = 'bg-danger text-white';
                                elseif ($type === 'referral') $badge_class = 'bg-light text-dark';
                                ?>
                                <span class="badge <?= $badge_class ?> text-capitalize px-2 py-1"><?= e($type) ?></span>
                            </td>
                            <td class="text-white text-capitalize"><?= e($tx['method']) ?></td>
                            <td class="fw-bold <?= $tx['type'] === 'withdrawal' ? 'text-danger' : 'text-success' ?>">
                                <?= $tx['type'] === 'withdrawal' ? '-' : '+' ?><?= format_pkr($tx['amount']) ?>
                            </td>
                            <td>
                                <?php
                                $status = $tx['status'];
                                $st_class = 'bg-secondary text-white';
                                if ($status === 'approved') $st_class = 'bg-success text-white';
                                elseif ($status === 'pending') $st_class = 'bg-warning text-dark';
                                elseif ($status === 'rejected') $st_class = 'bg-danger text-white';
                                ?>
                                <span class="badge <?= $st_class ?> text-capitalize px-2 py-1"><?= e($status) ?></span>
                            </td>
                            <td class="text-secondary pe-3" style="font-size: 12px;"><i class="fa-solid fa-clock me-1"></i> <?= date('d M, Y H:i', strtotime($tx['created_at'])) ?></td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
