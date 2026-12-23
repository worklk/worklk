import type {
  CategoryFilter,
  DistrictFilter,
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
    label: 'Drivers & Chauffeurs',
    shortLabel: 'Drivers',
    badgeLabel: 'Driver',
    defaultRateUnit: 'day',
    defaultRateLkr: 2800,
    jobPlaceholder: 'Personal driver for your vehicle',
    bioPlaceholder: 'e.g. Experienced driving cars, vans, airport transfers, and outstation trips',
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
    label: 'Carpenters & Woodwork',
    shortLabel: 'Carpenters',
    badgeLabel: 'Carpenter',
    defaultRateUnit: 'day',
    defaultRateLkr: 3500,
    jobPlaceholder: 'e.g. Cupboard hinge repair, pantry door alignment',
    bioPlaceholder: 'e.g. Custom timber doors, pantry cupboards, furniture repairs & polishing',
  },
  {
    id: 'masons_tilers',
    label: 'Masons & Tilers',
    shortLabel: 'Masons & Tilers',
    badgeLabel: 'Mason & Tiler',
    defaultRateUnit: 'day',
    defaultRateLkr: 4000,
    jobPlaceholder: 'e.g. Bathroom floor tiling, boundary wall plastering',
    bioPlaceholder: 'e.g. Floor & wall tiling, brickwork, concrete, waterproofing & renovations',
  },
  {
    id: 'painters',
    label: 'Painters & Waterproofing',
    shortLabel: 'Painters',
    badgeLabel: 'Painter',
    defaultRateUnit: 'day',
    defaultRateLkr: 3500,
    jobPlaceholder: 'e.g. Interior room repainting, exterior damp proofing',
    bioPlaceholder: 'e.g. Interior & exterior house painting, putty work, roof & wall waterproofing',
  },
  {
    id: 'welders_metal',
    label: 'Welders & Metalwork',
    shortLabel: 'Welders',
    badgeLabel: 'Welder',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. Gate hinge welding, window grill fabrication',
    bioPlaceholder: 'e.g. Steel gates, security grills, railings, roof trusses & arc/MIG welding',
  },
  {
    id: 'aluminum_glass',
    label: 'Aluminum & Glass Works',
    shortLabel: 'Aluminum & Glass',
    badgeLabel: 'Aluminum & Glass',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. Sliding window roller fix, pantry glass partition',
    bioPlaceholder: 'e.g. Sliding doors, tempered glass shower cubicles, office aluminum partitions',
  },
  {
    id: 'roofing_ceiling',
    label: 'Roofing & Ceilings',
    shortLabel: 'Roofing',
    badgeLabel: 'Roofing & Ceiling',
    defaultRateUnit: 'day',
    defaultRateLkr: 4000,
    jobPlaceholder: 'e.g. Roof sheet leak repair, gutter cleaning, PVC ceiling',
    bioPlaceholder: 'e.g. Tile & sheet roof repairs, Amano gutters, gypsum & PVC ceiling installation',
  },
  {
    id: 'mechanics_auto',
    label: 'Mechanics & Auto Tech',
    shortLabel: 'Mechanics',
    badgeLabel: 'Auto Mechanic',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. Car battery jump-start, brake pad inspection, OBD scan',
    bioPlaceholder: 'e.g. Mobile vehicle diagnostics, hybrid servicing, suspension & breakdown support',
  },
  {
    id: 'cctv_security',
    label: 'CCTV & Smart Security',
    shortLabel: 'CCTV & Gates',
    badgeLabel: 'CCTV & Security',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. 4-camera CCTV installation, roller gate motor service',
    bioPlaceholder: 'e.g. Hikvision/Dahua CCTV setups, roller gates, video intercoms & alarm systems',
  },
  {
    id: 'solar_power',
    label: 'Solar & Generators',
    shortLabel: 'Solar & Power',
    badgeLabel: 'Solar Technician',
    defaultRateUnit: 'visit',
    defaultRateLkr: 3000,
    jobPlaceholder: 'e.g. Solar panel cleaning, inverter fault check, generator service',
    bioPlaceholder: 'e.g. Rooftop solar maintenance, hybrid inverters, lithium battery & generator servicing',
  },
  {
    id: 'it_computer',
    label: 'IT, Computer & Phone Repair',
    shortLabel: 'IT & Repair',
    badgeLabel: 'IT Technician',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2000,
    jobPlaceholder: 'e.g. Home Wi-Fi router setup, laptop SSD upgrade, printer fix',
    bioPlaceholder: 'e.g. PC & laptop troubleshooting, home mesh Wi-Fi, software setup & phone repairs',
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
    label: 'Gardening & Landscaping',
    shortLabel: 'Gardening',
    badgeLabel: 'Gardening',
    defaultRateUnit: 'day',
    defaultRateLkr: 2500,
    jobPlaceholder: 'e.g. Lawn mowing, hedge trimming, garden cleanup',
    bioPlaceholder: 'e.g. Lawn care, tropical landscaping, tree pruning & pressure washing',
  },
  {
    id: 'pest_control',
    label: 'Pest Control Services',
    shortLabel: 'Pest Control',
    badgeLabel: 'Pest Control',
    defaultRateUnit: 'visit',
    defaultRateLkr: 3500,
    jobPlaceholder: 'e.g. Termite treatment, cockroach & mosquito control',
    bioPlaceholder: 'e.g. Safe indoor termite treatment, rodent control, ant & dengue fogging solutions',
  },
  {
    id: 'movers_delivery',
    label: 'Movers, Transport & Helpers',
    shortLabel: 'Movers',
    badgeLabel: 'Mover & Helper',
    defaultRateUnit: 'day',
    defaultRateLkr: 3500,
    jobPlaceholder: 'e.g. House shifting helpers, furniture loading & delivery',
    bioPlaceholder: 'e.g. Careful home & office shifting, furniture packing, loading & transport helpers',
  },
  {
    id: 'cooks_catering',
    label: 'Cooks & Home Catering',
    shortLabel: 'Cooks & Chefs',
    badgeLabel: 'Cook & Caterer',
    defaultRateUnit: 'day',
    defaultRateLkr: 3000,
    jobPlaceholder: 'e.g. Family lunch preparation, birthday dinner for 25 guests',
    bioPlaceholder: 'e.g. Authentic Sri Lankan rice & curry, short eats, family meal prep & home events',
  },
  {
    id: 'caregivers_nannies',
    label: 'Caregivers & Nannies',
    shortLabel: 'Caregivers',
    badgeLabel: 'Caregiver',
    defaultRateUnit: 'day',
    defaultRateLkr: 3000,
    jobPlaceholder: 'e.g. Daytime elder care companion, weekend babysitting',
    bioPlaceholder: 'e.g. Compassionate elder care, post-surgery home assistance & experienced childcare',
  },
  {
    id: 'tutors_education',
    label: 'Home Tutors & Classes',
    shortLabel: 'Tutors',
    badgeLabel: 'Home Tutor',
    defaultRateUnit: 'hr',
    defaultRateLkr: 1500,
    jobPlaceholder: 'e.g. O/L Mathematics home tutoring, spoken English classes',
    bioPlaceholder: 'e.g. Local & London O/L, A/L Maths, Science, English, ICT & music home tutoring',
  },
  {
    id: 'beauty_grooming',
    label: 'Beauty, Salon & Grooming',
    shortLabel: 'Beauty & Salon',
    badgeLabel: 'Beauty & Salon',
    defaultRateUnit: 'visit',
    defaultRateLkr: 3000,
    jobPlaceholder: 'e.g. Home saree draping, party makeup, men’s grooming haircut',
    bioPlaceholder: 'e.g. Certified beautician for bridal dressing, saree draping, hair styling & home salon',
  },
  {
    id: 'tailors_laundry',
    label: 'Tailors & Alterations',
    shortLabel: 'Tailors',
    badgeLabel: 'Tailor',
    defaultRateUnit: 'visit',
    defaultRateLkr: 1500,
    jobPlaceholder: 'e.g. Saree blouse stitching, curtain hemming, uniform alteration',
    bioPlaceholder: 'e.g. Custom saree jackets, office wear alterations, curtains & cushion stitching',
  },
  {
    id: 'photography_events',
    label: 'Photography & Events',
    shortLabel: 'Photography',
    badgeLabel: 'Photographer',
    defaultRateUnit: 'day',
    defaultRateLkr: 12000,
    jobPlaceholder: 'e.g. Birthday photography, homecoming shoot, small event decor',
    bioPlaceholder: 'e.g. Event photography, portrait shoots, drone coverage & birthday/almsgiving setups',
  },
  {
    id: 'other_technicians',
    label: 'Other Technicians & Handyman',
    shortLabel: 'Handyman',
    badgeLabel: 'Technician',
    defaultRateUnit: 'visit',
    defaultRateLkr: 2000,
    jobPlaceholder: 'e.g. TV wall mounting, curtain rod fitting, general repairs',
    bioPlaceholder: 'e.g. TV wall mounts, locks, furniture assembly, odd jobs & general handyman work',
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

export const VALID_SERVICE_CATEGORY_IDS: ServiceCategory[] = SERVICE_CATEGORIES.map((c) => c.id);

export function getCategoryMeta(category: ServiceCategory): ServiceCategoryMeta {
  return SERVICE_CATEGORY_MAP[category] ?? SERVICE_CATEGORIES[0];
}

export function formatWorkerCategoryBadge(
  worker: Pick<WorkerAccount, 'category' | 'skills'>,
): string {
  const meta = getCategoryMeta(worker.category);
  if (worker.category === 'drivers' && worker.skills.length > 0) {
    return `${meta.badgeLabel} · ${worker.skills.join('/')}`;
  }
  return meta.badgeLabel;
}

export interface SriLankaProvinceGroup {
  province: string;
  districts: SriLankaDistrict[];
}

/** All 25 Districts of Sri Lanka grouped by all 9 Provinces */
export const SRI_LANKA_PROVINCE_GROUPS: SriLankaProvinceGroup[] = [
  { province: 'Western Province', districts: ['Colombo', 'Gampaha', 'Kalutara'] },
  { province: 'Central Province', districts: ['Kandy', 'Matale', 'Nuwara Eliya'] },
  { province: 'Southern Province', districts: ['Galle', 'Matara', 'Hambantota'] },
  { province: 'North Western Province', districts: ['Kurunegala', 'Puttalam'] },
  { province: 'Sabaragamuwa Province', districts: ['Ratnapura', 'Kegalle'] },
  { province: 'Uva Province', districts: ['Badulla', 'Monaragala'] },
  { province: 'North Central Province', districts: ['Anuradhapura', 'Polonnaruwa'] },
  { province: 'Eastern Province', districts: ['Trincomalee', 'Batticaloa', 'Ampara'] },
  {
    province: 'Northern Province',
    districts: ['Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu'],
  },
];

/** Flat ordered list of all 25 Sri Lankan Districts */
export const SRI_LANKA_DISTRICTS: SriLankaDistrict[] = SRI_LANKA_PROVINCE_GROUPS.flatMap(
  (g) => g.districts,
);

/** All 25 districts + 'All' option for directory filters */
export const DISTRICT_FILTERS: DistrictFilter[] = ['All', ...SRI_LANKA_DISTRICTS];

/** Main towns & 5-digit Sri Lanka postal codes for every single one of the 25 districts */
export const DISTRICT_CITY_SUGGESTIONS: Record<
  SriLankaDistrict,
  { city: string; postalCode: string }[]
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
    { city: 'Gampaha', postalCode: '11000' },
    { city: 'Wattala', postalCode: '11300' },
    { city: 'Kadawatha', postalCode: '11850' },
    { city: 'Kelaniya', postalCode: '11600' },
  ],
  Kalutara: [
    { city: 'Panadura', postalCode: '12500' },
    { city: 'Kalutara', postalCode: '12000' },
    { city: 'Horana', postalCode: '12400' },
    { city: 'Beruwala', postalCode: '12070' },
  ],
  Kandy: [
    { city: 'Kandy', postalCode: '20000' },
    { city: 'Peradeniya', postalCode: '20400' },
    { city: 'Katugastota', postalCode: '20800' },
    { city: 'Gampola', postalCode: '20500' },
  ],
  Matale: [
    { city: 'Matale', postalCode: '21000' },
    { city: 'Dambulla', postalCode: '21100' },
    { city: 'Sigiriya', postalCode: '21120' },
  ],
  'Nuwara Eliya': [
    { city: 'Nuwara Eliya', postalCode: '22200' },
    { city: 'Hatton', postalCode: '22000' },
    { city: 'Talawakelle', postalCode: '22100' },
  ],
  Galle: [
    { city: 'Galle', postalCode: '80000' },
    { city: 'Unawatuna', postalCode: '80600' },
    { city: 'Hikkaduwa', postalCode: '80240' },
    { city: 'Ambalangoda', postalCode: '80300' },
  ],
  Matara: [
    { city: 'Matara', postalCode: '81000' },
    { city: 'Weligama', postalCode: '81700' },
    { city: 'Dikwella', postalCode: '81200' },
  ],
  Hambantota: [
    { city: 'Hambantota', postalCode: '82000' },
    { city: 'Tangalle', postalCode: '82200' },
    { city: 'Tissamaharama', postalCode: '82600' },
  ],
  Kurunegala: [
    { city: 'Kurunegala', postalCode: '60000' },
    { city: 'Kuliyapitiya', postalCode: '60200' },
    { city: 'Narammala', postalCode: '60100' },
  ],
  Puttalam: [
    { city: 'Chilaw', postalCode: '61000' },
    { city: 'Puttalam', postalCode: '61300' },
    { city: 'Wennappuwa', postalCode: '61170' },
  ],
  Ratnapura: [
    { city: 'Ratnapura', postalCode: '70000' },
    { city: 'Balangoda', postalCode: '70100' },
    { city: 'Embilipitiya', postalCode: '70200' },
  ],
  Kegalle: [
    { city: 'Kegalle', postalCode: '71000' },
    { city: 'Mawanella', postalCode: '71500' },
    { city: 'Warakapola', postalCode: '71600' },
  ],
  Badulla: [
    { city: 'Badulla', postalCode: '90000' },
    { city: 'Bandarawela', postalCode: '90100' },
    { city: 'Ella', postalCode: '90090' },
  ],
  Monaragala: [
    { city: 'Monaragala', postalCode: '91000' },
    { city: 'Wellawaya', postalCode: '91200' },
    { city: 'Bibile', postalCode: '91500' },
  ],
  Anuradhapura: [
    { city: 'Anuradhapura', postalCode: '50000' },
    { city: 'Kekirawa', postalCode: '50100' },
    { city: 'Medawachchiya', postalCode: '50500' },
  ],
  Polonnaruwa: [
    { city: 'Polonnaruwa', postalCode: '51000' },
    { city: 'Kaduruwela', postalCode: '51000' },
    { city: 'Hingurakgoda', postalCode: '51400' },
  ],
  Trincomalee: [
    { city: 'Trincomalee', postalCode: '31000' },
    { city: 'Kinniya', postalCode: '31100' },
    { city: 'Kantale', postalCode: '31300' },
  ],
  Batticaloa: [
    { city: 'Batticaloa', postalCode: '30000' },
    { city: 'Kattankudy', postalCode: '30100' },
    { city: 'Eravur', postalCode: '30300' },
  ],
  Ampara: [
    { city: 'Ampara', postalCode: '32000' },
    { city: 'Kalmunai', postalCode: '32300' },
    { city: 'Akkaraipattu', postalCode: '32400' },
  ],
  Jaffna: [
    { city: 'Jaffna', postalCode: '40000' },
    { city: 'Chavakachcheri', postalCode: '40500' },
    { city: 'Point Pedro', postalCode: '40600' },
  ],
  Kilinochchi: [
    { city: 'Kilinochchi', postalCode: '44000' },
    { city: 'Paranthan', postalCode: '44006' },
  ],
  Mannar: [
    { city: 'Mannar', postalCode: '41000' },
    { city: 'Talaimannar', postalCode: '41160' },
  ],
  Vavuniya: [
    { city: 'Vavuniya', postalCode: '43000' },
    { city: 'Nedunkeni', postalCode: '43120' },
  ],
  Mullaitivu: [
    { city: 'Mullaitivu', postalCode: '42000' },
    { city: 'Puthukkudiyiruppu', postalCode: '42500' },
  ],
};

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  'Car',
  'Van',
  'Bus',
  'Three-Wheel',
  'Truck',
  'Motorbike',
  'Heavy Vehicle',
];

