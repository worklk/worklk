import type {
  CategoryFilter,
  CityAreaFilter,
  RateUnit,
  ServiceCategory,
  SriLankaDistrict,
  Transmission,
  VehicleCategory,
  WorkerAccount,
} from '../types';

export interface ServiceCategoryMeta {
  id: ServiceCategory;
  label: string;
  shortLabel: string;
  badgeLabel: string;
  defaultRateUnit: RateUnit;
  defaultRateLkr: number;
  jobPlaceholder: string;
  bioPlaceholder: string;
}

export const SERVICE_CATEGORIES: ServiceCategoryMeta[] = [
  {
    id: 'drivers',
    label: 'Drivers',
    shortLabel: 'Drivers',
    badgeLabel: 'Driver',
    defaultRateUnit: 'day',
    defaultRateLkr: 2800,
    jobPlaceholder: 'Personal driver for your vehicle',
    bioPlaceholder: 'e.g. Experienced with hybrid sedans, KDH vans, and airport transfers',
  },
  {
    id: 'electricians',
    label: 'Electricians',
    shortLabel: 'Electricians',
    badgeLabel: 'Electrician',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2000,
    jobPlaceholder: 'e.g. Ceiling fan not working, trip switch tripping',
    bioPlaceholder: 'e.g. House wiring, DB boards, inverter installation, fault diagnostics',
  },
  {
    id: 'plumbers',
    label: 'Plumbers',
    shortLabel: 'Plumbers',
    badgeLabel: 'Plumber',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2000,
    jobPlaceholder: 'e.g. Bathroom pipe leak, pressure pump installation',
    bioPlaceholder: 'e.g. Pipe leak repairs, overhead tanks, hot water & bathroom fittings',
  },
  {
    id: 'ac_appliance',
    label: 'AC & Appliance Repair',
    shortLabel: 'AC & Appliance',
    badgeLabel: 'AC & Appliance',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. Split AC not cooling, washing machine not draining',
    bioPlaceholder: 'e.g. Inverter AC servicing, gas refilling, fridge & washing machine repair',
  },
  {
    id: 'carpenters_masons',
    label: 'Carpenters & Masons',
    shortLabel: 'Carpenters',
    badgeLabel: 'Carpenter & Mason',
    defaultRateUnit: 'day',
    defaultRateLkr: 3500,
    jobPlaceholder: 'e.g. Cupboard hinge repair, bathroom tile replacement',
    bioPlaceholder: 'e.g. Custom timber doors, pantry repairs, tiling & masonry renovations',
  },
  {
    id: 'home_cleaning',
    label: 'Home Cleaning & Helpers',
    shortLabel: 'Cleaning',
    badgeLabel: 'Home Cleaning',
    defaultRateUnit: 'day',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. Full apartment deep clean, kitchen & sofa sanitization',
    bioPlaceholder: 'e.g. Deep house cleaning, post-event cleanup, careful domestic assistance',
  },
  {
    id: 'gardening_outdoor',
    label: 'Gardening & Outdoor',
    shortLabel: 'Gardening',
    badgeLabel: 'Gardening',
    defaultRateUnit: 'day',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. Lawn mowing, hedge trimming, garden cleanup',
    bioPlaceholder: 'e.g. Lawn care, tropical landscaping, tree pruning & pressure washing',
  },
  {
    id: 'other_technicians',
    label: 'Other Technicians',
    shortLabel: 'Technicians',
    badgeLabel: 'Technician',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2000,
    jobPlaceholder: 'e.g. CCTV camera setup, roller gate motor service',
    bioPlaceholder: 'e.g. CCTV, solar maintenance, roller gates, smart locks & general repairs',
  },
];

export const SERVICE_CATEGORY_MAP: Record<ServiceCategory, ServiceCategoryMeta> =
  SERVICE_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ServiceCategory, ServiceCategoryMeta>,
  );

export function getCategoryMeta(category: ServiceCategory): ServiceCategoryMeta {
  return SERVICE_CATEGORY_MAP[category] ?? SERVICE_CATEGORIES[0];
}

