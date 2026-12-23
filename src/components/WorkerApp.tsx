import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Check,
  Clock,
  Copy,
  FileText,
  Hash,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type {
  ChatConversation,
  RateUnit,
  ServiceRequest,
  SriLankaDistrict,
  Transmission,
  VehicleCategory,
  WorkerAccount,
} from '../types';
import {
  DISTRICT_CITY_SUGGESTIONS,
  SCHEMA_LIMITS,
  SRI_LANKA_PROVINCE_GROUPS,
  VEHICLE_CATEGORIES,
  buildConversationId,
  buildTelUrl,
  buildWhatsAppUrl,
  formatShortMessageTime,
  formatWorkerCategoryBadge,
  formatWorkerRate,
  getCategoryMeta,
  getInitials,
  validateAddress,
  validatePostalCode,
} from '../utils/matching';
import { CategoryIcon } from './CategoryIcon';
import { ChatThreadSheet } from './ChatThreadSheet';
import { AboutTermsSheet, ConfirmLogoutModal } from './LegalModals';
import { MobileFrame } from './MobileFrame';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

type WorkerTab = 'requests' | 'messages' | 'profile';

interface ChatCustomerTarget {
  customerId: string;
  customerName: string;
  customerPhotoUrl: string;
}

interface WorkerAppProps {
  worker: WorkerAccount;
  requests: ServiceRequest[];
  conversations: ChatConversation[];
  onToggleAvailability: (workerId: string, nextAvailable: boolean) => Promise<void>;
  onRespondRequest: (
    requestId: string,
    decision: 'accepted' | 'declined',
    workerPhone: string,
  ) => Promise<void>;
  onUpdateWorkerProfile: (
    workerId: string,
    updates: {
      address: string;
      district: SriLankaDistrict;
      city: string;
      postalCode: string;
      skills?: Transmission[];
      vehicleTypes: VehicleCategory[];
      rateAmount: number;
      rateUnit: RateUnit;
    },
  ) => Promise<void>;
  onSendMessage: (params: {
    customerId: string;
    customerName: string;
    customerPhotoUrl: string;
    text: string;
  }) => Promise<void>;
  onLogOut: () => Promise<void>;
}

