import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, User, Mail, Phone, Lock, ArrowRight, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@parcelo/shared/context/AuthContext.jsx';
import { Button } from '@parcelo/shared/components/Button.jsx';
import { Input } from '@parcelo/shared/components/Input.jsx';

export function RegisterPage() {
  const { register, user, role } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email.trim())) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setError('Please provide a valid phone number (minimum 7 digits).');
      return;
    }
    if (!password || password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter matching passwords.');
      return;
    }

    try {
      setLoading(true);
      await register(email.trim(), password, name.trim(), phone.trim());
      setSuccess(true);
      setTimeout(() => {
        navigate('/book', { replace: true });
      }, 1500);
    } catch (err) {
      console.error('[Customer Register Error]', err);
      let msg = 'Failed to create account. Please check your details.';
      if (err.code === 'auth/email-already-in-use') {
        msg = 'This email address is already registered. Please sign in instead.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'The password is too weak. Please use at least 8 characters with numbers or symbols.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto my-8 sm:my-12 px-4">
      <div className="bg-[#1E293B] border border-[#334155] rounded-card p-6 sm:p-8">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-lg bg-[#14B8A6] flex items-center justify-center text-[#0F172A] mx-auto mb-3">
            <Package className="w-7 h-7 stroke-[2.3]" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#F1F5F9]">
            Create Customer Account
          </h1>
          <p className="text-sm text-[#94A3B8] font-body mt-1">
            Register to book deliveries, follow tracking timelines, and access order history.
          </p>
        </div>

        {/* Success Alert */}
        {success && (
          <div className="mb-6 p-4 rounded-control bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs font-body flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm">Account Created Successfully!</p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">Redirecting to booking screen...</p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3.5 rounded-control bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs font-body flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            name="name"
            placeholder="e.g. Adebayo Ogunlesi"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading || success}
            required
          />

          <Input
            label="Email Address"
            type="email"
            name="email"
            placeholder="adebayo@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading || success}
            autoComplete="email"
            required
          />

          <Input
            label="Phone Number"
            type="tel"
            name="phone"
            placeholder="+234 801 234 5678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={loading || success}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Password (min 8 chars)"
              type="password"
              name="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading || success}
              autoComplete="new-password"
              required
            />

            <Input
              label="Confirm Password"
              type="password"
              name="confirmPassword"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading || success}
              autoComplete="new-password"
              required
            />
          </div>

          {/* Security Notice */}
          <div className="p-3 rounded-control bg-[#0F172A] border border-[#334155] text-xs text-[#94A3B8] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#14B8A6] flex-shrink-0 mt-0.5" />
            <span>
              In accordance with Parcelo security policies, public registrations are strictly assigned the <strong className="text-[#F1F5F9]">Customer</strong> role. Administrative accounts cannot be self-created.
            </span>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              loading={loading}
              disabled={success}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Complete Registration
            </Button>
          </div>
        </form>

        {/* Footer Link */}
        <div className="mt-6 pt-6 border-t border-[#334155] text-center">
          <p className="text-xs text-[#94A3B8] font-body">
            Already have a customer account?{' '}
            <Link to="/login" className="text-[#14B8A6] hover:text-[#2DD4BF] font-semibold underline underline-offset-2">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
