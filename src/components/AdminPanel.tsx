/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Transaction, SystemSettings, Task } from '../types';
import { Shield, Users, Check, X, ShieldAlert, AlertCircle, Plus, Bell, Eye, EyeOff } from 'lucide-react';

interface AdminPanelProps {
  token: string;
}

export default function AdminPanel({ token }: AdminPanelProps) {
  const [subTab, setSubTab] = useState<'deposits' | 'withdrawals' | 'users' | 'variables'>('deposits');
  
  // Analytics
  const [analytics, setAnalytics] = useState({
    totalUsers: 0,
    bannedUsers: 0,
    approvedDeposits: 0,
    pendingDeposits: 0,
    approvedWithdrawals: 0,
    pendingWithdrawals: 0,
    referralDisbursed: 0
  });

  // Data lists
  const [pendingDepositsList, setPendingDepositsList] = useState<Transaction[]>([]);
  const [pendingWithdrawalsList, setPendingWithdrawalsList] = useState<Transaction[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [tasksList, setTasksList] = useState<Task[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  // Forms states
  const [adjustingUserId, setAdjustingUserId] = useState<number | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  
  const [taskTitle, setTaskTitle] = useState('');
  const [taskReward, setTaskReward] = useState('');
  const [taskType, setTaskType] = useState<'daily' | 'offer'>('daily');
  const [taskUrl, setTaskUrl] = useState('');

  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');

  const [epNumber, setEpNumber] = useState('');
  const [epName, setEpName] = useState('');
  const [jcNumber, setJcNumber] = useState('');
  const [jcName, setJcName] = useState('');
  const [dailyReward, setDailyReward] = useState('');
  const [refPercent, setRefPercent] = useState('');
  const [mMode, setMMode] = useState(false);

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const fetchAdminData = async () => {
    try {
      // 1. Get analytics
      const analyticRes = await fetch('/api/admin/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (analyticRes.ok) {
        const data = await analyticRes.json();
        setAnalytics(data);
      }

      // 2. Get pending deposits
      const depRes = await fetch('/api/admin/deposits/pending', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (depRes.ok) {
        const data = await depRes.json();
        setPendingDepositsList(data);
      }

      // 3. Get pending withdrawals
      const wdRes = await fetch('/api/admin/withdrawals/pending', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (wdRes.ok) {
        const data = await wdRes.json();
        setPendingWithdrawalsList(data);
      }

      // 4. Get all users
      const usrRes = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (usrRes.ok) {
        const data = await usrRes.json();
        setUsersList(data);
      }

      // 5. Get system tasks
      const taskRes = await fetch('/api/tasks', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (taskRes.ok) {
        const data = await taskRes.json();
        setTasksList(data);
      }

      // 6. Get settings
      const settingsRes = await fetch('/api/settings');
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        setSettings(data);
        setEpNumber(data.easypaisaNumber);
        setEpName(data.easypaisaName);
        setJcNumber(data.jazzcashNumber);
        setJcName(data.jazzcashName);
        setDailyReward(data.dailyBonusAmount.toString());
        setRefPercent(data.referralBonusPercent.toString());
        setMMode(data.maintenanceMode);
      }

    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  // Actions
  const handleApproveDeposit = async (txId: number) => {
    if (!confirm('Confirm deposit approval? User wallet will be credited.')) return;
    try {
      const res = await fetch(`/api/admin/deposits/approve/${txId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Approval failed');
      setFeedback({ type: 'success', text: data.message });
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleRejectDeposit = async (txId: number) => {
    if (!confirm('Reject deposit receipt? User will be notified.')) return;
    try {
      const res = await fetch(`/api/admin/deposits/reject/${txId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rejection failed');
      setFeedback({ type: 'success', text: data.message });
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleApproveWithdrawal = async (txId: number) => {
    if (!confirm('Confirm payout completed? Account will receive status update.')) return;
    try {
      const res = await fetch(`/api/admin/withdrawals/approve/${txId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Approval failed');
      setFeedback({ type: 'success', text: data.message });
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleRejectWithdrawal = async (txId: number) => {
    if (!confirm('Reject withdrawal payout? Locked funds will automatically return to user wallet balance.')) return;
    try {
      const res = await fetch(`/api/admin/withdrawals/reject/${txId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rejection failed');
      setFeedback({ type: 'success', text: data.message });
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleToggleBan = async (userId: number) => {
    try {
      const res = await fetch(`/api/admin/users/ban/${userId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ban toggle failed');
      setFeedback({ type: 'success', text: data.message });
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingUserId) return;
    try {
      const res = await fetch(`/api/admin/users/balance/${adjustingUserId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ amount: parseFloat(adjustAmount) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Balance adjustment failed');
      setFeedback({ type: 'success', text: data.message });
      setAdjustingUserId(null);
      setAdjustAmount('');
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/tasks/create', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: taskTitle,
          reward: parseFloat(taskReward),
          type: taskType,
          url: taskUrl
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Task creation failed');
      setFeedback({ type: 'success', text: data.message });
      setTaskTitle('');
      setTaskReward('');
      setTaskUrl('');
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleToggleTaskStatus = async (taskId: number) => {
    try {
      const res = await fetch(`/api/admin/tasks/toggle/${taskId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Task toggle failed');
      setFeedback({ type: 'success', text: data.message });
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ title: broadcastTitle, message: broadcastMsg })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Broadcast failed');
      setFeedback({ type: 'success', text: data.message });
      setBroadcastTitle('');
      setBroadcastMsg('');
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          maintenanceMode: mMode,
          dailyBonusAmount: parseFloat(dailyReward),
          referralBonusPercent: parseFloat(refPercent),
          easypaisaNumber: epNumber,
          easypaisaName: epName,
          jazzcashNumber: jcNumber,
          jazzcashName: jcName
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Settings update failed');
      setFeedback({ type: 'success', text: data.message });
      fetchAdminData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <Shield className="w-6 h-6 text-emerald-500 shrink-0" />
        <div>
          <h2 className="text-xl font-bold font-display text-white">ADMIN SECURITY CONTROL SUITE</h2>
          <p className="text-xs text-slate-400">Exclusive developer desk: verify deposits, release payouts, manage users, and adjust desk variables.</p>
        </div>
      </div>

      {/* Analytics Rows */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-gray-900/40 border border-slate-800 text-center">
          <span className="text-[10px] font-bold text-slate-500 block uppercase">Active Users</span>
          <h4 className="text-xl font-extrabold text-white font-display mt-1">{analytics.totalUsers} Members</h4>
          <span className="text-[9px] text-red-400">{analytics.bannedUsers} Suspended</span>
        </div>
        <div className="p-4 rounded-xl bg-gray-900/40 border border-slate-800 text-center">
          <span className="text-[10px] font-bold text-slate-500 block uppercase">Approved Deposits</span>
          <h4 className="text-xl font-extrabold text-emerald-400 font-display mt-1">Rs. {analytics.approvedDeposits.toFixed(2)}</h4>
          <span className="text-[9px] text-amber-400">Rs. {analytics.pendingDeposits.toFixed(2)} Pending</span>
        </div>
        <div className="p-4 rounded-xl bg-gray-900/40 border border-slate-800 text-center">
          <span className="text-[10px] font-bold text-slate-500 block uppercase">Approved Cashouts</span>
          <h4 className="text-xl font-extrabold text-blue-400 font-display mt-1">Rs. {analytics.approvedWithdrawals.toFixed(2)}</h4>
          <span className="text-[9px] text-amber-400">Rs. {analytics.pendingWithdrawals.toFixed(2)} Pending</span>
        </div>
        <div className="p-4 rounded-xl bg-gray-900/40 border border-slate-800 text-center">
          <span className="text-[10px] font-bold text-slate-500 block uppercase">Affiliate Referral</span>
          <h4 className="text-xl font-extrabold text-emerald-400 font-display mt-1">Rs. {analytics.referralDisbursed.toFixed(2)}</h4>
          <span className="text-[9px] text-emerald-400">10% commission active</span>
        </div>
      </div>

      {/* Action alerts */}
      {feedback.text && (
        <div className={`p-4 rounded-xl flex items-center gap-2 border text-sm ${
          feedback.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          <Check className="w-5 h-5 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-px">
        {[
          { id: 'deposits', label: 'AUDIT DEPOSITS', badge: pendingDepositsList.length },
          { id: 'withdrawals', label: 'AUDIT PAYOUTS', badge: pendingWithdrawalsList.length },
          { id: 'users', label: 'MANAGE USERS', badge: null },
          { id: 'variables', label: 'CONTROL VARIABLES', badge: null }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { setSubTab(tab.id as any); setFeedback({ type: '', text: '' }); }}
            className={`px-4 py-2.5 text-xs font-bold font-display border-b-2 cursor-pointer flex items-center gap-1.5 ${
              subTab === tab.id
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== null && tab.badge > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      
      {/* 1. AUDIT DEPOSITS PANEL */}
      {subTab === 'deposits' && (
        <div className="p-5 rounded-2xl glass-card space-y-4">
          <h4 className="text-sm font-bold font-display text-white">Pending Deposits Receipt Audit</h4>
          
          {pendingDepositsList.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-12">No pending deposit verification receipts.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5">User</th>
                    <th>Channel</th>
                    <th>Ref TXID</th>
                    <th>Amount Sent</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {pendingDepositsList.map((dep) => (
                    <tr key={dep.id}>
                      <td className="py-3">
                        <span className="font-bold text-white block">{dep.user_name || 'Active Member'}</span>
                        <span className="text-[10px] text-slate-500">#{dep.id}</span>
                      </td>
                      <td className="text-capitalize text-white">{dep.method}</td>
                      <td className="text-emerald-400 font-mono font-bold">{dep.transactionId}</td>
                      <td className="font-bold text-emerald-400">Rs. {dep.amount.toFixed(2)}</td>
                      <td className="text-right py-3 space-x-1.5">
                        <button
                          onClick={() => handleApproveDeposit(dep.id)}
                          className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-[10px] cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectDeposit(dep.id)}
                          className="px-2.5 py-1 rounded bg-gray-950 border border-red-500/30 text-red-400 hover:bg-red-500/10 font-bold text-[10px] cursor-pointer"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 2. AUDIT PAYOUTS PANEL */}
      {subTab === 'withdrawals' && (
        <div className="p-5 rounded-2xl glass-card space-y-4">
          <h4 className="text-sm font-bold font-display text-white">Pending Withdrawal Payouts Audit</h4>

          {pendingWithdrawalsList.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-12">No pending withdrawal cashouts.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5">User</th>
                    <th>Channel</th>
                    <th>Wallet Destination</th>
                    <th>Amount</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {pendingWithdrawalsList.map((wd) => (
                    <tr key={wd.id}>
                      <td className="py-3">
                        <span className="font-bold text-white block">{wd.user_name || 'Active Member'}</span>
                        <span className="text-[10px] text-slate-500">#{wd.id}</span>
                      </td>
                      <td className="text-capitalize text-white">{wd.method}</td>
                      <td>
                        <span className="text-emerald-400 font-bold block">{wd.accountNumber}</span>
                        <span className="text-[10px] text-slate-400">Title: {wd.accountName}</span>
                      </td>
                      <td className="font-bold text-red-400">Rs. {wd.amount.toFixed(2)}</td>
                      <td className="text-right py-3 space-x-1.5">
                        <button
                          onClick={() => handleApproveWithdrawal(wd.id)}
                          className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-[10px] cursor-pointer"
                        >
                          Sent
                        </button>
                        <button
                          onClick={() => handleRejectWithdrawal(wd.id)}
                          className="px-2.5 py-1 rounded bg-gray-950 border border-red-500/30 text-red-400 hover:bg-red-500/10 font-bold text-[10px] cursor-pointer"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 3. MANAGE USERS PANEL */}
      {subTab === 'users' && (
        <div className="p-5 rounded-2xl glass-card space-y-4">
          <h4 className="text-sm font-bold font-display text-white">Platform User Directory</h4>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5">Member Details</th>
                  <th>Level</th>
                  <th>Referral Code</th>
                  <th>Wallet Balance</th>
                  <th className="text-right">Action Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {usersList.map((usr) => (
                  <tr key={usr.id}>
                    <td className="py-3">
                      <span className="font-bold text-white block">
                        {usr.name} {usr.isBanned && <span className="text-red-400 text-[9px] font-bold bg-red-500/10 px-1.5 py-0.5 rounded-full ml-1.5">SUSPENDED</span>}
                      </span>
                      <span className="text-[10px] text-slate-500">{usr.email}</span>
                    </td>
                    <td><span className="px-1.5 py-0.5 rounded bg-gray-950 border border-slate-800 text-emerald-400 font-extrabold">Lvl {usr.level}</span></td>
                    <td className="font-bold text-emerald-400">{usr.referralCode}</td>
                    <td className="font-bold text-emerald-400">Rs. {usr.balance.toFixed(2)}</td>
                    <td className="text-right py-3 space-x-1">
                      <button
                        onClick={() => {
                          setAdjustingUserId(usr.id);
                          setAdjustAmount(usr.balance.toString());
                        }}
                        className="px-2 py-1 rounded bg-gray-900 border border-slate-800 text-white hover:border-emerald-500/50 font-semibold text-[10px] cursor-pointer"
                      >
                        Adjust Balance
                      </button>
                      <button
                        onClick={() => handleToggleBan(usr.id)}
                        className={`px-2 py-1 rounded font-bold text-[10px] cursor-pointer ${
                          usr.isBanned 
                            ? 'bg-emerald-500 hover:bg-emerald-600 text-black' 
                            : 'bg-red-500 hover:bg-red-600 text-white'
                        }`}
                      >
                        {usr.isBanned ? 'Reinstate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Adjust balance modal sub-form */}
          {adjustingUserId && (
            <form onSubmit={handleAdjustBalance} className="p-4 rounded-xl bg-gray-950 border border-slate-800 mt-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-white">Adjust Wallet Balance Directly (User #{adjustingUserId})</span>
                <button type="button" onClick={() => setAdjustingUserId(null)} className="text-xs text-slate-400 hover:text-white">Cancel</button>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="any"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="Set New Balance PKR"
                  className="px-3 py-1.5 rounded bg-gray-900 border border-slate-800 text-white text-xs focus:outline-none w-44"
                  required
                />
                <button type="submit" className="px-3 py-1.5 rounded bg-emerald-500 text-black font-bold text-xs cursor-pointer">
                  Save Balance
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 4. CONTROL VARIABLES PANEL */}
      {subTab === 'variables' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* System variables */}
            <div className="p-5 rounded-2xl glass-card space-y-4">
              <h5 className="text-xs font-bold text-white tracking-wider uppercase border-b border-slate-800 pb-2">Platform Setup Variables</h5>
              <form onSubmit={handleSaveSettings} className="space-y-3">
                
                <div className="flex items-center justify-between p-2 rounded bg-gray-900/30 border border-slate-800">
                  <label className="text-xs font-bold text-white cursor-pointer" htmlFor="mToggle">Emergency Maintenance Mode</label>
                  <input
                    id="mToggle"
                    type="checkbox"
                    checked={mMode}
                    onChange={(e) => setMMode(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-1">DAILY BONUS (PKR)</label>
                    <input
                      type="number"
                      step="any"
                      value={dailyReward}
                      onChange={(e) => setDailyReward(e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-1">REFERRAL BONUS (%)</label>
                    <input
                      type="number"
                      step="any"
                      value={refPercent}
                      onChange={(e) => setRefPercent(e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    />
                  </div>
                </div>

                <div className="border-t border-slate-800/50 pt-2 space-y-2">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase">EasyPaisa Gateway Coordinates</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Account Number"
                      value={epNumber}
                      onChange={(e) => setEpNumber(e.target.value)}
                      className="px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Account Name Title"
                      value={epName}
                      onChange={(e) => setEpName(e.target.value)}
                      className="px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    />
                  </div>
                </div>

                <div className="border-t border-slate-800/50 pt-2 space-y-2">
                  <span className="text-[10px] font-bold text-blue-500 uppercase">JazzCash Gateway Coordinates</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Account Number"
                      value={jcNumber}
                      onChange={(e) => setJcNumber(e.target.value)}
                      className="px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Account Name Title"
                      value={jcName}
                      onChange={(e) => setJcName(e.target.value)}
                      className="px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    />
                  </div>
                </div>

                <button type="submit" className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold rounded cursor-pointer">
                  Save Desk Setup
                </button>
              </form>
            </div>

            {/* Notification Broadcaster */}
            <div className="p-5 rounded-2xl glass-card space-y-4">
              <h5 className="text-xs font-bold text-white tracking-wider uppercase border-b border-slate-800 pb-2">System Broadcasting desk</h5>
              <form onSubmit={handleBroadcast} className="space-y-3">
                <div>
                  <label className="block text-[10px] text-slate-500 font-bold mb-1">BROADCAST TITLE</label>
                  <input
                    type="text"
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    placeholder="e.g. Free Bonus Day!"
                    className="w-full px-3 py-2 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 font-bold mb-1">ANNOUNCEMENT TEXT</label>
                  <textarea
                    rows={4}
                    value={broadcastMsg}
                    onChange={(e) => setBroadcastMsg(e.target.value)}
                    placeholder="Describe system maintenance details or holiday free payouts..."
                    className="w-full px-3 py-2 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    required
                  ></textarea>
                </div>
                <button type="submit" className="w-full py-2 bg-emerald-500/5 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 text-xs font-bold rounded cursor-pointer">
                  Broadcast Alert Notification
                </button>
              </form>
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Task Creator */}
            <div className="md:col-span-5 p-5 rounded-2xl glass-card space-y-4">
              <h5 className="text-xs font-bold text-white tracking-wider uppercase border-b border-slate-800 pb-2">Create Social Microtask</h5>
              <form onSubmit={handleCreateTask} className="space-y-3">
                <div>
                  <label className="block text-[10px] text-slate-500 font-bold mb-1">TASK TITLE</label>
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="e.g. Join Official Telegram channel"
                    className="w-full px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-1">REWARD (PKR)</label>
                    <input
                      type="number"
                      step="any"
                      value={taskReward}
                      onChange={(e) => setTaskReward(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-1">CATEGORY</label>
                    <select
                      value={taskType}
                      onChange={(e) => setTaskType(e.target.value as any)}
                      className="w-full px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs focus:outline-none"
                    >
                      <option value="daily">Daily Plan</option>
                      <option value="offer">Affiliate Offer</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 font-bold mb-1">SUBSCRIPTION / SURVEY URL LINK</label>
                  <input
                    type="url"
                    value={taskUrl}
                    onChange={(e) => setTaskUrl(e.target.value)}
                    placeholder="https://t.me/hameedearn"
                    className="w-full px-3 py-1.5 rounded bg-gray-950 border border-slate-800 text-white text-xs"
                    required
                  />
                </div>
                <button type="submit" className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold rounded cursor-pointer">
                  Create Microtask
                </button>
              </form>
            </div>

            {/* Task Controller */}
            <div className="md:col-span-7 p-5 rounded-2xl glass-card space-y-4">
              <h5 className="text-xs font-bold text-white tracking-wider uppercase border-b border-slate-800 pb-2">Active Microtasks Control</h5>
              <div className="space-y-2 max-h-[250px] overflow-y-auto pr-2">
                {tasksList.map((tsk) => (
                  <div key={tsk.id} className="p-3 rounded-lg bg-gray-950 border border-slate-800/60 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-white block leading-snug">{tsk.title}</span>
                      <span className="text-[10px] text-slate-500">Reward: Rs. {tsk.reward.toFixed(2)} | Type: {tsk.type}</span>
                    </div>
                    <button
                      onClick={() => handleToggleTaskStatus(tsk.id)}
                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer flex items-center gap-1 ${
                        tsk.isActive 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}
                    >
                      {tsk.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      {tsk.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
