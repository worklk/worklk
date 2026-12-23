export type AccountRole = 'customer' | 'worker' | 'admin';

export type ServiceCategory =
  | 'drivers'
  | 'electricians'
  | 'plumbers'
  | 'ac_appliance'
  | 'carpenters_masons'
  | 'masons_tilers'
  | 'painters'
  | 'welders_metal'
  | 'aluminum_glass'
  | 'roofing_ceiling'
  | 'mechanics_auto'
  | 'cctv_security'
  | 'solar_power'
  | 'it_computer'
  | 'home_cleaning'
  | 'gardening_outdoor'
  | 'pest_control'
  | 'movers_delivery'
  | 'cooks_catering'
  | 'caregivers_nannies'
  | 'tutors_education'
  | 'beauty_grooming'
  | 'tailors_laundry'
  | 'photography_events'
  | 'other_technicians';

export type CategoryFilter = 'all' | ServiceCategory;

export type SriLankaDistrict =
  | 'Ampara'
  | 'Anuradhapura'
  | 'Badulla'
  | 'Batticaloa'
  | 'Colombo'
  | 'Galle'
  | 'Gampaha'
  | 'Hambantota'
  | 'Jaffna'
  | 'Kalutara'
  | 'Kandy'
  | 'Kegalle'
  | 'Kilinochchi'
  | 'Kurunegala'
  | 'Mannar'
  | 'Matale'
  | 'Matara'
  | 'Monaragala'
  | 'Mullaitivu'
  | 'Nuwara Eliya'
  | 'Polonnaruwa'
  | 'Puttalam'
  | 'Ratnapura'
  | 'Trincomalee'
  | 'Vavuniya';

export type DistrictFilter = 'All' | SriLankaDistrict;

/** @deprecated Alias kept for backward compatibility */
export type CityAreaFilter = DistrictFilter;

export type VehicleCategory =
  | 'Sedan'
  | 'SUV'
  | 'Hybrid'
  | 'Van / KDH'
  | 'Double Cab'
  | 'Luxury Car'
  | 'Mini Bus';

export type Transmission = 'Auto' | 'Manual';

export type RateUnit = 'visit' | 'day' | 'hr';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export type RequestStatus = 'pending' | 'accepted' | 'declined';

export interface GoogleIdentity {
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
}

export interface CustomerAccount {
  id: string;
  email: string;
  name: string;
  phone: string;
  photoUrl: string;
  address: string;
  district: SriLankaDistrict;
  city: string;
  postalCode: string;
  createdAt: string;
}

export interface WorkerAccount {
  id: string;
  /** Unique public human-readable Worker ID (e.g. WLK-100101) */
  workerCode: string;
  email?: string;
  name: string;
  phone?: string;
  /** Private residential street address (readable only by Worker or Admin) */
  address?: string;
  category: ServiceCategory;
  district: SriLankaDistrict;
  city: string;
  postalCode?: string;
  experienceYears: number;
  /** Applicable when category === 'drivers' */
  skills: Transmission[];
  /** Applicable when category === 'drivers' */
  vehicleTypes: VehicleCategory[];
  rateAmount: number;
  rateUnit: RateUnit;
  bio: string;
  languages: string[];
  photoUrl: string;
  /** Private verification docs (readable only by Worker or Admin) */
  nicFrontUrl?: string;
  nicBackUrl?: string;
  licenseFrontUrl?: string;
  licenseBackUrl?: string;
  certificateUrl?: string;
  status: VerificationStatus;
  isAvailable: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export interface ServiceRequest {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  workerId: string;
  workerCode: string;
  workerName: string;
  workerCategory: ServiceCategory;
  workerPhotoUrl: string;
  workerCity: string;
  workerPhone: string;
  date: string;
  time: string;
  locationArea: string;
  /** Populated when hiring a Driver */
  transmission?: Transmission | '';
  /** Populated when hiring a non-driver Worker */
  jobDescription?: string;
  note: string;
  status: RequestStatus;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  customerId: string;
  customerName: string;
  customerPhotoUrl: string;
  workerId: string;
  workerCode: string;
  workerName: string;
  workerCategory: ServiceCategory;
  workerPhotoUrl: string;
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageAt: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderRole: 'customer' | 'worker';
  senderName: string;
  text: string;
  createdAt: string;
}
