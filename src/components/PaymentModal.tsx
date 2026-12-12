import React, { useState } from 'react';
import { X, IndianRupee } from 'lucide-react';
import { Booking } from '../types';
import { formatINR } from '../lib/format';
import { api } from '../lib/api';

interface PaymentModalProps {
  booking: Booking;
  onClose: () => void;
  onSaved: () => void;
}

export function PaymentModal({ booking, onClose, onSaved }: PaymentModalProps) {
  const balance = Math.max(0, booking.total_amount - booking.amount_paid);
  const [amount, setAmount] = useState<number>(balance > 0 ? balance : booking.token_required);
  const [paymentType, setPaymentType] = useState<
    'Token Advance' | 'Balance Payment' | 'Full Payment' | 'Addon' | 'Refund'
  >(booking.amount_paid === 0 ? 'Token Advance' : 'Balance Payment');
  const [method, setMethod] = useState<'PayU' | 'UPI' | 'Bank Transfer' | 'Cash'>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.createPayment({
        booking_id: booking.id,
        amount: Number(amount),
        payment_type: paymentType,
        method,
        transaction_ref: transactionRef,
        notes,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">Record Payment</h3>
            <p className="text-xs text-slate-500">
              {booking.booking_ref} · {booking.customer_name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
            <div>
              <div className="text-slate-500">Total</div>
              <div className="font-bold text-slate-900">{formatINR(booking.total_amount)}</div>
            </div>
            <div>
              <div className="text-slate-500">Paid</div>
              <div className="font-bold text-emerald-700">{formatINR(booking.amount_paid)}</div>
            </div>
            <div>
              <div className="text-slate-500">Balance</div>
              <div className="font-bold text-rose-600">{formatINR(balance)}</div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Amount (₹)</label>
            <div className="relative">
              <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm font-semibold focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div className="mt-1.5 flex gap-2">
              {booking.token_required > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(booking.token_required)}
                  className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                >
                  Token ({formatINR(booking.token_required)})
                </button>
              )}
              {balance > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(balance)}
                  className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800 hover:bg-teal-100"
                >
                  Full Balance ({formatINR(balance)})
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Payment Type</label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as typeof paymentType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="Token Advance">Token Advance</option>
                <option value="Balance Payment">Balance Payment</option>
                <option value="Full Payment">Full Payment</option>
                <option value="Addon">Addon</option>
                <option value="Refund">Refund</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Method</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="UPI">UPI (GPay / PhonePe)</option>
                <option value="PayU">PayU Gateway</option>
                <option value="Bank Transfer">Bank Transfer (IMPS/NEFT)</option>
                <option value="Cash">Cash (Goa Office / Coordinator)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              UTR / Transaction Reference
            </label>
            <input
              type="text"
              placeholder="e.g. UPI-432198761234 or PAYU-88192"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
            <input
              type="text"
              placeholder="Optional payment note"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
