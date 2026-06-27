<?php
/**
 * HAMEED ULLAH EARN - Interactive User Dashboard
 */
require_once __DIR__ . '/config.php';

// Redirect if not signed in
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$success_msg = '';
$error_msg = '';

// Load Live User Data
$stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
$stmt->execute([$user_id]);
$user = $stmt->fetch();

if (!$user) {
    header("Location: logout.php");
    exit();
}

// 1. Process Daily Check-in Bonus Request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['claim_daily_bonus'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security check failed. Refresh page and try again.";
    } else {
        $now = new DateTime();
        $can_claim = true;
        
        if ($user['daily_bonus_claimed_at'] !== null) {
            $last_claim = new DateTime($user['daily_bonus_claimed_at']);
            $interval = $now->diff($last_claim);
            $total_hours = ($interval->days * 24) + $interval->h;
            
            if ($total_hours < 24) {
                $can_claim = false;
                $remaining_hours = 23 - $interval->h;
                $remaining_minutes = 59 - $interval->i;
                $error_msg = "Bonus already claimed today! Please try again in {$remaining_hours}h {$remaining_minutes}m.";
            }
        }
        
        if ($can_claim) {
            $bonus_amount = $settings['daily_bonus_amount'];
            $new_balance = $user['balance'] + $bonus_amount;
            $new_xp = $user['xp'] + 25; // 25 XP for claiming daily bonus
            
            // Check Level Up!
            $new_level = $user['level'];
            $xp_needed = $new_level * 100;
            if ($new_xp >= $xp_needed) {
                $new_xp -= $xp_needed;
                $new_level += 1;
                $gift_reward = $new_level * 5; // Level Up gift
                $new_balance += $gift_reward;
                
                // Add Level Up Transaction
                $tx_lvl = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'bonus', ?, 'system', 'approved', ?, NOW())");
                $tx_lvl->execute([$user_id, $gift_reward, "Level Up Reward! Reached Lvl $new_level"]);
            }
            
            // Update User Profile
            $update = $pdo->prepare("UPDATE users SET balance = ?, xp = ?, level = ?, daily_bonus_claimed_at = NOW() WHERE id = ?");
            $update->execute([$new_balance, $new_xp, $new_level, $user_id]);
            
            // Add Transaction Log
            $tx = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'bonus', ?, 'system', 'approved', 'Claimed Daily Check-in Bonus', NOW())");
            $tx->execute([$user_id, $bonus_amount]);

            // Add Notification
            $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Daily Bonus Claimed!', ?, NOW())");
            $notif->execute([$user_id, "Congratulations! You claimed your daily bonus of " . format_pkr($bonus_amount) . " and received +25 XP!"]);

            // Refresh user data
            $stmt->execute([$user_id]);
            $user = $stmt->fetch();
            $success_msg = "Daily Bonus of " . format_pkr($bonus_amount) . " claimed successfully! +25 XP Added.";
        }
    }
}

// 2. Process Lucky Spin Wheel Request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['spin_lucky_wheel'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security validation failed. Reload page.";
    } else {
        // Cost rules: spins cost Rs. 5 from wallet
        $spin_cost = 5.00;
        if ($user['balance'] < $spin_cost) {
            $error_msg = "You need at least Rs. 5.00 in your wallet to spin the Lucky Wheel.";
        } else {
            // Pick weighted rewards
            $rewards = [
                0.50 => 30,  // 0.50 PKR (30% weight)
                2.00 => 40,  // 2.00 PKR (40% weight)
                5.00 => 15,  // 5.00 PKR (15% weight)
                10.00 => 10, // 10.00 PKR (10% weight)
                25.00 => 4,  // 25.00 PKR (4% weight)
                100.00 => 1  // 100.00 PKR Jackpot (1% weight)
            ];
            
            $rand = rand(1, 100);
            $cumulative = 0;
            $won_amount = 2.00; // default
            
            foreach ($rewards as $amt => $weight) {
                $cumulative += $weight;
                if ($rand <= $cumulative) {
                    $won_amount = $amt;
                    break;
                }
            }

            // Deduct spin cost and add winnings
            $net_diff = $won_amount - $spin_cost;
            $new_balance = $user['balance'] + $net_diff;
            $new_xp = $user['xp'] + 15; // +15 XP for spin

            // Check level progression
            $new_level = $user['level'];
            $xp_needed = $new_level * 100;
            if ($new_xp >= $xp_needed) {
                $new_xp -= $xp_needed;
                $new_level += 1;
                $gift_reward = $new_level * 5;
                $new_balance += $gift_reward;
                
                $tx_lvl = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'bonus', ?, 'system', 'approved', ?, NOW())");
                $tx_lvl->execute([$user_id, $gift_reward, "Level Up Reward! Reached Lvl $new_level"]);
            }

            // Save updates
            $update = $pdo->prepare("UPDATE users SET balance = ?, xp = ?, level = ? WHERE id = ?");
            $update->execute([$new_balance, $new_xp, $new_level, $user_id]);

            // Save Transactions
            $tx = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'spin', ?, 'system', 'approved', ?, NOW())");
            $tx->execute([$user_id, $won_amount, "Lucky Wheel Winnings (Spin Cost: Rs. 5.00)"]);

            // Send notification
            $notif = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Lucky Wheel Result!', ?, NOW())");
            $notif->execute([$user_id, "You spun the Lucky Wheel for Rs. 5.00 and won " . format_pkr($won_amount) . "! +15 XP credited."]);

            // Refresh user data
            $stmt->execute([$user_id]);
            $user = $stmt->fetch();
            $success_msg = "Lucky Wheel spun! You spent Rs. 5.00 and won " . format_pkr($won_amount) . "! +15 XP credited.";
        }
    }
}

