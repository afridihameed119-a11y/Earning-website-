/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User, Task } from '../types';
import { ExternalLink, Check, DollarSign, Award, ShieldAlert } from 'lucide-react';

interface TasksTabProps {
  user: User;
  token: string;
  onUserUpdate: (updatedUser: Partial<User>) => void;
}

export default function TasksTab({ user, token, onUserUpdate }: TasksTabProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [visitedTaskIds, setVisitedTaskIds] = useState<number[]>([]);
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [token]);

  const handleVisitLink = (taskId: number, url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
    if (!visitedTaskIds.includes(taskId)) {
      setVisitedTaskIds([...visitedTaskIds, taskId]);
    }
  };

  const handleClaimReward = async (taskId: number) => {
    setCompletingId(taskId);
    setMsg({ type: '', text: '' });

    try {
      const res = await fetch(`/api/tasks/complete/${taskId}`, {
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
      // Refresh task completion status
      fetchTasks();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setCompletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Filter tasks
  const dailyTasks = tasks.filter(t => t.type === 'daily');
  const offerTasks = tasks.filter(t => t.type === 'offer');

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="p-5 rounded-2xl glass-card text-center md:text-left md:flex justify-between items-center gap-4">
        <div>
          <h3 className="text-lg font-bold font-display text-white">Daily Rewards Taskroom</h3>
          <p className="text-xs text-slate-400 mt-1">Complete straightforward social media subscriptions, web-browsing tasks, or dynamic surveys to claim instant PKR wallet commissions.</p>
        </div>
        <div className="mt-4 md:mt-0 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs inline-flex items-center gap-1">
          <Award className="w-4 h-4" />
          <span>Earn +10 XP per Task</span>
        </div>
      </div>

      {/* Alert Banners */}
      {msg.text && (
        <div className={`p-4 rounded-xl flex items-center gap-2 border text-sm ${
          msg.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          <Check className="w-5 h-5 shrink-0" />
          <span>{msg.text}</span>
        </div>
      )}

      {/* 1. Daily Social Tasks */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold font-display text-emerald-400 tracking-wide uppercase flex items-center gap-1.5">
          <DollarSign className="w-4 h-4" />
          DAILY SUBSCRIPTION PLANS
        </h4>
        
        {dailyTasks.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No daily subscription tasks available right now.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dailyTasks.map((task) => {
              const isCompleted = user.completedTaskIds?.includes(task.id);
              const isVisited = visitedTaskIds.includes(task.id);

              return (
                <div key={task.id} className="p-4 rounded-xl glass-card flex justify-between items-center gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-slate-500 tracking-wider uppercase">SOCIAL MICROTASK</span>
                    <h5 className="text-sm font-bold text-white leading-snug">{task.title}</h5>
                    <span className="text-xs font-bold text-emerald-400">Rs. {task.reward.toFixed(2)} PKR</span>
                  </div>

                  <div className="flex flex-col gap-2 shrink-0">
                    {isCompleted ? (
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        CLAIMED
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => handleVisitLink(task.id, task.url)}
                          className="px-3 py-1.5 rounded-lg bg-gray-900 border border-slate-800 hover:border-emerald-500/50 text-[11px] font-semibold text-white transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          VISIT LINK
                        </button>

                        <button
                          onClick={() => handleClaimReward(task.id)}
                          disabled={!isVisited || completingId === task.id}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            isVisited
                              ? 'bg-emerald-500 hover:bg-emerald-600 text-black'
                              : 'bg-gray-800 text-slate-500 border border-slate-800/60 cursor-not-allowed'
                          }`}
                        >
                          {completingId === task.id ? 'VERIFYING...' : 'CLAIM REWARD'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Affiliate Offers */}
      <div className="space-y-3 pt-4">
        <h4 className="text-sm font-bold font-display text-blue-400 tracking-wide uppercase flex items-center gap-1.5">
          <DollarSign className="w-4 h-4" />
          AFFILIATE SURVEY OFFERS
        </h4>
        
        {offerTasks.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No survey or signup offers currently available.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offerTasks.map((task) => {
              const isCompleted = user.completedTaskIds?.includes(task.id);
              const isVisited = visitedTaskIds.includes(task.id);

              return (
                <div key={task.id} className="p-4 rounded-xl glass-card flex justify-between items-center gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-slate-500 tracking-wider uppercase">PARTNER OFFER</span>
                    <h5 className="text-sm font-bold text-white leading-snug">{task.title}</h5>
                    <span className="text-xs font-bold text-emerald-400">Rs. {task.reward.toFixed(2)} PKR</span>
                  </div>

                  <div className="flex flex-col gap-2 shrink-0">
                    {isCompleted ? (
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        CLAIMED
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => handleVisitLink(task.id, task.url)}
                          className="px-3 py-1.5 rounded-lg bg-gray-900 border border-slate-800 hover:border-emerald-500/50 text-[11px] font-semibold text-white transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          TAKE SURVEY
                        </button>

                        <button
                          onClick={() => handleClaimReward(task.id)}
                          disabled={!isVisited || completingId === task.id}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            isVisited
                              ? 'bg-emerald-500 hover:bg-emerald-600 text-black'
                              : 'bg-gray-800 text-slate-500 border border-slate-800/60 cursor-not-allowed'
                          }`}
                        >
                          {completingId === task.id ? 'VERIFYING...' : 'CLAIM REWARD'}
                        </button>
                      </>
                    )}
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
