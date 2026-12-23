import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  ChevronRight,
  FileText,
  Hash,
  LogOut,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type {
  GoogleIdentity,
  RateUnit,
  ServiceCategory,
  SriLankaDistrict,
  Transmission,
  VehicleCategory,
} from '../types';
import {
  DISTRICT_CITY_SUGGESTIONS,
  SCHEMA_LIMITS,
  SERVICE_CATEGORIES,
  SRI_LANKA_PROVINCE_GROUPS,
  VEHICLE_CATEGORIES,
  formatPhoneDisplay,
  getCategoryMeta,
  validateAddress,
  validatePostalCode,
  validateSriLankaPhone,
} from '../utils/matching';
import { ASSET_PATHS, compressImageFile } from '../utils/storage';
import { TERMS_DOCUMENTS, type TermsLanguage } from '../utils/termsContent';
import { CategoryIcon } from './CategoryIcon';
import { AboutTermsSheet, ConfirmLogoutModal, TermsReader } from './LegalModals';
import { MobileFrame } from './MobileFrame';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

type OnboardingView = 'choose-role' | 'register-customer' | 'register-worker';

type UploadField = 'nicFront' | 'nicBack' | 'licenseFront' | 'licenseBack' | 'certificate';

interface AuthFlowProps {
  googleUser: GoogleIdentity | null;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onRegisterCustomer: (params: {
    name: string;
    phone: string;
    address: string;
    district: SriLankaDistrict;
    city: string;
    postalCode: string;
  }) => Promise<string | null>;
  onRegisterWorker: (params: {
    name: string;
    phone: string;
    address: string;
    category: ServiceCategory;
    district: SriLankaDistrict;
    city: string;
    postalCode: string;
    experienceYears: number;
    skills: Transmission[];
    vehicleTypes: VehicleCategory[];
    rateAmount: number;
    rateUnit: RateUnit;
    bio: string;
    nicFrontUrl: string;
    nicBackUrl: string;
    licenseFrontUrl: string;
    licenseBackUrl: string;
    certificateUrl: string;
  }) => Promise<string | null>;
}

function GoogleMark() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.87-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.28A7.2 7.2 0 0 1 4.88 12c0-.79.14-1.56.37-2.28v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.38l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.25 6.62l4 3.1c.95-2.85 3.61-4.97 6.75-4.97z"
      />
    </svg>
  );
}

