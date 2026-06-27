<?php
/**
 * HAMEED ULLAH EARN - Maintenance Mode Fallback screen
 */
require_once __DIR__ . '/config.php';

// If maintenance is turned off, redirect back to index
if (!$settings['maintenance_mode']) {
    header("Location: index.php");
    exit();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HAMEED ULLAH EARN - Maintenance Underway</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="d-flex align-items-center min-vh-100">

<div class="container text-center">
    <div class="row justify-content-center">
        <div class="col-md-7 col-lg-5">
            <div class="glass-panel p-5">
                <div class="fs-1 text-warning mb-4 animate-pulse"><i class="fa-solid fa-screwdriver-wrench fa-spin-fast"></i></div>
                <h2 class="text-white fw-extrabold mb-3" style="font-family: 'Space Grotesk', sans-serif;">Scheduled Upgrades</h2>
                <p class="text-secondary mb-4">HAMEED ULLAH EARN is currently performing scheduled system architecture adjustments and database optimization. We will resume shortly. Thank you for your immense patience.</p>
                <div class="badge bg-warning text-dark px-3 py-2 fw-bold"><i class="fa-solid fa-shield-halved me-1"></i> Admin Team Audits in Progress</div>
                <div class="mt-4">
                    <a href="index.php" class="btn btn-outline-light btn-sm"><i class="fa-solid fa-rotate-right me-1"></i> Try Reconnecting</a>
                </div>
            </div>
        </div>
    </div>
</div>

</body>
</html>
