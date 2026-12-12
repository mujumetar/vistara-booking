import React, { useEffect, useState } from 'react';
import { X, IndianRupee, Receipt } from 'lucide-react';
import type { Booking, PaymentRecord } from '../types';
import { formatDate, formatINR } from '../lib/format';
import { api } from '../lib/api';

interface PaymentModalProps {
  booking: Booking;
  onClose: () => void;
  onSaved: () => void;
}

export function PaymentModal({ booking, onClose, onSaved }: PaymentModalProps) {
  const [amount, setAmount] = useState<number>(Math.max(1000, booking.balance_amount));
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<'UPI' | 'PayU' | 'Bank Transfer' | 'Cash'>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState<PaymentRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getBooking(booking.id)
      .then((res) => setHistory(res.payments || []))
      .catch(() => {});
  }, [booking.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.createPayment({
        booking_id: booking.id,
        amount: Number(amount),
        payment_date: paymentDate,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Update Payment · {booking.booking_ref}
            </h3>
            <p className="text-xs text-slate-500">{booking.customer_name}</p>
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
              <div className="text-slate-500">Total Amount</div>
              <div className="font-bold text-slate-900">{formatINR(booking.total_amount)}</div>
            </div>
            <div>
              <div className="text-slate-500">Advance Paid</div>
              <div className="font-bold text-emerald-700">{formatINR(booking.advance_paid)}</div>
            </div>
            <div>
              <div className="text-slate-500">Balance Due</div>
              <div className="font-bold text-rose-600">{formatINR(booking.balance_amount)}</div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Payment Amount (₹) *
              </label>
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
              {booking.balance_amount > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(booking.balance_amount)}
                  className="mt-1 rounded bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 hover:bg-teal-100"
                >
                  Set Full Balance ({formatINR(booking.balance_amount)})
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Payment Date *
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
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
                <option value="Cash">Cash</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Transaction Ref / UTR
              </label>
              <input
                type="text"
                placeholder="UPI-4321..."
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
            <input
              type="text"
              placeholder="e.g. Second installment collected"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          {history.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                <Receipt className="h-3.5 w-3.5 text-teal-600" />
                Payment History
              </div>
              <div className="space-y-1.5 text-xs">
                {history.map((p) => (
                  <div key={p.id} className="flex items-center justify-between border-b border-slate-100 pb-1 last:border-0">
                    <div>
                      <span className="font-mono font-semibold text-slate-700">{p.receipt_no}</span> ·{' '}
                      <span>{formatDate(p.payment_date)}</span> ({p.method})
                    </div>
                    <span className="font-bold text-emerald-700">{formatINR(p.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {saving ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
