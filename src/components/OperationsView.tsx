import React, { useState } from 'react';
import { Building2, Ship, Bus, UserCheck, Plus, Phone, X, MessageCircle } from 'lucide-react';
import { Coordinator, Vendor } from '../types';
import { api } from '../lib/api';
import { openWhatsApp } from '../lib/format';

interface OperationsViewProps {
  vendors: Vendor[];
  coordinators: Coordinator[];
  onRefresh: () => void;
}

export function OperationsView({ vendors, coordinators, onRefresh }: OperationsViewProps) {
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [vendorForm, setVendorForm] = useState({
    name: '',
    type: 'Hotel' as Vendor['type'],
    location: 'North Goa',
    contact_person: '',
    phone: '',
    rate_note: '',
    notes: '',
  });

  async function handleAddVendor(e: React.FormEvent) {
    e.preventDefault();
    await api.createVendor(vendorForm);
    setShowAddVendor(false);
    setVendorForm({
      name: '',
      type: 'Hotel',
      location: 'North Goa',
      contact_person: '',
      phone: '',
      rate_note: '',
      notes: '',
    });
    onRefresh();
  }

  async function toggleCoordinatorStatus(c: Coordinator) {
    const next =
      c.status === 'Available' ? 'On Tour' : c.status === 'On Tour' ? 'Off Duty' : 'Available';
    await api.updateCoordinator(c.id, { ...c, status: next });
    onRefresh();
  }

  function vendorIcon(type: Vendor['type']) {
    if (type === 'Hotel') return <Building2 className="h-4 w-4 text-teal-700" />;
    if (type === 'Cruise & Water Sports') return <Ship className="h-4 w-4 text-cyan-700" />;
    return <Bus className="h-4 w-4 text-amber-700" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
            Ground Operations, Hotels &amp; Coordinators
          </h1>
          <p className="text-xs text-slate-500">
            Manage Goa &amp; Manali partner hotels, Mandovi cruise operators, Volvo/AC bus fleets, and Telugu/Tamil coordinators
          </p>
        </div>
        <button
          onClick={() => setShowAddVendor(true)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Add Partner Vendor
        </button>
      </div>

      {/* Coordinators Section */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-slate-600 sm:text-sm">
          <UserCheck className="h-4 w-4 text-teal-600" />
          On-Ground Tour Coordinators (Regional Language Dispatch)
        </h2>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {coordinators.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">{c.base_location}</div>
                </div>
                <button
                  onClick={() => toggleCoordinatorStatus(c)}
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    c.status === 'Available'
                      ? 'bg-emerald-50 text-emerald-700'
                      : c.status === 'On Tour'
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {c.status}
                </button>
              </div>
              <div className="rounded-lg bg-teal-50/70 px-2.5 py-1.5 text-xs font-medium text-teal-900">
                Languages: {c.languages}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 font-medium text-teal-800">
                  <Phone className="h-3.5 w-3.5 text-teal-600" />
                  {c.phone}
                </a>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openWhatsApp(c.whatsapp || c.phone, `Hi ${c.name}, dispatch update from Vistara Holidays:`)}
                    className="rounded-md bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100"
                    title="WhatsApp Coordinator"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-semibold text-slate-800">
                    {c.active_tours_count ?? 0} Active
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile Vendor Cards (< md) */}
      <div className="space-y-3 md:hidden">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
          Partner Hotels, Cruises &amp; Transport
        </h2>
        {vendors.map((v) => (
          <div key={v.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-slate-900 text-sm">{v.name}</div>
                <div className="text-xs text-slate-500">{v.location}</div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                {vendorIcon(v.type)}
                {v.type}
              </span>
            </div>
            {v.notes && <p className="text-xs text-slate-500">{v.notes}</p>}
            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
              <a href={`tel:${v.phone}`} className="inline-flex items-center gap-1 font-medium text-teal-800">
                <Phone className="h-3 w-3" /> {v.contact_person || v.phone}
              </a>
              <span className="font-semibold text-teal-800">{v.rate_note}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Vendors Table (md+) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <h2 className="font-display text-sm font-bold text-slate-800">
            Hotels, Cruise Operators &amp; Transport Fleets
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/60 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Partner Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Contracted Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vendors.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{v.name}</div>
                    {v.notes && <div className="text-xs text-slate-500">{v.notes}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {vendorIcon(v.type)}
                      {v.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{v.location}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-slate-800">{v.contact_person}</div>
                    <div className="text-slate-500">{v.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-teal-800">{v.rate_note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                Add Partner Vendor
              </h3>
              <button
                onClick={() => setShowAddVendor(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddVendor} className="space-y-3 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
                <input
                  required
                  value={vendorForm.name}
                  onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Type</label>
                  <select
                    value={vendorForm.type}
                    onChange={(e) =>
                      setVendorForm({ ...vendorForm, type: e.target.value as Vendor['type'] })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Hotel">Hotel</option>
                    <option value="Cruise & Water Sports">Cruise &amp; Water Sports</option>
                    <option value="Transport">Transport</option>
                    <option value="Sightseeing">Sightseeing</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Location
                  </label>
                  <input
                    required
                    value={vendorForm.location}
                    onChange={(e) => setVendorForm({ ...vendorForm, location: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Contact Person
                  </label>
                  <input
                    value={vendorForm.contact_person}
                    onChange={(e) =>
                      setVendorForm({ ...vendorForm, contact_person: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Contracted Rate Note
                </label>
                <input
                  placeholder="e.g. ₹1,500 / room / night"
                  value={vendorForm.rate_note}
                  onChange={(e) => setVendorForm({ ...vendorForm, rate_note: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddVendor(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
