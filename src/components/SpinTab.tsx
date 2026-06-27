/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { User } from '../types';
import { HelpCircle, Star, AlertCircle, Sparkles } from 'lucide-react';

interface SpinTabProps {
  user: User;
  token: string;
  onUserUpdate: (updatedUser: Partial<User>) => void;
}

const SECTORS = [
  { prize: 0, label: 'Rs. 0', color: '#1f2937' },
  { prize: 1, label: 'Rs. 1', color: '#b45309' },
  { prize: 3, label: 'Rs. 3', color: '#047857' },
  { prize: 5, label: 'Rs. 5', color: '#1d4ed8' },
  { prize: 10, label: 'Rs. 10', color: '#6d28d9' },
  { prize: 20, label: 'Rs. 20', color: '#be185d' },
  { prize: 50, label: 'Rs. 50', color: '#d97706' },
  { prize: 2, label: 'Rs. 2', color: '#4b5563' },
];

export default function SpinTab({ user, token, onUserUpdate }: SpinTabProps) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonPrize, setWonPrize] = useState<number | null>(null);
  const [error, setError] = useState('');

  const handleSpin = async () => {
    if (spinning) return;
    if (user.balance < 5) {
      setError('Insufficient funds. Each lucky spin costs Rs. 5.00 PKR.');
      return;
    }

    setSpinning(true);
    setError('');
    setWonPrize(null);

    try {
      const res = await fetch('/api/spin', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Spin failed');

      // Find segment matching the prize won
      const prizeIndex = SECTORS.findIndex(s => s.prize === data.prizeWon);
      const segmentDegrees = 360 / SECTORS.length;
      
      // Calculate rotation
      // Spin at least 5 full circles (1800 deg) + aim at correct segment (aligned with pointer pointing up)
      // Standard segment degrees starts from right (0 deg). To point to top (270 deg), align offset.
      const targetDegree = 360 - (prizeIndex * segmentDegrees) - (segmentDegrees / 2) + 270;
      const finalRotation = rotation + 1800 + (targetDegree % 360);

      setRotation(finalRotation);

      // Wait for spin transition (3.5s)
      setTimeout(() => {
        setSpinning(false);
        setWonPrize(data.prizeWon);
        onUserUpdate(data.user);
      }, 3500);

    } catch (err: any) {
      setError(err.message);
      setSpinning(false);
    }
  };

  return (
    <div className="space-y-6 flex flex-col items-center">
      {/* Rules Banner */}
      <div className="w-full max-w-lg p-5 rounded-2xl glass-card text-center space-y-2">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-400 mb-1">
          <Sparkles className="w-5 h-5 animate-pulse" />
        </div>
        <h3 className="text-lg font-bold font-display text-white">HAMEED LUCKY SPIN WHEEL</h3>
        <p className="text-xs text-slate-400">Try your immense luck today! Each spin costs exactly <strong className="text-emerald-400">Rs. 5.00 PKR</strong> deducted from your balance, with instant chances to hit the top prize of <strong className="text-emerald-400">Rs. 50.00 PKR</strong> plus <strong className="text-emerald-400">+5 XP</strong> points!</p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="w-full max-w-lg p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Won Prize Popup */}
      {wonPrize !== null && !spinning && (
        <div className="w-full max-w-lg p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm text-center font-bold glow-emerald animate-bounce">
          🎉 CONGRATULATIONS! You won Rs. {wonPrize.toFixed(2)} PKR & +5 XP!
        </div>
      )}

      {/* Spin wheel Canvas Visual */}
      <div className="relative w-80 h-80 my-4 shrink-0 flex items-center justify-center">
        {/* Outer Glowing Border */}
        <div className="absolute inset-0 rounded-full border-4 border-emerald-500/40 glow-emerald"></div>

        {/* Pointer Indicator */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 filter drop-shadow(0_4px_6px_rgba(0,0,0,0.5))">
          <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-emerald-500"></div>
          <div className="w-2 h-2 rounded-full bg-white absolute -top-1 left-1/2 -translate-x-1/2"></div>
        </div>

        {/* Rotating Wheel Div */}
        <div 
          className="w-72 h-72 rounded-full overflow-hidden relative shadow-2xl transition-transform duration-[3500ms] ease-out border-2 border-slate-800"
          style={{ 
            transform: `rotate(${rotation}deg)`,
            backgroundImage: 'radial-gradient(circle, transparent 20%, rgba(0,0,0,0.1) 100%)'
          }}
        >
          {SECTORS.map((sec, index) => {
            const angle = 360 / SECTORS.length;
            const rotationDegree = index * angle;
            const skewAngle = 90 - angle; // Skew to fit sector size

            return (
              <div 
                key={index} 
                className="absolute top-0 right-0 w-1/2 h-1/2 origin-bottom-left overflow-hidden"
                style={{ 
                  transform: `rotate(${rotationDegree}deg) skewY(-${skewAngle}deg)`,
                  backgroundColor: sec.color,
                  borderLeft: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                {/* Sector Text Label */}
                <div 
                  className="absolute bottom-4 left-4 text-white font-extrabold font-display text-xs tracking-wider select-none"
                  style={{
                    transform: `skewY(${skewAngle}deg) rotate(${angle / 2}deg)`,
                    transformOrigin: '0% 100%'
                  }}
                >
                  {sec.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Spinner Cap Trigger Button */}
        <button
          onClick={handleSpin}
          disabled={spinning}
          className="absolute w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-black text-center text-xs shadow-xl flex flex-col items-center justify-center cursor-pointer z-20 border-4 border-[#0A0A0B] disabled:bg-gray-850 disabled:text-slate-500 disabled:cursor-not-allowed select-none"
        >
          <span>{spinning ? 'SPIN' : 'SPIN'}</span>
          <span className="text-[9px] font-bold">Rs. 5</span>
        </button>
      </div>

      <p className="text-[10px] text-slate-500 italic">Verify your network connection speed to ensure smooth rotations.</p>
    </div>
  );
}
