/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { User, Transaction, Task, UserTaskCompletion, Notification, AppSettings } from './src/types';

const app = express();
const PORT = 3000;
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial default database structure
interface DatabaseSchema {
  users: User[];
  transactions: Transaction[];
  tasks: Task[];
  completions: UserTaskCompletion[];
  notifications: Notification[];
  settings: AppSettings;
}

const DEFAULT_SETTINGS: AppSettings = {
  maintenanceMode: false,
  dailyBonusAmount: 5, // 5 PKR
  referralBonusPercent: 10, // 10% of referred user's deposits as cash bonus
  easyPaisaNumber: '03081234567',
  easyPaisaName: 'HAMEED ULLAH',
  jazzCashNumber: '03129876543',
  jazzCashName: 'HAMEED ULLAH OFFICIAL'
};

const DEFAULT_TASKS: Task[] = [
  { id: 't1', title: 'Subscribe to HAMEED ULLAH Official Youtube', reward: 15, type: 'daily', url: 'https://youtube.com', isActive: true },
  { id: 't2', title: 'Join Earn Telegram Community Channel', reward: 10, type: 'daily', url: 'https://telegram.org', isActive: true },
  { id: 't3', title: 'Watch Ad Video & Rate App', reward: 8, type: 'daily', url: 'https://google.com', isActive: true },
  { id: 't4', title: 'Complete Partner Survey Offer', reward: 35, type: 'offer', url: 'https://google.com', isActive: true },
  { id: 't5', title: 'Install Partner App (Quiz Master)', reward: 50, type: 'offer', url: 'https://google.com', isActive: true }
];

const MOCK_USERS: User[] = [
  {
    id: 'u1',
    name: 'Ali Khan',
    email: 'ali@gmail.com',
    passwordHash: hashPassword('user123'),
    balance: 550,
    referralCode: 'ALIKHAN5',
    referredBy: null,
    referralEarnings: 80,
    level: 4,
    xp: 320,
    badges: ['Bronze Partner', 'Early Bird', 'Spin Champion'],
    dailyBonusClaimedAt: null,
    isBanned: false,
    isAdmin: false,
    createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'u2',
    name: 'Bilal Afridi',
    email: 'bilal@gmail.com',
    passwordHash: hashPassword('user123'),
    balance: 1200,
    referralCode: 'BILAL123',
    referredBy: 'ALIKHAN5',
    referralEarnings: 150,
    level: 6,
    xp: 540,
    badges: ['Bronze Partner', 'Silver Partner', 'Task Master'],
    dailyBonusClaimedAt: null,
    isBanned: false,
    isAdmin: false,
    createdAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'u3',
    name: 'Aisha Bibi',
    email: 'aisha@gmail.com',
    passwordHash: hashPassword('user123'),
    balance: 45,
    referralCode: 'AISHA77',
    referredBy: null,
    referralEarnings: 0,
    level: 1,
    xp: 40,
    badges: ['Newbie'],
    dailyBonusClaimedAt: null,
    isBanned: false,
    isAdmin: false,
    createdAt: new Date().toISOString()
  }
];

const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx1',
    userId: 'u1',
    userName: 'Ali Khan',
    userEmail: 'ali@gmail.com',
    type: 'deposit',
    amount: 500,
    method: 'easypaisa',
    transactionId: 'EP847192837',
    status: 'approved',
    description: 'Manual Easypaisa Deposit Approved',
    createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'tx2',
    userId: 'u2',
    userName: 'Bilal Afridi',
    userEmail: 'bilal@gmail.com',
    type: 'deposit',
    amount: 1000,
    method: 'jazzcash',
    transactionId: 'JC948123746',
    status: 'approved',
    description: 'Manual Jazzcash Deposit Approved',
    createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'tx3',
    userId: 'u2',
    userName: 'Bilal Afridi',
    userEmail: 'bilal@gmail.com',
    type: 'withdrawal',
    amount: 200,
    method: 'easypaisa',
    accountNumber: '03445556677',
    accountName: 'Bilal Afridi',
    status: 'approved',
    description: 'Easypaisa Cashout Approved',
    createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString()
  }
];