export function formatWorkerCategoryBadge(worker: Pick<WorkerAccount, 'category' | 'skills'>): string {
  const meta = getCategoryMeta(worker.category);
  if (worker.category === 'drivers' && worker.skills.length > 0) {
    return `${meta.badgeLabel} · ${worker.skills.join('/')}`;
  }
  return meta.badgeLabel;
}

export const AREA_FILTERS: CityAreaFilter[] = [
  'All',
  'Colombo',
  'Nugegoda',
  'Dehiwala',
  'Kandy',
  'Galle',
  'Negombo',
];

export const SRI_LANKA_DISTRICTS: SriLankaDistrict[] = [
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Kandy',
  'Galle',
  'Matara',
  'Hambantota',
  'Kurunegala',
  'Puttalam',
  'Ratnapura',
  'Kegalle',
  'Matale',
  'Nuwara Eliya',
  'Badulla',
  'Monaragala',
  'Anuradhapura',
  'Polonnaruwa',
  'Jaffna',
  'Trincomalee',
  'Batticaloa',
  'Ampara',
  'Vavuniya',
  'Mannar',
  'Kilinochchi',
  'Mullaitivu',
];

export const DISTRICT_CITY_SUGGESTIONS: Partial<
  Record<SriLankaDistrict, { city: string; postalCode: string }[]>
> = {
  Colombo: [
    { city: 'Colombo 03', postalCode: '00300' },
    { city: 'Nugegoda', postalCode: '10250' },
    { city: 'Dehiwala', postalCode: '10350' },
    { city: 'Rajagiriya', postalCode: '10107' },
    { city: 'Maharagama', postalCode: '10280' },
  ],
  Gampaha: [
    { city: 'Negombo', postalCode: '11500' },
    { city: 'Wattala', postalCode: '11300' },
    { city: 'Kadawatha', postalCode: '11850' },
    { city: 'Kelaniya', postalCode: '11600' },
  ],
  Kalutara: [
    { city: 'Panadura', postalCode: '12500' },
    { city: 'Kalutara', postalCode: '12000' },
    { city: 'Horana', postalCode: '12400' },
  ],
  Kandy: [
    { city: 'Kandy', postalCode: '20000' },
    { city: 'Peradeniya', postalCode: '20400' },
    { city: 'Katugastota', postalCode: '20800' },
  ],
  Galle: [
    { city: 'Galle', postalCode: '80000' },
    { city: 'Unawatuna', postalCode: '80600' },
    { city: 'Hikkaduwa', postalCode: '80240' },
  ],
  Matara: [
    { city: 'Matara', postalCode: '81000' },
    { city: 'Weligama', postalCode: '81700' },
  ],
  Kurunegala: [
    { city: 'Kurunegala', postalCode: '60000' },
    { city: 'Kuliyapitiya', postalCode: '60200' },
  ],
};

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  'Sedan',
  'SUV',
  'Hybrid',
  'Van / KDH',
  'Double Cab',
  'Luxury Car',
  'Mini Bus',
];

