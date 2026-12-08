import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Building2, Delete } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { UserProfile } from '../types/domain';

export function AdminLoginPage() {
  const { user, setSession, navigate, apiFetch, showToast } = useStore();
  const [needsSetup, setNeedsSetup] = useState(false);
  const [requiresSetupKey, setRequiresSetupKey] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const [passcode, setPasscode] = useState('');
  const [setupKey, setSetupKey] = useState('');

  useEffect(() => {
    if (user && ['super_admin', 'admin', 'staff'].includes(user.role)) {
      navigate('/admin/dashboard');
      return;
    }
    fetch('/api/admin/bootstrap-status')
      .then((r) => r.json())
      .then((data) => {
        setNeedsSetup(Boolean(data.needsSetup));
        setRequiresSetupKey(Boolean(data.requiresSetupKey));
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [user, navigate]);

  const appendDigit = useCallback((digit: string) => {
    setError('');
    setPasscode((prev) => (prev.length >= 6 ? prev : prev + digit));
  }, []);

  const backspaceDigit = useCallback(() => {
    setError('');
    setPasscode((prev) => prev.slice(0, -1));
  }, []);

  const submitPasskey = useCallback(async () => {
    if (busy) return;
    setError('');
    if (!/^\d{5,6}$/.test(passcode)) {
      setError('Enter a 5 or 6 digit passkey');
      return;
    }
    setBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/bootstrap' : '/api/admin/login';
      const payload = needsSetup ? { passcode, setupKey } : { passcode };
      const res = await apiFetch<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSession(res.token, res.user);
      showToast(needsSetup ? 'Admin passkey saved & unlocked' : 'Admin dashboard unlocked');
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid passkey');
      setPasscode('');
    } finally {
      setBusy(false);
    }
  }, [busy, passcode, needsSetup, setupKey, apiFetch, setSession, showToast, navigate]);

  useEffect(() => {
    if (checking) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspaceDigit();
      } else if (e.key === 'Enter' && passcode.length >= 5) {
        e.preventDefault();
        submitPasskey();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checking, appendDigit, backspaceDigit, submitPasskey, passcode.length]);

  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const canUnlock = passcode.length >= 5 && !busy;

  return (
    <div className="min-h-screen bg-[#163167] text-white flex flex-col items-center justify-center px-4 py-8 relative select-none">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="absolute top-5 left-5 text-xs font-medium text-white/75 hover:text-white inline-flex items-center gap-1.5 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Storefront</span>
      </button>

      <div className="w-full max-w-[300px] flex flex-col items-center text-center">
        {/* Centered Brand Emblem */}
        <div className="w-24 h-24 rounded-2xl bg-white shadow-lg flex flex-col items-center justify-center p-2.5">
          <div className="w-11 h-11 rounded-xl bg-[#073B78] text-white flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="mt-1.5 text-[10px] font-display font-extrabold tracking-wider text-[#073B78] leading-none">
            PRABHA
          </div>
          <div className="text-[7px] font-semibold tracking-[0.14em] text-[#0B4A91] leading-tight">
            AGENCIES
          </div>
        </div>

        <h1 className="mt-5 font-display font-bold text-[22px] text-white tracking-tight leading-snug">
          {needsSetup ? 'Set your passkey' : 'Enter your passkey'}
        </h1>
        <p className="text-[13px] text-white/85 mt-0.5">
          {needsSetup ? 'First-time admin setup' : 'Admin login'}
        </p>

        {/* Passkey Prompt / Masked Dots */}
        <div className="mt-4 mb-6 h-6 flex items-center justify-center">
          {checking ? (
            <span className="text-xs text-[#8FA5D1]">Loading...</span>
          ) : passcode.length === 0 ? (
            <span className="text-[13px] text-[#8FA5D1]">
              {needsSetup ? 'Type new 5–6 digit passkey' : 'Type your passkey'}
            </span>
          ) : (
            <div className="flex items-center gap-3" aria-label={`${passcode.length} digits entered`}>
              {Array.from({ length: passcode.length }).map((_, idx) => (
                <span key={idx} className="w-3 h-3 rounded-full bg-white shadow-xs" />
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 w-full px-3 py-2 rounded-lg bg-red-500/20 border border-red-300/30 text-xs text-red-100">
            {error}
          </div>
        )}

        {needsSetup && requiresSetupKey && (
          <input
            type="password"
            placeholder="Server ADMIN_SETUP_KEY *"
            value={setupKey}
            onChange={(e) => setSetupKey(e.target.value)}
            className="mb-4 w-[276px] h-10 px-4 rounded-full bg-white/12 border border-white/20 text-sm text-white placeholder:text-white/50 text-center outline-none focus:border-[#13C9E8]"
          />
        )}

        {/* 3x4 Oval Numeric Keypad */}
        <div className="grid grid-cols-3 gap-x-3 gap-y-3 w-[276px]">
          {keypadDigits.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={checking || busy}
              onClick={() => appendDigit(digit)}
              className="h-11 rounded-full bg-[#3D578B] hover:bg-[#4B68A4] active:scale-95 text-white text-base font-normal transition-all cursor-pointer"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={checking || busy || passcode.length === 0}
            onClick={backspaceDigit}
            aria-label="Backspace"
            className="h-11 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>

          <button
            type="button"
            disabled={checking || busy}
            onClick={() => appendDigit('0')}
            className="h-11 rounded-full bg-[#3D578B] hover:bg-[#4B68A4] active:scale-95 text-white text-base font-normal transition-all cursor-pointer"
          >
            0
          </button>

          <div aria-hidden="true" />
        </div>

        {/* Unlock Button */}
        <button
          type="button"
          disabled={!canUnlock}
          onClick={submitPasskey}
          className={`mt-5 w-[276px] h-11 rounded-full text-sm font-medium transition-all ${
            canUnlock
              ? 'bg-[#13C9E8] hover:bg-[#0fb5d1] text-[#073B78] font-bold shadow-md cursor-pointer'
              : 'bg-[#6B6469] text-white/55 cursor-not-allowed'
          }`}
        >
          {busy ? 'Unlocking...' : 'Unlock'}
        </button>

        <button
          type="button"
          onClick={() => setShowForgotHelp((v) => !v)}
          className="mt-3.5 text-xs text-white/85 underline underline-offset-4 hover:text-white transition-colors"
        >
          Forgot passkey?
        </button>

        {showForgotHelp && (
          <div className="mt-4 p-3 rounded-xl bg-white/10 border border-white/15 text-[11px] text-white/85 leading-relaxed">
            Set <code className="font-mono text-[#13C9E8]">ADMIN_PASSCODE</code> in{' '}
            <strong>Settings → Secrets</strong> to configure or reset your admin passkey.
          </div>
        )}
      </div>
    </div>
  );
}
