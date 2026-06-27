/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, AuthResponse } from '../types';

interface AuthScreensProps {
  onAuthSuccess: (user: Omit<User, 'passwordHash'>, token: string) => void;
  isDarkMode: boolean;
}

export default function AuthScreens({ onAuthSuccess, isDarkMode }: AuthScreensProps) {
  const [screen, setScreen] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Automatically fetch referral code from URL search param e.g. ?ref=ALIKHAN5
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      setReferralCode(ref.toUpperCase());
      setScreen('register');
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      
      onAuthSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, referralCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      onAuthSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');

      setSuccess('Account identified. Please choose your new password below.');
      setScreen('reset');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password reset failed');

      setSuccess('Password has been reset successfully! You can now log in.');
      setTimeout(() => {
        setScreen('login');
        setPassword('');
        setConfirmPassword('');
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-vh-90 px-4">
      <div className="w-full max-w-md p-8 rounded-2xl glass-card">
        {/* Title branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 mb-2 glow-emerald">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-white">
            HAMEED ULLAH <span className="text-emerald-400">EARN</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            {screen === 'login' && 'Sign in to access your dashboard & wallet'}
            {screen === 'register' && 'Create your account to unlock micro earning plans'}
            {screen === 'forgot' && 'Identify your account to reset password'}
            {screen === 'reset' && 'Set your new portal login credentials'}
          </p>
        </div>

        {/* Error / Success Alerts */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>{success}</span>
          </div>
        )}

        {/* 1. LOGIN SCREEN */}
        {screen === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">EMAIL ADDRESS</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                required
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-gray-400">PASSWORD</label>
                <button type="button" onClick={() => setScreen('forgot')} className="text-xs text-emerald-400 hover:underline">Forgot password?</button>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-black font-bold text-sm tracking-wide transition-all cursor-pointer flex justify-center items-center gap-2"
            >
              {loading && <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>}
              SIGN IN
            </button>

            <p className="text-center text-xs text-gray-400 mt-4">
              Don't have an account yet?{' '}
              <button type="button" onClick={() => { setScreen('register'); setError(''); setSuccess(''); }} className="text-emerald-400 font-bold hover:underline">Register free</button>
            </p>
          </form>
        )}

        {/* 2. REGISTER SCREEN */}
        {screen === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">FULL NAME</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">EMAIL ADDRESS</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">PASSWORD</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="w-full px-3 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">CONFIRM</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type pass"
                  className="w-full px-3 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">INVITATION CODE (OPTIONAL)</label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                placeholder="REFR777"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-emerald-400 font-bold placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-black font-bold text-sm tracking-wide transition-all cursor-pointer flex justify-center items-center gap-2"
            >
              {loading && <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>}
              CREATE ACCOUNT
            </button>

            <p className="text-center text-xs text-gray-400 mt-4">
              Already registered?{' '}
              <button type="button" onClick={() => { setScreen('login'); setError(''); setSuccess(''); }} className="text-emerald-400 font-bold hover:underline">Log in</button>
            </p>
          </form>
        )}

        {/* 3. FORGOT SCREEN */}
        {screen === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4">
            <p className="text-xs text-gray-400 text-center mb-4">
              Please write your registered email address. Our simulator will verify and let you change the password instantly for trial.
            </p>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">EMAIL ADDRESS</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-black font-bold text-sm tracking-wide transition-all cursor-pointer flex justify-center items-center gap-2"
            >
              {loading && <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>}
              IDENTIFY ACCOUNT
            </button>

            <div className="text-center mt-3">
              <button type="button" onClick={() => { setScreen('login'); setError(''); setSuccess(''); }} className="text-xs text-gray-400 hover:text-white underline">Back to Login</button>
            </div>
          </form>
        )}

        {/* 4. RESET SCREEN */}
        {screen === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <p className="text-xs text-emerald-400 text-center mb-4">
              Enter your new account login credentials below.
            </p>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">NEW PASSWORD</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">CONFIRM PASSWORD</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-type new password"
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/40 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-black font-bold text-sm tracking-wide transition-all cursor-pointer flex justify-center items-center gap-2"
            >
              {loading && <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>}
              SAVE NEW PASSWORD
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
