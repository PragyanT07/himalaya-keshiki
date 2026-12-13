import React, { useEffect, useState } from 'react';
import {
  authenticateDevStudio,
  getDevSession,
  signOutDevStudio,
  verifyDevSession,
} from '../services/api';
import type { DevSession } from '../types/api';
import { ThamelDispatchPage } from './ThamelDispatchPage';

export const DevBulkStudioPage: React.FC = () => {
  const [session, setSession] = useState<DevSession | null>(() => getDevSession());
  const [devId, setDevId] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (!session) return;
    verifyDevSession().then((ok) => {
      if (!ok) setSession(null);
    });
  }, [session]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const next = await authenticateDevStudio(devId, password);
      setSession(next);
      setPassword('');
    } catch {
      setAuthError('Authentication failed. Verify developer credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090D16] px-4 py-16 text-white">
        <div className="w-full max-w-md rounded-lg border border-white/15 bg-[#111827] p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#D9381E] font-mono text-sm font-bold text-white">
              DEV
            </div>
            <div>
              <h1 className="font-serif text-2xl font-medium text-white">
                Dev Bulk Studio
              </h1>
              <p className="text-[13px] text-slate-400">
                Unified Admin CMS &amp; Stealth PDF Ingestion Gate
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-slate-300">
                Developer ID
              </label>
              <input
                required
                type="text"
                value={devId}
                onChange={(e) => setDevId(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B111E] px-3.5 py-2.5 text-sm text-white focus:border-[#E6B85C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-slate-300">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B111E] px-3.5 py-2.5 text-sm text-white focus:border-[#E6B85C] focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-md border border-[#D9381E]/50 bg-[#D9381E]/15 px-3 py-2 text-[13px] text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-md bg-[#D9381E] py-3 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {authLoading ? 'Unlocking...' : 'Unlock Dev Studio'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <ThamelDispatchPage
      isDevMode
      devId={session.devId}
      onDevSignOut={() => {
        signOutDevStudio();
        setSession(null);
      }}
    />
  );
};