export function WorkerApp({
  worker,
  requests,
  conversations,
  onToggleAvailability,
  onRespondRequest,
  onUpdateWorkerProfile,
  onSendMessage,
  onLogOut,
}: WorkerAppProps) {
  const [activeTab, setActiveTab] = useState<WorkerTab>('requests');
  const [editAddress, setEditAddress] = useState<string>(worker.address || '');
  const [editDistrict, setEditDistrict] = useState<SriLankaDistrict>(worker.district);
  const [editCity, setEditCity] = useState<string>(worker.city);
  const [editPostal, setEditPostal] = useState<string>(worker.postalCode || '');
  const [editSkills, setEditSkills] = useState<Transmission[]>(worker.skills);
  const [editVehicles, setEditVehicles] = useState<VehicleCategory[]>(worker.vehicleTypes);
  const [editRate, setEditRate] = useState<string>(String(worker.rateAmount));
  const [editUnit, setEditUnit] = useState<RateUnit>(worker.rateUnit);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [busyReqId, setBusyReqId] = useState<string | null>(null);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [activeChatTarget, setActiveChatTarget] = useState<ChatCustomerTarget | null>(null);

  const [showAboutTerms, setShowAboutTerms] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const categoryMeta = getCategoryMeta(worker.category);
  const categoryBadge = formatWorkerCategoryBadge(worker);
  const isDriver = worker.category === 'drivers';

  const handleCopyWorkerCode = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(worker.workerCode);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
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

  const activeConversationId = activeChatTarget
    ? buildConversationId(activeChatTarget.customerId, worker.id)
    : '';
  const hasExistingChat = activeChatTarget
    ? conversations.some((c) => c.id === activeConversationId)
    : false;

  const sharedOverlays = (
    <>
      {activeChatTarget && (
        <ChatThreadSheet
          open={Boolean(activeChatTarget)}
          onClose={() => setActiveChatTarget(null)}
          conversationId={activeConversationId}
          hasExistingConversation={hasExistingChat}
          currentUserId={worker.id}
          currentUserRole="worker"
          peerName={activeChatTarget.customerName}
          peerSubtitle="WorkLK Customer"
          peerPhotoUrl={activeChatTarget.customerPhotoUrl}
          onSendMessage={async (text) => {
            await onSendMessage({
              customerId: activeChatTarget.customerId,
              customerName: activeChatTarget.customerName,
              customerPhotoUrl: activeChatTarget.customerPhotoUrl,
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

  const workerRequests = useMemo(
    () =>
      requests
        .filter((r) => r.workerId === worker.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [requests, worker.id],
  );

  const pendingRequests = useMemo(
    () => workerRequests.filter((r) => r.status === 'pending'),
    [workerRequests],
  );

  const acceptedRequests = useMemo(
    () => workerRequests.filter((r) => r.status === 'accepted'),
    [workerRequests],
  );

  const hasCustomerMessage = conversations.some(
    (c) => c.lastMessageSenderId && c.lastMessageSenderId !== worker.id,
  );

  // --- PENDING VERIFICATION SCREEN ---
  if (worker.status === 'pending') {
    return (
      <MobileFrame overlay={sharedOverlays}>
        <div className="min-h-full px-6 pt-10 pb-8 flex flex-col justify-between gap-6 animate-fade-up">
          <div className="space-y-6">
            <div className="text-center space-y-3">
              <div className="h-16 w-16 mx-auto rounded-2xl bg-[#141417] border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869]">
                <Clock className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold text-[#E5B869]">Verification Pending</p>
              <h1 className="font-display text-2xl font-bold text-white tracking-tight">
                Profile Under Verification
              </h1>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Thank you, <span className="text-white font-medium">{worker.name}</span>. Our team
                is reviewing your NIC{isDriver ? ' and Sri Lankan Driving License' : ''} before
                publishing your profile to WorkLK customers.
              </p>
            </div>

            <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-500">Your Worker ID</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#E5B869] tabular-nums">
                    {worker.workerCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyWorkerCode}
                    aria-label="Copy Worker ID"
                    className="btn-luxury h-7 px-2 rounded-lg bg-[#0D0D10] border border-white/[0.08] text-[11px] font-medium text-zinc-300 flex items-center gap-1"
                  >
                    {copiedCode ? (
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
              <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <span className="text-zinc-500">Category</span>
                <span className="inline-flex items-center gap-1.5 text-[#E5B869] font-semibold">
                  <CategoryIcon category={worker.category} className="h-3.5 w-3.5" />
                  {categoryBadge}
                </span>
              </div>
              {worker.address && (
                <div className="pt-2.5 border-t border-white/[0.06] flex items-start justify-between gap-3">
                  <span className="text-zinc-500 shrink-0">Address</span>
                  <span className="text-zinc-100 font-medium text-right">{worker.address}</span>
                </div>
              )}
              <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <span className="text-zinc-500">Location</span>
                <span className="text-zinc-100 font-medium text-right tabular-nums">
                  {worker.city}, {worker.district}
                  {worker.postalCode ? ` (${worker.postalCode})` : ''}
                </span>
              </div>
              {isDriver && worker.vehicleTypes.length > 0 && (
                <div className="pt-2.5 border-t border-white/[0.06] flex items-start justify-between gap-2">
                  <span className="text-zinc-500 shrink-0">Vehicles</span>
                  <span className="text-zinc-100 font-medium text-right">
                    {worker.vehicleTypes.join(' · ')}
                  </span>
                </div>
              )}
              <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between">
                <span className="text-zinc-500">Listed Rate</span>
                <span className="font-mono text-[#E5B869] font-semibold tabular-nums">
                  {formatWorkerRate(worker.rateAmount, worker.rateUnit)}
                </span>
              </div>

              {worker.nicFrontUrl && worker.nicBackUrl && (
                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/[0.06]">
                  <div>
                    <p className="text-[11px] text-zinc-500 mb-1.5">NIC Front</p>
                    <SafeImage
                      src={worker.nicFrontUrl}
                      alt="Uploaded NIC front"
                      priority
                      className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500 mb-1.5">NIC Back</p>
                    <SafeImage
                      src={worker.nicBackUrl}
                      alt="Uploaded NIC back"
                      priority
                      className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                    />
                  </div>
                </div>
              )}

              {isDriver && worker.licenseFrontUrl && worker.licenseBackUrl && (
                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/[0.06]">
                  <div>
                    <p className="text-[11px] text-zinc-500 mb-1.5">Driving License Front</p>
                    <SafeImage
                      src={worker.licenseFrontUrl}
                      alt="Uploaded driving license front"
                      priority
                      className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500 mb-1.5">Driving License Back</p>
                    <SafeImage
                      src={worker.licenseBackUrl}
                      alt="Uploaded driving license back"
                      priority
                      className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                    />
                  </div>
                </div>
              )}

              {!isDriver && worker.certificateUrl && (
                <div className="pt-3 border-t border-white/[0.06]">
                  <p className="text-[11px] text-zinc-500 mb-1.5">Work Certificate / Past Work</p>
                  <SafeImage
                    src={worker.certificateUrl}
                    alt="Uploaded work certificate"
                    priority
                    className="w-full h-28 rounded-xl object-cover border border-white/[0.08]"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowAboutTerms(true)}
              className="btn-luxury w-full min-h-[48px] rounded-2xl bg-[#141417] hover:bg-[#1B1B22] border border-white/[0.08] px-4 text-xs font-semibold text-zinc-200 flex items-center justify-between"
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
              className="btn-luxury w-full min-h-[52px] rounded-2xl bg-[#141417] hover:bg-[#1B1B21] border border-white/[0.08] text-sm font-semibold text-zinc-200 flex items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </MobileFrame>
    );
  }

  // --- REJECTED SCREEN ---
  if (worker.status === 'rejected') {
    return (
      <MobileFrame overlay={sharedOverlays}>
        <div className="min-h-full px-6 py-10 flex flex-col justify-between gap-6 animate-fade-up">
          <div className="text-center space-y-3 my-auto">
            <div className="h-16 w-16 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="font-mono text-xs text-zinc-400">{worker.workerCode}</p>
            <h1 className="font-display text-2xl font-bold text-white">Verification Not Approved</h1>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-[300px] mx-auto">
              Your submitted NIC or qualification documents could not be verified. Please contact
              WorkLK support quoting your Worker ID ({worker.workerCode}) with clear photos to
              re-verify.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowAboutTerms(true)}
              className="btn-luxury w-full min-h-[48px] rounded-2xl bg-[#141417] hover:bg-[#1B1B22] border border-white/[0.08] px-4 text-xs font-semibold text-zinc-200 flex items-center justify-between"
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
              className="btn-luxury w-full min-h-[52px] rounded-2xl bg-[#141417] hover:bg-[#1B1B21] border border-white/[0.08] text-sm font-semibold text-zinc-200 flex items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </MobileFrame>
    );
  }

  // --- APPROVED WORKER DASHBOARD ---
  const handleToggle = async () => {
    if (togglingAvailability) return;
    setTogglingAvailability(true);
    try {
      await onToggleAvailability(worker.id, !worker.isAvailable);
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleDecision = async (reqId: string, decision: 'accepted' | 'declined') => {
    setBusyReqId(reqId);
    try {
      await onRespondRequest(reqId, decision, worker.phone || '');
    } finally {
      setBusyReqId(null);
    }
  };

  const toggleEditVehicle = (vehicle: VehicleCategory) => {
    setEditVehicles((prev) =>
      prev.includes(vehicle) ? prev.filter((v) => v !== vehicle) : [...prev, vehicle],
    );
    setSaveError(null);
  };

  const toggleEditSkill = (skill: Transmission) => {
    setEditSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
    setSaveError(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    const addrErr = validateAddress(editAddress);
    if (addrErr) {
      setSaveError(addrErr);
      return;
    }
    if (editCity.trim().length < SCHEMA_LIMITS.CITY_MIN) {
      setSaveError('Enter your city or town.');
      return;
    }
    const postalErr = validatePostalCode(editPostal);
    if (postalErr) {
      setSaveError(postalErr);
      return;
    }
    if (isDriver && editSkills.length === 0) {
      setSaveError('Select Manual, Auto, or both transmission options.');
      return;
    }
    if (isDriver && editVehicles.length === 0) {
      setSaveError('Select at least one vehicle category you can drive.');
      return;
    }
    const rateNum = Number(editRate);
    if (!Number.isFinite(rateNum) || rateNum < 200 || rateNum > 100000) {
      setSaveError('Enter a valid LKR rate (Rs. 200 – Rs. 100,000).');
      return;
    }

    setSaveError(null);
    setSavingProfile(true);
    try {
      await onUpdateWorkerProfile(worker.id, {
        address: editAddress.trim(),
        district: editDistrict,
        city: editCity.trim(),
        postalCode: editPostal.trim(),
        skills: isDriver ? editSkills : [],
        vehicleTypes: isDriver ? editVehicles : [],
        rateAmount: Math.round(rateNum),
        rateUnit: editUnit,
      });
      setSaveMessage('Profile updated.');
      setTimeout(() => setSaveMessage(null), 2500);
    } catch {
      setSaveError('Could not save profile changes. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const citySuggestions = DISTRICT_CITY_SUGGESTIONS[editDistrict] ?? [];

  const header = (
    <div className="h-[58px] px-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-8 w-8 rounded-xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center shrink-0">
          <ShieldCheck className="h-4 w-4 text-[#E5B869]" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-white leading-tight truncate">
            Work<span className="text-[#E5B869]">LK</span> ·{' '}
            <span className="font-mono text-xs text-zinc-300">{worker.workerCode}</span>
          </p>
          <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 truncate">
            <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>ID Verified · {categoryMeta.badgeLabel}</span>
          </p>
        </div>
      </div>

      {/* Online / Offline Availability Switch */}
      <button
        type="button"
        role="switch"
        disabled={togglingAvailability}
        aria-checked={worker.isAvailable}
        aria-label="Toggle availability"
        onClick={() => void handleToggle()}
        className={`btn-luxury min-h-[34px] pl-3 pr-2 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-colors shrink-0 ${
          worker.isAvailable
            ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-400'
            : 'bg-[#141417] border-white/[0.08] text-zinc-400'
        }`}
      >
        <span>{worker.isAvailable ? 'Available' : 'Busy'}</span>
        <span
          className={`h-5 w-9 rounded-full p-0.5 flex items-center transition-colors ${
            worker.isAvailable ? 'bg-emerald-500 justify-end' : 'bg-zinc-700 justify-start'
          }`}
        >
          <span className="h-4 w-4 rounded-full bg-[#09090B]" />
        </span>
      </button>
    </div>
  );

  const bottomNav = (
    <div className="h-full grid grid-cols-3 items-center gap-1">
      {(
        [
          { id: 'requests', label: 'Requests', icon: Calendar },
          { id: 'messages', label: 'Messages', icon: MessageSquare },
          { id: 'profile', label: 'Profile', icon: User },
        ] as { id: WorkerTab; label: string; icon: typeof Calendar }[]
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
              {item.id === 'requests' && pendingRequests.length > 0 && (
                <span className="absolute -top-1 -right-2 h-4 min-w-[16px] px-1 rounded-full bg-[#E5B869] text-[10px] font-bold text-[#09090B] flex items-center justify-center">
                  {pendingRequests.length}
                </span>
              )}
              {item.id === 'messages' && hasCustomerMessage && (
                <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-[#E5B869]" />
              )}
            </span>
            <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <MobileFrame header={header} bottomNav={bottomNav} overlay={sharedOverlays}>
      {/* TAB 1: INCOMING JOB REQUESTS */}
      {activeTab === 'requests' && (
        <div className="px-5 pt-5 pb-6 space-y-5 animate-fade-up">
          {/* Status Summary Bar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4">
              <p className="text-[11px] text-zinc-500">Pending Requests</p>
              <p className="font-display text-2xl font-bold text-[#E5B869] tabular-nums mt-1">
                {pendingRequests.length}
              </p>
            </div>
            <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4">
              <p className="text-[11px] text-zinc-500">Accepted Jobs</p>
              <p className="font-display text-2xl font-bold text-emerald-400 tabular-nums mt-1">
                {acceptedRequests.length}
              </p>
            </div>
          </div>

          {workerRequests.length === 0 ? (
            <div className="py-14 px-5 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-2">
              <p className="text-sm font-semibold text-white">No incoming job requests yet</p>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Stay available to receive job requests from customers in {worker.city},{' '}
                {worker.district}.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {workerRequests.map((req, idx) => (
                <article
                  key={req.id}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="animate-stagger rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-zinc-500">Customer</p>
                      <h2 className="font-display text-base font-bold text-white truncate">
                        {req.customerName}
                      </h2>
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
                          ? 'New Request'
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
                    {isDriver && req.transmission ? (
                      <p className="text-[11px] text-zinc-400 pl-5">
                        Vehicle Transmission:{' '}
                        <span className="text-zinc-200 font-medium">{req.transmission}</span>
                      </p>
                    ) : req.jobDescription ? (
                      <div className="flex items-start gap-2">
                        <Wrench
                          className="h-3.5 w-3.5 text-[#E5B869] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span className="text-zinc-100 font-medium">{req.jobDescription}</span>
                      </div>
                    ) : null}
                    {req.note && (
                      <p className="text-zinc-400 pt-1.5 border-t border-white/[0.05]">{req.note}</p>
                    )}
                  </div>

                  {/* Direct In-App Chat with Customer */}
                  <button
                    type="button"
                    onClick={() =>
                      setActiveChatTarget({
                        customerId: req.customerId,
                        customerName: req.customerName,
                        customerPhotoUrl: '',
                      })
                    }
                    className="btn-luxury w-full min-h-[42px] rounded-xl bg-[#1A1A20] hover:bg-[#23232C] border border-white/[0.09] text-xs font-semibold text-zinc-100 flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
                    <span>Message {req.customerName.split(' ')[0]}</span>
                  </button>

                  {req.status === 'pending' && (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={busyReqId === req.id}
                        onClick={() => void handleDecision(req.id, 'declined')}
                        className="btn-luxury min-h-[46px] rounded-xl bg-[#1A1A20] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/35 text-xs font-semibold text-zinc-300 hover:text-rose-400 flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>Decline</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyReqId === req.id}
                        onClick={() => void handleDecision(req.id, 'accepted')}
                        className="btn-luxury btn-luxury-gold min-h-[46px] rounded-xl bg-[#E5B869] hover:bg-[#ECC67F] text-xs font-bold text-[#09090B] flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Accept</span>
                      </button>
                    </div>
                  )}

                  {req.status === 'accepted' && (
                    <div className="space-y-2.5 pt-1">
                      <div className="px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                            Customer Contact
                          </p>
                          <p className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                            {req.customerPhone}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <a
                          href={buildTelUrl(req.customerPhone)}
                          className="btn-luxury min-h-[44px] rounded-xl bg-[#E5B869] hover:bg-[#ECC67F] text-xs font-bold text-[#09090B] flex items-center justify-center gap-1.5"
                        >
                          <Phone className="h-4 w-4" aria-hidden="true" />
                          <span>Call Customer</span>
                        </a>
                        <a
                          href={buildWhatsAppUrl(
                            req.customerPhone,
                            `Hi ${req.customerName}, I accepted your WorkLK ${categoryMeta.badgeLabel} request for ${req.date} at ${req.time}.`,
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
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DIRECT MESSAGES WITH CUSTOMERS */}
      {activeTab === 'messages' && (
        <div className="px-5 pt-5 pb-6 space-y-3.5 animate-fade-up">
          {conversations.length === 0 ? (
            <div className="py-16 px-5 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-2.5">
              <div className="h-12 w-12 mx-auto rounded-2xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869]">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-white">No customer messages yet</p>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-[260px] mx-auto">
                When customers message you from your profile or job requests, their conversations
                will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {conversations.map((conv, idx) => {
                const sentByMe = conv.lastMessageSenderId === worker.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() =>
                      setActiveChatTarget({
                        customerId: conv.customerId,
                        customerName: conv.customerName,
                        customerPhotoUrl: conv.customerPhotoUrl,
                      })
                    }
                    style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
                    className="card-interactive animate-stagger w-full text-left rounded-2xl bg-[#141417] hover:bg-[#19191F] border border-white/[0.08] p-3.5 flex items-center gap-3.5"
                  >
                    <SafeImage
                      src={conv.customerPhotoUrl}
                      alt={conv.customerName}
                      initials={getInitials(conv.customerName)}
                      className="h-12 w-12 rounded-xl object-cover shrink-0 border border-white/[0.1]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-white truncate">
                          {conv.customerName}
                        </p>
                        <span className="text-[10px] text-zinc-500 shrink-0 tabular-nums">
                          {formatShortMessageTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500">Customer</p>
                      <p className="text-xs text-zinc-300 truncate mt-1">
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

      {/* TAB 3: WORKER PROFILE */}
      {activeTab === 'profile' && (
        <div className="px-5 pt-5 pb-8 space-y-5 animate-fade-up">
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-3.5">
            <div className="flex items-center gap-4">
              <SafeImage
                src={worker.photoUrl}
                alt={worker.name}
                initials={getInitials(worker.name)}
                className="h-16 w-16 rounded-2xl object-cover shrink-0 border border-white/[0.1]"
              />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-white truncate">
                  {worker.name}
                </h2>
                <p className="text-xs text-[#E5B869] font-semibold mt-0.5 flex items-center gap-1">
                  <CategoryIcon category={worker.category} className="h-3.5 w-3.5" />
                  <span>{categoryBadge}</span>
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 mt-1">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ID Verified · {worker.experienceYears}{' '}
                  {worker.experienceYears === 1 ? 'yr' : 'yrs'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <Hash className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
                Official Worker ID
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-white tabular-nums">
                  {worker.workerCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyWorkerCode}
                  aria-label="Copy Worker ID"
                  className="btn-luxury h-7 px-2.5 rounded-lg bg-[#0D0D10] border border-white/[0.08] text-[11px] font-medium text-zinc-200 flex items-center gap-1"
                >
                  {copiedCode ? (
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
          </div>

          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-4"
          >
            <p className="text-xs font-semibold text-zinc-300">Address, District &amp; Rate</p>

            <div>
              <label
                htmlFor="wrk-edit-address"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Residential / Street Address
              </label>
              <input
                id="wrk-edit-address"
                type="text"
                maxLength={SCHEMA_LIMITS.ADDRESS_MAX}
                value={editAddress}
                onChange={(e) => {
                  setEditAddress(e.target.value);
                  setSaveError(null);
                }}
                placeholder="e.g. No. 18, Temple Road, Maharagama"
                className="w-full h-[46px] px-3.5 rounded-xl bg-[#0D0D10] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                Private for verification — only your city &amp; district appear publicly.
              </p>
            </div>

            <div>
              <label
                htmlFor="wrk-edit-district"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                District
              </label>
              <select
                id="wrk-edit-district"
                value={editDistrict}
                onChange={(e) => setEditDistrict(e.target.value as SriLankaDistrict)}
                className="w-full h-[46px] px-3.5 rounded-xl bg-[#0D0D10] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E5B869]"
              >
                {SRI_LANKA_PROVINCE_GROUPS.map((group) => (
                  <optgroup
                    key={group.province}
                    label={group.province}
                    className="bg-[#0D0D10] text-zinc-400"
                  >
                    {group.districts.map((d) => (
                      <option key={d} value={d} className="bg-[#141417] text-white">
                        {d}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {citySuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {citySuggestions.map((item) => (
                  <button
                    key={item.city}
                    type="button"
                    onClick={() => {
                      setEditCity(item.city);
                      setEditPostal(item.postalCode);
                    }}
                    className="btn-luxury px-2.5 py-1 rounded-lg bg-[#0D0D10] border border-white/[0.08] text-[11px] font-medium text-zinc-300 hover:border-[#E5B869]/50"
                  >
                    {item.city} ({item.postalCode})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-5 gap-2.5">
              <div className="col-span-3">
                <label
                  htmlFor="wrk-edit-city"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  City / Town
                </label>
                <input
                  id="wrk-edit-city"
                  type="text"
                  maxLength={SCHEMA_LIMITS.CITY_MAX}
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-xl bg-[#0D0D10] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E5B869]"
                />
              </div>
              <div className="col-span-2">
                <label
                  htmlFor="wrk-edit-postal"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Postal Code
                </label>
                <input
                  id="wrk-edit-postal"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={editPostal}
                  onChange={(e) => setEditPostal(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  className="w-full h-[46px] px-3 rounded-xl bg-[#0D0D10] border border-white/[0.08] text-sm font-mono text-white focus:outline-none focus:border-[#E5B869]"
                />
              </div>
            </div>

            {isDriver && (
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-zinc-400">
                      Transmission (Manual / Auto)
                    </span>
                    <span className="text-[11px] text-zinc-500">Select one or both</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Manual', 'Auto'] as Transmission[]).map((skill) => {
                      const active = editSkills.includes(skill);
                      return (
                        <label
                          key={skill}
                          className={`btn-luxury min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                              : 'bg-[#0D0D10] border-white/[0.08] text-zinc-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleEditSkill(skill)}
                            className="h-4 w-4 accent-[#E5B869] rounded shrink-0"
                          />
                          <span>{skill}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-zinc-400">
                      Vehicle Categories You Can Drive
                    </span>
                    <span className="text-[11px] text-zinc-500 tabular-nums">
                      {editVehicles.length} selected
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {VEHICLE_CATEGORIES.map((vehicle) => {
                      const active = editVehicles.includes(vehicle);
                      return (
                        <label
                          key={vehicle}
                          className={`btn-luxury min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                              : 'bg-[#0D0D10] border-white/[0.08] text-zinc-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleEditVehicle(vehicle)}
                            className="h-4 w-4 accent-[#E5B869] rounded shrink-0"
                          />
                          <span>{vehicle}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-5 gap-2.5">
              <div className="col-span-2">
                <label
                  htmlFor="wrk-edit-rate"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Rate (LKR)
                </label>
                <input
                  id="wrk-edit-rate"
                  type="number"
                  min={200}
                  max={100000}
                  step={50}
                  value={editRate}
                  onChange={(e) => setEditRate(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-xl bg-[#0D0D10] border border-white/[0.08] text-sm font-mono text-white focus:outline-none focus:border-[#E5B869]"
                />
              </div>
              <div className="col-span-3">
                <span className="block text-xs font-medium text-zinc-400 mb-1.5">Unit</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['visit', 'day', 'hr'] as RateUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setEditUnit(u)}
                      aria-pressed={editUnit === u}
                      className={`btn-luxury h-[46px] rounded-xl border text-xs font-semibold ${
                        editUnit === u
                          ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                          : 'bg-[#0D0D10] border-white/[0.08] text-zinc-400'
                      }`}
                    >
                      /{u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {saveError && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {saveError}
              </p>
            )}
            {saveMessage && (
              <p role="status" className="text-xs font-medium text-emerald-400">
                {saveMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="btn-luxury btn-luxury-gold w-full min-h-[46px] rounded-xl bg-[#E5B869] hover:bg-[#ECC67F] text-sm font-bold text-[#09090B] disabled:opacity-70"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          {/* Verified Document Previews */}
          {worker.nicFrontUrl && worker.nicBackUrl && (
            <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-medium">Verified Identity (NIC)</span>
                <span className="font-mono text-zinc-500 tabular-nums">{worker.phone}</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <SafeImage
                  src={worker.nicFrontUrl}
                  alt="Verified NIC front"
                  className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                />
                <SafeImage
                  src={worker.nicBackUrl}
                  alt="Verified NIC back"
                  className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                />
              </div>

              {isDriver && worker.licenseFrontUrl && worker.licenseBackUrl && (
                <div className="pt-2.5 border-t border-white/[0.06] space-y-2">
                  <p className="text-[11px] text-zinc-400 font-medium">Verified Driving License</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <SafeImage
                      src={worker.licenseFrontUrl}
                      alt="Verified driving license front"
                      className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                    />
                    <SafeImage
                      src={worker.licenseBackUrl}
                      alt="Verified driving license back"
                      className="w-full h-24 rounded-xl object-cover border border-white/[0.08]"
                    />
                  </div>
                </div>
              )}

              {!isDriver && worker.certificateUrl && (
                <div className="pt-2.5 border-t border-white/[0.06] space-y-2">
                  <p className="text-[11px] text-zinc-400 font-medium">Work Certificate / Past Work</p>
                  <SafeImage
                    src={worker.certificateUrl}
                    alt="Work certificate"
                    className="w-full h-28 rounded-xl object-cover border border-white/[0.08]"
                  />
                </div>
              )}
            </div>
          )}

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
