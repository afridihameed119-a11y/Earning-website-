/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Transaction, SystemSettings } from '../types';
import { CreditCard, ArrowDownCircle, ArrowUpCircle, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface WalletTabProps {
  user: User;
  token: string;
  onUserUpdate: (updatedUser: Partial<User>) => void;
}

export default function WalletTab({ user, token, onUserUpdate }: WalletTabProps) {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeForm, setActiveForm] = useState<'deposit' | 'withdraw'>('deposit');
  
  // Deposit fields
  const [depAmount, setDepAmount] = useState('');
  const [depMethod, setDepMethod] = useState<'easypaisa' | 'jazzcash'>('easypaisa');
  const [depTxId, setDepTxId] = useState('');

  // Withdraw fields
  const [wdAmount, setWdAmount] = useState('');
  const [wdMethod, setWdMethod] = useState<'easypaisa' | 'jazzcash'>('easypaisa');
  const [wdNumber, setWdNumber] = useState('');
  const [wdName, setWdName] = useState('');

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const fetchData = async () => {
    try {
      // 1. Get system settings
      const settingsRes = await fetch('/api/settings');
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData);
      }

      // 2. Get user transactions
      const txRes = await fetch('/api/transactions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(txData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    setLoading(true);

    try {
      const res = await fetch('/api/deposit', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: parseFloat(depAmount),
          method: depMethod,
          transactionId: depTxId.trim().toUpperCase()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Deposit failed');

      setMsg({ type: 'success', text: data.message });
      setDepAmount('');
      setDepTxId('');
      fetchData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    setLoading(true);

    try {
      const res = await fetch('/api/withdraw', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: parseFloat(wdAmount),
          method: wdMethod,
          accountNumber: wdNumber,
          accountName: wdName
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cashout failed');

      onUserUpdate(data.user);
      setMsg({ type: 'success', text: data.message });
      setWdAmount('');
      setWdNumber('');
      setWdName('');
      fetchData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-6 rounded-2xl glass-card flex justify-between items-center bg-emerald-500/5 border border-emerald-500/10">
          <div>
            <span className="text-xs font-semibold text-slate-400">CURRENT WALLET FUNDS</span>
            <h3 className="text-3xl font-bold font-display text-emerald-400 mt-1">Rs. {user.balance.toFixed(2)} PKR</h3>
          </div>
          <CreditCard className="w-8 h-8 text-emerald-400 shrink-0" />
        </div>

        <div className="p-6 rounded-2xl glass-card flex justify-between items-center bg-emerald-500/5 border border-emerald-500/10">
          <div>
            <span className="text-xs font-semibold text-slate-400">MIN DEPOSIT & WITHDRAWAL LIMIT</span>
            <h3 className="text-3xl font-bold font-display text-emerald-400 mt-1">Rs. 10.00 PKR</h3>
          </div>
          <ArrowUpCircle className="w-8 h-8 text-emerald-400 shrink-0" />
        </div>
      </div>

      {/* Alert Messaging */}
      {msg.text && (
        <div className={`p-4 rounded-xl flex items-center gap-2 border text-sm ${
          msg.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{msg.text}</span>
        </div>
      )}

      {/* Switch Form Tabs */}
      <div className="flex gap-2 border-b border-slate-800 pb-px">
        <button
          onClick={() => { setActiveForm('deposit'); setMsg({ type: '', text: '' }); }}
          className={`px-5 py-3 text-sm font-bold font-display transition-all border-b-2 cursor-pointer ${
            activeForm === 'deposit'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          MANUAL CASH DEPOSIT
        </button>

        <button
          onClick={() => { setActiveForm('withdraw'); setMsg({ type: '', text: '' }); }}
          className={`px-5 py-3 text-sm font-bold font-display transition-all border-b-2 cursor-pointer ${
            activeForm === 'withdraw'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          REQUEST WALLET PAYOUT
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Container */}
        <div className="lg:col-span-7">
          {activeForm === 'deposit' ? (
            <div className="p-6 rounded-2xl glass-card space-y-4">
              <h4 className="text-base font-bold font-display text-white">Deposit Transfer Instructions</h4>
              
              <div className="p-4 rounded-xl bg-gray-900/40 border border-slate-800 space-y-3 text-xs text-slate-300">
                <p>Please open your EasyPaisa or JazzCash mobile application and execute a manual transfer to the official project accounts shown below:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="p-3 rounded-lg bg-[#0A0A0B] border border-slate-800/80">
                    <span className="font-bold text-emerald-400 block mb-1">EasyPaisa Account</span>
                    <span>Number: <strong className="text-white select-all">{settings?.easypaisaNumber || '03429399120'}</strong></span>
                    <span className="block mt-0.5">Title: <strong className="text-white">{settings?.easypaisaName || 'Hameed Ullah'}</strong></span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0A0A0B] border border-slate-800/80">
                    <span className="font-bold text-emerald-400 block mb-1">JazzCash Account</span>
                    <span>Number: <strong className="text-white select-all">{settings?.jazzcashNumber || '03429399120'}</strong></span>
                    <span className="block mt-0.5">Title: <strong className="text-white">{settings?.jazzcashName || 'Hameed Ullah'}</strong></span>
                  </div>
                </div>
                <p className="text-[10px] text-emerald-400/80">⚠️ WARNING: Double check names and mobile numbers before sending. Minimum Deposit is Rs. 10 PKR.</p>
              </div>

              <form onSubmit={handleDepositSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">TRANSFER CHANNEL</label>
                    <select
                      value={depMethod}
                      onChange={(e) => setDepMethod(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500/50"
                    >
                      <option value="easypaisa">EasyPaisa</option>
                      <option value="jazzcash">JazzCash</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">AMOUNT SENT (PKR)</label>
                    <input
                      type="number"
                      min="10"
                      step="any"
                      value={depAmount}
                      onChange={(e) => setDepAmount(e.target.value)}
                      placeholder="e.g. 50"
                      className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500/50"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">TRANSACTION ID (TXID / REF NO)</label>
                  <input
                    type="text"
                    value={depTxId}
                    onChange={(e) => setDepTxId(e.target.value)}
                    placeholder="e.g. 8472910382"
                    className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-emerald-400 font-bold placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                    required
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Copy and paste the exact TRX reference ID shown on your mobile app payment confirmation receipt.</span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-black font-bold text-sm transition-all cursor-pointer flex justify-center items-center gap-2"
                >
                  {loading && <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>}
                  SUBMIT PAYMENT RECEIPT
                </button>
              </form>
            </div>
          ) : (
            <div className="p-6 rounded-2xl glass-card space-y-4">
              <h4 className="text-base font-bold font-display text-white">Request Wallet Cashout</h4>
              <p className="text-xs text-slate-400">Withdraw your earned commissions directly into your mobile wallets. Audit reviews generally take 1 to 2 hours.</p>

              <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">PAYOUT CHANNEL</label>
                    <select
                      value={wdMethod}
                      onChange={(e) => setWdMethod(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500/50"
                    >
                      <option value="easypaisa">EasyPaisa Account</option>
                      <option value="jazzcash">JazzCash Account</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">CASHOUT AMOUNT (PKR)</label>
                    <input
                      type="number"
                      min="10"
                      step="any"
                      value={wdAmount}
                      onChange={(e) => setWdAmount(e.target.value)}
                      placeholder="Min. Rs 10"
                      className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500/50"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">RECIPIENT MOBILE ACCOUNT NUMBER</label>
                  <input
                    type="text"
                    value={wdNumber}
                    onChange={(e) => setWdNumber(e.target.value)}
                    placeholder="e.g., 03XXXXXXXXX"
                    className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">RECIPIENT REGISTERED ACCOUNT TITLE (NAME)</label>
                  <input
                    type="text"
                    value={wdName}
                    onChange={(e) => setWdName(e.target.value)}
                    placeholder="Full Account Name"
                    className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500/50"
                    required
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Ensure the name strictly matches your mobile account title to prevent payout delivery failures.</span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-black font-bold text-sm transition-all cursor-pointer flex justify-center items-center gap-2"
                >
                  {loading && <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>}
                  SUBMIT CASHOUT REQUEST
                </button>
              </form>
            </div>
          )}
        </div>

        {/* User Transaction History logs */}
        <div className="lg:col-span-5 p-6 rounded-2xl glass-card space-y-4 max-h-[500px] overflow-y-auto">
          <h4 className="text-sm font-bold font-display text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <ArrowDownCircle className="w-5 h-5 text-emerald-500" />
            TRANSACTION HISTORIES
          </h4>

          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-12">No deposits or withdrawals logged yet.</p>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-3 rounded-xl bg-gray-900/40 border border-slate-800 space-y-1">
                  <div className="flex justify-between items-center text-xs font-semibold">
                    <span className="text-white text-capitalize">
                      {tx.type} ({tx.method})
                    </span>
                    <span className={tx.type === 'withdrawal' ? 'text-red-400' : 'text-emerald-400'}>
                      {tx.type === 'withdrawal' ? '-' : '+'}Rs. {tx.amount.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">{tx.description}</p>
                  
                  <div className="flex justify-between items-center pt-1.5 border-t border-slate-800/50 text-[10px]">
                    <span className="text-slate-500">{new Date(tx.createdAt).toLocaleDateString()}</span>
                    
                    <span className={`px-2 py-0.5 rounded-full font-bold flex items-center gap-0.5 ${
                      tx.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' :
                      tx.status === 'pending' ? 'bg-amber-500/10 text-amber-400' :
                      'bg-red-500/10 text-red-400'
                    }`}>
                      {tx.status === 'approved' && <CheckCircle className="w-2.5 h-2.5" />}
                      {tx.status === 'pending' && <Clock className="w-2.5 h-2.5" />}
                      {tx.status === 'rejected' && <AlertCircle className="w-2.5 h-2.5" />}
                      <span className="capitalize">{tx.status}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
