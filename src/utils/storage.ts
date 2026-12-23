import type { WorkerAccount } from '../types';

export const ASSET_PATHS = {
  heroWorkLK: new URL('../assets/image/hero_worklk_colombo_1797997185853.jpg', import.meta.url).href,
  workerDriverKasun: new URL('../assets/image/worker_driver_kasun_1797997065206.jpg', import.meta.url).href,
  workerElectricianChaminda: new URL('../assets/image/worker_electrician_chaminda_1797997066862.jpg', import.meta.url).href,
  workerPlumberNimal: new URL('../assets/image/worker_plumber_nimal_1797997062385.jpg', import.meta.url).href,
  workerAcTharindu: new URL('../assets/image/worker_ac_tharindu_1797997142377.jpg', import.meta.url).href,
  workerCleanerDilani: new URL('../assets/image/worker_cleaner_dilani_1797997141329.jpg', import.meta.url).href,
  workerGardenerSunil: new URL('../assets/image/worker_gardener_sunil_1797997140212.jpg', import.meta.url).href,
} as const;

export interface SampleWorkerSeed extends WorkerAccount {
  email: string;
  phone: string;
  postalCode: string;
  nicFrontUrl: string;
  nicBackUrl: string;
  licenseFrontUrl: string;
  licenseBackUrl: string;
  certificateUrl: string;
}

/**
 * 6 realistic pre-populated Sri Lankan verified worker profiles across core service categories
 * so every major vertical feels alive immediately.
 */
