import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from '@parcelo/shared/context/AuthContext.jsx';
import { ROLES } from '@parcelo/shared/constants/roles.js';
import { OpsLayout } from './layouts/OpsLayout.jsx';
import { RoleGuard } from '@parcelo/shared/components/RoleGuard.jsx';
import { DesignSystemTestPage } from '@parcelo/shared/components/DesignSystemTestPage.jsx';
import { Card } from '@parcelo/shared/components/Card.jsx';
import { Button } from '@parcelo/shared/components/Button.jsx';
import { StatusBadge } from '@parcelo/shared/components/StatusBadge.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import {
  Clock,
  Truck,
  Package,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ExternalLink,
  ShieldCheck,
  Shield,
  Terminal,
} from 'lucide-react';
import { APP_URLS } from '@parcelo/shared/constants/appUrls.js';

function OpsOverview() {
  return (
    <div className="space-y-8">
      {/* Overview Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
            Operations Command Center
          </h1>
          <p className="text-sm text-[#94A3B8] font-body mt-1">
            Phase 1 Admin Portal: Manual status transitions, rider assignments, and proof verification.
          </p>
        </div>

        <Link to="/design-system">
          <Button variant="outline" size="sm" icon={<Layers className="w-4 h-4" />}>
            Open Component Showcase
          </Button>
        </Link>
      </div>

      {/* Status Count Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-[#1E293B] border border-[#334155] rounded-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-mono tracking-wider text-[#94A3B8]">Pending</span>
            <Clock className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="font-heading text-2xl font-bold text-[#F1F5F9]">0</p>
          <span className="text-xs text-[#94A3B8] mt-1 block font-body">Awaiting confirmation</span>
        </div>

        <div className="bg-[#1E293B] border border-[#334155] rounded-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-mono tracking-wider text-[#94A3B8]">In Transit</span>
            <Truck className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <p className="font-heading text-2xl font-bold text-[#F1F5F9]">0</p>
          <span className="text-xs text-[#94A3B8] mt-1 block font-body">En route to hub</span>
        </div>

        <div className="bg-[#1E293B] border border-[#334155] rounded-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-mono tracking-wider text-[#94A3B8]">Out for Delivery</span>
            <Package className="w-4 h-4 text-[#8B5CF6]" />
          </div>
          <p className="font-heading text-2xl font-bold text-[#F1F5F9]">0</p>
          <span className="text-xs text-[#94A3B8] mt-1 block font-body">Rider on way</span>
        </div>

        <div className="bg-[#1E293B] border border-[#334155] rounded-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-mono tracking-wider text-[#94A3B8]">Delivered</span>
            <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
          </div>
          <p className="font-heading text-2xl font-bold text-[#F1F5F9]">0</p>
          <span className="text-xs text-[#94A3B8] mt-1 block font-body">Proof confirmed</span>
        </div>

        <div className="bg-[#1E293B] border border-[#334155] rounded-card p-4 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-mono tracking-wider text-[#94A3B8]">Failed</span>
            <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
          </div>
          <p className="font-heading text-2xl font-bold text-[#F1F5F9]">0</p>
          <span className="text-xs text-[#94A3B8] mt-1 block font-body">Requires reason</span>
        </div>
      </div>

      {/* Step 3 Authentication & Architecture Card */}
      <Card
        title="Step 3: Role-Based Security &amp; Command Authorization"
        subtitle="Custom claims enforcement (role: admin) and security boundary verification"
        action={
          <a href={APP_URLS.CUSTOMER} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
              Open Customer App
            </Button>
          </a>
        }
      >
        <div className="space-y-4 text-sm text-[#94A3B8] font-body">
          <p>
            The Ops Dashboard layout features a role-reactive sidebar, top bar with tracking search, and shared theme presets from <code className="font-mono text-[#2DD4BF] bg-[#0F172A] px-1.5 py-0.5 rounded border border-[#334155]">@parcelo/shared</code>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-[#0F172A] border border-[#334155] rounded-card">
              <h4 className="font-heading text-sm font-semibold text-[#F1F5F9] mb-2 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                <span>Security Boundaries Enforced:</span>
              </h4>
              <ul className="text-xs space-y-1 list-disc pl-4 text-[#94A3B8]">
                <li>Role checks consume custom claims (<code className="font-mono text-[#14B8A6]">role: admin</code>).</li>
                <li>Wrong-app logins trigger <code className="font-mono text-[#14B8A6]">WrongAppNotice</code>.</li>
                <li>All destructive status transitions audited in append-only timeline.</li>
              </ul>
            </div>

            <div className="p-4 bg-[#0F172A] border border-[#334155] rounded-card">
              <h4 className="font-heading text-sm font-semibold text-[#F1F5F9] mb-2 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#3B82F6]" />
                <span>First Admin Bootstrap Script:</span>
              </h4>
              <p className="text-xs text-[#94A3B8] mb-2">
                Admins are never self-signed. Set the first admin securely via Node CLI:
              </p>
              <code className="block p-2 rounded bg-[#1E293B] text-[11px] font-mono text-[#2DD4BF] border border-[#334155]">
                npm run bootstrap:admin -- --uid &lt;TARGET_USER_UID&gt;
              </code>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

// Ops Orders View Placeholder for Step 8
function OpsOrdersPlaceholder() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#F1F5F9]">All Shipments &amp; Orders</h1>
          <p className="text-sm text-[#94A3B8] font-body mt-1">Live order management table (Step 8).</p>
        </div>
      </div>
      <Card title="Orders Management Table">
        <div className="p-8 text-center text-[#94A3B8] font-body">
          <Package className="w-12 h-12 text-[#94A3B8] mx-auto opacity-50 mb-3" />
          <p>Orders data table and status filter machine will be fully wired in Step 8.</p>
        </div>
      </Card>
    </div>
  );
}

// Ops Shipment Detail Placeholder for Step 8
function OpsShipmentPlaceholder() {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-[#F1F5F9]">Shipment Detail &amp; Proof Verification</h1>
      <Card title="Shipment Controls">
        <div className="p-8 text-center text-[#94A3B8] font-body">
          <Truck className="w-12 h-12 text-[#94A3B8] mx-auto opacity-50 mb-3" />
          <p>Next-status transitions, Rider assignment form, and photo proof review will be activated in Step 8.</p>
        </div>
      </Card>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider defaultRole={ROLES.ADMIN}>
        <Routes>
          {/* Public / Staff Login Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Ops Admin Routes */}
          <Route
            path="/"
            element={
              <RoleGuard expectedApp="ops" allowedRoles={[ROLES.ADMIN]}>
                <OpsLayout>
                  <OpsOverview />
                </OpsLayout>
              </RoleGuard>
            }
          />
          <Route
            path="/orders"
            element={
              <RoleGuard expectedApp="ops" allowedRoles={[ROLES.ADMIN]}>
                <OpsLayout>
                  <OpsOrdersPlaceholder />
                </OpsLayout>
              </RoleGuard>
            }
          />
          <Route
            path="/shipments/:id"
            element={
              <RoleGuard expectedApp="ops" allowedRoles={[ROLES.ADMIN]}>
                <OpsLayout>
                  <OpsShipmentPlaceholder />
                </OpsLayout>
              </RoleGuard>
            }
          />
          <Route
            path="/design-system"
            element={
              <RoleGuard expectedApp="ops" allowedRoles={[ROLES.ADMIN]}>
                <OpsLayout>
                  <DesignSystemTestPage currentApp="ops" />
                </OpsLayout>
              </RoleGuard>
            }
          />

          {/* Catch-all */}
          <Route
            path="*"
            element={
              <RoleGuard expectedApp="ops" allowedRoles={[ROLES.ADMIN]}>
                <OpsLayout>
                  <OpsOverview />
                </OpsLayout>
              </RoleGuard>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
