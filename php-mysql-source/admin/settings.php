<?php
/**
 * HAMEED ULLAH EARN - Admin Control Desk & Settings
 */
require_once __DIR__ . '/header.php';

$success_msg = '';
$error_msg = '';

// 1. Process Website Settings Update
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['update_web_settings'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security check failed.";
    } else {
        $m_mode = isset($_POST['maintenance_mode']) ? 1 : 0;
        $daily_b = floatval($_POST['daily_bonus_amount'] ?? 5.00);
        $ref_p = floatval($_POST['referral_bonus_percent'] ?? 10.00);
        $ep_num = sanitize($_POST['easypaisa_number'] ?? '');
        $ep_name = sanitize($_POST['easypaisa_name'] ?? '');
        $jc_num = sanitize($_POST['jazzcash_number'] ?? '');
        $jc_name = sanitize($_POST['jazzcash_name'] ?? '');

        if (empty($ep_num) || empty($ep_name) || empty($jc_num) || empty($jc_name)) {
            $error_msg = "Payment details can not be empty.";
        } else {
            // Update settings table
            $update = $pdo->prepare("UPDATE settings SET maintenance_mode = ?, daily_bonus_amount = ?, referral_bonus_percent = ?, easypaisa_number = ?, easypaisa_name = ?, jazzcash_number = ?, jazzcash_name = ? WHERE id = 1");
            $update->execute([$m_mode, $daily_b, $ref_p, $ep_num, $ep_name, $jc_num, $jc_name]);

            // Refresh settings cache
            $settings = get_system_settings($pdo);
            $success_msg = "System configuration settings updated successfully!";
        }
    }
}

// 2. Process Add New Task Request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['add_new_task'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "Security validation failed.";
    } else {
        $title = sanitize($_POST['task_title'] ?? '');
        $reward = floatval($_POST['task_reward'] ?? 5);
        $type = sanitize($_POST['task_type'] ?? 'daily');
        $url = sanitize($_POST['task_url'] ?? '');

        if (empty($title) || empty($url)) {
            $error_msg = "Please fill out task title and link URL.";
        } else {
            $stmt = $pdo->prepare("INSERT INTO tasks (title, reward, type, url, is_active) VALUES (?, ?, ?, ?, 1)");
            $stmt->execute([$title, $reward, $type, $url]);
            $success_msg = "New microtask '{$title}' created successfully!";
        }
    }
}

// 3. Process Task Status Toggle
if (isset($_GET['toggle_task_id'])) {
    $tsk_id = intval($_GET['toggle_task_id']);
    
    // Fetch current state
    $stmt = $pdo->prepare("SELECT is_active, title FROM tasks WHERE id = ?");
    $stmt->execute([$tsk_id]);
    $tsk = $stmt->fetch();
    
    if ($tsk) {
        $new_st = $tsk['is_active'] ? 0 : 1;
        $update = $pdo->prepare("UPDATE tasks SET is_active = ? WHERE id = ?");
        $update->execute([$new_st, $tsk_id]);
        $success_msg = "Task '{$tsk['title']}' status changed to " . ($new_st ? 'Active' : 'Inactive');
    }
}

// 4. Process Custom System Broadcast
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['send_broadcast'])) {
    $csrf = $_POST['csrf_token'] ?? '';
    if (!validate_csrf($csrf)) {
        $error_msg = "CSRF failed.";
    } else {
        $title = sanitize($_POST['broadcast_title'] ?? '');
        $msg = sanitize($_POST['broadcast_message'] ?? '');

        if (empty($title) || empty($msg)) {
            $error_msg = "Broadcast title and message can not be empty.";
        } else {
            // Null user_id means "broadcast to everyone"
            $stmt = $pdo->prepare("INSERT INTO notifications (user_id, title, message, created_at) VALUES (NULL, ?, ?, NOW())");
            $stmt->execute([$title, $msg]);
            $success_msg = "Announcement broadcasted successfully to all platform members!";
        }
    }
}