// Load or initialize Database
function getDatabase(): DatabaseSchema {
  if (!fs.existsSync(DB_PATH)) {
    const adminUser: User = {
      id: 'admin_id',
      name: 'Hameed Ullah',
      email: 'admin@hameedearn.com',
      passwordHash: hashPassword('admin123'),
      balance: 100000,
      referralCode: 'HAMEED1',
      referredBy: null,
      referralEarnings: 0,
      level: 10,
      xp: 1000,
      badges: ['Founder', 'System Administrator'],
      dailyBonusClaimedAt: null,
      isBanned: false,
      isAdmin: true,
      createdAt: new Date().toISOString()
    };

    const initialDb: DatabaseSchema = {
      users: [adminUser, ...MOCK_USERS],
      transactions: MOCK_TRANSACTIONS,
      tasks: DEFAULT_TASKS,
      completions: [],
      notifications: [
        { id: 'n1', userId: 'all', title: 'Welcome to HAMEED ULLAH EARN', message: 'Start earning now by doing Lucky Spins, Daily Tasks and sharing your Referral Link!', createdAt: new Date().toISOString() }
      ],
      settings: DEFAULT_SETTINGS
    };
    saveDatabase(initialDb);
    return initialDb;
  }
  
  try {
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data) as DatabaseSchema;
  } catch (err) {
    console.error('Error reading database, recreating default...', err);
    const fallbackDb = { users: [], transactions: [], tasks: DEFAULT_TASKS, completions: [], notifications: [], settings: DEFAULT_SETTINGS };
    return fallbackDb as any;
  }
}

function saveDatabase(db: DatabaseSchema) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

// Secure Password Hashing Helper (SHA-256 + Salt)
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + '_hameed_salt_9988').digest('hex');
}

// Express Configurations
app.use(express.json());

// Simple memory-based session manager using tokens
const SESSIONS: Record<string, string> = {}; // Token -> UserId

// Middleware for Auth
function authenticateUser(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
  }
  const token = authHeader.split(' ')[1];
  const userId = SESSIONS[token];
  
  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized: Session expired or invalid' });
  }

  const db = getDatabase();
  const user = db.users.find(u => u.id === userId);
  
  if (!user) {
    return res.status(401).json({ error: 'User no longer exists' });
  }

  if (user.isBanned) {
    return res.status(403).json({ error: 'Access Denied: Your account has been suspended by the administrator.' });
  }

  req.body.currentUser = user;
  next();
}

// Middleware for Admin Only
function authenticateAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  authenticateUser(req, res, () => {
    const user: User = req.body.currentUser;
    if (!user.isAdmin) {
      return res.status(403).json({ error: 'Access Denied: Admin privileges required' });
    }
    next();
  });
}

// XSS Sanitizer Helper (Simple HTML Escaper)
function sanitizeString(str: string): string {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/* ==========================================================================
   PUBLIC & AUTH ENDPOINTS
   ========================================================================== */

// System Status / Config public fetch
app.get('/api/config', (req, res) => {
  const db = getDatabase();
  res.json({
    maintenanceMode: db.settings.maintenanceMode,
    easyPaisaNumber: db.settings.easyPaisaNumber,
    easyPaisaName: db.settings.easyPaisaName,
    jazzCashNumber: db.settings.jazzCashNumber,
    jazzCashName: db.settings.jazzCashName,
    dailyBonusAmount: db.settings.dailyBonusAmount,
    referralBonusPercent: db.settings.referralBonusPercent
  });
});

// Register User
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, referralCode } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const cleanName = sanitizeString(name.trim());
  const cleanEmail = email.trim().toLowerCase();

  const db = getDatabase();

  // Check if email already registered
  if (db.users.some(u => u.email === cleanEmail)) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  // Handle referral logic
  let referredByUserId: string | null = null;
  if (referralCode) {
    const referrer = db.users.find(u => u.referralCode.toUpperCase() === referralCode.trim().toUpperCase());
    if (referrer) {
      referredByUserId = referrer.id;
    }
  }

  const newUserId = 'u_' + crypto.randomBytes(6).toString('hex');
  const userReferralCode = cleanName.substring(0, 4).toUpperCase() + crypto.randomBytes(2).toString('hex').toUpperCase();

  const newUser: User = {
    id: newUserId,
    name: cleanName,
    email: cleanEmail,
    passwordHash: hashPassword(password),
    balance: 0,
    referralCode: userReferralCode,
    referredBy: referredByUserId,
    referralEarnings: 0,
    level: 1,
    xp: 0,
    badges: ['New Joiner'],
    dailyBonusClaimedAt: null,
    isBanned: false,
    isAdmin: false,
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);

  // If referred, log a free welcoming activity or notification
  if (referredByUserId) {
    const referrerIndex = db.users.findIndex(u => u.id === referredByUserId);
    if (referrerIndex !== -1) {
      // Send a push notification to the referrer
      db.notifications.push({
        id: 'notif_' + crypto.randomBytes(6).toString('hex'),
        userId: referredByUserId,
        title: 'New Referral Registered!',
        message: `${cleanName} registered using your referral link. You will earn ${db.settings.referralBonusPercent}% of their future deposits!`,
        createdAt: new Date().toISOString()
      });
    }
  }

  saveDatabase(db);

  // Create login session automatically
  const token = crypto.randomBytes(24).toString('hex');
  SESSIONS[token] = newUserId;

  const { passwordHash, ...userResponse } = newUser;
  res.json({ user: userResponse, token });
});

