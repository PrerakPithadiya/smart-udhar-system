import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Icon } from '../ui/Icon';
import { useToast } from '../../context/ToastContext';

export const ResetPasswordPage: React.FC = () => {
  const { addToast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        setError('');

        // Supabase recovery links usually include access_token + refresh_token in the URL hash.
        const hash = window.location.hash || '';
        const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');

        if (accessToken && refreshToken) {
          const { error: setSessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          if (setSessionError) throw setSessionError;
        }

        // PKCE flows may return a ?code=... which needs exchanging.
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }

        const { data: existingSession } = await supabase.auth.getSession();
        if (existingSession?.session) {
          setReady(true);
          return;
        }

        setReady(false);
        setError('Auth session missing! Please open the latest reset link from your email and try again.');
      } catch (err: any) {
        setReady(false);
        setError(err?.message || 'Invalid or expired reset link. Please request a new reset email.');
      } finally {
        setInitializing(false);
      }
    };

    init();
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!ready) {
      setError('Auth session missing! Please open the latest reset link from your email and try again.');
      return;
    }

    if (!password || !confirmPassword) {
      setError('Please enter and confirm your new password');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const { data: updateData, error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;

      const authUserId = updateData.user?.id;
      if (authUserId) {
        const { error: dbError } = await supabase
          .from('users')
          .update({ password_hash: password })
          .eq('id', authUserId);
        if (dbError) throw dbError;
      }

      addToast('Password updated successfully. Please log in.', 'success');

      // Remove recovery tokens from URL
      window.location.hash = '';
    } catch (err: any) {
      setError(err?.message || 'Failed to reset password');
      addToast('Failed to reset password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-900 p-6">
      <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Set a new password</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {ready
            ? 'Enter a new password for your account.'
            : 'This reset link is not valid or has expired. Please request a new reset email.'}
        </p>

        {error && (
          <div className="mt-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
            <Icon name="alert-circle" size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleReset} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">New password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={!ready || loading || initializing}
              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all dark:text-white disabled:opacity-70"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirm new password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={!ready || loading || initializing}
              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all dark:text-white disabled:opacity-70"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={!ready || loading || initializing}
            className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
          >
            {initializing ? 'Preparing…' : loading ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  );
};