export function AuthFlow({
  googleUser,
  authBusy,
  authError,
  onGoogleSignIn,
  onGoogleSignOut,
  onRegisterCustomer,
  onRegisterWorker,
}: AuthFlowProps) {
  const [view, setView] = useState<OnboardingView>('choose-role');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Mandatory Trilingual Terms of Use & Limitation of Liability state
  const [termsLang, setTermsLang] = useState<TermsLanguage>('en');
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [showAboutTerms, setShowAboutTerms] = useState(false);

  // Log Out confirmation modal state
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Customer registration fields (filled AFTER Google Sign-In)
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custDistrict, setCustDistrict] = useState<SriLankaDistrict>('Colombo');
  const [custCity, setCustCity] = useState('');
  const [custPostal, setCustPostal] = useState('');

  // Worker registration fields (filled AFTER Google Sign-In)
  const [wrkName, setWrkName] = useState('');
  const [wrkPhone, setWrkPhone] = useState('');
  const [wrkAddress, setWrkAddress] = useState('');
  const [wrkCategory, setWrkCategory] = useState<ServiceCategory>('electricians');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [wrkDistrict, setWrkDistrict] = useState<SriLankaDistrict>('Colombo');
  const [wrkCity, setWrkCity] = useState('');
  const [wrkPostal, setWrkPostal] = useState('');
  const [wrkExp, setWrkExp] = useState('5');
  const [wrkSkills, setWrkSkills] = useState<Transmission[]>(['Manual', 'Auto']);
  const [wrkVehicles, setWrkVehicles] = useState<VehicleCategory[]>(['Car']);
  const [wrkRate, setWrkRate] = useState('2000');
  const [wrkRateUnit, setWrkRateUnit] = useState<RateUnit>('visit');
  const [wrkBio, setWrkBio] = useState('');

  // Dynamic document uploads: NIC always required; License required for Drivers; Certificate optional for others
  const [nicFront, setNicFront] = useState('');
  const [nicBack, setNicBack] = useState('');
  const [licenseFront, setLicenseFront] = useState('');
  const [licenseBack, setLicenseBack] = useState('');
  const [certificateImg, setCertificateImg] = useState('');
  const [uploadingField, setUploadingField] = useState<UploadField | null>(null);

  useEffect(() => {
    if (googleUser) {
      if (!custName && googleUser.displayName) setCustName(googleUser.displayName);
      if (!wrkName && googleUser.displayName) setWrkName(googleUser.displayName);
    } else {
      setView('choose-role');
      setError(null);
      setTermsAgreed(false);
      setShowLogoutConfirm(false);
    }
  }, [googleUser]);

  const custCitySuggestions = DISTRICT_CITY_SUGGESTIONS[custDistrict] ?? [];
  const wrkCitySuggestions = DISTRICT_CITY_SUGGESTIONS[wrkDistrict] ?? [];
  const isDriverCategory = wrkCategory === 'drivers';
  const selectedCategoryMeta = getCategoryMeta(wrkCategory);

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return SERVICE_CATEGORIES;
    return SERVICE_CATEGORIES.filter(
      (cat) =>
        cat.label.toLowerCase().includes(q) ||
        cat.shortLabel.toLowerCase().includes(q) ||
        cat.badgeLabel.toLowerCase().includes(q),
    );
  }, [categoryQuery]);

  const goTo = (next: OnboardingView) => {
    setError(null);
    setView(next);
  };

  const handleSelectCategory = (cat: ServiceCategory) => {
    const meta = getCategoryMeta(cat);
    setWrkCategory(cat);
    setWrkRate(String(meta.defaultRateLkr));
    setWrkRateUnit(meta.defaultRateUnit);
    setError(null);
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await onGoogleSignOut();
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  const toggleSkill = (skill: Transmission) => {
    setWrkSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
    setError(null);
  };

  const toggleVehicle = (vehicle: VehicleCategory) => {
    setWrkVehicles((prev) =>
      prev.includes(vehicle) ? prev.filter((v) => v !== vehicle) : [...prev, vehicle],
    );
    setError(null);
  };

  const handleDocUpload = async (
    field: UploadField,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      if (field === 'nicFront') setNicFront(compressed);
      else if (field === 'nicBack') setNicBack(compressed);
      else if (field === 'licenseFront') setLicenseFront(compressed);
      else if (field === 'licenseBack') setLicenseBack(compressed);
      else setCertificateImg(compressed);
    } catch {
      setError('Could not process that image. Please choose a JPG or PNG photo.');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (custName.trim().length < SCHEMA_LIMITS.NAME_MIN) {
      setError('Enter your full name.');
      return;
    }
    const phoneErr = validateSriLankaPhone(custPhone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const addrErr = validateAddress(custAddress);
    if (addrErr) {
      setError(addrErr);
      return;
    }
    if (custCity.trim().length < SCHEMA_LIMITS.CITY_MIN) {
      setError('Enter your city or town.');
      return;
    }
    const postalErr = validatePostalCode(custPostal);
    if (postalErr) {
      setError(postalErr);
      return;
    }
    if (!termsAgreed) {
      setError('You must read and agree to the Terms of Use & Limitation of Liability to continue.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const errMsg = await onRegisterCustomer({
        name: custName.trim(),
        phone: formatPhoneDisplay(custPhone),
        address: custAddress.trim(),
        district: custDistrict,
        city: custCity.trim(),
        postalCode: custPostal.trim(),
      });
      if (errMsg) setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleWorkerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (wrkName.trim().length < SCHEMA_LIMITS.NAME_MIN) {
      setError('Enter your full name as shown on your NIC.');
      return;
    }
    const phoneErr = validateSriLankaPhone(wrkPhone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const addrErr = validateAddress(wrkAddress);
    if (addrErr) {
      setError(addrErr);
      return;
    }
    if (wrkCity.trim().length < SCHEMA_LIMITS.CITY_MIN) {
      setError('Enter your city or town.');
      return;
    }
    const postalErr = validatePostalCode(wrkPostal);
    if (postalErr) {
      setError(postalErr);
      return;
    }
    const expNum = Number(wrkExp);
    if (!Number.isFinite(expNum) || expNum < 1 || expNum > 50) {
      setError('Enter valid years of experience (1–50).');
      return;
    }
    if (isDriverCategory && wrkSkills.length === 0) {
      setError('Select at least one transmission skill (Auto or Manual).');
      return;
    }
    if (isDriverCategory && wrkVehicles.length === 0) {
      setError('Select at least one vehicle type you can drive.');
      return;
    }
    const rateNum = Number(wrkRate);
    if (!Number.isFinite(rateNum) || rateNum < 200 || rateNum > 100000) {
      setError('Enter your transparent rate in LKR (Rs. 200 – Rs. 100,000).');
      return;
    }
    if (!nicFront || !nicBack) {
      setError('Upload both Front and Back photos of your Sri Lankan NIC.');
      return;
    }
    if (isDriverCategory && (!licenseFront || !licenseBack)) {
      setError('Drivers must also upload both Front and Back photos of their Driving License.');
      return;
    }
    if (!termsAgreed) {
      setError('You must read and agree to the Terms of Use & Limitation of Liability to continue.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const errMsg = await onRegisterWorker({
        name: wrkName.trim(),
        phone: formatPhoneDisplay(wrkPhone),
        address: wrkAddress.trim(),
        category: wrkCategory,
        district: wrkDistrict,
        city: wrkCity.trim(),
        postalCode: wrkPostal.trim(),
        experienceYears: Math.round(expNum),
        skills: isDriverCategory ? wrkSkills : [],
        vehicleTypes: isDriverCategory ? wrkVehicles : [],
        rateAmount: Math.round(rateNum),
        rateUnit: wrkRateUnit,
        bio:
          wrkBio.trim() ||
          `ID-verified ${selectedCategoryMeta.badgeLabel} based in ${wrkCity.trim()}, ${wrkDistrict} with ${Math.round(expNum)} years of experience.`,
        nicFrontUrl: nicFront,
        nicBackUrl: nicBack,
        licenseFrontUrl: isDriverCategory ? licenseFront : '',
        licenseBackUrl: isDriverCategory ? licenseBack : '',
        certificateUrl: !isDriverCategory ? certificateImg : '',
      });
      if (errMsg) setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const sharedOverlays = (
    <>
      <AboutTermsSheet open={showAboutTerms} onClose={() => setShowAboutTerms(false)} />
      <ConfirmLogoutModal
        open={showLogoutConfirm}
        busy={loggingOut}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </>
  );

  // Reusable Document Upload Card
  const renderDocUploadCard = (params: {
    id: string;
    field: UploadField;
    label: string;
    subtitle?: string;
    value: string;
    onClear: () => void;
    required?: boolean;
  }) => (
    <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={params.id} className="text-xs font-semibold text-white">
          {params.label}
        </label>
        <span
          className={`text-[10px] font-semibold ${
            params.required ? 'text-[#E5B869]' : 'text-zinc-500'
          }`}
        >
          {params.required ? 'Required' : 'Optional'}
        </span>
      </div>
      {params.subtitle && <p className="text-[11px] text-zinc-500">{params.subtitle}</p>}

      {params.value ? (
        <div className="relative rounded-xl overflow-hidden border border-white/[0.1] bg-[#09090B]">
          <SafeImage
            src={params.value}
            alt={`${params.label} preview`}
            priority
            className="w-full h-36 object-cover"
          />
          <button
            type="button"
            onClick={params.onClear}
            aria-label={`Remove ${params.label}`}
            className="btn-luxury absolute top-2 right-2 h-8 w-8 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={params.id}
          className="flex flex-col items-center justify-center gap-1.5 h-26 rounded-xl border border-dashed border-white/[0.14] hover:border-[#E5B869]/50 bg-[#0D0D10] cursor-pointer transition-colors"
        >
          <Upload className="h-5 w-5 text-zinc-400" aria-hidden="true" />
          <span className="text-xs font-medium text-zinc-300">
            {uploadingField === params.field ? 'Processing...' : `Tap to upload ${params.label}`}
          </span>
          <input
            id={params.id}
            type="file"
            accept="image/*"
            onChange={(e) => void handleDocUpload(params.field, e)}
            className="sr-only"
          />
        </label>
      )}
    </div>
  );

  // Reusable mandatory Trilingual Terms Agreement block
  const renderMandatoryTermsSection = (checkboxId: string) => (
    <div className="rounded-2xl bg-[#141417] border border-[#E5B869]/25 p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 text-[#E5B869] shrink-0" aria-hidden="true" />
          <p className="text-xs font-bold text-white truncate">
            Terms &amp; Liability Agreement
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAboutTerms(true)}
          className="text-[11px] font-semibold text-[#E5B869] hover:text-[#F0CB85] shrink-0"
        >
          Expand
        </button>
      </div>

      <TermsReader language={termsLang} onLanguageChange={setTermsLang} compact />

      <label
        htmlFor={checkboxId}
        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
          termsAgreed
            ? 'bg-emerald-500/10 border-emerald-500/40'
            : 'bg-[#0D0D10] border-white/[0.1] hover:border-[#E5B869]/40'
        }`}
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={termsAgreed}
          onChange={(e) => {
            setTermsAgreed(e.target.checked);
            setError(null);
          }}
          className="mt-0.5 h-4 w-4 accent-[#E5B869] rounded shrink-0"
        />
        <span className="text-xs text-zinc-200 leading-relaxed">
          {TERMS_DOCUMENTS[termsLang].agreeCheckboxLabel}
        </span>
      </label>
    </div>
  );

  // --- SCREEN 1: LUXURY WORKLK WELCOME SCREEN WITH GOOGLE SIGN-IN ---
  if (!googleUser) {
    return (
      <MobileFrame overlay={sharedOverlays}>
        <div className="min-h-full flex flex-col justify-between bg-[#09090B]">
          {/* Editorial Hero */}
          <div className="relative h-[58vh] min-h-[380px] max-h-[480px] w-full overflow-hidden">
            <SafeImage
              src={ASSET_PATHS.heroWorkLK}
              alt="Modern Colombo residence and skyline at dusk in Sri Lanka"
              priority
              className="absolute inset-0 h-full w-full object-cover object-center animate-hero-breathe"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-[#09090B]" />
            <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#09090B] via-[#09090B]/95 to-transparent" />

            {/* Top Brand Bar */}
            <div className="relative z-10 px-6 pt-7 flex items-center justify-between animate-fade-up">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-[#09090B]/80 backdrop-blur-md border border-[#E5B869]/40 flex items-center justify-center">
                  <ShieldCheck className="h-4 w-4 text-[#E5B869]" aria-hidden="true" />
                </div>
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  Work<span className="text-[#E5B869]">LK</span>
                </span>
              </div>
              <span className="text-[11px] font-medium tracking-wide text-zinc-300/90">
                Sri Lanka
              </span>
            </div>

            {/* Bottom Hero Typography */}
            <div
              className="absolute inset-x-0 bottom-4 z-10 px-6 space-y-2.5 animate-stagger"
              style={{ animationDelay: '70ms' }}
            >
              <p className="text-xs font-semibold tracking-wider uppercase text-[#E5B869] drop-shadow-[0_1px_8px_rgba(0,0,0,0.95)]">
                ID-Verified Workers · Direct Messaging &amp; Hire
              </p>
              <h1 className="font-display text-[30px] leading-[1.12] font-extrabold text-white tracking-tight">
                Trusted workers for every home &amp; journey.
              </h1>
              <p className="text-sm text-zinc-300 leading-relaxed max-w-[340px]">
                Message and hire ID-verified skilled workers across 25 service categories and all
                25 districts of Sri Lanka.
              </p>
            </div>
          </div>

          {/* Primary Google Sign-In CTA */}
          <div
            className="px-6 pt-4 pb-8 space-y-3.5 animate-stagger"
            style={{ animationDelay: '140ms' }}
          >
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onGoogleSignIn()}
              className="btn-luxury btn-luxury-gold w-full min-h-[56px] px-5 rounded-2xl bg-[#E5B869] hover:bg-[#ECC67F] text-[15px] font-bold text-[#09090B] flex items-center justify-center gap-3 disabled:opacity-70"
            >
              <span className="h-8 w-8 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-xs">
                <GoogleMark />
              </span>
              <span>{authBusy ? 'Signing in with Google...' : 'Continue with Google'}</span>
            </button>

            {authError && (
              <p role="alert" className="text-xs font-medium text-rose-400 text-center">
                {authError}
              </p>
            )}

            <PWAInstallButton variant="row" />

            <p className="text-[11px] text-center text-zinc-500 leading-relaxed px-2">
              Sign in with Google to hire verified workers or offer your services.
            </p>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => setShowAboutTerms(true)}
                className="min-h-[38px] px-4 text-[11px] font-medium text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                About &amp; Terms of Use (EN · සිංහල · தமிழ்)
              </button>
            </div>
          </div>
        </div>
      </MobileFrame>
    );
  }

  // --- POST-GOOGLE-SIGN-IN HEADER ---
  const renderOnboardingHeader = (backTarget: OnboardingView | null, title: string) => (
    <div className="h-[56px] px-4 flex items-center justify-between gap-3">
      {backTarget ? (
        <button
          type="button"
          onClick={() => goTo(backTarget)}
          aria-label="Go back"
          className="btn-luxury h-10 w-10 rounded-xl bg-[#141417] border border-white/[0.08] flex items-center justify-center text-zinc-200 hover:bg-[#1C1C22] shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <div className="h-10 w-10 rounded-xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869] shrink-0">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </div>
      )}
      <span className="font-display text-sm font-semibold text-white truncate">{title}</span>
      <button
        type="button"
        onClick={() => setShowLogoutConfirm(true)}
        aria-label="Sign out of Google"
        className="btn-luxury h-10 w-10 rounded-xl bg-[#141417] border border-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-rose-400 shrink-0"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );

  const googleBadgeCard = (
    <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-3.5 flex items-center gap-3">
      {googleUser.photoUrl ? (
        <SafeImage
          src={googleUser.photoUrl}
          alt={googleUser.displayName || 'Google profile'}
          className="h-11 w-11 rounded-xl object-cover shrink-0 border border-white/[0.1]"
        />
      ) : (
        <div className="h-11 w-11 rounded-xl bg-[#E5B869]/15 border border-[#E5B869]/30 flex items-center justify-center text-sm font-bold text-[#E5B869] shrink-0">
          {(googleUser.displayName || googleUser.email)[0]?.toUpperCase() || 'G'}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-white truncate">
          {googleUser.displayName || 'Google Account'}
        </p>
        <p className="text-[11px] text-zinc-400 truncate">{googleUser.email}</p>
      </div>
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 shrink-0">
        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Verified
      </span>
    </div>
  );

  // --- SCREEN 2: CHOOSE PERMANENT ACCOUNT ROLE ---
  if (view === 'choose-role') {
    return (
      <MobileFrame
        header={renderOnboardingHeader(null, 'Complete Your Profile')}
        overlay={sharedOverlays}
      >
        <div className="px-6 pt-6 pb-10 space-y-6 animate-fade-up">
          {googleBadgeCard}

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#E5B869]">Step 1 of 2</p>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              How will you use WorkLK?
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Choose your permanent account role. Next, enter your contact details, full Sri Lankan
              address, and accept our Terms of Use.
            </p>
          </div>

          <div className="space-y-3.5">
            <button
              type="button"
              onClick={() => goTo('register-customer')}
              className="card-interactive animate-stagger w-full text-left p-5 rounded-2xl bg-[#141417] hover:bg-[#19191E] border border-white/[0.08] hover:border-[#E5B869]/45 transition-all group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="h-12 w-12 rounded-2xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869] shrink-0">
                  <Search className="h-5 w-5" aria-hidden="true" />
                </div>
                <ChevronRight
                  className="h-5 w-5 text-zinc-500 group-hover:text-[#E5B869] mt-1 transition-colors"
                  aria-hidden="true"
                />
              </div>
              <h2 className="font-display text-lg font-bold text-white mt-4">I Need a Service</h2>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                User / Customer — Browse and directly message ID-verified workers across 25
                categories in all 25 Sri Lankan districts.
              </p>
            </button>

            <button
              type="button"
              onClick={() => goTo('register-worker')}
              style={{ animationDelay: '70ms' }}
              className="card-interactive animate-stagger w-full text-left p-5 rounded-2xl bg-[#141417] hover:bg-[#19191E] border border-white/[0.08] hover:border-[#E5B869]/45 transition-all group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="h-12 w-12 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Briefcase className="h-5 w-5" aria-hidden="true" />
                </div>
                <ChevronRight
                  className="h-5 w-5 text-zinc-500 group-hover:text-[#E5B869] mt-1 transition-colors"
                  aria-hidden="true"
                />
              </div>
              <h2 className="font-display text-lg font-bold text-white mt-4">I am a Worker</h2>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Service Provider — Register with your NIC, receive a unique WorkLK Worker ID
                (WLK-…), set your LKR rate, and chat with customers.
              </p>
            </button>
          </div>
        </div>
      </MobileFrame>
    );
  }

  // --- SCREEN 3A: CUSTOMER REGISTRATION ---
  if (view === 'register-customer') {
    return (
      <MobileFrame
        header={renderOnboardingHeader('choose-role', 'Customer Registration')}
        overlay={sharedOverlays}
      >
        <form
          onSubmit={(e) => void handleCustomerSubmit(e)}
          className="px-6 pt-6 pb-10 space-y-5 animate-fade-up"
        >
          {googleBadgeCard}

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#E5B869]">Step 2 of 2 · User / Customer</p>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              Your details &amp; address
            </h1>
            <p className="text-sm text-zinc-400">
              Enter your name, mobile number, and Sri Lankan address to message and hire verified
              workers.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="cust-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Full Name
              </label>
              <input
                id="cust-name"
                type="text"
                autoComplete="name"
                maxLength={SCHEMA_LIMITS.NAME_MAX}
                value={custName}
                onChange={(e) => {
                  setCustName(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. Shehan Perera"
                className="w-full h-[50px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
              />
            </div>

            <div>
              <label
                htmlFor="cust-phone"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Sri Lanka Mobile Number
              </label>
              <input
                id="cust-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={custPhone}
                onChange={(e) => {
                  setCustPhone(e.target.value);
                  setError(null);
                }}
                placeholder="077 123 4567"
                className="w-full h-[50px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
              />
            </div>

            <div>
              <label
                htmlFor="cust-address"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Street / Home Address
              </label>
              <input
                id="cust-address"
                type="text"
                autoComplete="street-address"
                maxLength={SCHEMA_LIMITS.ADDRESS_MAX}
                value={custAddress}
                onChange={(e) => {
                  setCustAddress(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. No. 45, Nawala Road, Koswatte"
                className="w-full h-[50px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
              />
            </div>

            <div>
              <label
                htmlFor="cust-district"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                District
              </label>
              <select
                id="cust-district"
                value={custDistrict}
                onChange={(e) => {
                  setCustDistrict(e.target.value as SriLankaDistrict);
                  setError(null);
                }}
                className="w-full h-[50px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E5B869]"
              >
                {SRI_LANKA_PROVINCE_GROUPS.map((group) => (
                  <optgroup
                    key={group.province}
                    label={group.province}
                    className="bg-[#0D0D10] text-zinc-400"
                  >
                    {group.districts.map((dist) => (
                      <option key={dist} value={dist} className="bg-[#141417] text-white">
                        {dist}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {custCitySuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {custCitySuggestions.map((item) => (
                  <button
                    key={item.city}
                    type="button"
                    onClick={() => {
                      setCustCity(item.city);
                      setCustPostal(item.postalCode);
                      setError(null);
                    }}
                    className="btn-luxury px-2.5 py-1 rounded-lg bg-[#141417] border border-white/[0.08] text-[11px] font-medium text-zinc-300 hover:border-[#E5B869]/50"
                  >
                    {item.city} ({item.postalCode})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-5 gap-3">
              <div className="col-span-3">
                <label
                  htmlFor="cust-city"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  City / Town
                </label>
                <input
                  id="cust-city"
                  type="text"
                  maxLength={SCHEMA_LIMITS.CITY_MAX}
                  value={custCity}
                  onChange={(e) => {
                    setCustCity(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. Nugegoda"
                  className="w-full h-[50px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
                />
              </div>
              <div className="col-span-2">
                <label
                  htmlFor="cust-postal"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Postal Code
                </label>
                <input
                  id="cust-postal"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={custPostal}
                  onChange={(e) => {
                    setCustPostal(e.target.value.replace(/\D/g, '').slice(0, 5));
                    setError(null);
                  }}
                  placeholder="10250"
                  className="w-full h-[50px] px-3.5 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
                />
              </div>
            </div>
          </div>

          {renderMandatoryTermsSection('customer-terms-agree')}

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !termsAgreed}
            className="btn-luxury btn-luxury-gold w-full min-h-[52px] rounded-2xl bg-[#E5B869] hover:bg-[#ECC67F] text-sm font-bold text-[#09090B] disabled:opacity-50"
          >
            {submitting ? 'Creating Account...' : 'Agree & Create Customer Account'}
          </button>
        </form>
      </MobileFrame>
    );
  }

  // --- SCREEN 3B: WORKER REGISTRATION WITH 25 CATEGORIES, ADDRESS, WORKER ID & DYNAMIC DOC UPLOADS ---
  return (
    <MobileFrame
      header={renderOnboardingHeader('choose-role', 'Worker Registration')}
      overlay={sharedOverlays}
    >
      <form
        onSubmit={(e) => void handleWorkerSubmit(e)}
        className="px-6 pt-6 pb-10 space-y-5 animate-fade-up"
      >
        {googleBadgeCard}

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-emerald-400">
            Step 2 of 2 · Service Provider
          </p>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            Create your Worker profile
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Choose from {SERVICE_CATEGORIES.length} service categories, enter your address, upload
            your NIC{isDriverCategory ? ' & Driving License' : ''}, and accept our Terms.
          </p>
        </div>

        {/* Automatic Worker ID Assignment Info */}
        <div className="rounded-2xl bg-[#141417] border border-[#E5B869]/25 px-3.5 py-3 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869] shrink-0">
            <Hash className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white">Unique WorkLK Worker ID</p>
            <p className="text-[11px] text-zinc-400 leading-snug">
              An official ID (<span className="font-mono text-[#E5B869]">WLK-XXXXXX</span>) is
              assigned automatically when you register.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Searchable 25 Service Categories Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">
                Service Category
              </span>
              <span className="text-[11px] font-semibold text-[#E5B869] truncate">
                {selectedCategoryMeta.shortLabel}
              </span>
            </div>

            <div className="relative">
              <Search
                className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={categoryQuery}
                onChange={(e) => setCategoryQuery(e.target.value)}
                placeholder="Search category (e.g. mason, solar, CCTV, cook)..."
                aria-label="Search service categories"
                className="w-full h-[42px] pl-10 pr-4 rounded-xl bg-[#141417] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B869]"
              />
            </div>

            <div className="max-h-[248px] overflow-y-auto mobile-scroll pr-0.5 rounded-2xl bg-[#0D0D10] border border-white/[0.07] p-2">
              {filteredCategories.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  No category matches &ldquo;{categoryQuery}&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredCategories.map((cat) => {
                    const active = wrkCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectCategory(cat.id)}
                        aria-pressed={active}
                        className={`btn-luxury min-h-[46px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                          active
                            ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                            : 'bg-[#141417] border-white/[0.07] text-zinc-300 hover:border-white/[0.16]'
                        }`}
                      >
                        <CategoryIcon category={cat.id} className="h-4 w-4 shrink-0" />
                        <span className="text-[11px] font-semibold leading-tight">
                          {cat.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="wrk-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Full Name (as on NIC)
            </label>
            <input
              id="wrk-name"
              type="text"
              autoComplete="name"
              maxLength={SCHEMA_LIMITS.NAME_MAX}
              value={wrkName}
              onChange={(e) => {
                setWrkName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Chaminda Perera"
              className="w-full h-[48px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
            />
          </div>

          <div>
            <label htmlFor="wrk-phone" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Sri Lanka Mobile Number
            </label>
            <input
              id="wrk-phone"
              type="tel"
              inputMode="tel"
              value={wrkPhone}
              onChange={(e) => {
                setWrkPhone(e.target.value);
                setError(null);
              }}
              placeholder="071 234 5678"
              className="w-full h-[48px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
            />
          </div>

          <div>
            <label
              htmlFor="wrk-address"
              className="block text-xs font-medium text-zinc-400 mb-1.5"
            >
              Residential / Street Address
            </label>
            <input
              id="wrk-address"
              type="text"
              autoComplete="street-address"
              maxLength={SCHEMA_LIMITS.ADDRESS_MAX}
              value={wrkAddress}
              onChange={(e) => {
                setWrkAddress(e.target.value);
                setError(null);
              }}
              placeholder="e.g. No. 18, Temple Road, Maharagama"
              className="w-full h-[48px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
            />
            <p className="text-[11px] text-zinc-500 mt-1">
              Kept private for verification — only your city and district are shown publicly.
            </p>
          </div>

          {/* All 25 Districts Grouped by 9 Provinces */}
          <div>
            <label
              htmlFor="wrk-district"
              className="block text-xs font-medium text-zinc-400 mb-1.5"
            >
              District
            </label>
            <select
              id="wrk-district"
              value={wrkDistrict}
              onChange={(e) => {
                setWrkDistrict(e.target.value as SriLankaDistrict);
                setError(null);
              }}
              className="w-full h-[48px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E5B869]"
            >
              {SRI_LANKA_PROVINCE_GROUPS.map((group) => (
                <optgroup
                  key={group.province}
                  label={group.province}
                  className="bg-[#0D0D10] text-zinc-400"
                >
                  {group.districts.map((dist) => (
                    <option key={dist} value={dist} className="bg-[#141417] text-white">
                      {dist}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {wrkCitySuggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {wrkCitySuggestions.map((item) => (
                <button
                  key={item.city}
                  type="button"
                  onClick={() => {
                    setWrkCity(item.city);
                    setWrkPostal(item.postalCode);
                    setError(null);
                  }}
                  className="btn-luxury px-2.5 py-1 rounded-lg bg-[#141417] border border-white/[0.08] text-[11px] font-medium text-zinc-300 hover:border-[#E5B869]/50"
                >
                  {item.city} ({item.postalCode})
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-5 gap-3">
            <div className="col-span-3">
              <label htmlFor="wrk-city" className="block text-xs font-medium text-zinc-400 mb-1.5">
                City / Area
              </label>
              <input
                id="wrk-city"
                type="text"
                maxLength={SCHEMA_LIMITS.CITY_MAX}
                value={wrkCity}
                onChange={(e) => {
                  setWrkCity(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. Nugegoda"
                className="w-full h-[48px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor="wrk-postal"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Postal Code
              </label>
              <input
                id="wrk-postal"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={wrkPostal}
                onChange={(e) => {
                  setWrkPostal(e.target.value.replace(/\D/g, '').slice(0, 5));
                  setError(null);
                }}
                placeholder="10250"
                className="w-full h-[48px] px-3.5 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869]"
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3">
            <div className="col-span-2">
              <label htmlFor="wrk-exp" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Experience (Yrs)
              </label>
              <input
                id="wrk-exp"
                type="number"
                min={1}
                max={50}
                value={wrkExp}
                onChange={(e) => setWrkExp(e.target.value)}
                className="w-full h-[48px] px-3.5 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm font-mono text-white focus:outline-none focus:border-[#E5B869]"
              />
            </div>
            <div className="col-span-3">
              <label htmlFor="wrk-rate" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Your Rate (LKR)
              </label>
              <input
                id="wrk-rate"
                type="number"
                min={200}
                max={100000}
                step={50}
                value={wrkRate}
                onChange={(e) => setWrkRate(e.target.value)}
                className="w-full h-[48px] px-4 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm font-mono text-white focus:outline-none focus:border-[#E5B869]"
              />
            </div>
          </div>

          {/* Rate Unit Selector */}
          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-1.5">Rate Unit</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'visit', label: 'Per Visit' },
                  { id: 'day', label: 'Per Day' },
                  { id: 'hr', label: 'Per Hour' },
                ] as { id: RateUnit; label: string }[]
              ).map((unit) => (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => setWrkRateUnit(unit.id)}
                  aria-pressed={wrkRateUnit === unit.id}
                  className={`btn-luxury min-h-[44px] rounded-xl border text-xs font-semibold ${
                    wrkRateUnit === unit.id
                      ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                      : 'bg-[#141417] border-white/[0.08] text-zinc-400'
                  }`}
                >
                  {unit.label}
                </button>
              ))}
            </div>
          </div>

          {/* Driver-only Transmission & Vehicle Category Checkboxes */}
          {isDriverCategory && (
            <>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-zinc-400">
                    Transmission (Manual / Auto)
                  </span>
                  <span className="text-[11px] text-zinc-500">Select one or both</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['Manual', 'Auto'] as Transmission[]).map((skill) => {
                    const active = wrkSkills.includes(skill);
                    return (
                      <label
                        key={skill}
                        className={`btn-luxury min-h-[48px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                            : 'bg-[#141417] border-white/[0.08] text-zinc-300 hover:border-white/[0.16]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => toggleSkill(skill)}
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
                    {wrkVehicles.length} selected
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {VEHICLE_CATEGORIES.map((vehicle) => {
                    const active = wrkVehicles.includes(vehicle);
                    return (
                      <label
                        key={vehicle}
                        className={`btn-luxury min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#E5B869]/15 border-[#E5B869] text-[#E5B869]'
                            : 'bg-[#141417] border-white/[0.08] text-zinc-300 hover:border-white/[0.16]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => toggleVehicle(vehicle)}
                          className="h-4 w-4 accent-[#E5B869] rounded shrink-0"
                        />
                        <span>{vehicle}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="wrk-bio" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Short Bio &amp; Skills
            </label>
            <textarea
              id="wrk-bio"
              rows={2}
              maxLength={SCHEMA_LIMITS.BIO_MAX}
              value={wrkBio}
              onChange={(e) => setWrkBio(e.target.value)}
              placeholder={selectedCategoryMeta.bioPlaceholder}
              className="w-full px-4 py-3 rounded-2xl bg-[#141417] border border-white/[0.08] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5B869] resize-none"
            />
          </div>

          {/* DYNAMIC DOCUMENT UPLOADS */}
          <div className="space-y-3 pt-1">
            <p className="text-xs font-semibold text-zinc-300">
              Identity &amp; Credential Verification
            </p>

            {/* NIC Front & Back — ALWAYS REQUIRED */}
            {renderDocUploadCard({
              id: 'reg-nic-front',
              field: 'nicFront',
              label: 'Sri Lankan NIC (Front)',
              value: nicFront,
              onClear: () => setNicFront(''),
              required: true,
            })}
            {renderDocUploadCard({
              id: 'reg-nic-back',
              field: 'nicBack',
              label: 'Sri Lankan NIC (Back)',
              value: nicBack,
              onClear: () => setNicBack(''),
              required: true,
            })}

            {/* Conditional: Driving License (Front & Back) for Drivers OR optional Work Certificate for others */}
            {isDriverCategory ? (
              <>
                {renderDocUploadCard({
                  id: 'reg-license-front',
                  field: 'licenseFront',
                  label: 'Driving License (Front)',
                  subtitle: 'Required for all Personal Drivers',
                  value: licenseFront,
                  onClear: () => setLicenseFront(''),
                  required: true,
                })}
                {renderDocUploadCard({
                  id: 'reg-license-back',
                  field: 'licenseBack',
                  label: 'Driving License (Back)',
                  value: licenseBack,
                  onClear: () => setLicenseBack(''),
                  required: true,
                })}
              </>
            ) : (
              renderDocUploadCard({
                id: 'reg-work-cert',
                field: 'certificate',
                label: 'Work Certificate / Past Work Photo',
                subtitle: 'Optional — upload NVQ certificate, trade ID, or photo of past work',
                value: certificateImg,
                onClear: () => setCertificateImg(''),
                required: false,
              })
            )}
          </div>
        </div>

        {renderMandatoryTermsSection('worker-terms-agree')}

        {error && (
          <p role="alert" className="text-xs font-medium text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !termsAgreed}
          className="btn-luxury btn-luxury-gold w-full min-h-[52px] rounded-2xl bg-[#E5B869] hover:bg-[#ECC67F] text-sm font-bold text-[#09090B] disabled:opacity-50"
        >
          {submitting ? 'Submitting for Verification...' : 'Agree & Submit for Verification'}
        </button>
      </form>
    </MobileFrame>
  );
}
