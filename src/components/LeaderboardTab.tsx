/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { LeaderboardEntry } from '../types';
import { Trophy, Star, ShieldAlert } from 'lucide-react';

interface LeaderboardTabProps {
  token: string;
}

export default function LeaderboardTab({ token }: LeaderboardTabProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await fetch('/api/leaderboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setLeaderboard(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [token]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Overview Banner */}
      <div className="p-6 rounded-2xl glass-card text-center space-y-2" style={{ background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.05) 0%, rgba(0,0,0,0) 100%)' }}>
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 mb-1 glow-emerald">
          <Trophy className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold font-display text-white">TOP COMMISSIONS LEADERBOARD</h3>
        <p className="text-xs text-slate-400">Honoring our top active earners in Pakistan! Earn commissions from daily social microtasks, affiliate tasks, lucky spins, and direct team referrals to reach the top spot.</p>
      </div>

      {/* Leaderboard Table List */}
      <div className="p-4 rounded-2xl glass-card space-y-3">
        {leaderboard.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8">No leaderboard data reported yet.</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((item, index) => {
              const rank = index + 1;
              let rankStyle = "bg-gray-900 border-slate-800 text-slate-400";
              let trophyColor = "";

              if (rank === 1) {
                rankStyle = "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 glow-emerald";
                trophyColor = "text-emerald-400";
              } else if (rank === 2) {
                rankStyle = "bg-slate-300/10 border-slate-300/20 text-slate-300";
                trophyColor = "text-slate-300";
              } else if (rank === 3) {
                rankStyle = "bg-amber-700/10 border-amber-700/20 text-amber-700";
                trophyColor = "text-amber-700";
              }

              return (
                <div 
                  key={item.id} 
                  className={`p-3 rounded-xl border flex items-center justify-between gap-4 transition-all hover:scale-[1.01] ${rankStyle}`}
                >
                  <div className="flex items-center gap-3">
                    {/* Rank Badge Indicator */}
                    <div className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm font-display shrink-0 bg-gray-950 border border-slate-800">
                      {rank <= 3 ? (
                        <Trophy className={`w-4 h-4 ${trophyColor}`} />
                      ) : (
                        rank
                      )}
                    </div>

                    <div>
                      <span className="text-xs font-bold text-white block leading-snug">{item.name}</span>
                      <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                        <Star className="w-3 h-3 text-emerald-500 shrink-0 fill-emerald-500" />
                        Level {item.level} Star Member
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-400 block">Rs. {item.balance.toFixed(2)} PKR</span>
                    <span className="text-[9px] text-slate-500 uppercase font-semibold">Wallet balance</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