// 3. Process Task Completion Claims
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['claim_task_id'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security authentication failed.";
    } else {
        $task_id = intval($_POST['claim_task_id']);
        
        // Fetch task
        $stmt_task = $pdo->prepare("SELECT * FROM tasks WHERE id = ? AND is_active = 1");
        $stmt_task->execute([$task_id]);
        $task_record = $stmt_task->fetch();
        
        if (!$task_record) {
            $error_msg = "This microtask is not available or has been disabled.";
        } else {
            // Check if already completed
            $stmt_comp = $pdo->prepare("SELECT id FROM task_completions WHERE user_id = ? AND task_id = ?");
            $stmt_comp->execute([$user_id, $task_id]);
            if ($stmt_comp->fetch()) {
                $error_msg = "You have already completed this task.";
            } else {
                // Log Completion
                $ins_comp = $pdo->prepare("INSERT INTO task_completions (user_id, task_id, completed_at) VALUES (?, ?, NOW())");
                $ins_comp->execute([$user_id, $task_id]);
                
                // Credit User wallet
                $task_reward = $task_record['reward'];
                $new_balance = $user['balance'] + $task_reward;
                $new_xp = $user['xp'] + 40; // +40 XP for task completion

                // Level up mechanics
                $new_level = $user['level'];
                $xp_needed = $new_level * 100;
                if ($new_xp >= $xp_needed) {
                    $new_xp -= $xp_needed;
                    $new_level += 1;
                    $gift_reward = $new_level * 5;
                    $new_balance += $gift_reward;
                    
                    $tx_lvl = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'bonus', ?, 'system', 'approved', ?, NOW())");
                    $tx_lvl->execute([$user_id, $gift_reward, "Level Up Reward! Reached Lvl $new_level"]);
                }

                $update_usr = $pdo->prepare("UPDATE users SET balance = ?, xp = ?, level = ? WHERE id = ?");
                $update_usr->execute([$new_balance, $new_xp, $new_level, $user_id]);

                // Log Transaction
                $tx_tsk = $pdo->prepare("INSERT INTO transactions (user_id, type, amount, method, status, description, created_at) VALUES (?, 'task', ?, 'system', 'approved', ?, NOW())");
                $tx_tsk->execute([$user_id, $task_reward, "Completed microtask: " . $task_record['title']]);

                // Create Notification
                $notif_tsk = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (?, 'Microtask Credited!', ?, NOW())");
                $notif_tsk->execute([$user_id, "You earned " . format_pkr($task_reward) . " for completing task: '{$task_record['title']}'. +40 XP added."]);

                // Refresh data
                $stmt->execute([$user_id]);
                $user = $stmt->fetch();
                $success_msg = "Task rewards of " . format_pkr($task_reward) . " credited successfully! +40 XP added.";
            }
        }
    }
}

// Fetch active tasks
$stmt_all_tasks = $pdo->query("SELECT * FROM tasks WHERE is_active = 1");
$tasks = $stmt_all_tasks->fetchAll();

