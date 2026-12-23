import { useMemo, useState } from 'react';
import {
  Check,
  Database,
  Eye,
  FileText,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  CategoryFilter,
  DistrictFilter,
  VerificationStatus,
  WorkerAccount,
} from '../types';
import {
  SERVICE_CATEGORIES,
  SRI_LANKA_PROVINCE_GROUPS,
  formatWorkerCategoryBadge,
  formatWorkerRate,
  getCategoryMeta,
  getInitials,
} from '../utils/matching';
import { CategoryIcon } from './CategoryIcon';
import { AboutTermsSheet, ConfirmLogoutModal } from './LegalModals';
import { MobileFrame } from './MobileFrame';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

type AdminFilter = 'pending' | 'approved' | 'rejected';

interface AdminAppProps {
  adminEmail: string;
  workers: WorkerAccount[];
  loading: boolean;
  onRefreshWorkers: () => Promise<void>;
  onSeedSampleWorkers: () => Promise<void>;
  onUpdateWorkerStatus: (workerId: string, status: VerificationStatus) => Promise<void>;
  onLogOut: () => Promise<void>;
}

export function AdminApp({
  adminEmail,
  workers,
  loading,
  onRefreshWorkers,
  onSeedSampleWorkers,
  onUpdateWorkerStatus,
  onLogOut,
}: AdminAppProps) {
  const [filter, setFilter] = useState<AdminFilter>('pending');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [districtFilter, setDistrictFilter] = useState<DistrictFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [showAboutTerms, setShowAboutTerms] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const counts = useMemo(
    () => ({
      pending: workers.filter((w) => w.status === 'pending').length,
      approved: workers.filter((w) => w.status === 'approved').length,
      rejected: workers.filter((w) => w.status === 'rejected').length,
    }),
    [workers],
  );

  const filteredWorkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workers
      .filter((w) => {
        if (w.status !== filter) return false;
        if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
        if (districtFilter !== 'All' && w.district !== districtFilter) return false;
        if (!q) return true;
        const catMeta = getCategoryMeta(w.category);
        return (
          w.workerCode.toLowerCase().includes(q) ||
          w.name.toLowerCase().includes(q) ||
          w.city.toLowerCase().includes(q) ||
          w.district.toLowerCase().includes(q) ||
          (w.address || '').toLowerCase().includes(q) ||
          catMeta.label.toLowerCase().includes(q) ||
          catMeta.badgeLabel.toLowerCase().includes(q) ||
          w.vehicleTypes.some((v) => v.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [workers, filter, categoryFilter, districtFilter, searchQuery]);

  const handleStatusChange = async (workerId: string, status: VerificationStatus) => {
    setBusyId(workerId);
    try {
      await onUpdateWorkerStatus(workerId, status);
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      await onSeedSampleWorkers();
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogOut();
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  const header = (
    <div className="h-[58px] px-4 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <div className="h-8 w-8 rounded-xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center shrink-0">
          <ShieldCheck className="h-4 w-4 text-[#E5B869]" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-white truncate leading-tight">
            Work<span className="text-[#E5B869]">LK</span> Admin
          </p>
          <p className="text-[10px] text-zinc-500 truncate">{adminEmail}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <PWAInstallButton variant="icon" />
        <button
          type="button"
          onClick={() => setShowAboutTerms(true)}
          aria-label="About and Terms of Use"
          className="btn-luxury h-9 w-9 rounded-xl bg-[#141417] hover:bg-[#1D1D22] border border-white/[0.08] text-zinc-300 flex items-center justify-center"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void onRefreshWorkers()}
          disabled={loading}
          aria-label="Refresh worker applications"
          className="btn-luxury h-9 w-9 rounded-xl bg-[#141417] hover:bg-[#1D1D22] border border-white/[0.08] text-zinc-300 flex items-center justify-center"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className="btn-luxury min-h-[36px] px-3 rounded-xl bg-[#141417] hover:bg-rose-500/15 border border-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-rose-300 flex items-center gap-1.5 whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  const overlay = (
    <>
      {lightbox && (
        <div
          className="absolute inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col p-5 animate-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <p className="text-sm font-semibold text-white truncate">{lightbox.title}</p>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close document preview"
              className="btn-luxury h-10 w-10 rounded-xl bg-[#18181D] hover:bg-[#23232A] text-white flex items-center justify-center shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-hidden animate-sheet-up">
            <SafeImage
              src={lightbox.src}
              alt={lightbox.title}
              priority
              className="max-h-full max-w-full rounded-2xl object-contain border border-white/[0.12]"
            />
          </div>
        </div>
      )}
      <AboutTermsSheet open={showAboutTerms} onClose={() => setShowAboutTerms(false)} />
      <ConfirmLogoutModal
        open={showLogoutConfirm}
        busy={loggingOut}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </>
  );

  return (
    <MobileFrame header={header} overlay={overlay}>
      <div className="px-5 pt-5 pb-8 space-y-5 animate-fade-up">
        {/* Executive KPI Summary */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-3">
            <p className="text-[11px] text-zinc-500">Pending</p>
            <p className="font-display text-xl font-bold text-[#E5B869] tabular-nums mt-0.5">
              {counts.pending}
            </p>
          </div>
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-3">
            <p className="text-[11px] text-zinc-500">Verified</p>
            <p className="font-display text-xl font-bold text-emerald-400 tabular-nums mt-0.5">
              {counts.approved}
            </p>
          </div>
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-3">
            <p className="text-[11px] text-zinc-500">Rejected</p>
            <p className="font-display text-xl font-bold text-rose-400 tabular-nums mt-0.5">
              {counts.rejected}
            </p>
          </div>
        </div>

        {/* Search Workers (including by Worker ID) */}
        <div className="relative">
          <Search
            className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Worker ID (WLK-...), name, trade, or city..."
            aria-label="Search worker applications"
            className="w-full h-[44px] pl-10 pr-4 rounded-xl bg-[#141417] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B869]"
          />
        </div>

        {/* Category (25) & District (25) Filter Controls */}
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
            className="w-full h-[42px] px-3 rounded-xl bg-[#141417] border border-white/[0.08] text-xs font-medium text-zinc-200 focus:outline-none focus:border-[#E5B869]"
          >
            <option value="all" className="bg-[#141417]">
              All Categories ({SERVICE_CATEGORIES.length})
            </option>
            {SERVICE_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-[#141417]">
                {cat.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value as DistrictFilter)}
            className="w-full h-[42px] px-3 rounded-xl bg-[#141417] border border-white/[0.08] text-xs font-medium text-zinc-200 focus:outline-none focus:border-[#E5B869]"
          >
            <option value="All" className="bg-[#141417]">
              All 25 Districts
            </option>
            {SRI_LANKA_PROVINCE_GROUPS.map((group) => (
              <optgroup key={group.province} label={group.province} className="bg-[#141417]">
                {group.districts.map((dist) => (
                  <option key={dist} value={dist} className="bg-[#141417]">
                    {dist}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Status Filter Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#141417] border border-white/[0.08]">
          {(
            [
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'approved', label: `Approved (${counts.approved})` },
              { id: 'rejected', label: 'Rejected' },
            ] as { id: AdminFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`btn-luxury min-h-[40px] px-2 rounded-xl text-xs font-semibold whitespace-nowrap truncate ${
                  active ? 'bg-[#E5B869] text-[#09090B]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {filteredWorkers.length === 0 ? (
          <div className="py-12 px-5 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-2">
            <p className="text-sm font-semibold text-white">No {filter} workers</p>
            <p className="text-xs text-zinc-400">
              {searchQuery.trim() || categoryFilter !== 'all' || districtFilter !== 'All'
                ? 'No worker profiles match your active category, district, or search filter.'
                : filter === 'pending'
                  ? 'All worker ID and verification submissions have been reviewed.'
                  : 'Switch tabs above to inspect other verification statuses.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredWorkers.map((wrk, idx) => {
              const isDriver = wrk.category === 'drivers';
              const categoryBadge = formatWorkerCategoryBadge(wrk);
              const docItems: { src: string; label: string; title: string }[] = [];

              if (wrk.nicFrontUrl) {
                docItems.push({
                  src: wrk.nicFrontUrl,
                  label: 'NIC Front',
                  title: `${wrk.name} — National ID (Front)`,
                });
              }
              if (wrk.nicBackUrl) {
                docItems.push({
                  src: wrk.nicBackUrl,
                  label: 'NIC Back',
                  title: `${wrk.name} — National ID (Back)`,
                });
              }
              if (isDriver && wrk.licenseFrontUrl) {
                docItems.push({
                  src: wrk.licenseFrontUrl,
                  label: 'License Front',
                  title: `${wrk.name} — Driving License (Front)`,
                });
              }
              if (isDriver && wrk.licenseBackUrl) {
                docItems.push({
                  src: wrk.licenseBackUrl,
                  label: 'License Back',
                  title: `${wrk.name} — Driving License (Back)`,
                });
              }
              if (!isDriver && wrk.certificateUrl) {
                docItems.push({
                  src: wrk.certificateUrl,
                  label: 'Certificate / Work',
                  title: `${wrk.name} — Work Certificate / Past Work`,
                });
              }

              return (
                <article
                  key={wrk.id}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="animate-stagger rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-4"
                >
                  {/* Top identity row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={wrk.photoUrl}
                        alt={wrk.name}
                        initials={getInitials(wrk.name)}
                        className="h-12 w-12 rounded-xl object-cover shrink-0 border border-white/[0.1]"
                      />
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-bold text-white truncate">
                          {wrk.name}
                        </h2>
                        <p className="font-mono text-xs text-[#E5B869] tabular-nums truncate">
                          ID: {wrk.workerCode}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-400 tabular-nums truncate">
                          {wrk.phone || 'Verified Worker'} · Google ✓
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        wrk.status === 'approved'
                          ? 'text-emerald-400'
                          : wrk.status === 'pending'
                            ? 'text-[#E5B869]'
                            : 'text-rose-400'
                      }`}
                    >
                      {wrk.status === 'approved'
                        ? 'Approved'
                        : wrk.status === 'pending'
                          ? 'Pending'
                          : 'Rejected'}
                    </span>
                  </div>

                  {/* Category Strip */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0D0D10] border border-[#E5B869]/20 px-3 py-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F2D191] min-w-0">
                      <CategoryIcon
                        category={wrk.category}
                        className="h-3.5 w-3.5 text-[#E5B869] shrink-0"
                      />
                      <span className="truncate">{categoryBadge}</span>
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-400 tabular-nums shrink-0">
                      {wrk.experienceYears} yrs exp
                    </span>
                  </div>

                  {/* Structured details */}
                  <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                    <div>
                      <p className="text-zinc-500">District · City · Postal</p>
                      <p className="text-zinc-100 font-medium mt-0.5 tabular-nums">
                        {wrk.city}, {wrk.district}
                        {wrk.postalCode ? ` (${wrk.postalCode})` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Standard Rate</p>
                      <p className="text-[#E5B869] font-semibold mt-0.5 tabular-nums">
                        {formatWorkerRate(wrk.rateAmount, wrk.rateUnit)}
                      </p>
                    </div>
                    {wrk.address && (
                      <div className="col-span-2">
                        <p className="text-zinc-500 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#E5B869]" aria-hidden="true" />
                          Residential Address
                        </p>
                        <p className="text-zinc-200 font-medium mt-0.5">{wrk.address}</p>
                      </div>
                    )}
                    {isDriver && wrk.vehicleTypes.length > 0 && (
                      <div className="col-span-2">
                        <p className="text-zinc-500">Vehicles Selected</p>
                        <p className="text-zinc-200 font-medium mt-0.5">
                          {wrk.vehicleTypes.join(' · ')}
                        </p>
                      </div>
                    )}
                    {wrk.bio && (
                      <div className="col-span-2">
                        <p className="text-zinc-500">Bio &amp; Skills</p>
                        <p className="text-zinc-300 leading-relaxed mt-0.5 line-clamp-2">
                          {wrk.bio}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Verification Documents */}
                  {docItems.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                      <p className="text-[11px] font-semibold text-zinc-500">
                        Submitted Verification Documents ({docItems.length})
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {docItems.map((docItem) => (
                          <button
                            key={docItem.label}
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: docItem.src,
                                title: docItem.title,
                              })
                            }
                            aria-label={`View ${docItem.title}`}
                            className="group relative h-24 rounded-xl overflow-hidden border border-white/[0.08] bg-[#09090B]"
                          >
                            <SafeImage
                              src={docItem.src}
                              alt={docItem.title}
                              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-2">
                              <span className="text-[11px] font-medium text-white truncate">
                                {docItem.label}
                              </span>
                              <Eye
                                className="h-3.5 w-3.5 text-zinc-200 shrink-0"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Admin Approve / Reject Actions */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    {wrk.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busyId === wrk.id}
                        onClick={() => void handleStatusChange(wrk.id, 'rejected')}
                        aria-label={`Reject ${wrk.name}`}
                        className={`btn-luxury min-h-[46px] rounded-xl bg-[#1B1B21] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/35 text-xs font-semibold text-rose-400 flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                          wrk.status === 'approved' ? 'col-span-2' : ''
                        }`}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>{wrk.status === 'approved' ? 'Revoke Approval' : 'Reject'}</span>
                      </button>
                    )}

                    {wrk.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === wrk.id}
                        onClick={() => void handleStatusChange(wrk.id, 'approved')}
                        aria-label={`Approve ${wrk.name}`}
                        className={`btn-luxury min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-[#09090B] flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                          wrk.status === 'rejected' ? 'col-span-2' : ''
                        }`}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Sync Sample Workers Utility */}
        <div className="pt-2">
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedSamples()}
            className="btn-luxury w-full min-h-[44px] rounded-xl bg-[#141417] hover:bg-[#1B1B20] border border-white/[0.08] text-xs font-semibold text-zinc-400 hover:text-zinc-200 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Database className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
            <span>
              {seeding ? 'Syncing 6 Sample Workers...' : 'Sync 6 Sample Sri Lankan Workers'}
            </span>
          </button>
        </div>
      </div>
    </MobileFrame>
  );
}
