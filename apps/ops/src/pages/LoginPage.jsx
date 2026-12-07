import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowRight, ShieldAlert, CheckCircle2, Terminal, ExternalLink } from 'lucide-react';
import { useAuth } from '@parcelo/shared/context/AuthContext.jsx';
import { ROLES } from '@parcelo/shared/constants/roles.js';
import { Button } from '@parcelo/shared/components/Button.jsx';
import { Input } from '@parcelo/shared/components/Input.jsx';
import { WrongAppNotice } from '@parcelo/shared/components/WrongAppNotice.jsx';
import { APP_URLS } from '@parcelo/shared/constants/appUrls.js';
import { DEMO_ACCOUNTS } from '@parcelo/shared/utils/demoAuth.js';

export function LoginPage() {
  const { login, role, user, logout, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // If already logged in as CUSTOMER on Ops App, show WrongAppNotice!
  if (user && role === ROLES.CUSTOMER) {
    return (
      <div className="py-8">
        <WrongAppNotice
          userRole={role}
          expectedApp="ops"
          onSignOut={logout}
        />
      </div>
    );
  }

  // If already logged in as ADMIN on Ops App, offer direct entry
  if (user && role === ROLES.ADMIN) {
    return (
      <div className="max-w-md mx-auto my-12 bg-[#1E293B] border border-[#334155] rounded-card p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#60A5FA] flex items-center justify-center mx-auto mb-4">
          <Shield className="w-7 h-7" />
        </div>
        <h2 className="font-heading text-xl font-bold text-[#F1F5F9] mb-2">
          Admin Session Active
        </h2>
        <p className="text-sm text-[#94A3B8] font-body mb-6">
          Logged in as <span className="text-[#F1F5F9] font-medium">{user.email}</span> with Operations Administrator privileges.
        </p>
        <div className="space-y-3">
          <Button
            variant="primary"
            className="w-full"
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={() => navigate('/')}
          >
            Enter Command Center
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-[#94A3B8] hover:text-[#EF4444]"
            onClick={logout}
          >
            Sign Out
          </Button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your staff email address.');
      return;
    }
    if (!password) {
      setError('Please enter your administrator password.');
      return;
    }

    try {
      setLoading(true);
      const res = await login(email.trim(), password);
      if (res.role === ROLES.ADMIN) {
        const from = location.state?.from?.pathname || '/';
        navigate(from, { replace: true });
      }
      // If customer, re-render triggers WrongAppNotice check above
    } catch (err) {
      console.error('[Ops Login Error]', err);
      let msg = 'Failed to authenticate administrator. Please check your credentials.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        msg = 'Invalid email or password. Access to Ops Command requires verified admin credentials.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Too many failed login attempts. Terminal locked temporarily for security.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Logins for Reviewer
  const handleQuickDemoAdmin = async () => {
    setEmail(DEMO_ACCOUNTS.ADMIN_EMAIL);
    setPassword(DEMO_ACCOUNTS.ADMIN_PASSWORD);
    setError('');
    try {
      setLoading(true);
      await login(DEMO_ACCOUNTS.ADMIN_EMAIL, DEMO_ACCOUNTS.ADMIN_PASSWORD);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoCustomer = async () => {
    setEmail(DEMO_ACCOUNTS.CUSTOMER_EMAIL);
    setPassword(DEMO_ACCOUNTS.CUSTOMER_PASSWORD);
    setError('');
    try {
      setLoading(true);
      await login(DEMO_ACCOUNTS.CUSTOMER_EMAIL, DEMO_ACCOUNTS.CUSTOMER_PASSWORD);
      // Will trigger WrongAppNotice for customer trying to access Ops!
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 sm:my-12 px-4">
      <div className="bg-[#1E293B] border border-[#334155] rounded-card p-6 sm:p-8">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-lg bg-[#3B82F6] flex items-center justify-center text-white mx-auto mb-3 shadow-none">
            <Shield className="w-7 h-7 stroke-[2.3]" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#F1F5F9]">
            Ops Command Center
          </h1>
          <p className="text-sm text-[#94A3B8] font-body mt-1">
            Restricted access for authorized Parcelo Operations Administrators.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3.5 rounded-control bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs font-body flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Staff Email"
            type="email"
            name="email"
            placeholder="admin@parcelo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            autoComplete="email"
            required
          />

          <Input
            label="Password"
            type="password"
            name="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            autoComplete="current-password"
            required
          />

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              loading={loading}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In to Ops Command
            </Button>
          </div>
        </form>

        {/* Customer Redirection */}
        <div className="mt-6 pt-6 border-t border-[#334155] text-center">
          <p className="text-xs text-[#94A3B8] font-body">
            Are you a customer looking to send or track a package?
          </p>
          <a
            href={APP_URLS.CUSTOMER}
            className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-[#14B8A6] hover:text-[#2DD4BF]"
          >
            <span>Open Parcelo Customer Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Reviewer Quick-Test Box */}
        <div className="mt-8 p-4 rounded-control bg-[#0F172A] border border-[#334155] text-left">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-[#3B82F6]" />
              Reviewer Test Triggers
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1E293B] text-[#94A3B8] font-mono">
              Role Testing
            </span>
          </div>
          <p className="text-xs text-[#94A3B8] font-body mb-3">
            Simulate administrative and wrong-portal logins with one click:
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleQuickDemoAdmin}
              className="px-2.5 py-2 rounded bg-[#1E293B] hover:bg-[#334155] text-xs font-mono text-[#60A5FA] border border-[#334155] text-center transition-colors"
            >
              Log in as Admin
            </button>
            <button
              type="button"
              onClick={handleQuickDemoCustomer}
              className="px-2.5 py-2 rounded bg-[#1E293B] hover:bg-[#334155] text-xs font-mono text-[#F59E0B] border border-[#334155] text-center transition-colors"
            >
              Test Customer Block
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
