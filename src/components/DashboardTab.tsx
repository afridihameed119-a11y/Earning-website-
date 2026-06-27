/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User, Notification } from '../types';
import { Gift, Award, Zap, Bell, CheckCircle, Trophy, Copy } from 'lucide-react';

interface DashboardTabProps {
  user: User;
  token: string;
  onUserUpdate: (updatedUser: Partial<User>) => void;
}

export default function DashboardTab({ user, token, onUserUpdate }: DashboardTabProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [claiming, setClaiming] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');

  // Fetch announcements
  const fetchAnnouncements = async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    const interval = setInterval(fetchAnnouncements, 15000);
    return () => clearInterval(interval);
  }, [token]);

  // Handle 24h bonus claim countdown timer
  useEffect(() => {
    if (!user.dailyBonusClaimedAt) {
      setTimeLeft('');
      return;
    }

    const updateTimer = () => {
      const lastClaim = new Date(user.dailyBonusClaimedAt!).getTime();
      const now = Date.now();
      const diff = now - lastClaim;
      const twentyFourHrs = 24 * 60 * 60 * 1000;

      if (diff >= twentyFourHrs) {
        setTimeLeft('');
      } else {
        const remaining = twentyFourHrs - diff;
        const hours = Math.floor(remaining / (1000 * 60 * 60));
        const mins = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((remaining % (1000 * 60)) / 1000);
        setTimeLeft(`${hours}h ${mins}m ${secs}s`);
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [user.dailyBonusClaimedAt]);

  const handleClaimDaily = async () => {
    if (timeLeft) return;
    setClaiming(true);
    setMsg({ type: '', text: '' });

    try {
      const res = await fetch('/api/bonus/daily', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Claim failed');

      onUserUpdate(data.user);
      setMsg({ type: 'success', text: data.message });
      fetchAnnouncements();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setClaiming(false);
    }
  };

  const copyReferralLink = () => {
    const link = `${window.location.origin}?ref=${user.referralCode}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const xpNeeded = user.level * 100;
  const xpPercent = Math.min(100, Math.round((user.xp / xpNeeded) * 100));

  return (
    <div className="space-y-6">
      {/* Alert Banners */}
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

      {/* Wallet Stats Panel */}
      <div className="p-6 rounded-2xl glass-card relative overflow-hidden" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(30, 41, 59, 0.3) 100%)' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="text-center md:text-left space-y-2">
            <span className="text-xs font-semibold text-slate-400 tracking-wider">AVAILABLE WALLET LEDGER</span>
            <h1 className="text-4xl md:text-5xl font-extrabold font-display text-white tracking-tight">
              Rs. {user.balance.toFixed(2)} <span className="text-lg font-bold text-emerald-400">PKR</span>
            </h1>
            <div className="flex items-center justify-center md:justify-start gap-1 text-xs text-emerald-400/90 font-medium">
              <Trophy className="w-3.5 h-3.5" />
              <span>Affiliate Refer Earnings: Rs. {user.referralEarnings.toFixed(2)}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-900/40 border border-slate-800 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                <Award className="w-4 h-4 text-emerald-500" />
                Level Milestones
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-black font-extrabold text-xs">
                Lvl {user.level}
              </span>
            </div>
            <div className="w-full h-3 bg-gray-950 rounded-full overflow-hidden border border-slate-800">
              <div 
                className="h-full bg-emerald-500 rounded-full transition-all duration-500 relative animate-pulse"
                style={{ width: `${xpPercent}%` }}
              >
                <div className="absolute inset-0 bg-white/10"></div>
              </div>
            </div>
            <div className="flex justify-between items-center text-xs text-slate-500">
              <span>XP: {user.xp} / {xpNeeded}</span>
              <span>{xpPercent}% Completed</span>
            </div>
          </div>
        </div>

        {/* Action Tray */}
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-6 pt-4 border-t border-slate-800">
          <button
            onClick={handleClaimDaily}
            disabled={claiming || !!timeLeft}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              timeLeft
                ? 'bg-gray-800 text-slate-500 border border-slate-800/60 cursor-not-allowed'
                : 'bg-emerald-500 hover:bg-emerald-600 text-black shadow-[0_0_15px_rgba(16,185,129,0.25)] glow-emerald'
            }`}
          >
            <Gift className="w-4 h-4" />
            {claiming ? 'CLAIMING...' : timeLeft ? `Bonus: ${timeLeft}` : 'CLAIM DAILY BONUS (Rs. 5)'}
          </button>

          <button
            onClick={copyReferralLink}
            className="px-5 py-2.5 rounded-xl bg-gray-900/50 border border-slate-800 text-white hover:border-emerald-500/50 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4 text-emerald-400" />
            {copied ? 'COPIED!' : 'SHARE INVITE LINK'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Card & Badges */}
        <div className="lg:col-span-5 p-6 rounded-2xl glass-card space-y-4">
          <h4 className="text-sm font-bold font-display text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Award className="w-5 h-5 text-emerald-500" />
            ACHIEVEMENT BADGES
          </h4>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h6 className="text-xs font-bold text-white">Active Verified Partner</h6>
                <p className="text-[10px] text-slate-500">Account verified on direct secure channels</p>
              </div>
            </div>

            {user.level >= 3 && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h6 className="text-xs font-bold text-white">Bronze Partner</h6>
                  <p className="text-[10px] text-slate-500">Unlocked Lvl 3 Milestones</p>
                </div>
              </div>
            )}

            {user.level >= 5 && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h6 className="text-xs font-bold text-white">Silver Star</h6>
                  <p className="text-[10px] text-slate-500">Reached Lvl 5 Star heights</p>
                </div>
              </div>
            )}

            {user.level >= 8 && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h6 className="text-xs font-bold text-white">Gold Champion</h6>
                  <p className="text-[10px] text-slate-500">Unlocked level 8 gold tier</p>
                </div>
              </div>
            )}

            {user.level >= 10 && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 glow-emerald">
                  <Award className="w-5 h-5 animate-spin" />
                </div>
                <div>
                  <h6 className="text-xs font-bold text-white">Hameed Legend</h6>
                  <p className="text-[10px] text-emerald-400">Achieved ultimate Level 10 Legend rank</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Announcements Feed */}
        <div className="lg:col-span-7 p-6 rounded-2xl glass-card space-y-4">
          <h4 className="text-sm font-bold font-display text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Bell className="w-5 h-5 text-emerald-500" />
            SYSTEM ACTIVITY & ANNOUNCEMENTS
          </h4>
          <div className="space-y-4 max-h-[220px] overflow-y-auto pr-2">
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No announcements logged today.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-gray-900/30 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400">{n.title}</span>
                    <span className="text-[9px] text-slate-500">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
