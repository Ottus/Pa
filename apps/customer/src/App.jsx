import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from '@parcelo/shared/context/AuthContext.jsx';
import { ROLES } from '@parcelo/shared/constants/roles.js';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { CustomerLayout } from './layouts/CustomerLayout.jsx';
import { DesignSystemTestPage } from '@parcelo/shared/components/DesignSystemTestPage.jsx';
import { RoleGuard } from '@parcelo/shared/components/RoleGuard.jsx';
import { Button } from '@parcelo/shared/components/Button.jsx';
import { Input } from '@parcelo/shared/components/Input.jsx';
import { Card } from '@parcelo/shared/components/Card.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import {
  Package,
  ArrowRight,
  ShieldCheck,
  Layers,
  Compass,
  Search,
  CheckCircle2,
  Lock,
  PlusCircle,
  Clock,
} from 'lucide-react';
import { APP_URLS } from '@parcelo/shared/constants/appUrls.js';

function CustomerHome() {
  const [trackingInput, setTrackingInput] = useState('');
  const navigate = useNavigate();
  const { user, role } = useAuth();

  const handleTrack = (e) => {
    e.preventDefault();
    if (!trackingInput.trim()) return;
    const clean = trackingInput.trim().toUpperCase();
    navigate(`/track/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="flex flex-col items-center justify-center text-center py-6 sm:py-12">
      <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#1E293B] border border-[#334155] text-xs text-[#94A3B8] mb-6">
        <ShieldCheck className="w-4 h-4 text-[#14B8A6]" />
        <span>Step 3 Verified &middot; Authentication Flows &amp; Role-Based Guard Active</span>
      </div>

      <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight text-[#F1F5F9] max-w-2xl mb-4">
        Next-Generation <span className="text-[#14B8A6]">Logistics &amp; Delivery</span> Platform
      </h1>

      <p className="text-base sm:text-lg text-[#94A3B8] max-w-xl mb-8 font-body">
        Seamless package booking, real-time live tracking, and tamper-proof delivery verification across Nigeria.
      </p>

      {/* Quick Track Input Bar (Zero PII, no login required) */}
      <form onSubmit={handleTrack} className="w-full max-w-lg mb-8">
        <div className="flex flex-col sm:flex-row gap-2.5 p-2 bg-[#1E293B] border border-[#334155] rounded-card shadow-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Enter Tracking # (e.g. TRK-ABC789XYZ2)"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              className="w-full h-control pl-10 pr-3 rounded-control bg-[#0F172A] border border-[#334155] text-sm font-mono text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Track Parcel
          </Button>
        </div>
        <p className="text-[11px] text-[#94A3B8] mt-2 font-mono">
          Public parcel lookup &middot; No login or account required
        </p>
      </form>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3.5 w-full sm:w-auto mb-10">
        <Link to="/book">
          <Button variant="primary" icon={<PlusCircle className="w-4 h-4" />}>
            Book a Delivery
          </Button>
        </Link>
        {user ? (
          <Link to="/orders">
            <Button variant="secondary" icon={<Package className="w-4 h-4" />}>
              My Orders
            </Button>
          </Link>
        ) : (
          <Link to="/login">
            <Button variant="secondary" icon={<Lock className="w-4 h-4" />}>
              Customer Login
            </Button>
          </Link>
        )}
        <a href={APP_URLS.OPS} target="_blank" rel="noreferrer">
          <Button variant="outline" icon={<Compass className="w-4 h-4" />}>
            Switch to Ops Dashboard
          </Button>
        </a>
      </div>

      {/* Auth Status & Step Verification Card */}
      <div className="w-full max-w-xl bg-[#1E293B] border border-[#334155] rounded-card p-6 text-left">
        <h3 className="font-heading text-base font-semibold text-[#F1F5F9] mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#22C55E]" />
            Authentication &amp; Session Status:
          </span>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#0F172A] border border-[#334155] text-[#2DD4BF]">
            Role: {role || 'Guest'}
          </span>
        </h3>
        <ul className="space-y-2 text-sm text-[#94A3B8] font-body list-disc pl-5">
          <li>
            Active User: <strong className="text-[#F1F5F9]">{user ? user.email : 'Not logged in (Guest)'}</strong>
          </li>
          <li>
            Customer Registration: <Link to="/register" className="text-[#14B8A6] underline">/register</Link> (Strictly assigns <code className="font-mono text-[#2DD4BF]">customer</code> claim)
          </li>
          <li>
            Customer Login: <Link to="/login" className="text-[#14B8A6] underline">/login</Link> (Role guard intercepts staff logins with <code className="font-mono text-[#2DD4BF]">WrongAppNotice</code>)
          </li>
          <li>
            First Admin Bootstrap: Run <code className="font-mono text-[#2DD4BF] bg-[#0F172A] px-1.5 py-0.5 rounded border border-[#334155]">npm run bootstrap:admin -- --uid &lt;UID&gt;</code>
          </li>
        </ul>
      </div>
    </div>
  );
}

// Temporary Placeholder for Step 5 (/book)
function BookingPlaceholder() {
  return (
    <div className="max-w-2xl mx-auto py-10 px-4 text-center">
      <Card title="3-Step Delivery Booking Flow (/book)">
        <div className="py-6 space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#14B8A6]/20 border border-[#14B8A6]/30 text-[#14B8A6] flex items-center justify-center mx-auto">
            <PlusCircle className="w-6 h-6" />
          </div>
          <h2 className="font-heading text-xl font-bold text-[#F1F5F9]">
            Step 5 Preparation: 3-Step Booking Engine
          </h2>
          <p className="text-sm text-[#94A3B8] font-body max-w-md mx-auto">
            Step 3 authenticated session confirmed. Step 4 pricing engine ready. Step 5 will build the 3-step booking flow (Pickup/Dropoff, Package details, Quote &amp; Confirm).
          </p>
          <div className="pt-2">
            <Link to="/">
              <Button variant="secondary">Return to Home</Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

// Temporary Placeholder for Step 7 (/orders)
function OrdersPlaceholder() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <Card title="Customer Orders Portal (/orders)">
        <div className="py-8 text-center space-y-4">
          <Package className="w-12 h-12 text-[#94A3B8] mx-auto opacity-50" />
          <h2 className="font-heading text-lg font-bold text-[#F1F5F9]">
            Customer Orders View (Step 7)
          </h2>
          <p className="text-sm text-[#94A3B8] font-body max-w-md mx-auto">
            You are securely authenticated as a customer. In Step 7, this page will list all orders placed by your UID.
          </p>
          <Link to="/book">
            <Button variant="primary" icon={<PlusCircle className="w-4 h-4" />}>
              Book New Delivery
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

// Public Tracking Placeholder for Step 9
function TrackingPagePlaceholder() {
  const { trackingNumber } = useParams();
  return (
    <div className="max-w-2xl mx-auto py-10 px-4 text-center">
      <Card title={`Public Parcel Tracking: ${trackingNumber || 'Search'}`}>
        <div className="py-6 space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#3B82F6]/20 border border-[#3B82F6]/30 text-[#60A5FA] flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="font-heading text-lg font-bold text-[#F1F5F9]">
            Tracking Number: <span className="font-mono text-[#2DD4BF]">{trackingNumber || 'None Specified'}</span>
          </h2>
          <p className="text-sm text-[#94A3B8] font-body max-w-md mx-auto">
            Zero-PII public lookup activated. Real-time timeline lookup will be fully populated in Step 9.
          </p>
          <Link to="/">
            <Button variant="secondary">Back to Search</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider defaultRole={ROLES.CUSTOMER}>
        <Routes>
          {/* Public Routes */}
          <Route
            path="/"
            element={
              <PublicLayout>
                <CustomerHome />
              </PublicLayout>
            }
          />
          <Route
            path="/login"
            element={
              <PublicLayout>
                <LoginPage />
              </PublicLayout>
            }
          />
          <Route
            path="/register"
            element={
              <PublicLayout>
                <RegisterPage />
              </PublicLayout>
            }
          />
          <Route
            path="/track"
            element={
              <PublicLayout>
                <TrackingPagePlaceholder />
              </PublicLayout>
            }
          />
          <Route
            path="/track/:trackingNumber"
            element={
              <PublicLayout>
                <TrackingPagePlaceholder />
              </PublicLayout>
            }
          />
          <Route
            path="/design-system"
            element={
              <PublicLayout>
                <DesignSystemTestPage currentApp="customer" />
              </PublicLayout>
            }
          />

          {/* Protected Customer Routes */}
          <Route
            path="/book"
            element={
              <RoleGuard expectedApp="customer" allowedRoles={[ROLES.CUSTOMER]}>
                <CustomerLayout>
                  <BookingPlaceholder />
                </CustomerLayout>
              </RoleGuard>
            }
          />
          <Route
            path="/orders"
            element={
              <RoleGuard expectedApp="customer" allowedRoles={[ROLES.CUSTOMER]}>
                <CustomerLayout>
                  <OrdersPlaceholder />
                </CustomerLayout>
              </RoleGuard>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <RoleGuard expectedApp="customer" allowedRoles={[ROLES.CUSTOMER]}>
                <CustomerLayout>
                  <OrdersPlaceholder />
                </CustomerLayout>
              </RoleGuard>
            }
          />

          {/* Catch-all */}
          <Route
            path="*"
            element={
              <PublicLayout>
                <CustomerHome />
              </PublicLayout>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
