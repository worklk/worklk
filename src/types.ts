export type AccountRole = 'customer' | 'worker' | 'admin';

export type ServiceCategory =
  | 'drivers'
  | 'electricians'
  | 'plumbers'
  | 'ac_appliance'
  | 'carpenters_masons'
  | 'home_cleaning'
  | 'gardening_outdoor'
  | 'other_technicians';

export type CategoryFilter = 'all' | ServiceCategory;

export type SriLankaDistrict =
  | 'Colombo'
  | 'Gampaha'
  | 'Kalutara'
  | 'Kandy'
  | 'Matale'
  | 'Nuwara Eliya'
  | 'Galle'
  | 'Matara'
  | 'Hambantota'
  | 'Jaffna'
  | 'Kilinochchi'
  | 'Mannar'
  | 'Vavuniya'
  | 'Mullaitivu'
  | 'Batticaloa'
  | 'Ampara'
  | 'Trincomalee'
  | 'Kurunegala'
  | 'Puttalam'
  | 'Anuradhapura'
  | 'Polonnaruwa'
  | 'Badulla'
  | 'Monaragala'
  | 'Ratnapura'
  | 'Kegalle';

export type CityAreaFilter =
  | 'All'
  | 'Colombo'
  | 'Nugegoda'
  | 'Dehiwala'
  | 'Kandy'
  | 'Galle'
  | 'Negombo';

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
  district: SriLankaDistrict;
  city: string;
  postalCode: string;
  createdAt: string;
}

export interface WorkerAccount {
  id: string;
  email?: string;
  name: string;
  phone?: string;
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
