import { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Phone, Navigation, Search, Loader2,
  AlertCircle, LocateFixed, RefreshCw, Building2, X,
} from 'lucide-react';
import { useNearbyHospitals, type NearbyHospital } from '../../hooks/useNearbyHospitals';

// ── Helpers ───────────────────────────────────────────────────────────────────
function distanceBadgeColor(km: number) {
  if (km <= 2) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
  if (km <= 5) return 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400';
  return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
}

function openDirections(hospital: NearbyHospital) {
  window.open(
    `https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lon}`,
    '_blank',
    'noopener,noreferrer'
  );
}

// ── Hospital Card ─────────────────────────────────────────────────────────────
function HospitalCard({ hospital, index, query }: { hospital: NearbyHospital; index: number; query: string }) {
  // Highlight matched text
  function highlight(text: string) {
    if (!query.trim()) return <>{text}</>;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
      <>
        {parts.map((p, i) =>
          regex.test(p)
            ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-700/50 text-inherit rounded px-0.5">{p}</mark>
            : <span key={i}>{p}</span>
        )}
      </>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 p-5 flex flex-col gap-3"
      role="article"
      aria-label={`${hospital.name}, ${hospital.distance} kilometres away`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 flex items-center justify-center flex-shrink-0">
            <Building2 size={18} className="text-white" />
          </div>
          <h3 className="font-bold text-slate-800 dark:text-white text-sm leading-snug line-clamp-2">
            {highlight(hospital.name)}
          </h3>
        </div>
        <span className={`flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${distanceBadgeColor(hospital.distance)}`}>
          {hospital.distance} km
        </span>
      </div>

      {/* Address */}
      <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
        <MapPin size={12} className="text-teal-600 mt-0.5 flex-shrink-0" />
        <span className="line-clamp-2">{highlight(hospital.address)}</span>
      </div>

      {/* Phone */}
      {hospital.phone && (
        <a
          href={`tel:${hospital.phone}`}
          className="flex items-center gap-2 text-xs text-teal-700 dark:text-teal-400 hover:underline w-fit"
          aria-label={`Call ${hospital.name}`}
        >
          <Phone size={12} />
          {hospital.phone}
        </a>
      )}

      {/* Directions */}
      <button
        onClick={() => openDirections(hospital)}
        className="mt-auto w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-95 text-white text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
        aria-label={`Get directions to ${hospital.name}`}
      >
        <Navigation size={13} />
        Get Directions
      </button>
    </motion.div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function NearbyHospitals() {
  const { allHospitals, status, error, searchMode, requestLocation, searchByPlace, retry } = useNearbyHospitals();

  // nameFilter: instant client-side filter on already-fetched hospitals
  const [nameFilter, setNameFilter] = useState('');
  // placeInput: the place/city the user wants to search hospitals in
  const [placeInput, setPlaceInput] = useState('');
  const placeInputRef = useRef<HTMLInputElement>(null);

  // Client-side filter by hospital name or address
  const filtered = useMemo(() => {
    const q = nameFilter.trim().toLowerCase();
    if (!q) return allHospitals;
    return allHospitals.filter(
      h => h.name.toLowerCase().includes(q) || h.address.toLowerCase().includes(q)
    );
  }, [allHospitals, nameFilter]);

  const handlePlaceSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (placeInput.trim()) searchByPlace(placeInput.trim());
  };

  const clearNameFilter = () => setNameFilter('');

  const isLoading = status === 'locating' || status === 'fetching';

  return (
    <section aria-labelledby="nearby-hospitals-heading" className="mt-4">

      {/* ── Section Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2
            id="nearby-hospitals-heading"
            className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2"
          >
            <LocateFixed size={20} className="text-teal-600" />
            Nearby Breast Screening &amp; Hospitals
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Find hospitals and clinics near your location or any city
          </p>
        </div>
        {(status === 'done' || status === 'error') && (
          <button
            onClick={retry}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm hover:border-teal-400 hover:text-teal-600 transition-all"
          >
            <RefreshCw size={14} /> Reset
          </button>
        )}
      </div>

      {/* ── Search Controls ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">

        {/* Place / city search → triggers new Overpass fetch */}
        <form onSubmit={handlePlaceSearch} className="flex gap-2">
          <div className="relative flex-1">
            <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-teal-500" />
            <input
              ref={placeInputRef}
              type="text"
              value={placeInput}
              onChange={e => setPlaceInput(e.target.value)}
              placeholder="Search by city or area (e.g. Chennai)"
              aria-label="Search hospitals by city or area"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 placeholder-slate-400 shadow-sm"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !placeInput.trim()}
            className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5"
          >
            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            Search
          </button>
        </form>

        {/* Name filter → instant client-side filter */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={nameFilter}
            onChange={e => setNameFilter(e.target.value)}
            placeholder="Filter by hospital name…"
            aria-label="Filter hospitals by name"
            disabled={status !== 'done'}
            className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 placeholder-slate-400 shadow-sm disabled:opacity-50"
          />
          {nameFilter && (
            <button
              onClick={clearNameFilter}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear filter"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Use GPS button */}
      {status === 'idle' || status === 'denied' ? null : null}
      {status === 'idle' && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-900/20 dark:to-emerald-900/20 border border-teal-100 dark:border-teal-800 rounded-2xl p-8 text-center"
        >
          <div className="w-16 h-16 bg-gradient-to-br from-teal-600 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <LocateFixed size={28} className="text-white" />
          </div>
          <h3 className="font-bold text-slate-800 dark:text-white mb-2">Find Hospitals Near You</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm mx-auto">
            Use your current location or search for a city above to discover nearby hospitals and breast screening centres.
          </p>
          <button
            onClick={requestLocation}
            className="inline-flex items-center gap-2 px-6 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-semibold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 shadow-md"
            aria-label="Use my current location"
          >
            <LocateFixed size={16} /> Use My Location
          </button>
        </motion.div>
      )}

      {/* ── Loading ── */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-16 gap-4" role="status" aria-live="polite">
          <Loader2 size={36} className="animate-spin text-teal-600" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {status === 'locating' ? 'Getting your location…' : 'Searching for nearby hospitals…'}
          </p>
        </div>
      )}

      {/* ── Error / Denied ── */}
      {(status === 'error' || status === 'denied') && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6 flex flex-col sm:flex-row items-start gap-4"
          role="alert"
        >
          <AlertCircle size={24} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-red-700 dark:text-red-400 text-sm mb-1">
              {status === 'denied' ? 'Location Access Denied' : 'Something went wrong'}
            </p>
            <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={requestLocation}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-300 text-red-600 text-xs font-semibold hover:bg-red-50 transition-all"
            >
              <LocateFixed size={12} /> Try GPS
            </button>
            <button
              onClick={retry}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-all"
            >
              <RefreshCw size={12} /> Reset
            </button>
          </div>
        </motion.div>
      )}

      {/* ── Results ── */}
      {status === 'done' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* Context label */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
              {filtered.length === 0
                ? `No hospitals match "${nameFilter}"`
                : `${filtered.length} hospital${filtered.length !== 1 ? 's' : ''} found${searchMode === 'place' && placeInput ? ` near "${placeInput}"` : ' near your location'}`}
            </p>
            {/* Switch to GPS if currently showing place results */}
            {searchMode === 'place' && (
              <button
                onClick={requestLocation}
                className="flex items-center gap-1 text-xs text-teal-600 dark:text-teal-400 hover:underline"
              >
                <LocateFixed size={12} /> Use my location instead
              </button>
            )}
          </div>

          <AnimatePresence mode="popLayout">
            {filtered.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filtered.map((h, i) => (
                  <HospitalCard key={h.id} hospital={h} index={i} query={nameFilter} />
                ))}
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-12 text-slate-400"
              >
                <Building2 size={40} className="mx-auto mb-3 opacity-40" />
                <p className="font-medium text-sm">No results for "{nameFilter}"</p>
                <button onClick={clearNameFilter} className="text-teal-600 text-xs mt-2 hover:underline">
                  Clear filter
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}
