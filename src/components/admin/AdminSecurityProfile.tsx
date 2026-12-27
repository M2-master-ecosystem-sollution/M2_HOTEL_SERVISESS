import React, { useState } from 'react';
import { 
  Shield, User, Lock, Key, Smartphone, 
  CheckCircle2, AlertTriangle, RefreshCw, Eye, EyeOff, Save, QrCode
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  DEFAULT_ROLE_PASSWORD,
  PBKDF2_ITERATIONS,
  getStoredSuperAdminPassword,
  hashPasswordPBKDF2,
  saveSuperAdminPassword,
  validatePasswordStrength,
  verifyPasswordPBKDF2
} from '../../services/managerAuthService';
import { LanguagePreferenceCard } from '../common/LanguagePreferenceCard';

export const AdminSecurityProfile: React.FC = () => {
  const { currentUser, auditLogs, addAuditLog, showToast } = useApp();

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [authMethod, setAuthMethod] = useState<'app' | 'sms' | 'fido'>('app');
  const [showPassword, setShowPassword] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Super Admin Custom Password State (Super Admin never uses default '12345')
  const [hasAdminPassword, setHasAdminPassword] = useState<boolean>(() => Boolean(getStoredSuperAdminPassword()));
  const [passwordUpdatedAt, setPasswordUpdatedAt] = useState<string | null>(() => getStoredSuperAdminPassword()?.updatedAt || null);
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Profile Form state
  const [adminName, setAdminName] = useState(currentUser.name || 'Dr. Alistair Vance');
  const [adminEmail, setAdminEmail] = useState(currentUser.email || 'admin@m2hotels.com');
  const [adminPhone, setAdminPhone] = useState('+234 801 888 9999');
  const [adminBVN, setAdminBVN] = useState('22299887766');
  const [adminNIN, setAdminNIN] = useState('99887766554');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleSaveAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    const existing = getStoredSuperAdminPassword();
    if (existing) {
      if (!currentAdminPassword) {
        setPasswordError('Please enter your current Super Admin password.');
        return;
      }
      const validCurrent = await verifyPasswordPBKDF2(
        currentAdminPassword,
        existing.passwordHash,
        existing.passwordSalt,
        existing.passwordIterations
      );
      if (!validCurrent) {
        setPasswordError('Current Super Admin password is incorrect.');
        return;
      }
    }

    if (newAdminPassword === DEFAULT_ROLE_PASSWORD) {
      setPasswordError(`Super Admin cannot use the default role password "${DEFAULT_ROLE_PASSWORD}". Choose a private strong password.`);
      return;
    }

    if (newAdminPassword !== confirmAdminPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    const strength = validatePasswordStrength(newAdminPassword);
    if (!strength.valid) {
      setPasswordError(strength.errors.join('. '));
      return;
    }

    setSavingPassword(true);
    try {
      const hashed = await hashPasswordPBKDF2(newAdminPassword, undefined, PBKDF2_ITERATIONS);
      const nowIso = new Date().toISOString();
      saveSuperAdminPassword({
        passwordHash: hashed.hash,
        passwordSalt: hashed.salt,
        passwordAlgo: hashed.algo,
        passwordIterations: hashed.iterations,
        updatedAt: nowIso
      });
      setHasAdminPassword(true);
      setPasswordUpdatedAt(nowIso);
      setCurrentAdminPassword('');
      setNewAdminPassword('');
      setConfirmAdminPassword('');
      setPasswordSuccess('Super Admin password saved securely (PBKDF2-SHA256). It will be required on your next Super Admin sign-in.');
      addAuditLog('SECURITY_PASSWORD_UPDATED', 'Super Admin set or updated private portal password (PBKDF2-SHA256).', currentUser.branch);
      showToast('Super Admin password updated securely.', 'success');
    } catch {
      setPasswordError('Failed to save password. Please try again.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2c5530]/80 border border-[#3e7544] text-[#b7e3bd] text-xs font-bold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5 text-[#b7e3bd]" />
            <span>Executive Identity & Enterprise Security</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Super Admin Profile & 2FA Protection
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Unified administrator identity management with bank-grade multi-factor authentication (2FA), custom Super Admin password protection, verified BVN/NIN identity records, and immutable audit logs.
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-[#2c5530] text-white text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-[#b7e3bd]" />
          <span>Security and Profile Settings Saved Successfully!</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Admin Profile Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
          <div className="text-center space-y-3">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-24 h-24 rounded-3xl object-cover mx-auto border-2 border-[#2c5530]"
            />
            <div>
              <h3 className="font-extrabold text-lg text-[#2c332d] dark:text-[#f8f5f0]">{adminName}</h3>
              <p className="text-xs font-bold text-[#2c5530] dark:text-[#b7e3bd]">Executive Chief Administrator</p>
              <span className="inline-block mt-1 text-[10px] px-2.5 py-0.5 rounded-full bg-[#d6e2d8] dark:bg-[#1e3822] text-[#2c5530] dark:text-[#b7e3bd] font-bold">
                ✓ Verified Nigerian BVN / NIN Tier-3
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#f9f7f4] dark:bg-[#273229] space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#8a8a8a]">Role Authority:</span>
              <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">Super Admin (Root)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8a8a8a]">HQ Branch:</span>
              <span className="font-bold text-[#2c332d] dark:text-[#ede8e0]">Lagos Island Master Node</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8a8a8a]">Portal Password:</span>
              <span className={`font-bold ${hasAdminPassword ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {hasAdminPassword ? 'Custom Set' : 'Not Set Yet'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8a8a8a]">Verified BVN:</span>
              <span className="font-mono font-bold text-[#2c332d] dark:text-[#ede8e0]">{adminBVN}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8a8a8a]">Verified NIN:</span>
              <span className="font-mono font-bold text-[#2c332d] dark:text-[#ede8e0]">{adminNIN}</span>
            </div>
          </div>

          <div className="pt-2">
            <p className="text-[11px] text-[#8a8a8a]">
              Last security audit: Today at 08:30 AM (IP: 102.89.23.14 - Lagos, NG)
            </p>
          </div>

          <LanguagePreferenceCard variant="compact" className="mt-2" />
        </div>

        {/* Right Column: Password Setup, 2FA & Credentials Editor */}
        <div className="lg:col-span-2 space-y-6">
          {/* Super Admin Private Password Setup / Change */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border-2 border-[#facc15]/70 dark:border-[#facc15]/50 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#facc15] text-[#1a1400] flex items-center justify-center flex-shrink-0">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">
                    {hasAdminPassword ? 'Change Super Admin Password' : 'Set Your Super Admin Password'}
                  </h3>
                  <p className="text-xs text-[#8a8a8a]">
                    Super Admin is excluded from the default role password ({DEFAULT_ROLE_PASSWORD}). Set your own private password here.
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                  hasAdminPassword
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                }`}
              >
                {hasAdminPassword ? 'Protected (PBKDF2-SHA256)' : 'Setup Required'}
              </span>
            </div>

            {passwordError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveAdminPassword} className="space-y-3 text-xs">
              {hasAdminPassword && (
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Current Super Admin Password</label>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={currentAdminPassword}
                      onChange={e => setCurrentAdminPassword(e.target.value)}
                      placeholder="Enter current password"
                      autoComplete="current-password"
                      className="w-full px-3 py-2 pr-10 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(prev => !prev)}
                      aria-label="Toggle password visibility"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a8a8a] hover:text-[#2c332d] dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">New Super Admin Password</label>
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={newAdminPassword}
                    onChange={e => setNewAdminPassword(e.target.value)}
                    placeholder="Min 8 chars, A-z, 0-9, symbol"
                    autoComplete="new-password"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Confirm New Password</label>
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={confirmAdminPassword}
                    onChange={e => setConfirmAdminPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#8a8a8a] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={e => setShowPassword(e.target.checked)}
                    className="rounded"
                  />
                  <span>Show passwords</span>
                </label>
                {passwordUpdatedAt && (
                  <span className="text-[10px] text-[#8a8a8a]">
                    Last updated: {new Date(passwordUpdatedAt).toLocaleString()}
                  </span>
                )}
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-5 py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#eab308] text-[#1a1400] font-extrabold text-xs flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  {savingPassword
                    ? 'Saving...'
                    : hasAdminPassword
                    ? 'Update Super Admin Password'
                    : 'Save Super Admin Password'}
                </button>
              </div>
            </form>
          </div>

          {/* 2FA Security Control */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-[#2c5530]" />
                <div>
                  <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">Two-Factor Authentication (2FA)</h3>
                  <p className="text-xs text-[#8a8a8a]">Require cryptographic token verification on root logins</p>
                </div>
              </div>
              <button
                onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  twoFactorEnabled ? 'bg-[#2c5530] text-white' : 'bg-[#ede8e0] text-[#8a8a8a]'
                }`}
              >
                {twoFactorEnabled ? '2FA Active' : '2FA Disabled'}
              </button>
            </div>

            {twoFactorEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {[
                  { id: 'app', label: 'Authenticator App', desc: 'Google Authenticator / Authy', icon: QrCode },
                  { id: 'sms', label: 'SMS Security Code', desc: 'OTP to +234 801 888 9999', icon: Smartphone },
                  { id: 'fido', label: 'FIDO2 Security Key', desc: 'YubiKey Hardware Token', icon: Key }
                ].map(m => {
                  const Icon = m.icon;
                  const isSelected = authMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setAuthMethod(m.id as any)}
                      className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#2c5530]/10 border-[#2c5530] text-[#2c5530] dark:text-[#b7e3bd]'
                          : 'bg-[#f9f7f4] dark:bg-[#273229] border-[#ede8e0] dark:border-[#354337] text-[#8a8a8a]'
                      }`}
                    >
                      <Icon className="w-5 h-5 mb-2" />
                      <h4 className="font-bold text-xs text-[#2c332d] dark:text-[#ede8e0]">{m.label}</h4>
                      <p className="text-[10px] mt-0.5">{m.desc}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Profile Details Form */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
            <h3 className="font-extrabold text-base text-[#2c332d] dark:text-[#f8f5f0]">Admin Profile & Credentials</h3>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={e => setAdminName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Admin Email Address</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={e => setAdminEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={adminPhone}
                    onChange={e => setAdminPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">BVN Number</label>
                  <input
                    type="text"
                    value={adminBVN}
                    onChange={e => setAdminBVN(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#2c332d] dark:text-[#ede8e0] mb-1">NIN Number</label>
                  <input
                    type="text"
                    value={adminNIN}
                    onChange={e => setAdminNIN(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#354337] font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Save className="w-4 h-4" /> Save Profile & Security Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
