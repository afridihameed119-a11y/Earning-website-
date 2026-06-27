<?php
/**
 * HAMEED ULLAH EARN - Secure Affiliate & Referral System
 */
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];

// Load user referral details
$stmt = $pdo->prepare("SELECT referral_code, referral_earnings FROM users WHERE id = ?");
$stmt->execute([$user_id]);
$user = $stmt->fetch();

if (!$user) {
    header("Location: logout.php");
    exit();
}

// Generate referral link dynamically
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https" : "http";
$domain = $_SERVER['HTTP_HOST'];
$referral_link = "{$protocol}://{$domain}/register.php?ref=" . e($user['referral_code']);

// Fetch list of users referred by this user
$stmt_ref = $pdo->prepare("SELECT name, level, created_at FROM users WHERE referred_by = ? ORDER BY created_at DESC");
$stmt_ref->execute([$user_id]);
$referred_users = $stmt_ref->fetchAll();
$referred_count = count($referred_users);

require_once __DIR__ . '/header.php';
?>

<div class="row g-4">
    <!-- Referral URL Copier Card -->
    <div class="col-lg-5">
        <div class="glass-panel p-4 h-100">
            <h4 class="text-white fw-bold mb-3" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-share-nodes text-warning me-2"></i> Affiliate System</h4>
            <p class="text-secondary small mb-4">Share your unique invite link with friends in Pakistan. When they sign up and verify their first deposit, you will instantly receive <strong><?= e($settings['referral_bonus_percent']) ?>%</strong> of their deposited funds directly as wallet cash!</p>

            <!-- Referral Link Copy Form -->
            <div class="mb-4">
                <label class="form-label text-secondary small">Your Referral Link</label>
                <div class="input-group">
                    <input type="text" id="ref-url" class="form-control bg-dark border-secondary text-white" value="<?= e($referral_link) ?>" readonly>
                    <button class="btn btn-outline-warning" id="copy-btn" onclick="copyReferralLink('ref-url')" style="border-radius: 0 10px 10px 0;"><i class="fa-regular fa-copy me-1"></i> Copy Link</button>
                </div>
            </div>

            <!-- Stats grid -->
            <div class="row g-3">
                <div class="col-6">
                    <div class="glass-panel p-3 text-center" style="background: rgba(255,255,255,0.02);">
                        <span class="text-secondary small d-block mb-1">TOTAL REFERRALS</span>
                        <h4 class="text-white fw-extrabold mb-0"><?= $referred_count ?> Friends</h4>
                    </div>
                </div>
                <div class="col-6">
                    <div class="glass-panel p-3 text-center" style="background: rgba(255,255,255,0.02);">
                        <span class="text-secondary small d-block mb-1">REFERRAL EARNINGS</span>
                        <h4 class="text-warning fw-extrabold mb-0"><?= format_pkr($user['referral_earnings']) ?></h4>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Referrals Network Report Table -->
    <div class="col-lg-7">
        <div class="glass-panel p-4 h-100">
            <h4 class="text-white fw-bold mb-4" style="font-family: 'Space Grotesk', sans-serif;"><i class="fa-solid fa-users text-warning me-2"></i> Referred Network (Downline)</h4>

            <?php if ($referred_count === 0): ?>
                <div class="text-center py-5">
                    <div class="fs-1 text-secondary mb-3"><i class="fa-solid fa-users-slash"></i></div>
                    <p class="text-secondary mb-0">Your referred downline network is empty. Copy your referral link above and share it on Facebook, WhatsApp and Telegram to start earning!</p>
                </div>
            <?php else: ?>
                <div class="table-responsive">
                    <table class="table table-dark table-striped align-middle mb-0" style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-color);">
                        <thead>
                            <tr class="table-dark text-secondary small">
                                <th scope="col" class="ps-3">Name</th>
                                <th scope="col">Level</th>
                                <th scope="col" class="pe-3">Registration Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($referred_users as $ref_u): ?>
                                <tr style="border-color: var(--border-color);">
                                    <td class="ps-3 fw-bold text-white"><?= e($ref_u['name']) ?></td>
                                    <td><span class="badge bg-warning text-dark px-2.5 py-1">Lvl <?= $ref_u['level'] ?></span></td>
                                    <td class="text-secondary pe-3" style="font-size: 13px;"><i class="fa-solid fa-calendar-day me-1"></i> <?= date('d M, Y', strtotime($ref_u['created_at'])) ?></td>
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
