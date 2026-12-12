import React, { useState } from 'react';
import { Plus, Check, X, Sparkles, Clock, Users } from 'lucide-react';
import { TourPackage } from '../types';
import { formatINR } from '../lib/format';
import { api } from '../lib/api';

interface PackagesViewProps {
  packages: TourPackage[];
  onRefresh: () => void;
}

export function PackagesView({ packages, onRefresh }: PackagesViewProps) {
  const [editing, setEditing] = useState<TourPackage | null>(null);
  const [showNew, setShowNew] = useState(false);

  const [form, setForm] = useState({
    name: '',
    destination: 'Goa',
    category: 'Group',
    duration_nights: 3,
    duration_days: 4,
    price_per_person: 5555,
    min_pax: 2,
    token_per_person: 2500,
    hotel_tier: '3-Star North Goa Resort',
    highlightsText: '',
    inclusionsText: '',
    is_active: 1,
  });

  function openNew() {
    setEditing(null);
    setForm({
      name: '',
      destination: 'Goa',
      category: 'Group',
      duration_nights: 3,
      duration_days: 4,
      price_per_person: 5999,
      min_pax: 2,
      token_per_person: 2500,
      hotel_tier: '3-Star Resort',
      highlightsText: 'Airport/Station Pickup & Drop\nMandovi River Dinner Cruise\nNorth Goa AC Sightseeing',
      inclusionsText: '3 Nights Stay\nDaily Breakfast & Dinner\nCoordinator Support',
      is_active: 1,
    });
    setShowNew(true);
  }

  function openEdit(pkg: TourPackage) {
    setEditing(pkg);
    setForm({
      name: pkg.name,
      destination: pkg.destination,
      category: pkg.category,
      duration_nights: pkg.duration_nights,
      duration_days: pkg.duration_days,
      price_per_person: pkg.price_per_person,
      min_pax: pkg.min_pax,
      token_per_person: pkg.token_per_person,
      hotel_tier: pkg.hotel_tier,
      highlightsText: (pkg.highlights || []).join('\n'),
      inclusionsText: (pkg.inclusions || []).join('\n'),
      is_active: pkg.is_active,
    });
    setShowNew(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<TourPackage> = {
      name: form.name,
      destination: form.destination,
      category: form.category,
      duration_nights: Number(form.duration_nights),
      duration_days: Number(form.duration_days),
      price_per_person: Number(form.price_per_person),
      min_pax: Number(form.min_pax),
      token_per_person: Number(form.token_per_person),
      hotel_tier: form.hotel_tier,
      highlights: form.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      inclusions: form.inclusionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      exclusions: editing?.exclusions || [],
      default_itinerary: editing?.default_itinerary || [],
      image_url: editing?.image_url || '',
      is_active: form.is_active,
    };

    if (editing) {
      await api.updatePackage(editing.id, payload);
    } else {
      await api.createPackage(payload);
    }
    setShowNew(false);
    onRefresh();
  }

  async function toggleActive(pkg: TourPackage) {
    await api.updatePackage(pkg.id, { ...pkg, is_active: pkg.is_active ? 0 : 1 });
    onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Tour Packages Catalog
          </h1>
          <p className="text-xs text-slate-500">
            Vistara Holidays active inventory synced with the online customer booking portal
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Add Package
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-xs transition ${
              pkg.is_active ? 'border-slate-200' : 'border-slate-200 opacity-65'
            }`}
          >
            <div>
              <div className="relative h-40 w-full bg-slate-200">
                {pkg.image_url && (
                  <img
                    src={pkg.image_url}
                    alt={pkg.name}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-900">
                    {pkg.destination}
                  </span>
                  <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                    {pkg.category}
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
                  <div>
                    <div className="font-mono text-[10px] text-cyan-200">{pkg.code}</div>
                    <h3 className="font-display text-base font-bold leading-snug">{pkg.name}</h3>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-[11px] text-slate-500">Starting Price</div>
                    <div className="font-display text-xl font-extrabold text-teal-800">
                      {formatINR(pkg.price_per_person)}
                      <span className="text-xs font-normal text-slate-500"> / person</span>
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-600">
                    <div className="inline-flex items-center gap-1 font-semibold">
                      <Clock className="h-3.5 w-3.5 text-teal-600" />
                      {pkg.duration_nights}N / {pkg.duration_days}D
                    </div>
                    <div className="flex items-center justify-end gap-1 text-[11px] text-slate-500">
                      <Users className="h-3 w-3" /> Min {pkg.min_pax} Pax · Token{' '}
                      {formatINR(pkg.token_per_person)}
                    </div>
                  </div>
                </div>

                <div className="text-xs font-medium text-slate-700">{pkg.hotel_tier}</div>

                <ul className="space-y-1 text-xs text-slate-600">
                  {pkg.highlights.slice(0, 3).map((h, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-3">
              <button
                onClick={() => toggleActive(pkg)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  pkg.is_active
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {pkg.is_active ? 'Active on Portal' : 'Hidden'}
              </button>
              <button
                onClick={() => openEdit(pkg)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Edit Package
              </button>
            </div>
          </div>
        ))}
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editing ? 'Edit Tour Package' : 'Create Tour Package'}
              </h3>
              <button
                onClick={() => setShowNew(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Package Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Destination
                  </label>
                  <input
                    required
                    value={form.destination}
                    onChange={(e) => setForm({ ...form, destination: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Price / Person (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={form.price_per_person}
                    onChange={(e) => setForm({ ...form, price_per_person: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Token Advance / Pax (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={form.token_per_person}
                    onChange={(e) => setForm({ ...form, token_per_person: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nights / Days / Min Pax
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="number"
                      value={form.duration_nights}
                      onChange={(e) =>
                        setForm({ ...form, duration_nights: Number(e.target.value) })
                      }
                      className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
                    />
                    <input
                      type="number"
                      value={form.duration_days}
                      onChange={(e) =>
                        setForm({ ...form, duration_days: Number(e.target.value) })
                      }
                      className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
                    />
                    <input
                      type="number"
                      value={form.min_pax}
                      onChange={(e) => setForm({ ...form, min_pax: Number(e.target.value) })}
                      className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Hotel Tier
                  </label>
                  <input
                    value={form.hotel_tier}
                    onChange={(e) => setForm({ ...form, hotel_tier: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Highlights (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={form.highlightsText}
                    onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Inclusions (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={form.inclusionsText}
                    onChange={(e) => setForm({ ...form, inclusionsText: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNew(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Save Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
