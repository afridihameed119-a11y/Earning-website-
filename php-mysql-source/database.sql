-- HAMEED ULLAH EARN - Database Schema Script
-- Relational MySQL Schema with indexes and constraints

CREATE DATABASE IF NOT EXISTS `hameed_ullah_earn` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `hameed_ullah_earn`;

-- 1. App Settings Table
CREATE TABLE IF NOT EXISTS `settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `maintenance_mode` TINYINT(1) DEFAULT 0,
  `daily_bonus_amount` DECIMAL(10,2) DEFAULT 5.00,
  `referral_bonus_percent` DECIMAL(10,2) DEFAULT 10.00,
  `easypaisa_number` VARCHAR(20) NOT NULL,
  `easypaisa_name` VARCHAR(100) NOT NULL,
  `jazzcash_number` VARCHAR(20) NOT NULL,
  `jazzcash_name` VARCHAR(100) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Settings
INSERT INTO `settings` (`id`, `maintenance_mode`, `daily_bonus_amount`, `referral_bonus_percent`, `easypaisa_number`, `easypaisa_name`, `jazzcash_number`, `jazzcash_name`) 
VALUES (1, 0, 5.00, 10.00, '03081234567', 'HAMEED ULLAH', '03129876543', 'HAMEED ULLAH OFFICIAL')
ON DUPLICATE KEY UPDATE `id`=`id`;

-- 2. Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `balance` DECIMAL(12,2) DEFAULT 0.00,
  `referral_code` VARCHAR(15) NOT NULL UNIQUE,
  `referred_by` INT DEFAULT NULL,
  `referral_earnings` DECIMAL(12,2) DEFAULT 0.00,
  `level` INT DEFAULT 1,
  `xp` INT DEFAULT 0,
  `badges` TEXT DEFAULT NULL, -- comma separated badge names
  `daily_bonus_claimed_at` TIMESTAMP NULL DEFAULT NULL,
  `is_banned` TINYINT(1) DEFAULT 0,
  `is_admin` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_referred_by` (`referred_by`),
  INDEX `idx_email` (`email`),
  CONSTRAINT `fk_users_referrer` FOREIGN KEY (`referred_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Admin (Password: admin123, pre-hashed using PASSWORD_DEFAULT)
-- password_hash('admin123', PASSWORD_DEFAULT) is approx '$2y$10$y60pW3q.tYyVnQn7qV070uQeX7W9G4tAorB45z2pSNoqE0pM5VfT6'
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `balance`, `referral_code`, `referred_by`, `level`, `is_admin`, `created_at`)
VALUES (1, 'Hameed Ullah', 'admin@hameedearn.com', '$2y$10$y60pW3q.tYyVnQn7qV070uQeX7W9G4tAorB45z2pSNoqE0pM5VfT6', 10000.00, 'HAMEED1', NULL, 10, 1, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE `id`=`id`;

-- 3. Transactions Table
CREATE TABLE IF NOT EXISTS `transactions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `type` ENUM('deposit', 'withdrawal', 'bonus', 'task', 'spin', 'referral') NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `method` ENUM('easypaisa', 'jazzcash', 'system') NOT NULL,
  `account_number` VARCHAR(50) DEFAULT NULL,
  `account_name` VARCHAR(100) DEFAULT NULL,
  `transaction_id` VARCHAR(100) DEFAULT NULL, -- payment receipts (TXID)
  `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  `description` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_user_transactions` (`user_id`),
  INDEX `idx_status` (`status`),
  CONSTRAINT `fk_transactions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Tasks Table
CREATE TABLE IF NOT EXISTS `tasks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `reward` DECIMAL(10,2) NOT NULL,
  `type` ENUM('daily', 'offer') DEFAULT 'daily',
  `url` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Default Tasks
INSERT INTO `tasks` (`id`, `title`, `reward`, `type`, `url`, `is_active`) VALUES
(1, 'Subscribe to HAMEED ULLAH Official Youtube', 15.00, 'daily', 'https://youtube.com', 1),
(2, 'Join Earn Telegram Community Channel', 10.00, 'daily', 'https://telegram.org', 1),
(3, 'Watch Ad Video & Rate App', 8.00, 'daily', 'https://google.com', 1),
(4, 'Complete Partner Survey Offer', 35.00, 'offer', 'https://google.com', 1),
(5, 'Install Partner App (Quiz Master)', 50.00, 'offer', 'https://google.com', 1)
ON DUPLICATE KEY UPDATE `id`=`id`;

-- 5. User Task Completions Table
CREATE TABLE IF NOT EXISTS `task_completions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `task_id` INT NOT NULL,
  `completed_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `unique_user_task` (`user_id`, `task_id`),
  CONSTRAINT `fk_completions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_completions_task` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Notifications Table
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT DEFAULT NULL, -- NULL means broadcast to "all users"
  `title` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_user_notif` (`user_id`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Initial Welcome Notification
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `is_read`, `created_at`) 
VALUES (1, NULL, 'Welcome to HAMEED ULLAH EARN', 'Start earning now by doing Lucky Spins, Daily Tasks and sharing your Referral Link with friends!', 0, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE `id`=`id`;
