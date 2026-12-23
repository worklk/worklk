import { memo, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Check,
  Clock,
  Copy,
  FileText,
  Globe,
  Hash,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type {
  CategoryFilter,
  ChatConversation,
  CustomerAccount,
  DistrictFilter,
  ServiceCategory,
  ServiceRequest,
  Transmission,
  WorkerAccount,
} from '../types';
import {
  SCHEMA_LIMITS,
  SERVICE_CATEGORIES,
  SRI_LANKA_PROVINCE_GROUPS,
  buildConversationId,
  buildTelUrl,
  buildWhatsAppUrl,
  filterVerifiedWorkers,
  formatShortMessageTime,
  formatTransmissionLabel,
  formatWorkerCategoryBadge,
  formatWorkerRate,
  getCategoryMeta,
  getInitials,
  validateServiceRequestInput,
} from '../utils/matching';
import { CategoryIcon } from './CategoryIcon';
import { ChatThreadSheet } from './ChatThreadSheet';
import { AboutTermsSheet, ConfirmLogoutModal } from './LegalModals';
import { MobileFrame } from './MobileFrame';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

type CustomerTab = 'find' | 'requests' | 'messages' | 'profile';

interface ChatWorkerTarget {
  workerId: string;
  workerCode: string;
  workerName: string;
  workerCategory: ServiceCategory;
  workerPhotoUrl: string;
}

interface CustomerAppProps {
  customer: CustomerAccount;
  workers: WorkerAccount[];
  requests: ServiceRequest[];
  conversations: ChatConversation[];
  onSendServiceRequest: (params: {
    worker: WorkerAccount;
    date: string;
    time: string;
    locationArea: string;
    transmission?: Transmission | '';
    jobDescription?: string;
    note: string;
  }) => Promise<void>;
  onSendMessage: (params: {
    workerId: string;
    workerCode: string;
    workerName: string;
    workerCategory: ServiceCategory;
    workerPhotoUrl: string;
    text: string;
  }) => Promise<void>;
  onLogOut: () => Promise<void>;
}

function getDefaultDate(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  // Local date, not UTC (Sri Lanka is UTC+5:30)
  const local = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60_000);
  return local.toISOString().split('T')[0];
}

interface WorkerCardProps {
  worker: WorkerAccount;
  index: number;
  onSelect: (id: string) => void;
}

const WorkerCard = memo(function WorkerCard({ worker, index, onSelect }: WorkerCardProps) {
  const categoryBadge = formatWorkerCategoryBadge(worker);

  return (
    <button
      type="button"
      onClick={() => onSelect(worker.id)}
      aria-label={`View profile of ${worker.name}`}
      style={{ animationDelay: `${Math.min(index * 45, 220)}ms` }}
      className="card-interactive animate-stagger w-full text-left rounded-2xl bg-[#141417] hover:bg-[#18181D] border border-white/[0.08] hover:border-white/[0.15] p-4 space-y-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B869]"
    >
      <div className="flex items-start gap-3.5">
        <SafeImage
          src={worker.photoUrl}
          alt={worker.name}
          priority={index < 4}
          initials={getInitials(worker.name)}
          className="h-16 w-16 rounded-2xl object-cover shrink-0 border border-white/[0.1]"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display text-[15px] font-bold text-white truncate">
                {worker.name}
              </h3>
              <p className="font-mono text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                {worker.workerCode}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-100 tabular-nums shrink-0">
              <Star className="h-3.5 w-3.5 text-[#E5B869] fill-[#E5B869]" aria-hidden="true" />
              {worker.rating.toFixed(1)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E5B869]">
              <CategoryIcon category={worker.category} className="h-3 w-3 shrink-0" />
              <span>{categoryBadge}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
              <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ID Verified
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-xs text-zinc-400 tabular-nums">
            <span className="truncate">
              {worker.city}, {worker.district} · {worker.experienceYears}{' '}
              {worker.experienceYears === 1 ? 'yr' : 'yrs'}
            </span>
            {worker.isAvailable ? (
              <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                · Available
              </span>
            ) : (
              <span className="text-[11px] font-medium text-zinc-500 shrink-0">· Busy</span>
            )}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
        <span className="font-mono text-sm font-semibold text-[#E5B869] tabular-nums">
          {formatWorkerRate(worker.rateAmount, worker.rateUnit)}
        </span>
        <span className="text-xs font-semibold text-zinc-300">View, Message &amp; Hire →</span>
      </div>
    </button>
  );
});

