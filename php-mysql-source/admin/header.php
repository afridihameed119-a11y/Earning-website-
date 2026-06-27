<?php
/**
 * HAMEED ULLAH EARN - Admin Area Header
 */
require_once __DIR__ . '/../config.php';

// Verify Admin Privileges
if (!isset($_SESSION['user_id']) || !isset($_SESSION['is_admin']) || !$_SESSION['is_admin']) {
    header("Location: ../login.php");
    exit();
}

$admin_name = $_SESSION['user_name'];
?>
<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HAMEED ULLAH EARN - Admin Control Suite</title>
    <!-- Google Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
    <!-- Bootstrap 5 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- FontAwesome Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Custom Style Assets (pointing relative up to asset base) -->
    <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body>

<nav class="navbar navbar-expand-lg navbar-dark bg-dark border-bottom border-warning sticky-top m-2" style="border-radius: 12px;">
    <div class="container-fluid">
        <a class="navbar-brand d-flex align-items-center" href="dashboard.php" style="font-family: 'Space Grotesk', sans-serif; font-weight:700;">
            <i class="fa-solid fa-user-shield text-warning me-2 animate-pulse"></i>
            <span>ADMIN</span> <span class="text-warning ms-1">PORTAL</span>
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#adminNavbar" aria-controls="adminNavbar" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="adminNavbar">
            <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                <li class="nav-item"><a class="nav-link custom-nav-link" href="dashboard.php"><i class="fa-solid fa-gauge me-1"></i> Dashboard</a></li>
                <li class="nav-item"><a class="nav-link custom-nav-link" href="users.php"><i class="fa-solid fa-users me-1"></i> Users</a></li>
                <li class="nav-item"><a class="nav-link custom-nav-link" href="deposits.php"><i class="fa-solid fa-circle-plus me-1"></i> Deposits</a></li>
                <li class="nav-item"><a class="nav-link custom-nav-link" href="withdrawals.php"><i class="fa-solid fa-circle-minus me-1"></i> Withdrawals</a></li>
                <li class="nav-item"><a class="nav-link custom-nav-link" href="settings.php"><i class="fa-solid fa-gears me-1"></i> Control Desk</a></li>
            </ul>
            <div class="d-flex align-items-center gap-3">
                <span class="text-secondary small">Hello, <strong><?= e($admin_name) ?></strong></span>
                <a href="../dashboard.php" class="btn btn-outline-warning btn-sm"><i class="fa-solid fa-circle-user me-1"></i> Exit Admin</a>
            </div>
        </div>
    </div>
</nav>

<div class="container py-4">
