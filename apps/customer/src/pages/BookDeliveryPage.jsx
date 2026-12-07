import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Package,
  User,
  CreditCard,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Clock,
  Banknote,
  Landmark,
} from 'lucide-react';
import { Stepper } from '@parcelo/shared/components/Stepper.jsx';
import { Card } from '@parcelo/shared/components/Card.jsx';
import { Button } from '@parcelo/shared/components/Button.jsx';
import { Input } from '@parcelo/shared/components/Input.jsx';
import { Select } from '@parcelo/shared/components/Select.jsx';
import { MapView } from '@parcelo/shared/components/MapView.jsx';
import { PACKAGE_SIZE, PACKAGE_SIZE_LABELS } from '@parcelo/shared/constants/statuses.js';
import { getQuote, bookDelivery } from '../api/deliveryApi.js';

const PAYMENT_OPTIONS = [
  { value: 'pay_on_delivery', label: 'Pay on Delivery (cash to rider)' },
  { value: 'bank_transfer', label: 'Bank Transfer (manual confirmation)' },
];

const SIZE_OPTIONS = [
  { value: PACKAGE_SIZE.SMALL, label: PACKAGE_SIZE_LABELS[PACKAGE_SIZE.SMALL] },
  { value: PACKAGE_SIZE.MEDIUM, label: PACKAGE_SIZE_LABELS[PACKAGE_SIZE.MEDIUM] },
  { value: PACKAGE_SIZE.LARGE, label: PACKAGE_SIZE_LABELS[PACKAGE_SIZE.LARGE] },
];

const initialForm = {
  pickupAddress: '',
  pickupCoords: null,
  dropoffAddress: '',
  dropoffCoords: null,
  weightKg: '',
  size: PACKAGE_SIZE.MEDIUM,
  description: '',
  recipientName: '',
  recipientPhone: '',
  recipientAddress: '',
  paymentMethod: 'pay_on_delivery',
  notes: '',
};