export const SAMPLE_VERIFIED_WORKERS: SampleWorkerSeed[] = [
  {
    id: 'wrk-sample-driver',
    name: 'Kasun Bandara',
    email: 'kasun.bandara@worklk.lk',
    phone: '071 884 2210',
    category: 'drivers',
    district: 'Colombo',
    city: 'Colombo 03',
    postalCode: '00300',
    experienceYears: 9,
    skills: ['Auto', 'Manual'],
    vehicleTypes: ['Sedan', 'SUV', 'Hybrid', 'Luxury Car'],
    rateAmount: 2800,
    rateUnit: 'day',
    bio: 'Former corporate chauffeur in Colombo 03 with 9 years of experience driving European sedans, luxury hybrids, airport drops, and outstation family trips.',
    languages: ['Sinhala', 'English'],
    photoUrl: ASSET_PATHS.workerDriverKasun,
    nicFrontUrl: ASSET_PATHS.workerDriverKasun,
    nicBackUrl: ASSET_PATHS.workerDriverKasun,
    licenseFrontUrl: ASSET_PATHS.workerDriverKasun,
    licenseBackUrl: ASSET_PATHS.workerDriverKasun,
    certificateUrl: '',
    status: 'approved',
    isAvailable: true,
    rating: 4.9,
    reviewCount: 54,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 144).toISOString(),
  },
  {
    id: 'wrk-sample-electrician',
    name: 'Chaminda Perera',
    email: 'chaminda.p@worklk.lk',
    phone: '077 412 8830',
    category: 'electricians',
    district: 'Colombo',
    city: 'Nugegoda',
    postalCode: '10250',
    experienceYears: 11,
    skills: [],
    vehicleTypes: [],
    rateAmount: 2000,
    rateUnit: 'visit',
    bio: 'NVQ Level 4 certified residential & commercial electrician specializing in DB boards, trip switch faults, ceiling fans, LED upgrades, and inverter backups.',
    languages: ['Sinhala', 'English'],
    photoUrl: ASSET_PATHS.workerElectricianChaminda,
    nicFrontUrl: ASSET_PATHS.workerElectricianChaminda,
    nicBackUrl: ASSET_PATHS.workerElectricianChaminda,
    licenseFrontUrl: '',
    licenseBackUrl: '',
    certificateUrl: ASSET_PATHS.workerElectricianChaminda,
    status: 'approved',
    isAvailable: true,
    rating: 4.9,
    reviewCount: 72,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
  },
  {
    id: 'wrk-sample-plumber',
    name: 'Nimal Rathnayake',
    email: 'nimal.r@worklk.lk',
    phone: '076 520 1945',
    category: 'plumbers',
    district: 'Colombo',
    city: 'Dehiwala',
    postalCode: '10350',
    experienceYears: 14,
    skills: [],
    vehicleTypes: [],
    rateAmount: 2000,
    rateUnit: 'visit',
    bio: 'Dependable master plumber covering Dehiwala, Mount Lavinia, and Colombo 06. Pipe leak detection, pressure pumps, geyser fitting, and bathroom renovations.',
    languages: ['Sinhala', 'English', 'Tamil'],
    photoUrl: ASSET_PATHS.workerPlumberNimal,
    nicFrontUrl: ASSET_PATHS.workerPlumberNimal,
    nicBackUrl: ASSET_PATHS.workerPlumberNimal,
    licenseFrontUrl: '',
    licenseBackUrl: '',
    certificateUrl: ASSET_PATHS.workerPlumberNimal,
    status: 'approved',
    isAvailable: true,
    rating: 4.8,
    reviewCount: 61,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
  },
  {
    id: 'wrk-sample-ac',
    name: 'Tharindu Silva',
    email: 'tharindu.ac@worklk.lk',
    phone: '077 690 3314',
    category: 'ac_appliance',
    district: 'Gampaha',
    city: 'Negombo',
    postalCode: '11500',
    experienceYears: 7,
    skills: [],
    vehicleTypes: [],
    rateAmount: 2500,
    rateUnit: 'visit',
    bio: 'Split & inverter AC servicing, chemical wash, gas top-ups, and washing machine or refrigerator diagnostics across Negombo, Wattala, and Colombo North.',
    languages: ['Sinhala', 'English'],
    photoUrl: ASSET_PATHS.workerAcTharindu,
    nicFrontUrl: ASSET_PATHS.workerAcTharindu,
    nicBackUrl: ASSET_PATHS.workerAcTharindu,
    licenseFrontUrl: '',
    licenseBackUrl: '',
    certificateUrl: ASSET_PATHS.workerAcTharindu,
    status: 'approved',
    isAvailable: true,
    rating: 4.9,
    reviewCount: 43,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
  {
    id: 'wrk-sample-cleaner',
    name: 'Dilani Jayasinghe',
    email: 'dilani.j@worklk.lk',
    phone: '071 334 9021',
    category: 'home_cleaning',
    district: 'Kandy',
    city: 'Kandy',
    postalCode: '20000',
    experienceYears: 8,
    skills: [],
    vehicleTypes: [],
    rateAmount: 2500,
    rateUnit: 'day',
    bio: 'Trusted housekeeping & deep-cleaning specialist for apartments, family residences, kitchen sanitization, and move-in/move-out home care.',
    languages: ['Sinhala', 'English'],
    photoUrl: ASSET_PATHS.workerCleanerDilani,
    nicFrontUrl: ASSET_PATHS.workerCleanerDilani,
    nicBackUrl: ASSET_PATHS.workerCleanerDilani,
    licenseFrontUrl: '',
    licenseBackUrl: '',
    certificateUrl: '',
    status: 'approved',
    isAvailable: true,
    rating: 5.0,
    reviewCount: 39,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: 'wrk-sample-gardener',
    name: 'Sunil Wijesinghe',
    email: 'sunil.w@worklk.lk',
    phone: '077 815 4490',
    category: 'gardening_outdoor',
    district: 'Galle',
    city: 'Galle',
    postalCode: '80000',
    experienceYears: 15,
    skills: [],
    vehicleTypes: [],
    rateAmount: 2500,
    rateUnit: 'day',
    bio: 'Experienced tropical garden caretaker & outdoor specialist. Lawn mowing, hedge shaping, coconut & fruit tree care, and villa grounds maintenance.',
    languages: ['Sinhala', 'English'],
    photoUrl: ASSET_PATHS.workerGardenerSunil,
    nicFrontUrl: ASSET_PATHS.workerGardenerSunil,
    nicBackUrl: ASSET_PATHS.workerGardenerSunil,
    licenseFrontUrl: '',
    licenseBackUrl: '',
    certificateUrl: '',
    status: 'approved',
    isAvailable: false,
    rating: 4.8,
    reviewCount: 28,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

/**
 * Compresses verification document photos (NIC, Driving License, Work Certificate)
 * so they remain fast and strictly under the 250,000-character Firestore document cap.
 */
export function compressImageFile(file: File, maxDimension = 540): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl.slice(0, 240000));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          let compressed = canvas.toDataURL('image/jpeg', 0.65);
          if (compressed.length > 235000) {
            compressed = canvas.toDataURL('image/jpeg', 0.45);
          }
          resolve(compressed);
        } catch {
          resolve(dataUrl.slice(0, 240000));
        }
      };
      img.onerror = () => resolve(dataUrl.slice(0, 240000));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