// Fetch list of all tasks
$stmt_tsk = $pdo->query("SELECT * FROM tasks ORDER BY id DESC");
$tasks_list = $stmt_tsk->fetchAll();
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

<div class="row g-4">
    <!-- Web Settings Panel -->
    <div class="col-lg-6">
        <div class="glass-panel p-4 h-100">
            <h5 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-sliders text-warning me-2"></i> System Configuration</h5>
            
            <form action="settings.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                <input type="hidden" name="update_web_settings" value="1">

                <div class="form-check form-switch mb-3 text-start">
                    <input class="form-check-input" type="checkbox" id="mMode" name="maintenance_mode" <?= $settings['maintenance_mode'] ? 'checked' : '' ?>>
                    <label class="form-check-label text-warning fw-bold" for="mMode">Emergency Maintenance Mode</label>
                    <div class="form-text text-secondary small">Enabling maintenance lock shuts off normal public user sessions and redirects everyone to index or maintenance.</div>
                </div>

                <div class="row">
                    <div class="col-6 mb-3">
                        <label class="form-label text-secondary small">Daily Bonus (Rs.)</label>
                        <input type="number" step="any" name="daily_bonus_amount" class="form-control bg-transparent border-secondary text-white" value="<?= floatval($settings['daily_bonus_amount']) ?>" required>
                    </div>
                    <div class="col-6 mb-3">
                        <label class="form-label text-secondary small">Referral Bonus (%)</label>
                        <input type="number" step="any" name="referral_bonus_percent" class="form-control bg-transparent border-secondary text-white" value="<?= floatval($settings['referral_bonus_percent']) ?>" required>
                    </div>
                </div>

                <div class="border-top border-secondary my-3 pt-3">
                    <label class="form-label text-warning small fw-bold">Official EasyPaisa Details</label>
                    <div class="row">
                        <div class="col-6 mb-2">
                            <input type="text" name="easypaisa_number" class="form-control bg-transparent border-secondary text-white" placeholder="EasyPaisa Number" value="<?= e($settings['easypaisa_number']) ?>" required>
                        </div>
                        <div class="col-6 mb-2">
                            <input type="text" name="easypaisa_name" class="form-control bg-transparent border-secondary text-white" placeholder="EasyPaisa Name Title" value="<?= e($settings['easypaisa_name']) ?>" required>
                        </div>
                    </div>
                </div>

                <div class="border-top border-secondary my-3 pt-3 mb-4">
                    <label class="form-label text-danger small fw-bold">Official JazzCash Details</label>
                    <div class="row">
                        <div class="col-6 mb-2">
                            <input type="text" name="jazzcash_number" class="form-control bg-transparent border-secondary text-white" placeholder="JazzCash Number" value="<?= e($settings['jazzcash_number']) ?>" required>
                        </div>
                        <div class="col-6 mb-2">
                            <input type="text" name="jazzcash_name" class="form-control bg-transparent border-secondary text-white" placeholder="JazzCash Name Title" value="<?= e($settings['jazzcash_name']) ?>" required>
                        </div>
                    </div>
                </div>

                <button type="submit" class="btn btn-warning w-100 py-2.5 fw-bold" style="border-radius: 10px;">
                    <i class="fa-solid fa-floppy-disk me-1"></i> Save Configuration Setup
                </button>
            </form>
        </div>
    </div>

    <!-- Broadcasting Desk Panel -->
    <div class="col-lg-6">
        <div class="glass-panel p-4 h-100">
            <h5 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-bullhorn text-warning me-2"></i> System Broadcasting Desk</h5>
            
            <form action="settings.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                <input type="hidden" name="send_broadcast" value="1">

                <div class="mb-3">
                    <label class="form-label text-secondary small">Broadcast Title / Subject</label>
                    <input type="text" name="broadcast_title" class="form-control bg-transparent border-secondary text-white" placeholder="e.g., App update! Rs. 10 Free Bonus Added." required>
                </div>

                <div class="mb-4">
                    <label class="form-label text-secondary small">Broadcast Message</label>
                    <textarea name="broadcast_message" class="form-control bg-transparent border-secondary text-white" rows="5" placeholder="Enter broadcast message description..." required></textarea>
                </div>

                <button type="submit" class="btn btn-outline-warning w-100 py-2.5 fw-bold" style="border-radius: 10px;">
                    <i class="fa-solid fa-paper-plane me-1"></i> Broadcast Announcement
                </button>
            </form>
        </div>
    </div>
