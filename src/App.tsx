/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User } from './types';
import AuthScreens from './components/AuthScreens';
import DashboardTab from './components/DashboardTab';
import TasksTab from './components/TasksTab';
import SpinTab from './components/SpinTab';
import WalletTab from './components/WalletTab';
import LeaderboardTab from './components/LeaderboardTab';
import AdminPanel from './components/AdminPanel';
import { Shield, Sparkles, LogOut, Sun, Moon, CreditCard, Award, UserCheck, Menu, X } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>('');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'tasks' | 'spin' | 'wallet' | 'leaderboard' | 'admin'>('dashboard');
  const [initLoading, setInitLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auto load logged session
  useEffect(() => {
    const storedToken = localStorage.getItem('earn_token');
    if (storedToken) {
      setToken(storedToken);
      fetch('/api/me', {
        headers: { 'Authorization': `Bearer ${storedToken}` }
      })
        .then(res => {
          if (!res.ok) throw new Error();
          return res.json();
        })
        .then(data => {
          setUser(data);
        })
        .catch(() => {
          // Token expired
          localStorage.removeItem('earn_token');
          setToken('');
          setUser(null);
        })
        .finally(() => {
          setInitLoading(false);
        });
    } else {
      setInitLoading(false);
    }
  }, []);

  const handleAuthSuccess = (userData: Omit<User, 'passwordHash'>, sessionToken: string) => {
    setUser(userData as User);
    setToken(sessionToken);
    localStorage.setItem('earn_token', sessionToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem('earn_token');
    setActiveTab('dashboard');
  };

  const handleUserUpdate = (updatedFields: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...updatedFields });
    }
  };

  if (initLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#0A0A0B] text-white">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-slate-500 mt-4 tracking-wider">HAMEED ULLAH EARN - RECONNECTING...</p>
      </div>
    );
  }

  // Auth gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-white flex flex-col justify-between py-6">
        <header className="px-6 flex justify-between items-center w-full max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-black font-black text-base shadow-[0_0_12px_rgba(16,185,129,0.4)]">H</div>
            <h1 className="font-extrabold font-display text-white text-lg tracking-tight">
              HAMEED <span className="text-emerald-500">EARN</span>
            </h1>
          </div>
          <span className="text-[10px] text-slate-500 font-bold border border-slate-800 px-2.5 py-1 rounded-full uppercase">
            Official Portal
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center">
          <AuthScreens onAuthSuccess={handleAuthSuccess} isDarkMode={isDarkMode} />
        </main>

        <footer className="text-center text-[10px] text-slate-600">
          <p>© 2026 Hameed Ullah Earning. Manual EasyPaisa & JazzCash transfers supported.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-slate-100 flex flex-col">
      {/* Dynamic Background Accents */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full filter blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-blue-500/5 rounded-full filter blur-3xl pointer-events-none"></div>

      {/* Header navbar */}
      <header className="border-b border-slate-800 bg-[#0A0A0B]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center gap-4">
          
          {/* Logo brand */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-black font-black text-base shadow-[0_0_12px_rgba(16,185,129,0.4)]">H</div>
            <h1 className="font-black font-display text-white text-base sm:text-lg tracking-tight uppercase">
              HAMEED <span className="text-emerald-500">EARN</span>
            </h1>
          </div>

          {/* User balance & level pill */}
          <div className="hidden sm:flex items-center gap-2.5">
            <div className="px-3.5 py-1.5 rounded-xl bg-[#111113] border border-slate-800 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-bold text-white">Rs. {user.balance.toFixed(2)}</span>
            </div>

            <div className="px-3.5 py-1.5 rounded-xl bg-[#111113] border border-slate-800 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-extrabold text-emerald-400">Lvl {user.level}</span>
            </div>

            {user.isAdmin && (
              <span className="px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold flex items-center gap-1">
                <Shield className="w-3 h-3" />
                ADMIN PANEL
              </span>
            )}
          </div>

          {/* Logout & Profile details */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-400 hidden lg:inline">
              Hi, <strong className="text-white">{user.name}</strong>
            </span>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg bg-[#111113] border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/20 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>

            {/* Mobile menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="sm:hidden p-1.5 rounded-lg bg-[#111113] border border-slate-800 text-slate-400 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
        
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-3 hidden sm:block">
          <nav className="space-y-1.5">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Sparkles },
              { id: 'tasks', label: 'Micro Tasksroom', icon: Award },
              { id: 'spin', label: 'Lucky Spin Wheel', icon: Award },
              { id: 'wallet', label: 'Wallet Ledger', icon: CreditCard },
              { id: 'leaderboard', label: 'Top Earners', icon: Award }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-3 transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-extrabold shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            {/* Admin toggle */}
            {user.isAdmin && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-3 transition-all cursor-pointer mt-6 ${
                  activeTab === 'admin'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-extrabold shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                    : 'text-emerald-500 bg-emerald-500/5 border border-emerald-500/10 hover:bg-emerald-500/10'
                }`}
              >
                <Shield className="w-4.5 h-4.5 shrink-0" />
                <span>Admin Suite</span>
              </button>
            )}
          </nav>
        </aside>

        {/* Mobile Navigation overlay drawer */}
        {mobileMenuOpen && (
          <div className="sm:hidden fixed inset-0 bg-[#0A0A0B]/95 z-50 p-6 space-y-6">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-emerald-400 uppercase tracking-widest">Navigation Plan</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded bg-[#111113] text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: Sparkles },
                { id: 'tasks', label: 'Micro Tasksroom', icon: Award },
                { id: 'spin', label: 'Lucky Spin Wheel', icon: Award },
                { id: 'wallet', label: 'Wallet Ledger', icon: CreditCard },
                { id: 'leaderboard', label: 'Top Earners', icon: Award }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-4 py-3.5 rounded-xl text-xs font-bold flex items-center gap-3 cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-[#111113] text-slate-300 border border-slate-800'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}

              {user.isAdmin && (
                <button
                  onClick={() => {
                    setActiveTab('admin');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3.5 rounded-xl text-xs font-bold flex items-center gap-3 cursor-pointer mt-4 ${
                    activeTab === 'admin'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-emerald-500/5 text-emerald-400 border border-emerald-500/10'
                  }`}
                >
                  <Shield className="w-4.5 h-4.5 shrink-0" />
                  <span>Admin Suite</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Content viewport area */}
        <main className="lg:col-span-9 flex flex-col min-h-[500px]">
          {activeTab === 'dashboard' && (
            <DashboardTab user={user} token={token} onUserUpdate={handleUserUpdate} />
          )}

          {activeTab === 'tasks' && (
            <TasksTab user={user} token={token} onUserUpdate={handleUserUpdate} />
          )}

          {activeTab === 'spin' && (
            <SpinTab user={user} token={token} onUserUpdate={handleUserUpdate} />
          )}

          {activeTab === 'wallet' && (
            <WalletTab user={user} token={token} onUserUpdate={handleUserUpdate} />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardTab token={token} />
          )}

          {activeTab === 'admin' && user.isAdmin && (
            <AdminPanel token={token} />
          )}
        </main>
      </div>

      <footer className="border-t border-slate-800 bg-[#0A0A0B]/50 py-4 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>© 2026 HAMEED ULLAH EARN. Built with full manual verification standards.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-400 cursor-pointer">Security Audited</span>
            <span className="hover:text-slate-400 cursor-pointer">PKR Channels Supported</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