function formatNaira(amount) {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

function formatExpiry(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${mins}:${String(secs).padStart(2, '0')} remaining`;
}

/**
 * @notice 3-Step Delivery Booking Flow (/book)
 * @dev Step 1: Addresses (map pin picking) — Step 2: Package & recipient —
 * Step 3: Server-issued quote review & confirmation.
 */
export function BookDeliveryPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [activePoint, setActivePoint] = useState('pickup');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleMapSelect = (coords) => {
    if (activePoint === 'pickup') {
      set('pickupCoords', coords);
    } else {
      set('dropoffCoords', coords);
    }
  };

  const pickupCoordsArray = useMemo(
    () => (form.pickupCoords ? [form.pickupCoords.lat, form.pickupCoords.lng] : null),
    [form.pickupCoords]
  );
  const dropoffCoordsArray = useMemo(
    () => (form.dropoffCoords ? [form.dropoffCoords.lat, form.dropoffCoords.lng] : null),
    [form.dropoffCoords]
  );

  const validateStep1 = () => {
    const e = {};
    if (!form.pickupAddress || form.pickupAddress.trim().length < 3)
      e.pickupAddress = 'Enter a pickup address (min 3 characters).';
    if (!form.pickupCoords) e.pickupCoords = 'Tap the map to pin the pickup location.';
    if (!form.dropoffAddress || form.dropoffAddress.trim().length < 3)
      e.dropoffAddress = 'Enter a drop-off address (min 3 characters).';
    if (!form.dropoffCoords) e.dropoffCoords = 'Tap the map to pin the drop-off location.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e = {};
    const weight = Number(form.weightKg);
    if (!form.weightKg || isNaN(weight) || weight <= 0 || weight > 100)
      e.weightKg = 'Enter a weight between 0.1 and 100 kg.';
    if (!form.recipientName || form.recipientName.trim().length < 2)
      e.recipientName = 'Enter the recipient name.';
    if (!form.recipientPhone || form.recipientPhone.trim().length < 7)
      e.recipientPhone = 'Enter a valid recipient phone number.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const requestQuote = async () => {
    setQuoteLoading(true);
    setBookingError('');
    try {
      const result = await getQuote({
        pickup: {
          address: form.pickupAddress.trim(),
          lat: form.pickupCoords.lat,
          lng: form.pickupCoords.lng,
        },
        dropoff: {
          address: form.dropoffAddress.trim(),
          lat: form.dropoffCoords.lat,
          lng: form.dropoffCoords.lng,
        },
        weightKg: Number(form.weightKg),
        size: form.size,
      });
      setQuote(result);
      setStep(3);
    } catch (err) {
      setBookingError(err.message || 'Could not compute a quote. Please try again.');
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      if (validateStep1()) setStep(2);
    } else if (step === 2) {
      if (validateStep2()) await requestQuote();
    }
  };

  const handleConfirm = async () => {
    if (!quote) return;
    setBooking(true);
    setBookingError('');
    try {
      const result = await bookDelivery({
        quoteId: quote.quoteId,
        recipientName: form.recipientName.trim(),
        recipientPhone: form.recipientPhone.trim(),
        recipientAddress: form.recipientAddress.trim() || undefined,
        notes: form.notes.trim() || undefined,
        paymentMethod: form.paymentMethod,
      });
      setConfirmation(result);
    } catch (err) {
      setBookingError(err.message || 'Booking failed. Please try again.');
    } finally {
      setBooking(false);
    }
  };

  // ---------- Success screen ----------
  if (confirmation) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <Card>
          <div className="text-center py-6 space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#F1F5F9]">Delivery Booked</h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                Your parcel is confirmed. Share the tracking number with the recipient.
              </p>
            </div>

            <div className="bg-[#0F172A] border border-[#334155] rounded-card p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8] mb-1">Tracking Number</p>
              <p className="font-mono text-2xl font-bold text-[#2DD4BF] tracking-wide">
                {confirmation.trackingNumber}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left text-sm">
              <div className="bg-[#0F172A] border border-[#334155] rounded-control p-3">
                <p className="text-[11px] text-[#94A3B8] uppercase">Total Price</p>
                <p className="font-semibold text-[#F1F5F9]">{formatNaira(confirmation.price)}</p>
              </div>
              <div className="bg-[#0F172A] border border-[#334155] rounded-control p-3">
                <p className="text-[11px] text-[#94A3B8] uppercase">Distance</p>
                <p className="font-semibold text-[#F1F5F9]">{confirmation.distanceKm} km</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link to={`/track/${confirmation.trackingNumber}`}>
                <Button variant="primary">Track This Parcel</Button>
              </Link>
              <Link to="/orders">
                <Button variant="secondary">View My Orders</Button>
              </Link>
              <Button variant="ghost" onClick={() => { setConfirmation(null); setStep(1); setForm(initialForm); setQuote(null); }}>
                Book Another
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#F1F5F9]">Book a Delivery</h1>
        <p className="text-sm text-[#94A3B8] mt-1">Three quick steps to ship a parcel across Nigeria.</p>
      </div>

      <Stepper currentStep={step} className="mb-8" />

      {/* STEP 1 — Addresses */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="flex gap-2">
            {[
              { key: 'pickup', label: 'Set Pickup Pin', icon: <MapPin className="w-4 h-4" /> },
              { key: 'dropoff', label: 'Set Drop-off Pin', icon: <MapPin className="w-4 h-4" /> },
            ].map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setActivePoint(p.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control text-sm font-medium border transition-colors ${
                  activePoint === p.key
                    ? 'bg-[#14B8A6]/15 border-[#14B8A6] text-[#2DD4BF]'
                    : 'bg-[#1E293B] border-[#334155] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {p.icon}
                {p.label}
              </button>
            ))}
          </div>

          <MapView
            pickupCoords={pickupCoordsArray}
            dropoffCoords={dropoffCoordsArray}
            onLocationSelect={handleMapSelect}
            height="300px"
          />
          <p className="text-xs text-[#94A3B8]">
            Tap anywhere on the map to place the <strong className="text-[#2DD4BF]">{activePoint}</strong> pin.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Pickup Address"
              required
              placeholder="e.g. 12 Commercial Avenue, Yaba, Lagos"
              value={form.pickupAddress}
              onChange={(e) => set('pickupAddress', e.target.value)}
              error={errors.pickupAddress}
            />
            <Input
              label="Drop-off Address"
              required
              placeholder="e.g. 5 Admiralty Way, Lekki Phase 1, Lagos"
              value={form.dropoffAddress}
              onChange={(e) => set('dropoffAddress', e.target.value)}
              error={errors.dropoffAddress}
            />
          </div>
          {(errors.pickupCoords || errors.dropoffCoords) && (
            <p className="text-xs text-[#EF4444]">{errors.pickupCoords || errors.dropoffCoords}</p>
          )}
        </div>
      )}

      {/* STEP 2 — Package & Recipient */}
      {step === 2 && (
        <div className="space-y-5">
          <Card title="Package Details" subtitle="Weight and size determine the delivery fee.">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Weight (kg)"
                required
                type="number"
                min="0.1"
                max="100"
                step="0.1"
                placeholder="e.g. 4.5"
                value={form.weightKg}
                onChange={(e) => set('weightKg', e.target.value)}
                error={errors.weightKg}
              />
              <Select
                label="Package Size"
                required
                options={SIZE_OPTIONS}
                value={form.size}
                onChange={(e) => set('size', e.target.value)}
              />
            </div>
            <div className="mt-4">
              <Input
                label="Package Description (optional)"
                placeholder="e.g. Box of phone accessories"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </div>
          </Card>

          <Card title="Recipient & Payment" subtitle="Who receives the parcel and how they pay.">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Recipient Name"
                required
                placeholder="Full name"
                value={form.recipientName}
                onChange={(e) => set('recipientName', e.target.value)}
                error={errors.recipientName}
              />
              <Input
                label="Recipient Phone"
                required
                type="tel"
                placeholder="e.g. 08012345678"
                value={form.recipientPhone}
                onChange={(e) => set('recipientPhone', e.target.value)}
                error={errors.recipientPhone}
              />
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Recipient Landmark (optional)"
                placeholder="e.g. Beside GTBank, blue gate"
                value={form.recipientAddress}
                onChange={(e) => set('recipientAddress', e.target.value)}
              />
              <Select
                label="Payment Method"
                required
                options={PAYMENT_OPTIONS}
                value={form.paymentMethod}
                onChange={(e) => set('paymentMethod', e.target.value)}
              />
            </div>
            <div className="mt-4">
              <Input
                label="Delivery Notes (optional)"
                placeholder="e.g. Call on arrival, handle with care"
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
              />
            </div>
          </Card>
        </div>
      )}

      {/* STEP 3 — Quote Review & Confirm */}
      {step === 3 && quote && (
        <div className="space-y-5">
          <Card
            title="Your Quote"
            subtitle="Computed server-side. Valid for 15 minutes from issue."
            action={
              <Button
                variant="ghost"
                size="sm"
                icon={<RefreshCw className="w-4 h-4" />}
                loading={quoteLoading}
                onClick={requestQuote}
              >
                Refresh
              </Button>
            }
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-[#0F172A] border border-[#334155] rounded-control p-3">
                <p className="text-[11px] text-[#94A3B8] uppercase">Total Price</p>
                <p className="font-heading text-xl font-bold text-[#2DD4BF]">{formatNaira(quote.price)}</p>
              </div>
              <div className="bg-[#0F172A] border border-[#334155] rounded-control p-3">
                <p className="text-[11px] text-[#94A3B8] uppercase">Distance</p>
                <p className="font-heading text-xl font-bold text-[#F1F5F9]">{quote.distanceKm} km</p>
              </div>
              <div className="bg-[#0F172A] border border-[#334155] rounded-control p-3">
                <p className="text-[11px] text-[#94A3B8] uppercase">Weight</p>
                <p className="font-heading text-xl font-bold text-[#F1F5F9]">{quote.weightKg} kg</p>
              </div>
              <div className="bg-[#0F172A] border border-[#334155] rounded-control p-3">
                <p className="text-[11px] text-[#94A3B8] uppercase flex items-center justify-center gap-1">
                  <Clock className="w-3 h-3" /> Valid Until
                </p>
                <p className="font-heading text-sm font-bold text-[#F59E0B] mt-1">{formatExpiry(quote.expiresAt)}</p>
              </div>
            </div>
          </Card>

          <Card title="Trip Summary">
            <dl className="space-y-3 text-sm">
              <div className="flex gap-3">
                <MapPin className="w-4 h-4 text-[#14B8A6] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] uppercase text-[#94A3B8]">Pickup</dt>
                  <dd className="text-[#F1F5F9]">{form.pickupAddress}</dd>
                </div>
              </div>
              <div className="flex gap-3">
                <MapPin className="w-4 h-4 text-[#8B5CF6] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] uppercase text-[#94A3B8]">Drop-off</dt>
                  <dd className="text-[#F1F5F9]">{form.dropoffAddress}</dd>
                </div>
              </div>
              <div className="flex gap-3">
                <Package className="w-4 h-4 text-[#94A3B8] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] uppercase text-[#94A3B8]">Package</dt>
                  <dd className="text-[#F1F5F9]">
                    {form.weightKg} kg &middot; {form.size}
                    {form.description ? ` · ${form.description}` : ''}
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <User className="w-4 h-4 text-[#94A3B8] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-[11px] uppercase text-[#94A3B8]">Recipient</dt>
                  <dd className="text-[#F1F5F9]">
                    {form.recipientName} &middot; {form.recipientPhone}
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                {form.paymentMethod === 'bank_transfer' ? (
                  <Landmark className="w-4 h-4 text-[#94A3B8] mt-0.5 shrink-0" />
                ) : (
                  <Banknote className="w-4 h-4 text-[#94A3B8] mt-0.5 shrink-0" />
                )}
                <div>
                  <dt className="text-[11px] uppercase text-[#94A3B8]">Payment</dt>
                  <dd className="text-[#F1F5F9]">
                    {PAYMENT_OPTIONS.find((o) => o.value === form.paymentMethod)?.label}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          {bookingError && (
            <div className="bg-[#EF4444]/10 border border-[#EF4444]/40 rounded-control px-4 py-3 text-sm text-[#FCA5A5]">
              {bookingError}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8">
        <Button
          variant="ghost"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => (step === 3 ? setStep(2) : setStep(1))}
          disabled={booking}
        >
          Back
        </Button>

        {step < 3 ? (
          <Button
            variant="primary"
            icon={step === 2 ? <Package className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            onClick={handleNext}
            loading={quoteLoading}
          >
            {step === 1 ? 'Continue to Package' : 'Get Quote & Review'}
          </Button>
        ) : (
          <Button
            variant="primary"
            size="lg"
            icon={<CheckCircle2 className="w-5 h-5" />}
            onClick={handleConfirm}
            loading={booking}
          >
            Confirm Booking — {formatNaira(quote.price)}
          </Button>
        )}
      </div>
    </div>
  );
}

export default BookDeliveryPage;