</div>

<!-- Task Manager Card Row -->
<div class="row g-4 mt-2">
    <div class="col-lg-5">
        <div class="glass-panel p-4 h-100">
            <h5 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-puzzle-piece text-warning me-2"></i> Create Microtask</h5>
            
            <form action="settings.php" method="POST">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                <input type="hidden" name="add_new_task" value="1">

                <div class="mb-3">
                    <label class="form-label text-secondary small">Task Title</label>
                    <input type="text" name="task_title" class="form-control bg-transparent border-secondary text-white" placeholder="e.g. Follow Earn Page on TikTok" required>
                </div>

                <div class="row">
                    <div class="col-6 mb-3">
                        <label class="form-label text-secondary small">Task Reward (PKR)</label>
                        <input type="number" step="any" min="0.1" name="task_reward" class="form-control bg-transparent border-secondary text-white" value="5.00" required>
                    </div>
                    <div class="col-6 mb-3">
                        <label class="form-label text-secondary small">Task Category</label>
                        <select name="task_type" class="form-select bg-dark border-secondary text-white" required>
                            <option value="daily">Daily Subscriptions</option>
                            <option value="offer">Affiliate Offers</option>
                        </select>
                    </div>
                </div>

                <div class="mb-4">
                    <label class="form-label text-secondary small">Subscription / Offer URL Link</label>
                    <input type="url" name="task_url" class="form-control bg-transparent border-secondary text-white" placeholder="https://youtube.com/channel" required>
                </div>

                <button type="submit" class="btn btn-warning w-100 py-2.5 fw-bold" style="border-radius: 10px;">
                    <i class="fa-solid fa-circle-plus me-1"></i> Create Microtask
                </button>
            </form>
        </div>
    </div>

    <!-- Active Tasks Ledger List -->
    <div class="col-lg-7">
        <div class="glass-panel p-4 h-100">
            <h5 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-list-check text-warning me-2"></i> System Tasks Control</h5>
            
            <?php if (empty($tasks_list)): ?>
                <p class="text-secondary text-center py-5 mb-0">No microtasks registered on the database yet.</p>
            <?php else: ?>
                <div class="table-responsive">
                    <table class="table table-dark table-striped align-middle mb-0" style="font-size: 13px;">
                        <thead>
                            <tr class="text-secondary small">
                                <th>Task Title</th>
                                <th>Category</th>
                                <th>Reward</th>
                                <th class="text-end">Status Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($tasks_list as $tsk): ?>
                                <tr>
                                    <td>
                                        <strong class="text-white"><?= e($tsk['title']) ?></strong>
                                        <div class="small"><a href="<?= e($tsk['url']) ?>" target="_blank" class="text-secondary text-decoration-none" style="font-size: 10px;"><i class="fa-solid fa-arrow-up-right-from-square me-1"></i> Open URL link</a></div>
                                    </td>
                                    <td class="text-capitalize"><?= e($tsk['type']) ?></td>
                                    <td class="fw-bold text-success">Rs. <?= number_format($tsk['reward'], 2) ?></td>
                                    <td class="text-end">
                                        <a href="settings.php?toggle_task_id=<?= $tsk['id'] ?>" class="btn <?= $tsk['is_active'] ? 'btn-success' : 'btn-outline-danger' ?> btn-sm" style="font-size: 11px; border-radius: 8px;">
                                            <i class="fa-solid <?= $tsk['is_active'] ? 'fa-eye' : 'fa-eye-slash' ?> me-1"></i> <?= $tsk['is_active'] ? 'Active' : 'Disabled' ?>
                                        </a>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/footer.php'; ?>