// Fetch already completed task ids for this user
$stmt_comps = $pdo->prepare("SELECT task_id FROM task_completions WHERE user_id = ?");
$stmt_comps->execute([$user_id]);
$completed_task_ids = $stmt_comps->fetchAll(PDO::FETCH_COLUMN);

// Fetch recent notifications (latest 5)
$stmt_notif = $pdo->prepare("SELECT * FROM notifications WHERE user_id IS NULL OR user_id = ? ORDER BY created_at DESC LIMIT 5");
$stmt_notif->execute([$user_id]);
$notifications = $stmt_notif->fetchAll();

// Calculate XP percentage
$xp_requirement = $user['level'] * 100;
$xp_percent = min(100, round(($user['xp'] / $xp_requirement) * 100));

require_once __DIR__ . '/header.php';
?>

<!-- Info Alerts -->
<?php if (!empty($success_msg)): ?>
    <div class="alert alert-success alert-dismissible fade show" role="alert" style="border-radius: 12px;">
        <i class="fa-solid fa-circle-check me-2"></i> <?= e($success_msg) ?>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
<?php endif; ?>
<?php if (!empty($error_msg)): ?>
    <div class="alert alert-danger alert-dismissible fade show" role="alert" style="border-radius: 12px;">
        <i class="fa-solid fa-circle-exclamation me-2"></i> <?= e($error_msg) ?>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
<?php endif; ?>