const LEGACY_VEHICLE_MAP: Record<string, VehicleCategory> = {
  Sedan: 'Car',
  SUV: 'Car',
  Hybrid: 'Car',
  'Luxury Car': 'Car',
  'Van / KDH': 'Van',
  'Double Cab': 'Truck',
  'Mini Bus': 'Bus',
};

const VALID_VEHICLE_SET = new Set<string>(VEHICLE_CATEGORIES);

/** Maps any stored or legacy vehicle names cleanly into the standard vehicle categories */
export function normalizeVehicleCategories(raw: unknown): VehicleCategory[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<VehicleCategory>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    if (VALID_VEHICLE_SET.has(item)) {
      unique.add(item as VehicleCategory);
    } else if (LEGACY_VEHICLE_MAP[item]) {
      unique.add(LEGACY_VEHICLE_MAP[item]);
    }
  }
  return Array.from(unique);
}

/**
 * Schema length constants synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const SCHEMA_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 80,
  PHONE_MIN: 9,
  PHONE_MAX: 24,
  ADDRESS_MIN: 5,
  ADDRESS_MAX: 160,
  DISTRICT_MAX: 40,
  CITY_MIN: 2,
  CITY_MAX: 60,
  POSTAL_PATTERN: /^[0-9]{5}$/,
  WORKER_CODE_PATTERN: /^WLK-[A-Z0-9]{6}$/,
  BIO_MIN: 5,
  BIO_MAX: 360,
  LOCATION_MIN: 2,
  LOCATION_MAX: 160,
  JOB_DESC_MIN: 4,
  JOB_DESC_MAX: 280,
  NOTE_MAX: 280,
  MESSAGE_MIN: 1,
  MESSAGE_MAX: 500,
  DOC_IMAGE_MAX: 250000,
  PHOTO_URL_MAX: 2048,
} as const;

/**
 * Deterministically derives a clean, unique human-readable Worker ID (e.g. WLK-482910)
 * from any Firebase UID so every worker—new or legacy—always has a consistent WorkLK ID.
 */