/**
 * Schema length constants synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const SCHEMA_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 80,
  PHONE_MIN: 9,
  PHONE_MAX: 24,
  DISTRICT_MAX: 40,
  CITY_MIN: 2,
  CITY_MAX: 60,
  POSTAL_PATTERN: /^[0-9]{5}$/,
  BIO_MIN: 5,
  BIO_MAX: 360,
  LOCATION_MIN: 2,
  LOCATION_MAX: 120,
  JOB_DESC_MIN: 4,
  JOB_DESC_MAX: 280,
  NOTE_MAX: 280,
  DOC_IMAGE_MAX: 250000,
  PHOTO_URL_MAX: 2048,
} as const;

export function formatLkr(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-LK')}`;
}

export function formatWorkerRate(amount: number, unit: RateUnit): string {
  return `${formatLkr(amount)} / ${unit}`;
}

export function formatTransmissionLabel(skills: Transmission[]): string {
  if (skills.includes('Auto') && skills.includes('Manual')) return 'Auto & Manual';
  if (skills.includes('Auto')) return 'Auto';
  if (skills.includes('Manual')) return 'Manual';
  return 'Auto';
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('947')) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function validateSriLankaPhone(raw: string): string | null {
  const normalized = normalizePhone(raw);
  if (!normalized) return 'Phone number is required.';
  if (!/^07\d{8}$/.test(normalized)) {
    return 'Enter a valid Sri Lankan mobile number (e.g. 077 123 4567).';
  }
  return null;
}

export function validatePostalCode(raw: string): string | null {
  const clean = raw.trim();
  if (!clean) return 'Postal code is required.';
  if (!SCHEMA_LIMITS.POSTAL_PATTERN.test(clean)) {
    return 'Enter a valid 5-digit Sri Lankan postal code (e.g. 00300).';
  }
  return null;
}

export function formatPhoneDisplay(raw: string): string {
  const normalized = normalizePhone(raw);
  if (normalized.length === 10 && normalized.startsWith('07')) {
    return `${normalized.slice(0, 3)} ${normalized.slice(3, 6)} ${normalized.slice(6)}`;
  }
  return raw.trim();
}

export function buildTelUrl(phone: string): string {
  const normalized = normalizePhone(phone);
  return `tel:${normalized || phone.replace(/\s+/g, '')}`;
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const normalized = normalizePhone(phone);
  const intl = normalized.startsWith('0') ? `94${normalized.slice(1)}` : normalized;
  const base = `https://wa.me/${intl}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function filterVerifiedWorkers(
  workers: WorkerAccount[],
  filters: {
    category: CategoryFilter;
    area: CityAreaFilter;
    availableOnly: boolean;
    searchQuery?: string;
  },
): WorkerAccount[] {
  const areaNeedle = filters.area.toLowerCase();
  const q = (filters.searchQuery || '').trim().toLowerCase();

  return workers
    .filter((w) => {
      if (w.status !== 'approved') return false;
      if (filters.category !== 'all' && w.category !== filters.category) return false;
      if (filters.area !== 'All') {
        const matchesCity = w.city.toLowerCase().includes(areaNeedle);
        const matchesDistrict = w.district.toLowerCase().includes(areaNeedle);
        if (!matchesCity && !matchesDistrict) return false;
      }
      if (filters.availableOnly && !w.isAvailable) return false;
      if (q) {
        const meta = getCategoryMeta(w.category);
        const hay = [
          w.name,
          w.city,
          w.district,
          w.bio,
          meta.label,
          meta.badgeLabel,
          ...w.skills,
          ...w.vehicleTypes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
      return b.rating - a.rating;
    });
}

export function validateServiceRequestInput(input: {
  workerCategory: ServiceCategory;
  date: string;
  time: string;
  locationArea: string;
  jobDescription?: string;
  transmission?: Transmission | '';
}): string | null {
  if (!input.date.trim()) return 'Select a preferred date.';
  if (!input.time.trim()) return 'Select a preferred time.';
  if (input.locationArea.trim().length < SCHEMA_LIMITS.LOCATION_MIN) {
    return input.workerCategory === 'drivers'
      ? 'Enter your pickup area or address.'
      : 'Enter your service location or address.';
  }
  if (input.locationArea.trim().length > SCHEMA_LIMITS.LOCATION_MAX) {
    return `Location must be under ${SCHEMA_LIMITS.LOCATION_MAX} characters.`;
  }
  if (input.workerCategory === 'drivers') {
    if (input.transmission !== 'Auto' && input.transmission !== 'Manual') {
      return 'Select Auto or Manual transmission for your vehicle.';
    }
  } else {
    const desc = (input.jobDescription || '').trim();
    if (desc.length < SCHEMA_LIMITS.JOB_DESC_MIN) {
      return 'Briefly describe the job or issue (e.g. Ceiling fan not working).';
    }
    if (desc.length > SCHEMA_LIMITS.JOB_DESC_MAX) {
      return `Job description must be under ${SCHEMA_LIMITS.JOB_DESC_MAX} characters.`;
    }
  }
  return null;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