// Login User
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const db = getDatabase();

  const user = db.users.find(u => u.email === cleanEmail);
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }

  if (user.isBanned) {
    return res.status(403).json({ error: 'Your account has been suspended by the administrator.' });
  }

  const token = crypto.randomBytes(24).toString('hex');
  SESSIONS[token] = user.id;

  const { passwordHash, ...userResponse } = user;
  res.json({ user: userResponse, token });
});

// Forgot Password (simulation, allows immediate reset with token for easy app demo)
app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  const cleanEmail = email.trim().toLowerCase();
  const db = getDatabase();
  const user = db.users.find(u => u.email === cleanEmail);

  if (!user) {
    return res.status(400).json({ error: 'User with this email does not exist' });
  }

  // Return a simulation response that lets them reset password instantly
  res.json({
    message: 'Forgot password verified.',
    resetAvailable: true,
    email: cleanEmail
  });
});

// Reset Password
app.post('/api/auth/reset-password', (req, res) => {
  const { email, newPassword } = req.body;
  if (!email || !newPassword) {
    return res.status(400).json({ error: 'Email and new password are required' });
  }

  const db = getDatabase();
  const userIndex = db.users.findIndex(u => u.email === email.trim().toLowerCase());

  if (userIndex === -1) {
    return res.status(400).json({ error: 'User not found' });
  }

  db.users[userIndex].passwordHash = hashPassword(newPassword);
  saveDatabase(db);

  res.json({ message: 'Password has been reset successfully! You can now log in.' });
});

/* ==========================================================================
   USER EXCLUSIVE ENDPOINTS (AUTHENTICATED)
   ========================================================================== */

// Profile Fetch
app.get('/api/profile', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const db = getDatabase();

  // Fresh fetch from db to get latest values
  const freshUser = db.users.find(u => u.id === user.id);
  if (!freshUser) return res.status(404).json({ error: 'User not found' });

  const { passwordHash, ...userResponse } = freshUser;
  res.json(userResponse);
});

// Notifications
app.get('/api/notifications', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const db = getDatabase();
  
  const notifications = db.notifications.filter(n => n.userId === 'all' || n.userId === user.id);
  res.json(notifications.reverse()); // latest first
});

// Leaderboard
app.get('/api/leaderboard', authenticateUser, (req, res) => {
  const db = getDatabase();
  const leaderboard = db.users
    .filter(u => !u.isAdmin && !u.isBanned)
    .map(u => ({
      name: u.name,
      level: u.level,
      badges: u.badges,
      earnings: u.balance + u.referralEarnings,
      id: u.id
    }))
    .sort((a, b) => b.earnings - a.earnings)
    .slice(0, 15);

  res.json(leaderboard);
});