export function deriveWorkerCode(uid: string): string {
  const clean = uid.trim();
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i += 1) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const numeric = (Math.abs(hash) % 900000) + 100000;
  return `WLK-${numeric}`;
}

export function isValidWorkerCode(code: string): boolean {
  return SCHEMA_LIMITS.WORKER_CODE_PATTERN.test(code.trim());
}

/** Deterministic conversation ID linking one customer and one worker */
export function buildConversationId(customerId: string, workerId: string): string {
  return `${customerId}__${workerId}`;
}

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

export function validateAddress(raw: string): string | null {
  const clean = raw.trim();
  if (!clean) return 'Street / Home address is required.';
  if (clean.length < SCHEMA_LIMITS.ADDRESS_MIN) {
    return 'Enter your full street or home address (at least 5 characters).';
  }
  if (clean.length > SCHEMA_LIMITS.ADDRESS_MAX) {
    return `Address must be under ${SCHEMA_LIMITS.ADDRESS_MAX} characters.`;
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

export function validateMessageText(raw: string): string | null {
  const clean = raw.trim();
  if (clean.length < SCHEMA_LIMITS.MESSAGE_MIN) return 'Type a message first.';
  if (clean.length > SCHEMA_LIMITS.MESSAGE_MAX) {
    return `Message must be under ${SCHEMA_LIMITS.MESSAGE_MAX} characters.`;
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
    district?: DistrictFilter;
    /** @deprecated Backward-compatible alias for district */
    area?: string;
    availableOnly: boolean;
    searchQuery?: string;
  },
): WorkerAccount[] {
  const locationFilter = (filters.district ?? filters.area ?? 'All').toLowerCase();
  const q = (filters.searchQuery || '').trim().toLowerCase();

  return workers
    .filter((w) => {
      if (w.status !== 'approved') return false;
      if (filters.category !== 'all' && w.category !== filters.category) return false;
      if (locationFilter !== 'all') {
        const matchesDistrict = w.district.toLowerCase() === locationFilter;
        const matchesCity = w.city.toLowerCase().includes(locationFilter);
        if (!matchesDistrict && !matchesCity) return false;
      }
      if (filters.availableOnly && !w.isAvailable) return false;
      if (q) {
        const meta = getCategoryMeta(w.category);
        const hay = [
          w.workerCode,
          w.name,
          w.city,
          w.district,
          w.bio,
          meta.label,
          meta.shortLabel,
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

export function formatShortMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString('en-LK', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('en-LK', { month: 'short', day: 'numeric' });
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
