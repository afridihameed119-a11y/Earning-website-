/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  balance: number; // in PKR
  referralCode: string;
  referredBy: string | null;
  referralEarnings: number;
  level: number;
  xp: number;
  badges: string[];
  dailyBonusClaimedAt: string | null;
  isBanned: boolean;
  isAdmin: boolean;
  createdAt: string;
  completedTaskIds?: number[];
}

export type SystemSettings = AppSettings;
export type LeaderboardEntry = User;

export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: 'deposit' | 'withdrawal' | 'bonus' | 'task' | 'spin' | 'referral';
  amount: number;
  method: 'easypaisa' | 'jazzcash' | 'system';
  accountNumber?: string;
  accountName?: string;
  transactionId?: string; // payment tx receipt id for deposits
  status: 'pending' | 'approved' | 'rejected';
  description: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  reward: number; // in PKR
  type: 'daily' | 'offer';
  url: string;
  isActive: boolean;
}

export interface UserTaskCompletion {
  userId: string;
  taskId: string;
  completedAt: string;
}

export interface Notification {
  id: string;
  userId: string; // 'all' or specific userId
  title: string;
  message: string;
  createdAt: string;
  isRead?: boolean;
}

export interface AppSettings {
  maintenanceMode: boolean;
  dailyBonusAmount: number;
  referralBonusPercent: number; // e.g. 10% of deposit or fixed reward
  easyPaisaNumber: string;
  easyPaisaName: string;
  jazzCashNumber: string;
  jazzCashName: string;
}

export interface AuthResponse {
  user: Omit<User, 'passwordHash'>;
  token: string;
}