// Wallet Deposits (User creates manual deposit)
app.post('/api/wallet/deposit', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const { amount, method, transactionId } = req.body;

  if (!amount || !method || !transactionId) {
    return res.status(400).json({ error: 'Amount, payment method and transaction ID are required' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount < 10) {
    return res.status(400).json({ error: 'Minimum deposit is 10 PKR' });
  }

  const db = getDatabase();
  
  // Prevent duplicate transaction ID check
  if (db.transactions.some(t => t.transactionId === transactionId.trim())) {
    return res.status(400).json({ error: 'This Transaction ID has already been submitted' });
  }

  const cleanTxId = sanitizeString(transactionId.trim());

  const newTx: Transaction = {
    id: 'tx_' + crypto.randomBytes(6).toString('hex'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    type: 'deposit',
    amount: parsedAmount,
    method: method,
    transactionId: cleanTxId,
    status: 'pending',
    description: `Manual Deposit request of Rs. ${parsedAmount} via ${method === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'}. Pending Verification.`,
    createdAt: new Date().toISOString()
  };

  db.transactions.push(newTx);
  saveDatabase(db);

  res.json({ message: 'Deposit request submitted successfully! Admin will verify and approve within 1-2 hours.', transaction: newTx });
});

// Wallet Withdrawals (User requests a payout)
app.post('/api/wallet/withdraw', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const { amount, method, accountNumber, accountName } = req.body;

  if (!amount || !method || !accountNumber || !accountName) {
    return res.status(400).json({ error: 'Amount, method, account number and account name are required' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount < 10) {
    return res.status(400).json({ error: 'Minimum withdrawal is 10 PKR' });
  }

  const db = getDatabase();
  const freshUser = db.users.find(u => u.id === user.id);

  if (!freshUser) {
    return res.status(404).json({ error: 'User session invalid' });
  }

  if (freshUser.balance < parsedAmount) {
    return res.status(400).json({ error: 'Insufficient wallet balance' });
  }

  // Deduct balance immediately (lock it)
  freshUser.balance -= parsedAmount;

  const newTx: Transaction = {
    id: 'tx_' + crypto.randomBytes(6).toString('hex'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    type: 'withdrawal',
    amount: parsedAmount,
    method: method,
    accountNumber: sanitizeString(accountNumber.trim()),
    accountName: sanitizeString(accountName.trim()),
    status: 'pending',
    description: `Withdraw Rs. ${parsedAmount} to ${accountName} (${accountNumber}) via ${method === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'}.`,
    createdAt: new Date().toISOString()
  };

  db.transactions.push(newTx);
  saveDatabase(db);

  res.json({ message: 'Withdrawal request submitted successfully! Your funds are locked and will be sent shortly.', transaction: newTx });
});

// User transaction history
app.get('/api/transactions', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const db = getDatabase();
  const transactions = db.transactions.filter(t => t.userId === user.id);
  res.json(transactions.reverse());
});

// Referral stats
app.get('/api/referrals', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const db = getDatabase();
  
  const referredUsers = db.users
    .filter(u => u.referredBy === user.id)
    .map(u => ({
      name: u.name,
      level: u.level,
      createdAt: u.createdAt,
      balance: u.balance
    }));

  res.json({
    referralCode: user.referralCode,
    referralLink: `${req.protocol}://${req.get('host')}?ref=${user.referralCode}`,
    referralEarnings: user.referralEarnings,
    referredCount: referredUsers.length,
    referredUsers
  });
});

// Claim Daily Bonus (once every 24 hours)
app.post('/api/bonus/daily', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const db = getDatabase();
  const freshUser = db.users.find(u => u.id === user.id);

  if (!freshUser) {
    return res.status(404).json({ error: 'User session invalid' });
  }

  const now = new Date();
  if (freshUser.dailyBonusClaimedAt) {
    const lastClaim = new Date(freshUser.dailyBonusClaimedAt);
    const diffMs = now.getTime() - lastClaim.getTime();
    const diffHrs = diffMs / (1000 * 60 * 60);

    if (diffHrs < 24) {
      const remainingMs = (24 * 60 * 60 * 1000) - diffMs;
      const hours = Math.floor(remainingMs / (1000 * 60 * 60));
      const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      return res.status(400).json({ error: `Daily bonus already claimed. Try again in ${hours}h ${minutes}m.` });
    }
  }

  const bonusAmount = db.settings.dailyBonusAmount;
  freshUser.balance += bonusAmount;
  freshUser.dailyBonusClaimedAt = now.toISOString();

  // Add XP and level up check
  addXp(freshUser, 25, db); // 25 XP for claiming daily bonus

  // Log transaction
  const newTx: Transaction = {
    id: 'tx_' + crypto.randomBytes(6).toString('hex'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    type: 'bonus',
    amount: bonusAmount,
    method: 'system',
    status: 'approved',
    description: 'Claimed Daily Bonus Reward',
    createdAt: now.toISOString()
  };

  db.transactions.push(newTx);
  saveDatabase(db);

  res.json({
    message: `Rs. ${bonusAmount} Daily Bonus claimed successfully! +25 XP added.`,
    user: {
      balance: freshUser.balance,
      level: freshUser.level,
      xp: freshUser.xp,
      badges: freshUser.badges,
      dailyBonusClaimedAt: freshUser.dailyBonusClaimedAt
    }
  });
});

// Lucky Spin (Rewards random cash between 0.5 to 15 PKR, spins cost 5 coins if spun frequently, but free daily spin)
app.post('/api/bonus/spin', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const db = getDatabase();
  const freshUser = db.users.find(u => u.id === user.id);

  if (!freshUser) {
    return res.status(404).json({ error: 'User session invalid' });
  }

  // Cost check (simulated spin rule: first spin is free, subsequent spins cost Rs. 5 from balance)
  const isFreeSpin = freshUser.xp % 100 === 0 || freshUser.balance > 5;
  const cost = 5;

  if (!isFreeSpin && freshUser.balance < cost) {
    return res.status(400).json({ error: 'You need at least Rs. 5 to spin the lucky wheel!' });
  }

  if (!isFreeSpin) {
    freshUser.balance -= cost;
  }

  // Decide reward randomly
  // Options: 1 PKR, 2 PKR, 5 PKR, 10 PKR, 20 PKR, 50 PKR (Jackpot!), or 0 PKR (Better luck next time!)
  const rewards = [
    { value: 0.5, label: 'Rs. 0.5', weight: 30 },
    { value: 2, label: 'Rs. 2', weight: 40 },
    { value: 5, label: 'Rs. 5', weight: 15 },
    { value: 10, label: 'Rs. 10', weight: 10 },
    { value: 25, label: 'Rs. 25', weight: 4 },
    { value: 100, label: 'JACKPOT Rs. 100', weight: 1 }
  ];

  // Select reward based on weights
  const totalWeight = rewards.reduce((acc, curr) => acc + curr.weight, 0);
  let randomVal = Math.random() * totalWeight;
  let selectedReward = rewards[0];

  for (const reward of rewards) {
    if (randomVal < reward.weight) {
      selectedReward = reward;
      break;
    }
    randomVal -= reward.weight;
  }

  freshUser.balance += selectedReward.value;
  addXp(freshUser, 15, db); // +15 XP

  // Log transaction
  const newTx: Transaction = {
    id: 'tx_' + crypto.randomBytes(6).toString('hex'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    type: 'spin',
    amount: selectedReward.value,
    method: 'system',
    status: 'approved',
    description: `Lucky Spin Reward: Won ${selectedReward.label}`,
    createdAt: new Date().toISOString()
  };

  db.transactions.push(newTx);
  saveDatabase(db);

  res.json({
    message: `You won ${selectedReward.label}!`,
    rewardValue: selectedReward.value,
    isFree: isFreeSpin,
    cost: isFreeSpin ? 0 : cost,
    user: {
      balance: freshUser.balance,
      level: freshUser.level,
      xp: freshUser.xp,
      badges: freshUser.badges
    }
  });
});

// Tasks - Get list of available tasks and user completion status
app.get('/api/tasks', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const db = getDatabase();

  const completedTaskIds = db.completions
    .filter(c => c.userId === user.id)
    .map(c => c.taskId);

  const tasksWithStatus = db.tasks
    .filter(t => t.isActive)
    .map(t => ({
      ...t,
      isCompleted: completedTaskIds.includes(t.id)
    }));

  res.json(tasksWithStatus);
});

// Tasks - Claim Task Reward
app.post('/api/tasks/complete/:taskId', authenticateUser, (req, res) => {
  const user: User = req.body.currentUser;
  const taskId = req.params.taskId;

  const db = getDatabase();
  const freshUser = db.users.find(u => u.id === user.id);
  const task = db.tasks.find(t => t.id === taskId);

  if (!freshUser) {
    return res.status(404).json({ error: 'User session invalid' });
  }

  if (!task || !task.isActive) {
    return res.status(404).json({ error: 'Task not found or inactive' });
  }

  // Check if already completed
  const alreadyCompleted = db.completions.some(c => c.userId === user.id && c.taskId === taskId);
  if (alreadyCompleted) {
    return res.status(400).json({ error: 'This task is already completed.' });
  }

  // Complete and reward
  db.completions.push({
    userId: user.id,
    taskId: taskId,
    completedAt: new Date().toISOString()
  });

  freshUser.balance += task.reward;
  addXp(freshUser, 40, db); // +40 XP

  // Create notification
  db.notifications.push({
    id: 'notif_' + crypto.randomBytes(6).toString('hex'),
    userId: user.id,
    title: 'Task Rewards Claimed!',
    message: `Congratulations! You successfully finished task: "${task.title}" and earned Rs. ${task.reward}.`,
    createdAt: new Date().toISOString()
  });

  // Log transaction
  const newTx: Transaction = {
    id: 'tx_' + crypto.randomBytes(6).toString('hex'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    type: 'task',
    amount: task.reward,
    method: 'system',
    status: 'approved',
    description: `Completed Task: ${task.title}`,
    createdAt: new Date().toISOString()
  };

  db.transactions.push(newTx);
  saveDatabase(db);

  res.json({
    message: `Task rewards of Rs. ${task.reward} claimed!`,
    user: {
      balance: freshUser.balance,
      level: freshUser.level,
      xp: freshUser.xp,
      badges: freshUser.badges
    }
  });
});

/* ==========================================================================
   ADMIN PANEL ENDPOINTS (ADMINS ONLY)
   ========================================================================== */

// Admin Panel Overview / Analytics
app.get('/api/admin/analytics', authenticateAdmin, (req, res) => {
  const db = getDatabase();
  
  const totalUsers = db.users.filter(u => !u.isAdmin).length;
  const bannedUsers = db.users.filter(u => u.isBanned).length;

  const deposits = db.transactions.filter(t => t.type === 'deposit');
  const approvedDepositsTotal = deposits.filter(t => t.status === 'approved').reduce((acc, curr) => acc + curr.amount, 0);
  const pendingDepositsTotal = deposits.filter(t => t.status === 'pending').reduce((acc, curr) => acc + curr.amount, 0);

  const withdrawals = db.transactions.filter(t => t.type === 'withdrawal');
  const approvedWithdrawalsTotal = withdrawals.filter(t => t.status === 'approved').reduce((acc, curr) => acc + curr.amount, 0);
  const pendingWithdrawalsTotal = withdrawals.filter(t => t.status === 'pending').reduce((acc, curr) => acc + curr.amount, 0);

  const referralBonusesDisbursed = db.transactions.filter(t => t.type === 'referral').reduce((acc, curr) => acc + curr.amount, 0);

  res.json({
    stats: {
      totalUsers,
      bannedUsers,
      approvedDepositsTotal,
      pendingDepositsTotal,
      approvedWithdrawalsTotal,
      pendingWithdrawalsTotal,
      referralBonusesDisbursed
    },
    recentTransactions: db.transactions.slice(-10).reverse(),
    recentUsers: db.users.filter(u => !u.isAdmin).slice(-10).reverse()
  });
});

// Admin - List Users
app.get('/api/admin/users', authenticateAdmin, (req, res) => {
  const db = getDatabase();
  res.json(db.users.filter(u => !u.isAdmin));
});

// Admin - Toggle Ban/Unban user
app.post('/api/admin/users/ban/:userId', authenticateAdmin, (req, res) => {
  const userId = req.params.userId;
  const db = getDatabase();
  const user = db.users.find(u => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  user.isBanned = !user.isBanned;
  saveDatabase(db);

  res.json({ message: `User "${user.name}" has been ${user.isBanned ? 'banned' : 'unbanned'} successfully.` });
});

// Admin - Edit user balance
app.post('/api/admin/users/edit-balance/:userId', authenticateAdmin, (req, res) => {
  const userId = req.params.userId;
  const { balance } = req.body;

  if (balance === undefined || isNaN(parseFloat(balance))) {
    return res.status(400).json({ error: 'Valid wallet balance is required' });
  }

  const db = getDatabase();
  const user = db.users.find(u => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const oldBalance = user.balance;
  user.balance = parseFloat(balance);

  // Log transaction
  const newTx: Transaction = {
    id: 'tx_' + crypto.randomBytes(6).toString('hex'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    type: 'bonus',
    amount: user.balance - oldBalance,
    method: 'system',
    status: 'approved',
    description: `Admin balance correction: Rs. ${oldBalance} updated to Rs. ${user.balance}`,
    createdAt: new Date().toISOString()
  };

  db.transactions.push(newTx);
  saveDatabase(db);

  res.json({ message: `User wallet balance updated to Rs. ${user.balance}.` });
});

// Admin - Get all deposits & withdrawals
app.get('/api/admin/transactions', authenticateAdmin, (req, res) => {
  const db = getDatabase();
  res.json(db.transactions.reverse());
});

// Admin - Approve/Reject Deposit Requests
app.post('/api/admin/transactions/deposit/:txId', authenticateAdmin, (req, res) => {
  const txId = req.params.txId;
  const { action } = req.body; // 'approve' or 'reject'

  if (!action || (action !== 'approve' && action !== 'reject')) {
    return res.status(400).json({ error: 'Action must be either "approve" or "reject"' });
  }

  const db = getDatabase();
  const tx = db.transactions.find(t => t.id === txId && t.type === 'deposit');

  if (!tx) {
    return res.status(404).json({ error: 'Deposit transaction request not found' });
  }

  if (tx.status !== 'pending') {
    return res.status(400).json({ error: 'This deposit has already been processed' });
  }

  const user = db.users.find(u => u.id === tx.userId);

  if (action === 'approve') {
    tx.status = 'approved';
    tx.description = 'Manual Payment Verified & Approved by Admin';
    if (user) {
      user.balance += tx.amount;
      addXp(user, 100, db); // 100 XP for deposit

      // Referral earnings reward (10% standard refer credit)
      if (user.referredBy) {
        const referrer = db.users.find(r => r.id === user.referredBy);
        if (referrer) {
          const rewardAmount = parseFloat(((tx.amount * db.settings.referralBonusPercent) / 100).toFixed(2));
          referrer.balance += rewardAmount;
          referrer.referralEarnings += rewardAmount;
          addXp(referrer, 50, db); // Referral XP bonus

          // Log referral credit tx
          db.transactions.push({
            id: 'tx_' + crypto.randomBytes(6).toString('hex'),
            userId: referrer.id,
            userName: referrer.name,
            userEmail: referrer.email,
            type: 'referral',
            amount: rewardAmount,
            method: 'system',
            status: 'approved',
            description: `Referral Bonus: ${db.settings.referralBonusPercent}% of deposit made by ${user.name}`,
            createdAt: new Date().toISOString()
          });

          db.notifications.push({
            id: 'notif_' + crypto.randomBytes(6).toString('hex'),
            userId: referrer.id,
            title: 'Referral Bonus Credited!',
            message: `You earned Rs. ${rewardAmount} as referral credit from ${user.name}'s deposit. Keep referring!`,
            createdAt: new Date().toISOString()
          });
        }
      }

      // Add Deposit Success Notification to User
      db.notifications.push({
        id: 'notif_' + crypto.randomBytes(6).toString('hex'),
        userId: user.id,
        title: 'Deposit Approved! Rs. ' + tx.amount,
        message: `Your manual deposit of Rs. ${tx.amount} has been successfully verified and added to your wallet!`,
        createdAt: new Date().toISOString()
      });
    }
  } else {
    tx.status = 'rejected';
    tx.description = 'Manual Payment Rejected: Invalid or unverified transaction receipt';
    if (user) {
      db.notifications.push({
        id: 'notif_' + crypto.randomBytes(6).toString('hex'),
        userId: user.id,
        title: 'Deposit Rejected: Rs. ' + tx.amount,
        message: `Your deposit request of Rs. ${tx.amount} was rejected. Please verify the transaction ID or contact support.`,
        createdAt: new Date().toISOString()
      });
    }
  }

  saveDatabase(db);
  res.json({ message: `Deposit request successfully ${tx.status}.`, transaction: tx });
});

// Admin - Approve/Reject Withdrawal Requests
app.post('/api/admin/transactions/withdraw/:txId', authenticateAdmin, (req, res) => {
  const txId = req.params.txId;
  const { action } = req.body; // 'approve' or 'reject'

  if (!action || (action !== 'approve' && action !== 'reject')) {
    return res.status(400).json({ error: 'Action must be either "approve" or "reject"' });
  }

  const db = getDatabase();
  const tx = db.transactions.find(t => t.id === txId && t.type === 'withdrawal');

  if (!tx) {
    return res.status(404).json({ error: 'Withdrawal transaction request not found' });
  }

  if (tx.status !== 'pending') {
    return res.status(400).json({ error: 'This withdrawal has already been processed' });
  }

  const user = db.users.find(u => u.id === tx.userId);

  if (action === 'approve') {
    tx.status = 'approved';
    tx.description = `Payout Sent to account successfully.`;
    if (user) {
      db.notifications.push({
        id: 'notif_' + crypto.randomBytes(6).toString('hex'),
        userId: user.id,
        title: 'Withdrawal Approved! Rs. ' + tx.amount,
        message: `Your payout request of Rs. ${tx.amount} has been approved and sent to your ${tx.method === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} account!`,
        createdAt: new Date().toISOString()
      });
    }
  } else {
    tx.status = 'rejected';
    tx.description = 'Withdrawal Rejected. Funds returned to wallet.';
    if (user) {
      // Return balance to user since we deducted on request creation
      user.balance += tx.amount;
      db.notifications.push({
        id: 'notif_' + crypto.randomBytes(6).toString('hex'),
        userId: user.id,
        title: 'Withdrawal Rejected: Rs. ' + tx.amount,
        message: `Your withdrawal request of Rs. ${tx.amount} was rejected by Admin. Your funds have been returned to your wallet.`,
        createdAt: new Date().toISOString()
      });
    }
  }

  saveDatabase(db);
  res.json({ message: `Withdrawal request successfully ${tx.status}.`, transaction: tx });
});

// Admin - Manage Settings (Edit EasyPaisa/JazzCash and Reward Amounts)
app.post('/api/admin/settings', authenticateAdmin, (req, res) => {
  const { maintenanceMode, dailyBonusAmount, referralBonusPercent, easyPaisaNumber, easyPaisaName, jazzCashNumber, jazzCashName } = req.body;

  const db = getDatabase();

  if (maintenanceMode !== undefined) db.settings.maintenanceMode = !!maintenanceMode;
  if (dailyBonusAmount !== undefined && !isNaN(parseFloat(dailyBonusAmount))) db.settings.dailyBonusAmount = parseFloat(dailyBonusAmount);
  if (referralBonusPercent !== undefined && !isNaN(parseFloat(referralBonusPercent))) db.settings.referralBonusPercent = parseFloat(referralBonusPercent);
  if (easyPaisaNumber !== undefined) db.settings.easyPaisaNumber = sanitizeString(easyPaisaNumber);
  if (easyPaisaName !== undefined) db.settings.easyPaisaName = sanitizeString(easyPaisaName);
  if (jazzCashNumber !== undefined) db.settings.jazzCashNumber = sanitizeString(jazzCashNumber);
  if (jazzCashName !== undefined) db.settings.jazzCashName = sanitizeString(jazzCashName);

  saveDatabase(db);
  res.json({ message: 'Website and payment settings updated successfully!', settings: db.settings });
});

// Admin - Add Daily/Offer Task
app.post('/api/admin/tasks', authenticateAdmin, (req, res) => {
  const { title, reward, type, url } = req.body;

  if (!title || !reward || !type || !url) {
    return res.status(400).json({ error: 'Title, reward, type, and url are required' });
  }

  const parsedReward = parseFloat(reward);
  if (isNaN(parsedReward)) {
    return res.status(400).json({ error: 'Invalid reward amount' });
  }

  const db = getDatabase();
  const newTask: Task = {
    id: 't_' + crypto.randomBytes(4).toString('hex'),
    title: sanitizeString(title),
    reward: parsedReward,
    type: type === 'offer' ? 'offer' : 'daily',
    url: sanitizeString(url),
    isActive: true
  };

  db.tasks.push(newTask);
  saveDatabase(db);

  res.json({ message: 'Task added successfully!', task: newTask });
});

// Admin - Delete / Toggle Task
app.post('/api/admin/tasks/toggle/:taskId', authenticateAdmin, (req, res) => {
  const taskId = req.params.taskId;
  const db = getDatabase();
  const task = db.tasks.find(t => t.id === taskId);

  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  task.isActive = !task.isActive;
  saveDatabase(db);

  res.json({ message: `Task "${task.title}" status toggled to ${task.isActive ? 'Active' : 'Inactive'}.`, task });
});

// Admin - Broadcast Custom Notification
app.post('/api/admin/notifications', authenticateAdmin, (req, res) => {
  const { title, message, targetUserId } = req.body;

  if (!title || !message) {
    return res.status(400).json({ error: 'Title and message are required' });
  }

  const db = getDatabase();
  const newNotif: Notification = {
    id: 'notif_' + crypto.randomBytes(6).toString('hex'),
    userId: targetUserId || 'all',
    title: sanitizeString(title),
    message: sanitizeString(message),
    createdAt: new Date().toISOString()
  };

  db.notifications.push(newNotif);
  saveDatabase(db);

  res.json({ message: 'Notification broadcasted successfully!', notification: newNotif });
});


/* ==========================================================================
   SUPPORTIVE HELPER METHODS
   ========================================================================== */

// LEVEL AND XP ENGINE
function addXp(user: User, amount: number, db: DatabaseSchema) {
  user.xp += amount;
  
  // Rule: each level needs (level * 100) XP. E.g. Lvl 1 needs 100 XP to get to Lvl 2.
  const nextLevelRequirement = user.level * 100;
  
  if (user.xp >= nextLevelRequirement) {
    user.xp -= nextLevelRequirement;
    user.level += 1;

    // Award cash reward on level up!
    const levelUpReward = user.level * 5; // e.g., Lvl 2 = 10 PKR, Lvl 3 = 15 PKR, etc.
    user.balance += levelUpReward;

    // Check Badge allocations
    if (user.level === 3 && !user.badges.includes('Bronze Earner')) {
      user.badges.push('Bronze Earner');
    } else if (user.level === 5 && !user.badges.includes('Silver Star')) {
      user.badges.push('Silver Star');
    } else if (user.level === 8 && !user.badges.includes('Gold Champion')) {
      user.badges.push('Gold Champion');
    } else if (user.level === 10 && !user.badges.includes('Hameed Legend')) {
      user.badges.push('Hameed Legend');
    }

    // Add notification
    db.notifications.push({
      id: 'notif_' + crypto.randomBytes(6).toString('hex'),
      userId: user.id,
      title: '🌟 Level Up! Level ' + user.level,
      message: `Outstanding! You reached Level ${user.level}! You received a level up cash gift of Rs. ${levelUpReward}. Keep going!`,
      createdAt: new Date().toISOString()
    });

    // Log transaction
    db.transactions.push({
      id: 'tx_' + crypto.randomBytes(6).toString('hex'),
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      type: 'bonus',
      amount: levelUpReward,
      method: 'system',
      status: 'approved',
      description: `Level Up Cash Reward: Reached Lvl ${user.level}`,
      createdAt: new Date().toISOString()
    });
  }
}

/* ==========================================================================
   VITE & STATIC ASSETS SETUP (PRODUCTION VS DEVELOPMENT HANDLERS)
   ========================================================================== */

async function startServer() {
  // Vite integration middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=========================================`);
    console.log(`HAMEED ULLAH EARN fullstack backend running!`);
    console.log(`Listening on http://0.0.0.0:${PORT}`);
    console.log(`Database saved inside: ${DB_PATH}`);
    console.log(`=========================================`);
  });
}

startServer();