export function CustomerApp({
  customer,
  workers,
  requests,
  conversations,
  onSendServiceRequest,
  onSendMessage,
  onLogOut,
}: CustomerAppProps) {
  const [activeTab, setActiveTab] = useState<CustomerTab>('find');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [districtFilter, setDistrictFilter] = useState<DistrictFilter>('All');
  const [availableOnly, setAvailableOnly] = useState(false);

  const [showCategorySheet, setShowCategorySheet] = useState(false);
  const [categorySheetQuery, setCategorySheetQuery] = useState('');

  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [bookingWorkerId, setBookingWorkerId] = useState<string | null>(null);
  const [activeChatTarget, setActiveChatTarget] = useState<ChatWorkerTarget | null>(null);

  const [reqDate, setReqDate] = useState<string>(getDefaultDate);
  const [reqTime, setReqTime] = useState<string>('09:00');
  const [reqTransmission, setReqTransmission] = useState<Transmission>('Auto');
  const [reqJobDescription, setReqJobDescription] = useState<string>('');
  const [reqLocationArea, setReqLocationArea] = useState<string>('');
  const [reqNote, setReqNote] = useState<string>('');
  const [reqError, setReqError] = useState<string | null>(null);
  const [sendingRequest, setSendingRequest] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showAboutTerms, setShowAboutTerms] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleWorkers = useMemo(
    () =>
      filterVerifiedWorkers(workers, {
        category: categoryFilter,
        district: districtFilter,
        availableOnly,
        searchQuery,
      }),
    [workers, categoryFilter, districtFilter, availableOnly, searchQuery],
  );

  const filteredCategorySheetList = useMemo(() => {
    const q = categorySheetQuery.trim().toLowerCase();
    if (!q) return SERVICE_CATEGORIES;
    return SERVICE_CATEGORIES.filter(
      (cat) =>
        cat.label.toLowerCase().includes(q) ||
        cat.shortLabel.toLowerCase().includes(q) ||
        cat.badgeLabel.toLowerCase().includes(q),
    );
  }, [categorySheetQuery]);

  const myRequests = useMemo(
    () =>
      requests
        .filter((r) => r.customerId === customer.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [requests, customer.id],
  );

  const acceptedCount = myRequests.filter((r) => r.status === 'accepted').length;
  const hasWorkerReply = conversations.some(
    (c) => c.lastMessageSenderId && c.lastMessageSenderId !== customer.id,
  );

  const selectedWorker = workers.find((w) => w.id === selectedWorkerId) ?? null;
  const bookingWorker = workers.find((w) => w.id === bookingWorkerId) ?? null;

  const openBookingModal = (worker: WorkerAccount) => {
    setSelectedWorkerId(null);
    setBookingWorkerId(worker.id);
    setReqTransmission(worker.skills[0] ?? 'Auto');
    setReqJobDescription('');
    const prefilled = customer.address
      ? `${customer.address}, ${customer.city}`
      : `${customer.city}, ${customer.district}`;
    setReqLocationArea(prefilled.slice(0, SCHEMA_LIMITS.LOCATION_MAX));
    setReqNote('');
    setReqError(null);
  };

  const openChatWithWorker = (target: ChatWorkerTarget) => {
    setSelectedWorkerId(null);
    setActiveChatTarget(target);
  };

  const handleConfirmRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingWorker || sendingRequest) return;

    const isDriver = bookingWorker.category === 'drivers';
    const err = validateServiceRequestInput({
      workerCategory: bookingWorker.category,
      date: reqDate,
      time: reqTime,
      locationArea: reqLocationArea,
      transmission: isDriver ? reqTransmission : '',
      jobDescription: isDriver ? '' : reqJobDescription,
    });
    if (err) {
      setReqError(err);
      return;
    }

    setSendingRequest(true);
    setReqError(null);
    try {
      await onSendServiceRequest({
        worker: bookingWorker,
        date: reqDate,
        time: reqTime,
        locationArea: reqLocationArea.trim(),
        transmission: isDriver ? reqTransmission : '',
        jobDescription: isDriver ? '' : reqJobDescription.trim(),
        note: reqNote.trim(),
      });
      setBookingWorkerId(null);
      setActiveTab('requests');
    } catch {
      setReqError('Could not send your service request. Please try again.');
    } finally {
      setSendingRequest(false);
    }
  };

  const handleCopyText = (id: string, value: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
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

  const firstName = customer.name.split(' ')[0] || customer.name;
  const activeConversationId = activeChatTarget
    ? buildConversationId(customer.id, activeChatTarget.workerId)
    : '';
  const hasExistingChat = activeChatTarget
    ? conversations.some((c) => c.id === activeConversationId)
    : false;

  const header = (
    <div className="h-[58px] px-5 flex items-center justify-between gap-3">
      {activeTab === 'find' ? (
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4 text-[#E5B869]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white leading-tight truncate">
              Work<span className="text-[#E5B869]">LK</span>
            </p>
            <p className="text-[11px] text-zinc-400 truncate">
              Hi {firstName} · {customer.city}, {customer.district}
            </p>
          </div>
        </div>
      ) : (
        <h1 className="font-display text-base font-bold text-white">
          {activeTab === 'requests'
            ? 'My Requests'
            : activeTab === 'messages'
              ? 'Messages'
              : 'Profile'}
        </h1>
      )}

      {activeTab === 'find' && (
        <span className="text-[11px] font-medium text-emerald-400 shrink-0 tabular-nums">
          {visibleWorkers.length} Verified
        </span>
      )}
    </div>
  );

  const bottomNav = (
    <div className="h-full grid grid-cols-4 items-center gap-1">
      {(
        [
          { id: 'find', label: 'Find', icon: Search },
          { id: 'requests', label: 'Requests', icon: Calendar },
          { id: 'messages', label: 'Messages', icon: MessageSquare },
          { id: 'profile', label: 'Profile', icon: User },
        ] as { id: CustomerTab; label: string; icon: typeof Search }[]
      ).map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`btn-luxury relative flex flex-col items-center justify-center gap-1 h-12 rounded-xl transition-colors ${
              active ? 'text-[#E5B869]' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span className="relative">
              <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
              {item.id === 'requests' && acceptedCount > 0 && (
                <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-emerald-400" />
              )}
              {item.id === 'messages' && hasWorkerReply && (
                <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-[#E5B869]" />
              )}
            </span>
            <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  const overlay = (
    <>
      {/* SEARCHABLE ALL-25 CATEGORIES PICKER SHEET */}
      {showCategorySheet && (
        <div
          className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end justify-center animate-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Browse all service categories"
        >
          <div className="w-full max-h-[85%] bg-[#111114] border-t border-white/[0.1] rounded-t-[28px] flex flex-col overflow-hidden animate-sheet-up">
            <div className="shrink-0 px-5 pt-4 pb-3 border-b border-white/[0.07] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  All {SERVICE_CATEGORIES.length} Service Categories
                </h2>
                <p className="text-[11px] text-zinc-400">Select a trade to filter verified workers</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCategorySheet(false);
                  setCategorySheetQuery('');
                }}
                aria-label="Close categories"
                className="btn-luxury h-9 w-9 rounded-xl bg-[#1A1A1F] hover:bg-[#24242B] flex items-center justify-center text-zinc-300 shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="shrink-0 px-5 pt-3.5 pb-2">
              <div className="relative">
                <Search
                  className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={categorySheetQuery}
                  onChange={(e) => setCategorySheetQuery(e.target.value)}
                  placeholder="Search 25 trades (e.g. welder, solar, moving, tutor)..."
                  aria-label="Search service categories"
                  className="w-full h-[42px] pl-10 pr-4 rounded-xl bg-[#17171C] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B869]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto mobile-scroll px-5 pb-6 pt-2">
              <div className="grid grid-cols-2 gap-2">
                {!categorySheetQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setShowCategorySheet(false);
                    }}
                    className={`btn-luxury min-h-[48px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                      categoryFilter === 'all'
                        ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                        : 'bg-[#16161B] border-white/[0.08] text-zinc-200 hover:border-white/[0.18]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-semibold leading-tight">All Categories</span>
                  </button>
                )}
                {filteredCategorySheetList.map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat.id);
                        setShowCategorySheet(false);
                        setCategorySheetQuery('');
                      }}
                      className={`btn-luxury min-h-[48px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                        active
                          ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                          : 'bg-[#16161B] border-white/[0.08] text-zinc-200 hover:border-white/[0.18]'
                      }`}
                    >
                      <CategoryIcon category={cat.id} className="h-4 w-4 shrink-0" />
                      <span className="text-xs font-semibold leading-tight">{cat.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              {filteredCategorySheetList.length === 0 && (
                <p className="py-8 text-center text-xs text-zinc-500">
                  No categories match &ldquo;{categorySheetQuery}&rdquo;.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* WORKER PROFILE SHEET */}
      {selectedWorker && (
        <div
          className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end justify-center animate-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedWorker.name} profile`}
        >
          <div className="w-full max-h-[88%] bg-[#111114] border-t border-white/[0.1] rounded-t-[28px] flex flex-col overflow-hidden animate-sheet-up">
            <div className="shrink-0 px-5 pt-4 pb-3 border-b border-white/[0.07] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-400 truncate">
                {getCategoryMeta(selectedWorker.category).label}
              </span>
              <button
                type="button"
                onClick={() => setSelectedWorkerId(null)}
                aria-label="Close worker profile"
                className="btn-luxury h-9 w-9 rounded-xl bg-[#1A1A1F] hover:bg-[#24242B] flex items-center justify-center text-zinc-300 shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto mobile-scroll px-5 py-5 space-y-5">
              <div className="flex items-center gap-4">
                <SafeImage
                  src={selectedWorker.photoUrl}
                  alt={selectedWorker.name}
                  priority
                  initials={getInitials(selectedWorker.name)}
                  className="h-20 w-20 rounded-2xl object-cover shrink-0 border border-white/[0.12]"
                />
                <div className="min-w-0 space-y-1.5">
                  <h2 className="font-display text-xl font-bold text-white truncate">
                    {selectedWorker.name}
                  </h2>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5B869]">
                    <CategoryIcon category={selectedWorker.category} className="h-3.5 w-3.5" />
                    <span>{formatWorkerCategoryBadge(selectedWorker)}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ID Verified
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-200 tabular-nums">
                      <Star
                        className="h-3.5 w-3.5 text-[#E5B869] fill-[#E5B869]"
                        aria-hidden="true"
                      />
                      {selectedWorker.rating.toFixed(1)} ({selectedWorker.reviewCount})
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-[#16161A] border border-white/[0.07] p-3">
                  <p className="text-[11px] text-zinc-500">Rate</p>
                  <p className="font-mono text-xs font-semibold text-[#E5B869] mt-1 tabular-nums">
                    {formatWorkerRate(selectedWorker.rateAmount, selectedWorker.rateUnit)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#16161A] border border-white/[0.07] p-3">
                  <p className="text-[11px] text-zinc-500">Experience</p>
                  <p className="text-xs font-semibold text-white mt-1 tabular-nums">
                    {selectedWorker.experienceYears}{' '}
                    {selectedWorker.experienceYears === 1 ? 'Year' : 'Years'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#16161A] border border-white/[0.07] p-3">
                  <p className="text-[11px] text-zinc-500">Status</p>
                  <p
                    className={`text-xs font-semibold mt-1 ${
                      selectedWorker.isAvailable ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    {selectedWorker.isAvailable ? 'Available' : 'Busy'}
                  </p>
                </div>
              </div>

              {selectedWorker.category === 'drivers' && selectedWorker.vehicleTypes.length > 0 && (
                <div className="rounded-2xl bg-[#16161A] border border-white/[0.07] p-4 space-y-2">
                  <p className="text-xs font-semibold text-zinc-300">
                    Vehicles &amp; Transmission ({formatTransmissionLabel(selectedWorker.skills)})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedWorker.vehicleTypes.map((vt) => (
                      <span
                        key={vt}
                        className="px-2.5 py-1 rounded-lg bg-[#0E0E11] border border-white/[0.07] text-[11px] font-medium text-zinc-200"
                      >
                        {vt}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-[#16161A] border border-white/[0.07] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="inline-flex items-center gap-1.5 text-zinc-400">
                    <Hash className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
                    Worker ID
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {selectedWorker.workerCode}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(`code-${selectedWorker.id}`, selectedWorker.workerCode)
                      }
                      aria-label="Copy Worker ID"
                      className="btn-luxury h-7 px-2 rounded-lg bg-[#0E0E11] border border-white/[0.08] text-[11px] font-medium text-zinc-300 hover:text-white flex items-center gap-1"
                    >
                      {copiedId === `code-${selectedWorker.id}` ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-zinc-400">
                    <MapPin className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
                    Base Location
                  </span>
                  <span className="font-medium text-white">
                    {selectedWorker.city}, {selectedWorker.district}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-zinc-400">
                    <Globe className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
                    Languages
                  </span>
                  <span className="font-medium text-white">
                    {selectedWorker.languages.join(', ')}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-zinc-400">About &amp; Skills</p>
                <p className="text-sm text-zinc-200 leading-relaxed">{selectedWorker.bio}</p>
              </div>

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Message {selectedWorker.name.split(' ')[0]} in-app anytime to discuss job details.
                Direct phone &amp; WhatsApp unlock once your request is accepted.
              </p>
            </div>

            <div className="shrink-0 p-5 border-t border-white/[0.08] bg-[#111114] grid grid-cols-5 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  openChatWithWorker({
                    workerId: selectedWorker.id,
                    workerCode: selectedWorker.workerCode,
                    workerName: selectedWorker.name,
                    workerCategory: selectedWorker.category,
                    workerPhotoUrl: selectedWorker.photoUrl,
                  })
                }
                className="btn-luxury col-span-2 min-h-[52px] rounded-2xl bg-[#1A1A20] hover:bg-[#23232B] border border-white/[0.1] text-sm font-semibold text-white flex items-center justify-center gap-2"
              >
                <MessageSquare className="h-4 w-4 text-[#E5B869]" aria-hidden="true" />
                <span>Message</span>
              </button>
              <button
                type="button"
                onClick={() => openBookingModal(selectedWorker)}
                className="btn-luxury btn-luxury-gold col-span-3 min-h-[52px] rounded-2xl bg-[#E5B869] hover:bg-[#ECC67F] text-sm font-bold text-[#09090B]"
              >
                {selectedWorker.category === 'drivers' ? 'Request Driver' : 'Request Service'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DYNAMIC HIRE / SERVICE REQUEST MODAL */}
      {bookingWorker && (
        <div
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center animate-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Request ${bookingWorker.name}`}
        >
          <div className="w-full max-h-[90%] bg-[#111114] border-t border-white/[0.1] rounded-t-[28px] flex flex-col overflow-hidden animate-sheet-up">
            <div className="shrink-0 px-5 pt-4 pb-3 border-b border-white/[0.07] flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-white truncate">
                  Request {bookingWorker.name}
                </h2>
                <p className="text-xs text-zinc-400 tabular-nums">
                  {bookingWorker.workerCode} · {formatWorkerCategoryBadge(bookingWorker)} ·{' '}
                  {formatWorkerRate(bookingWorker.rateAmount, bookingWorker.rateUnit)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingWorkerId(null)}
                aria-label="Close request modal"
                className="btn-luxury h-9 w-9 rounded-xl bg-[#1A1A1F] hover:bg-[#24242B] flex items-center justify-center text-zinc-300 shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleConfirmRequest(e)}
              className="flex-1 overflow-y-auto mobile-scroll px-5 py-5 space-y-4"
            >
              {/* DYNAMIC FIELD: Driver Transmission vs Non-Driver Job Description */}
              {bookingWorker.category === 'drivers' ? (
                <div>
                  <span className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Your Vehicle Transmission
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['Auto', 'Manual'] as Transmission[]).map((gear) => {
                      const supported = bookingWorker.skills.includes(gear);
                      const active = reqTransmission === gear;
                      return (
                        <button
                          key={gear}
                          type="button"
                          disabled={!supported}
                          onClick={() => setReqTransmission(gear)}
                          aria-pressed={active}
                          className={`btn-luxury min-h-[46px] rounded-xl border text-xs font-semibold transition-colors ${
                            !supported
                              ? 'bg-[#121215] border-white/[0.05] text-zinc-600 cursor-not-allowed'
                              : active
                                ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                                : 'bg-[#17171C] border-white/[0.08] text-zinc-300'
                          }`}
                        >
                          {gear}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="req-job-desc"
                    className="block text-xs font-medium text-zinc-400 mb-1.5"
                  >
                    Job Description / Issue
                  </label>
                  <input
                    id="req-job-desc"
                    type="text"
                    maxLength={SCHEMA_LIMITS.JOB_DESC_MAX}
                    value={reqJobDescription}
                    onChange={(e) => {
                      setReqJobDescription(e.target.value);
                      setReqError(null);
                    }}
                    placeholder={getCategoryMeta(bookingWorker.category).jobPlaceholder}
                    className="w-full h-[48px] px-4 rounded-xl bg-[#17171C] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="req-location"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  {bookingWorker.category === 'drivers'
                    ? 'Pickup Area / Address'
                    : 'Service Location / Address'}
                </label>
                <input
                  id="req-location"
                  type="text"
                  maxLength={SCHEMA_LIMITS.LOCATION_MAX}
                  value={reqLocationArea}
                  onChange={(e) => {
                    setReqLocationArea(e.target.value);
                    setReqError(null);
                  }}
                  placeholder="e.g. No. 45, Nawala Road, Nugegoda"
                  className="w-full h-[48px] px-4 rounded-xl bg-[#17171C] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="req-date"
                    className="block text-xs font-medium text-zinc-400 mb-1.5"
                  >
                    Preferred Date
                  </label>
                  <input
                    id="req-date"
                    type="date"
                    value={reqDate}
                    onChange={(e) => setReqDate(e.target.value)}
                    className="w-full h-[46px] px-3 rounded-xl bg-[#17171C] border border-white/[0.08] text-xs font-mono text-white focus:outline-none focus:border-[#E5B869]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="req-time"
                    className="block text-xs font-medium text-zinc-400 mb-1.5"
                  >
                    Preferred Time
                  </label>
                  <input
                    id="req-time"
                    type="time"
                    value={reqTime}
                    onChange={(e) => setReqTime(e.target.value)}
                    className="w-full h-[46px] px-3 rounded-xl bg-[#17171C] border border-white/[0.08] text-xs font-mono text-white focus:outline-none focus:border-[#E5B869]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="req-note"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Additional Note (Optional)
                </label>
                <textarea
                  id="req-note"
                  rows={2}
                  maxLength={SCHEMA_LIMITS.NOTE_MAX}
                  value={reqNote}
                  onChange={(e) => setReqNote(e.target.value)}
                  placeholder={
                    bookingWorker.category === 'drivers'
                      ? 'e.g. Full day Colombo to Kandy trip, Toyota Premio'
                      : 'e.g. Gate code, apartment floor, or spare parts info'
                  }
                  className="w-full px-4 py-3 rounded-xl bg-[#17171C] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869] resize-none"
                />
              </div>

              {reqError && (
                <p role="alert" className="text-xs font-medium text-rose-400">
                  {reqError}
                </p>
              )}

              <button
                type="submit"
                disabled={sendingRequest}
                className="btn-luxury btn-luxury-gold w-full min-h-[52px] rounded-2xl bg-[#E5B869] hover:bg-[#ECC67F] text-sm font-bold text-[#09090B] disabled:opacity-65"
              >
                {sendingRequest ? 'Sending Request...' : 'Send Service Request'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REAL-TIME DIRECT MESSAGING DRAWER */}
      {activeChatTarget && (
        <ChatThreadSheet
          open={Boolean(activeChatTarget)}
          onClose={() => setActiveChatTarget(null)}
          conversationId={activeConversationId}
          hasExistingConversation={hasExistingChat}
          currentUserId={customer.id}
          currentUserRole="customer"
          peerName={activeChatTarget.workerName}
          peerSubtitle={`${activeChatTarget.workerCode} · ${getCategoryMeta(activeChatTarget.workerCategory).badgeLabel}`}
          peerPhotoUrl={activeChatTarget.workerPhotoUrl}
          onSendMessage={async (text) => {
            await onSendMessage({
              workerId: activeChatTarget.workerId,
              workerCode: activeChatTarget.workerCode,
              workerName: activeChatTarget.workerName,
              workerCategory: activeChatTarget.workerCategory,
              workerPhotoUrl: activeChatTarget.workerPhotoUrl,
              text,
            });
          }}
        />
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
    <MobileFrame header={header} bottomNav={bottomNav} overlay={overlay}>
      {/* TAB 1: FIND VERIFIED WORKERS */}
      {activeTab === 'find' && (
        <div className="px-5 pt-4 pb-6 space-y-3.5 animate-fade-up">
          {/* Search Input (supports name, category, city, district, Worker ID) */}
          <div className="relative">
            <Search
              className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trade, name, city, or Worker ID (WLK-)..."
              aria-label="Search verified workers"
              className="w-full h-[44px] pl-10 pr-4 rounded-xl bg-[#141417] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B869]"
            />
          </div>

          {/* Horizontal Scrollable Service Category Strip + All 25 Categories Trigger */}
          <div
            className="flex items-center gap-2 overflow-x-auto mobile-scroll -mx-5 px-5 pb-0.5"
            role="group"
            aria-label="Filter by service category"
          >
            <button
              type="button"
              onClick={() => setShowCategorySheet(true)}
              className="btn-luxury shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap bg-[#1A1A21] border border-[#E5B869]/35 text-[#E5B869] hover:bg-[#22222B]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>All {SERVICE_CATEGORIES.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              aria-pressed={categoryFilter === 'all'}
              className={`btn-luxury shrink-0 min-h-[38px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                categoryFilter === 'all'
                  ? 'bg-[#E5B869] text-[#09090B]'
                  : 'bg-[#141417] border border-white/[0.08] text-zinc-300 hover:border-white/[0.16]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>All</span>
            </button>

            {SERVICE_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  aria-pressed={active}
                  className={`btn-luxury shrink-0 min-h-[38px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#E5B869] text-[#09090B]'
                      : 'bg-[#141417] border border-white/[0.08] text-zinc-300 hover:border-white/[0.16]'
                  }`}
                >
                  <CategoryIcon category={cat.id} className="h-3.5 w-3.5 shrink-0" />
                  <span>{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* All 25 Sri Lanka Districts Selector + Available Now Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <MapPin
                className="h-3.5 w-3.5 text-[#E5B869] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value as DistrictFilter)}
                aria-label="Filter by Sri Lanka district"
                className="w-full h-[40px] pl-8 pr-3 rounded-xl bg-[#141417] border border-white/[0.08] text-xs font-medium text-white focus:outline-none focus:border-[#E5B869]"
              >
                <option value="All" className="bg-[#141417] text-white">
                  All 25 Districts
                </option>
                {SRI_LANKA_PROVINCE_GROUPS.map((group) => (
                  <optgroup
                    key={group.province}
                    label={group.province}
                    className="bg-[#0D0D10] text-zinc-400"
                  >
                    {group.districts.map((dist) => (
                      <option key={dist} value={dist} className="bg-[#141417] text-white">
                        {dist} District
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setAvailableOnly((v) => !v)}
              aria-pressed={availableOnly}
              className={`btn-luxury shrink-0 h-[40px] px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                availableOnly
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-400'
                  : 'bg-[#141417] border-white/[0.08] text-zinc-300 hover:text-white'
              }`}
            >
              Available Now
            </button>
          </div>

          {/* Verified Workers Feed */}
          {visibleWorkers.length === 0 ? (
            <div className="py-12 px-5 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-2">
              <p className="text-sm font-semibold text-white">No verified workers match</p>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Try switching to All categories or widening your district filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setDistrictFilter('All');
                  setAvailableOnly(false);
                  setSearchQuery('');
                }}
                className="mt-2 inline-flex items-center justify-center min-h-[38px] px-4 rounded-xl bg-[#1D1D23] text-xs font-semibold text-[#E5B869] hover:bg-[#25252D]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleWorkers.map((worker, index) => (
                <WorkerCard
                  key={worker.id}
                  worker={worker}
                  index={index}
                  onSelect={setSelectedWorkerId}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY REQUESTS */}
      {activeTab === 'requests' && (
        <div className="px-5 pt-5 pb-6 space-y-4 animate-fade-up">
          {myRequests.length === 0 ? (
            <div className="py-16 px-5 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-2">
              <p className="text-sm font-semibold text-white">No service requests yet</p>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Browse ID-verified workers in Find and send a service request or direct message.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('find')}
                className="btn-luxury btn-luxury-gold mt-3 inline-flex items-center justify-center min-h-[42px] px-5 rounded-xl bg-[#E5B869] text-xs font-bold text-[#09090B]"
              >
                Find Services
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {myRequests.map((req, idx) => {
                const catMeta = getCategoryMeta(req.workerCategory);
                return (
                  <article
                    key={req.id}
                    style={{ animationDelay: `${idx * 45}ms` }}
                    className="animate-stagger rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeImage
                          src={req.workerPhotoUrl}
                          alt={req.workerName}
                          initials={getInitials(req.workerName)}
                          className="h-12 w-12 rounded-xl object-cover shrink-0 border border-white/[0.1]"
                        />
                        <div className="min-w-0">
                          <h2 className="font-display text-sm font-bold text-white truncate">
                            {req.workerName}
                          </h2>
                          <p className="text-xs text-zinc-400 mt-0.5 truncate">
                            {catMeta.badgeLabel} · {req.workerCity}
                          </p>
                          {req.workerCode && (
                            <p className="font-mono text-[10px] text-zinc-500 mt-0.5">
                              {req.workerCode}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          req.status === 'accepted'
                            ? 'text-emerald-400'
                            : req.status === 'pending'
                              ? 'text-[#E5B869]'
                              : 'text-rose-400'
                        }`}
                      >
                        {req.status === 'accepted'
                          ? 'Accepted'
                          : req.status === 'pending'
                            ? 'Pending'
                            : 'Declined'}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#0D0D10] border border-white/[0.06] p-3 space-y-1.5 text-xs text-zinc-300">
                      <div className="flex items-center gap-2 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#E5B869] shrink-0" aria-hidden="true" />
                        <span>
                          {req.date} at {req.time}
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin
                          className="h-3.5 w-3.5 text-[#E5B869] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{req.locationArea}</span>
                      </div>
                      {req.workerCategory === 'drivers' && req.transmission ? (
                        <p className="text-[11px] text-zinc-400 pl-5">
                          Transmission: <span className="text-zinc-200">{req.transmission}</span>
                        </p>
                      ) : req.jobDescription ? (
                        <div className="flex items-start gap-2">
                          <Wrench
                            className="h-3.5 w-3.5 text-[#E5B869] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span className="text-zinc-200">{req.jobDescription}</span>
                        </div>
                      ) : null}
                      {req.note && (
                        <p className="text-zinc-400 pt-1.5 border-t border-white/[0.05]">
                          {req.note}
                        </p>
                      )}
                    </div>

                    {/* Direct In-App Message Button (Available for every request) */}
                    <button
                      type="button"
                      onClick={() =>
                        openChatWithWorker({
                          workerId: req.workerId,
                          workerCode: req.workerCode,
                          workerName: req.workerName,
                          workerCategory: req.workerCategory,
                          workerPhotoUrl: req.workerPhotoUrl,
                        })
                      }
                      className="btn-luxury w-full min-h-[42px] rounded-xl bg-[#1A1A20] hover:bg-[#23232C] border border-white/[0.09] text-xs font-semibold text-zinc-100 flex items-center justify-center gap-2"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
                      <span>Message {req.workerName.split(' ')[0]}</span>
                    </button>

                    {req.status === 'accepted' && req.workerPhone && (
                      <div className="pt-1 space-y-2.5">
                        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                              Worker Phone Unlocked
                            </p>
                            <p className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                              {req.workerPhone}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyText(req.id, req.workerPhone)}
                            aria-label="Copy worker phone number"
                            className="btn-luxury h-9 px-3 rounded-lg bg-[#141417] border border-white/[0.08] text-xs font-medium text-zinc-200 flex items-center gap-1.5"
                          >
                            {copiedId === req.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <a
                            href={buildTelUrl(req.workerPhone)}
                            className="btn-luxury min-h-[44px] rounded-xl bg-[#E5B869] hover:bg-[#ECC67F] text-xs font-bold text-[#09090B] flex items-center justify-center gap-1.5"
                          >
                            <Phone className="h-4 w-4" aria-hidden="true" />
                            <span>Call Now</span>
                          </a>
                          <a
                            href={buildWhatsAppUrl(
                              req.workerPhone,
                              `Hi ${req.workerName}, connecting via WorkLK regarding my ${catMeta.badgeLabel} request on ${req.date} at ${req.time} (${req.locationArea}).`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-luxury min-h-[44px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {req.status === 'pending' && (
                      <p className="text-[11px] text-zinc-500">
                        Waiting for {req.workerName.split(' ')[0]} to accept and unlock phone
                        contact. You can message them above anytime.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DIRECT MESSAGES */}
      {activeTab === 'messages' && (
        <div className="px-5 pt-5 pb-6 space-y-3.5 animate-fade-up">
          {conversations.length === 0 ? (
            <div className="py-16 px-5 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-2.5">
              <div className="h-12 w-12 mx-auto rounded-2xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869]">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-white">No messages yet</p>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-[260px] mx-auto">
                Open any verified worker profile in Find and tap Message to start a direct chat.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('find')}
                className="btn-luxury btn-luxury-gold mt-2 inline-flex items-center justify-center min-h-[42px] px-5 rounded-xl bg-[#E5B869] text-xs font-bold text-[#09090B]"
              >
                Browse Workers
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {conversations.map((conv, idx) => {
                const catMeta = getCategoryMeta(conv.workerCategory);
                const sentByMe = conv.lastMessageSenderId === customer.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() =>
                      openChatWithWorker({
                        workerId: conv.workerId,
                        workerCode: conv.workerCode,
                        workerName: conv.workerName,
                        workerCategory: conv.workerCategory,
                        workerPhotoUrl: conv.workerPhotoUrl,
                      })
                    }
                    style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
                    className="card-interactive animate-stagger w-full text-left rounded-2xl bg-[#141417] hover:bg-[#19191F] border border-white/[0.08] p-3.5 flex items-center gap-3.5"
                  >
                    <SafeImage
                      src={conv.workerPhotoUrl}
                      alt={conv.workerName}
                      initials={getInitials(conv.workerName)}
                      className="h-12 w-12 rounded-xl object-cover shrink-0 border border-white/[0.1]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-white truncate">
                          {conv.workerName}
                        </p>
                        <span className="text-[10px] text-zinc-500 shrink-0 tabular-nums">
                          {formatShortMessageTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#E5B869] font-medium truncate">
                        {catMeta.badgeLabel} ·{' '}
                        <span className="font-mono text-zinc-400">{conv.workerCode}</span>
                      </p>
                      <p className="text-xs text-zinc-400 truncate mt-1">
                        {sentByMe ? 'You: ' : ''}
                        {conv.lastMessageText}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CUSTOMER PROFILE */}
      {activeTab === 'profile' && (
        <div className="px-5 pt-5 pb-8 space-y-5 animate-fade-up">
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-5 flex items-center gap-4">
            {customer.photoUrl ? (
              <SafeImage
                src={customer.photoUrl}
                alt={customer.name}
                initials={getInitials(customer.name)}
                className="h-14 w-14 rounded-2xl object-cover shrink-0 border border-[#E5B869]/30"
              />
            ) : (
              <div className="h-14 w-14 rounded-2xl bg-[#E5B869]/15 border border-[#E5B869]/30 flex items-center justify-center font-display text-lg font-bold text-[#E5B869] shrink-0">
                {getInitials(customer.name)}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-white truncate">
                {customer.name}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">Customer Account</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 mt-1">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Google Verified
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 shrink-0">Google Email</span>
              <span className="text-zinc-200 truncate">{customer.email}</span>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-zinc-500">Mobile Number</span>
              <span className="font-mono text-zinc-100 tabular-nums">{customer.phone}</span>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-start justify-between gap-3">
              <span className="text-zinc-500 shrink-0">Street Address</span>
              <span className="text-zinc-100 font-medium text-right">
                {customer.address || 'Not provided'}
              </span>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-zinc-500">District</span>
              <span className="text-zinc-100 font-medium">{customer.district}</span>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-zinc-500">City / Town</span>
              <span className="text-zinc-100 font-medium">{customer.city}</span>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-zinc-500">Postal Code</span>
              <span className="font-mono text-zinc-100 tabular-nums">{customer.postalCode}</span>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-zinc-500">Requests Sent</span>
              <span className="font-mono text-zinc-100 tabular-nums">{myRequests.length}</span>
            </div>
          </div>

          <PWAInstallButton variant="row" />

          <button
            type="button"
            onClick={() => setShowAboutTerms(true)}
            className="btn-luxury w-full min-h-[50px] rounded-2xl bg-[#141417] hover:bg-[#1B1B22] border border-white/[0.08] px-4 text-xs font-semibold text-zinc-200 flex items-center justify-between"
          >
            <span className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-[#E5B869]" aria-hidden="true" />
              <span>About WorkLK &amp; Terms of Use</span>
            </span>
            <span className="text-[11px] text-zinc-500">EN · සිං · தமி</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="btn-luxury w-full min-h-[52px] rounded-2xl bg-[#141417] hover:bg-rose-500/12 border border-white/[0.08] hover:border-rose-500/35 text-sm font-semibold text-rose-400 flex items-center justify-center gap-2"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      )}
    </MobileFrame>
  );
}