<div class="row g-4">
    <!-- Main Left Column -->
    <div class="col-lg-8">
        <!-- Wallet & XP Panel -->
        <div class="glass-panel p-4 mb-4 wallet-card">
            <div class="row align-items-center">
                <div class="col-md-6 mb-3 mb-md-0 text-center text-md-start">
                    <span class="text-secondary small fw-semibold uppercase tracking-wide">AVAILABLE WALLET FUNDS</span>
                    <h1 class="display-5 text-white fw-extrabold mb-1" style="font-family: 'Space Grotesk', sans-serif;">
                        <?= format_pkr($user['balance']) ?>
                    </h1>
                    <span class="text-warning small"><i class="fa-solid fa-gift me-1"></i> Total Referrals Earned: <?= format_pkr($user['referral_earnings']) ?></span>
                </div>
                <div class="col-md-6 border-start border-secondary ps-md-4">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="fw-bold text-white fs-6">Level Milestone</span>
                        <span class="badge bg-warning text-dark px-3 py-1 fs-6">Lvl <?= $user['level'] ?></span>
                    </div>
                    <div class="progress bg-dark mb-1" style="height: 14px; border-radius: 20px;">
                        <div class="progress-bar bg-warning progress-bar-striped progress-bar-animated" role="progressbar" style="width: <?= $xp_percent ?>%" aria-valuenow="<?= $user['xp'] ?>" aria-valuemin="0" aria-valuemax="<?= $xp_requirement ?>"></div>
                    </div>
                    <div class="d-flex justify-content-between text-secondary small">
                        <span>XP: <?= $user['xp'] ?> / <?= $xp_requirement ?></span>
                        <span><?= $xp_percent ?>% Completed</span>
                    </div>
                </div>
            </div>
            
            <div class="d-flex flex-wrap justify-content-center justify-content-md-start gap-3 mt-4 border-top border-secondary pt-3">
                <a href="deposit.php" class="btn btn-warning px-4" style="border-radius: 10px; font-weight: 600;"><i class="fa-solid fa-plus me-1"></i> Add Funds</a>
                <a href="withdraw.php" class="btn btn-outline-light px-4" style="border-radius: 10px; font-weight: 600;"><i class="fa-solid fa-money-bill-transfer me-1"></i> Request Payout</a>
                
                <!-- Daily check-in button -->
                <form action="dashboard.php" method="POST" class="d-inline">
                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                    <button type="submit" name="claim_daily_bonus" class="btn btn-dark border border-warning text-warning px-4" style="border-radius: 10px; font-weight: 600;">
                        <i class="fa-solid fa-calendar-check me-1"></i> Collect Daily Reward (+Rs. <?= $settings['daily_bonus_amount'] ?>)
                    </button>
                </form>
            </div>
        </div>

        <!-- Tasks Matrix Section -->
        <div class="glass-panel p-4 mb-4">
            <h4 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-list-check text-warning me-2"></i> Available Microtasks</h4>
            
            <ul class="nav nav-tabs border-secondary mb-3" id="taskTab" role="tablist">
                <li class="nav-item" role="presentation">
                    <button class="nav-link active text-white" id="daily-tab" data-bs-toggle="tab" data-bs-target="#daily-tasks-pane" type="button" role="tab" aria-controls="daily-tasks-pane" aria-selected="true" style="background: transparent;">Daily Subscriptions</button>
                </li>
                <li class="nav-item" role="presentation">
                    <button class="nav-link text-white" id="offer-tab" data-bs-toggle="tab" data-bs-target="#offer-tasks-pane" type="button" role="tab" aria-controls="offer-tasks-pane" aria-selected="false" style="background: transparent;">Affiliate Offers</button>
                </li>
            </ul>

            <div class="tab-content" id="taskTabContent">
                <!-- Daily Tasks -->
                <div class="tab-pane fade show active" id="daily-tasks-pane" role="tabpanel" aria-labelledby="daily-tab">
                    <?php 
                    $daily_tasks = array_filter($tasks, fn($t) => $t['type'] === 'daily');
                    if (empty($daily_tasks)): 
                    ?>
                        <p class="text-secondary text-center py-4 mb-0">No active daily tasks right now. Check back soon!</p>
                    <?php else: ?>
                        <div class="d-flex flex-column gap-3">
                            <?php foreach ($daily_tasks as $tsk): 
                                $done = in_array($tsk['id'], $completed_task_ids);
                            ?>
                                <div class="glass-panel p-3 d-flex flex-wrap align-items-center justify-content-between" style="background: rgba(255,255,255,0.02); border-color: <?= $done ? 'rgba(16, 185, 129, 0.2)' : 'var(--border-color)' ?>">
                                    <div class="d-flex align-items-center gap-3">
                                        <div class="fs-3 <?= $done ? 'text-success' : 'text-warning' ?>">
                                            <i class="<?= $done ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-play' ?>"></i>
                                        </div>
                                        <div>
                                            <h6 class="text-white fw-bold mb-1"><?= e($tsk['title']) ?></h6>
                                            <span class="badge bg-warning text-dark">Rs. <?= number_format($tsk['reward'], 2) ?> PKR</span>
                                        </div>
                                    </div>
                                    <div class="d-flex gap-2 mt-2 mt-md-0">
                                        <a href="<?= e($tsk['url']) ?>" target="_blank" class="btn btn-outline-light btn-sm px-3" style="border-radius: 8px;"><i class="fa-solid fa-arrow-up-right-from-square me-1"></i> Visit URL</a>
                                        
                                        <?php if ($done): ?>
                                            <button class="btn btn-success btn-sm px-3 disabled" style="border-radius: 8px;"><i class="fa-solid fa-check"></i> Completed</button>
                                        <?php else: ?>
                                            <form action="dashboard.php" method="POST" class="d-inline">
                                                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                                <input type="hidden" name="claim_task_id" value="<?= $tsk['id'] ?>">
                                                <button type="submit" class="btn btn-warning btn-sm px-3" style="border-radius: 8px;">Claim Reward</button>
                                            </form>
                                        <?php endif; ?>
                                    </div>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>
                </div>

                <!-- Affiliate Offers -->
                <div class="tab-pane fade" id="offer-tasks-pane" role="tabpanel" aria-labelledby="offer-tab">
                    <?php 
                    $offer_tasks = array_filter($tasks, fn($t) => $t['type'] === 'offer');
                    if (empty($offer_tasks)): 
                    ?>
                        <p class="text-secondary text-center py-4 mb-0">No active partner offers right now. Check back soon!</p>
                    <?php else: ?>
                        <div class="d-flex flex-column gap-3">
                            <?php foreach ($offer_tasks as $tsk): 
                                $done = in_array($tsk['id'], $completed_task_ids);
                            ?>
                                <div class="glass-panel p-3 d-flex flex-wrap align-items-center justify-content-between" style="background: rgba(255,255,255,0.02); border-color: <?= $done ? 'rgba(16, 185, 129, 0.2)' : 'var(--border-color)' ?>">
                                    <div class="d-flex align-items-center gap-3">
                                        <div class="fs-3 <?= $done ? 'text-success' : 'text-warning' ?>">
                                            <i class="<?= $done ? 'fa-solid fa-square-poll-vertical' : 'fa-solid fa-puzzle-piece' ?>"></i>
                                        </div>
                                        <div>
                                            <h6 class="text-white fw-bold mb-1"><?= e($tsk['title']) ?></h6>
                                            <span class="badge bg-warning text-dark">Rs. <?= number_format($tsk['reward'], 2) ?> PKR</span>
                                        </div>
                                    </div>
                                    <div class="d-flex gap-2 mt-2 mt-md-0">
                                        <a href="<?= e($tsk['url']) ?>" target="_blank" class="btn btn-outline-light btn-sm px-3" style="border-radius: 8px;"><i class="fa-solid fa-arrow-up-right-from-square me-1"></i> Get Link</a>
                                        
                                        <?php if ($done): ?>
                                            <button class="btn btn-success btn-sm px-3 disabled" style="border-radius: 8px;"><i class="fa-solid fa-check"></i> Credited</button>
                                        <?php else: ?>
                                            <form action="dashboard.php" method="POST" class="d-inline">
                                                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                                <input type="hidden" name="claim_task_id" value="<?= $tsk['id'] ?>">
                                                <button type="submit" class="btn btn-warning btn-sm px-3" style="border-radius: 8px;">Claim Reward</button>
                                            </form>
                                        <?php endif; ?>
                                    </div>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>
                </div>
            </div>
        </div>
    </div>

    <!-- Right Side Sidebar -->
    <div class="col-lg-4">
        <!-- Interactive Lucky Spin Panel -->
        <div class="glass-panel p-4 mb-4 text-center">
            <h5 class="text-white fw-bold mb-1" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-circle-radiation text-warning me-1"></i> Lucky Spin Wheel</h5>
            <p class="text-secondary small mb-3">Costs Rs. 5.00 per spin. Win up to Rs. 100 Cash Jackpot!</p>
            
            <div class="spin-wheel-pin"></div>
            <div id="spin-wheel" class="spin-wheel-container mb-3" style="width: 200px; height: 200px; border-width: 4px;">
                <div class="spin-wheel-center" id="spin-btn" style="width: 46px; height: 46px; border-width: 2px; font-size: 11px;">SPIN</div>
            </div>

            <form action="dashboard.php" method="POST" id="spin-form">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                <input type="hidden" name="spin_lucky_wheel" value="1">
                <button type="button" class="btn btn-warning w-100 fw-bold py-2 px-3 mb-2" id="trigger-spin-btn" style="border-radius: 10px;">
                    <i class="fa-solid fa-circle-notch fa-spin-fast me-1 d-none" id="loader-spin"></i> Trigger Spin Wheel
                </button>
            </form>
            <p class="text-secondary small mb-0"><i class="fa-solid fa-info-circle text-primary me-1"></i> +15 XP credited on every spin.</p>
        </div>

        <!-- Dynamic Announcement Stream -->
        <div class="glass-panel p-4 mb-4">
            <h5 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-bullhorn text-warning me-2"></i> System Activity Stream</h5>
            
            <?php if (empty($notifications)): ?>
                <p class="text-secondary small mb-0">No new announcements received today.</p>
            <?php else: ?>
                <div class="d-flex flex-column gap-3">
                    <?php foreach ($notifications as $n): ?>
                        <div class="pb-2 border-bottom border-secondary last-border-none">
                            <span class="text-warning small fw-bold d-block mb-1"><?= e($n['title']) ?></span>
                            <span class="text-secondary small d-block mb-1"><?= e($n['message']) ?></span>
                            <span class="text-muted small" style="font-size: 10px;"><i class="fa-solid fa-clock me-1"></i> <?= date('d M, Y H:i', strtotime($n['created_at'])) ?></span>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', () => {
    const triggerSpinBtn = document.getElementById('trigger-spin-btn');
    const wheel = document.getElementById('spin-wheel');
    const spinForm = document.getElementById('spin-form');
    const spinLoader = document.getElementById('loader-spin');

    if (triggerSpinBtn && wheel && spinForm) {
        triggerSpinBtn.addEventListener('click', () => {
            // Check wallet balance from PHP view limit (visual feedback)
            const userBalance = <?= floatval($user['balance']) ?>;
            if (userBalance < 5.0) {
                alert("You do not have enough wallet balance (min. Rs. 5.00) to spin.");
                return;
            }

            triggerSpinBtn.disabled = true;
            if (spinLoader) spinLoader.classList.remove('d-none');
            
            // Random degrees calculation
            const rotation = 2000 + Math.floor(Math.random() * 360);
            wheel.style.transform = `rotate(${rotation}deg)`;
            
            setTimeout(() => {
                spinForm.submit();
            }, 4500); // Wait for animation to finish then submit post
        });
    }
});
</script>

<?php require_once __DIR__ . '/footer.php'; ?>
