import React, { useState } from 'react';
import {
  Plus,
  ArrowRightCircle,
  MessageCircle,
  Phone,
  Trash2,
  X,
  MapPin,
  Users,
} from 'lucide-react';
import { Lead, LeadStage, TourPackage, Coordinator } from '../types';
import { formatDate, formatINR, getLeadStageClass, openWhatsApp } from '../lib/format';
import { api } from '../lib/api';

interface LeadsViewProps {
  leads: Lead[];
  packages: TourPackage[];
  coordinators: Coordinator[];
  onRefresh: () => void;
  onConverted: () => void;
}

const STAGES: LeadStage[] = ['New', 'Contacted', 'Quote Sent', 'Follow Up', 'Converted', 'Lost'];

export function LeadsView({
  leads,
  packages,
  coordinators,
  onRefresh,
  onConverted,
}: LeadsViewProps) {
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [convertingId, setConvertingId] = useState<number | null>(null);

  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    origin_city: 'Hyderabad',
    preferred_language: 'Telugu',
    source: 'WhatsApp' as Lead['source'],
    package_id: (packages[0]?.id ?? '') as number | '',
    destination: 'Goa',
    travel_date: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
    pax_count: 4,
    budget_per_person: 5555,
    assigned_to: coordinators[0]?.name ?? 'Sai Kiran Reddy',
    notes: '',
  });

  const filtered = leads.filter((l) => stageFilter === 'All' || l.stage === stageFilter);

  async function handleStageChange(lead: Lead, nextStage: LeadStage) {
    await api.updateLead(lead.id, { ...lead, stage: nextStage });
    onRefresh();
  }

  async function handleConvert(lead: Lead) {
    setConvertingId(lead.id);
    try {
      await api.convertLead(lead.id);
      onConverted();
    } finally {
      setConvertingId(null);
    }
  }

  async function handleDelete(lead: Lead) {
    if (!window.confirm(`Remove lead ${lead.lead_code} (${lead.customer_name})?`)) return;
    await api.deleteLead(lead.id);
    onRefresh();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await api.createLead({
      ...form,
      package_id: form.package_id ? Number(form.package_id) : null,
      pax_count: Number(form.pax_count),
      budget_per_person: Number(form.budget_per_person),
    });
    setShowAdd(false);
    setForm({ ...form, customer_name: '', phone: '', notes: '' });
    onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Leads &amp; WhatsApp Inquiry Pipeline
          </h1>
          <p className="text-xs text-slate-500">
            Capture website, WhatsApp &amp; Instagram inquiries and convert to confirmed bookings in 1 click
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Add Inquiry
        </button>
      </div>

      {/* Stage Filter Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:flex-wrap sm:gap-2 sm:p-3.5">
        {(['All', ...STAGES] as const).map((st) => {
          const count =
            st === 'All' ? leads.length : leads.filter((l) => l.stage === st).length;
          return (
            <button
              key={st}
              onClick={() => setStageFilter(st)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                stageFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {/* Leads Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((lead) => (
          <div
            key={lead.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-200"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-800">
                      {lead.lead_code}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {lead.source}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                    {lead.customer_name}
                  </h3>
                </div>
                <select
                  value={lead.stage}
                  onChange={(e) => handleStageChange(lead, e.target.value as LeadStage)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold focus:outline-none ${getLeadStageClass(
                    lead.stage
                  )}`}
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s} className="bg-white text-slate-900">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-medium text-slate-800">{lead.phone}</span> ·{' '}
                  <span>{lead.preferred_language}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    From <strong className="text-slate-800">{lead.origin_city || 'India'}</strong> →{' '}
                    <strong className="text-teal-800">{lead.destination}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    {lead.pax_count} Pax · Travel {formatDate(lead.travel_date)} · Budget{' '}
                    {formatINR(lead.budget_per_person)}/pax
                  </span>
                </div>
              </div>

              {lead.package_name && (
                <div className="rounded-lg bg-teal-50/70 px-3 py-1.5 text-xs font-medium text-teal-900">
                  Interested in: {lead.package_name}
                </div>
              )}

              {lead.notes && (
                <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">{lead.notes}</p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="flex items-center gap-1">
                <button
                  onClick={() =>
                    openWhatsApp(
                      lead.whatsapp || lead.phone,
                      `Namaste ${lead.customer_name}! Greetings from Vistara Holidays (vistaraholiday.in). Sharing details for your ${lead.destination} trip (${lead.pax_count} Pax) on ${formatDate(
                        lead.travel_date
                      )}.`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </button>
                <button
                  onClick={() => handleDelete(lead)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {lead.stage !== 'Converted' ? (
                <button
                  onClick={() => handleConvert(lead)}
                  disabled={convertingId === lead.id}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  <ArrowRightCircle className="h-3.5 w-3.5" />
                  {convertingId === lead.id ? 'Converting...' : 'Convert to Booking'}
                </button>
              ) : (
                <span className="text-xs font-semibold text-emerald-700">✓ Converted</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Lead Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-sm sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                Add New Inquiry / Lead
              </h3>
              <button
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Customer Name *
                  </label>
                  <input
                    required
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Origin City
                  </label>
                  <input
                    value={form.origin_city}
                    onChange={(e) => setForm({ ...form, origin_city: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Language
                  </label>
                  <select
                    value={form.preferred_language}
                    onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Telugu">Telugu</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Hindi">Hindi</option>
                    <option value="English">English</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Source</label>
                  <select
                    value={form.source}
                    onChange={(e) =>
                      setForm({ ...form, source: e.target.value as Lead['source'] })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Website">Website</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Phone">Phone</option>
                    <option value="Referral">Referral</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Package Interest
                  </label>
                  <select
                    value={form.package_id}
                    onChange={(e) => {
                      const id = e.target.value ? Number(e.target.value) : '';
                      const pkg = packages.find((p) => p.id === id);
                      setForm({
                        ...form,
                        package_id: id,
                        destination: pkg ? pkg.destination : form.destination,
                        budget_per_person: pkg ? pkg.price_per_person : form.budget_per_person,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Custom</option>
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Travel Date
                  </label>
                  <input
                    type="date"
                    value={form.travel_date}
                    onChange={(e) => setForm({ ...form, travel_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Pax Count
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.pax_count}
                    onChange={(e) => setForm({ ...form, pax_count: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
