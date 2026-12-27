import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { cmsApi, setAuthToken } from '../../lib/api.ts';
import type { UserRecord } from '../../types/cms.ts';

interface AuthPortalProps {
  onAuthenticated: (user: UserRecord) => void;
  onBackToSite: () => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({ onAuthenticated, onBackToSite }) => {
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    cmsApi
      .getAuthStatus()
      .then((res) => {
        setNeedsSetup(res.needsSetup);
      })
      .catch(() => {
        setNeedsSetup(false);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedUsername = username.trim().toLowerCase();

    if (needsSetup) {
      if (!/^[a-z0-9._-]{3,40}$/.test(normalizedUsername)) {
        setError('Username must be 3–40 characters using letters, numbers, dots, underscores, or hyphens.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await cmsApi.setupAdmin({ name, username: normalizedUsername, password });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } catch (err: any) {
        setError(err.message || 'Setup failed');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await cmsApi.login({ username: normalizedUsername, password });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f3f7] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-md w-full mx-auto my-auto">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#56327a] hover:text-[#21152f] mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Springout Website
        </button>

        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="bg-[#3a2057] px-7 py-6 text-white flex items-center gap-4">
            <img
              src="/images/school-badge.png"
              alt="Springout Private Schools"
              className="w-12 h-12 object-contain bg-white rounded p-1"
            />
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#e8bd70] font-bold">
                Springout Private Schools
              </p>
              <h1 className="text-xl font-semibold tracking-tight mt-0.5">
                {needsSetup ? 'Initial Administrator Setup' : 'Editor’s Portal'}
              </h1>
            </div>
          </div>

          <div className="p-7">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">Checking portal status...</div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {needsSetup ? (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      No administrator account exists yet. Create your primary school administrator account to unlock the CMS.
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sign in with your authorised staff credentials to edit pages, upload media, manage announcements, and publish updates.
                  </p>
                )}

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 font-medium">
                    {error}
                  </div>
                )}

                {needsSetup && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Proprietress / School Admin"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3a2057]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., admin"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3a2057]"
                  />
                  {needsSetup && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      3–40 characters: letters, numbers, dots, underscores, or hyphens.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                  <input
                    type="password"
                    required
                    minLength={needsSetup ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={needsSetup ? 'At least 8 characters' : 'Enter your password'}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3a2057]"
                  />
                </div>

                {needsSetup && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm Password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3a2057]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#3a2057] hover:bg-[#4e2c74] text-white text-sm font-semibold rounded-md transition-colors disabled:opacity-60"
                >
                  {needsSetup ? <UserPlus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  {submitting
                    ? 'Please wait...'
                    : needsSetup
                    ? 'Create Administrator Account'
                    : 'Sign In to Editor’s Portal'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 mt-6">
        Springout Private Schools · Godliness and Diligence Enthrones
      </p>
    </div>
  );
};
