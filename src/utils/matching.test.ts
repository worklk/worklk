import test from 'node:test';
import assert from 'node:assert/strict';
import type { WorkerAccount } from '../types';
import {
  DISTRICT_CITY_SUGGESTIONS,
  SERVICE_CATEGORIES,
  SRI_LANKA_DISTRICTS,
  SRI_LANKA_PROVINCE_GROUPS,
  VEHICLE_CATEGORIES,
  buildConversationId,
  buildWhatsAppUrl,
  deriveWorkerCode,
  filterVerifiedWorkers,
  formatPhoneDisplay,
  formatWorkerCategoryBadge,
  formatWorkerRate,
  isValidWorkerCode,
  normalizeVehicleCategories,
  validateAddress,
  validateMessageText,
  validatePostalCode,
  validateServiceRequestInput,
  validateSriLankaPhone,
} from './matching';
import { SAMPLE_VERIFIED_WORKERS } from './storage';

const testWorkers: WorkerAccount[] = [
  ...SAMPLE_VERIFIED_WORKERS,
  {
    id: 'wrk-pending-mason',
    workerCode: 'WLK-999001',
    name: 'Pending Mason',
    category: 'masons_tilers',
    district: 'Colombo',
    city: 'Colombo 05',
    experienceYears: 5,
    skills: [],
    vehicleTypes: [],
    rateAmount: 3500,
    rateUnit: 'day',
    bio: 'Pending verification',
    languages: ['Sinhala'],
    photoUrl: '',
    status: 'pending',
    isAvailable: true,
    rating: 5.0,
    reviewCount: 0,
    createdAt: '2026-01-04T00:00:00.000Z',
  },
];

test('filterVerifiedWorkers filters by category, district, Worker ID, availability, and excludes pending workers', () => {
  const allApproved = filterVerifiedWorkers(testWorkers, {
    category: 'all',
    district: 'All',
    availableOnly: false,
  });
  assert.equal(allApproved.length, 6);
  assert.ok(allApproved.every((w) => w.status === 'approved'));

  const electricians = filterVerifiedWorkers(testWorkers, {
    category: 'electricians',
    district: 'All',
    availableOnly: false,
  });
  assert.equal(electricians.length, 1);
  assert.equal(electricians[0].id, 'wrk-sample-electrician');

  const gampaha = filterVerifiedWorkers(testWorkers, {
    category: 'all',
    district: 'Gampaha',
    availableOnly: false,
  });
  assert.equal(gampaha.length, 1);
  assert.equal(gampaha[0].id, 'wrk-sample-ac');

  const availableOnly = filterVerifiedWorkers(testWorkers, {
    category: 'all',
    district: 'All',
    availableOnly: true,
  });
  assert.equal(availableOnly.length, 5);
  assert.ok(availableOnly.every((w) => w.isAvailable));

  // Search query matches category and city
  const plumbingSearch = filterVerifiedWorkers(testWorkers, {
    category: 'all',
    district: 'All',
    availableOnly: false,
    searchQuery: 'plumber',
  });
  assert.equal(plumbingSearch.length, 1);
  assert.equal(plumbingSearch[0].category, 'plumbers');

  // Search query matches unique Worker ID (WLK-XXXXXX)
  const workerCodeSearch = filterVerifiedWorkers(testWorkers, {
    category: 'all',
    district: 'All',
    availableOnly: false,
    searchQuery: 'WLK-100102',
  });
  assert.equal(workerCodeSearch.length, 1);
  assert.equal(workerCodeSearch[0].workerCode, 'WLK-100102');
});

test('WorkLK supports all 25 categories, 9 provinces / 25 districts with city suggestions, and badge formatting', () => {
  assert.equal(SERVICE_CATEGORIES.length, 25);
  assert.equal(SRI_LANKA_PROVINCE_GROUPS.length, 9);
  assert.equal(SRI_LANKA_DISTRICTS.length, 25);
  assert.equal(VEHICLE_CATEGORIES.length, 7);
  assert.deepEqual(VEHICLE_CATEGORIES, [
    'Car',
    'Van',
    'Bus',
    'Three-Wheel',
    'Truck',
    'Motorbike',
    'Heavy Vehicle',
  ]);
  assert.deepEqual(
    normalizeVehicleCategories(['Sedan', 'Hybrid', 'Van / KDH', 'Mini Bus', 'Three-Wheel']),
    ['Car', 'Van', 'Bus', 'Three-Wheel'],
  );

  for (const dist of SRI_LANKA_DISTRICTS) {
    assert.ok(
      DISTRICT_CITY_SUGGESTIONS[dist] && DISTRICT_CITY_SUGGESTIONS[dist].length > 0,
      `Missing city suggestions for district ${dist}`,
    );
  }

  assert.equal(validatePostalCode('00300'), null);
  assert.ok(validatePostalCode('123'));

  assert.equal(
    formatWorkerCategoryBadge({ category: 'drivers', skills: ['Auto', 'Manual'] }),
    'Driver · Auto/Manual',
  );
  assert.equal(
    formatWorkerCategoryBadge({ category: 'electricians', skills: [] }),
    'Electrician',
  );
});

test('Worker ID generation, address validation, and direct chat validation work cleanly', () => {
  const codeA = deriveWorkerCode('uid-kasun-123');
  const codeB = deriveWorkerCode('uid-kasun-123');
  const codeC = deriveWorkerCode('uid-dilani-456');

  assert.equal(codeA, codeB);
  assert.notEqual(codeA, codeC);
  assert.ok(isValidWorkerCode(codeA));
  assert.ok(isValidWorkerCode('WLK-100101'));
  assert.equal(isValidWorkerCode('INVALID-123'), false);

  assert.equal(validateAddress('No. 45, Nawala Road, Nugegoda'), null);
  assert.ok(validateAddress(''));
  assert.ok(validateAddress('No 1'));

  assert.equal(validateMessageText('Hi, are you free tomorrow morning?'), null);
  assert.ok(validateMessageText('   '));
  assert.ok(validateMessageText('x'.repeat(501)));

  assert.equal(buildConversationId('cust1', 'wrk2'), 'cust1__wrk2');
});

test('Dynamic service request validation adapts between Driver and Non-Driver categories', () => {
  // Driver requires transmission (Auto or Manual)
  assert.ok(
    validateServiceRequestInput({
      workerCategory: 'drivers',
      date: '2026-06-15',
      time: '09:00',
      locationArea: 'Colombo 03',
      transmission: '',
    }),
  );
  assert.equal(
    validateServiceRequestInput({
      workerCategory: 'drivers',
      date: '2026-06-15',
      time: '09:00',
      locationArea: 'Colombo 03',
      transmission: 'Auto',
    }),
    null,
  );

  // Non-driver requires jobDescription
  assert.ok(
    validateServiceRequestInput({
      workerCategory: 'electricians',
      date: '2026-06-15',
      time: '10:30',
      locationArea: 'Nugegoda',
      jobDescription: '',
    }),
  );
  assert.equal(
    validateServiceRequestInput({
      workerCategory: 'electricians',
      date: '2026-06-15',
      time: '10:30',
      locationArea: 'Nugegoda',
      jobDescription: 'Ceiling fan not working',
    }),
    null,
  );
});

test('Sri Lanka phone formatting, WhatsApp URL, and LKR rate formatting work cleanly', () => {
  assert.equal(validateSriLankaPhone('0771234567'), null);
  assert.equal(validateSriLankaPhone('+94 71 884 2210'), null);
  assert.ok(validateSriLankaPhone('12345'));
  assert.equal(formatPhoneDisplay('0771234567'), '077 123 4567');
  assert.equal(buildWhatsAppUrl('077 123 4567'), 'https://wa.me/94771234567');
  assert.equal(formatWorkerRate(2000, 'visit'), 'Rs. 2,000 / visit');
  assert.equal(formatWorkerRate(2500, 'day'), 'Rs. 2,500 / day');
  assert.equal(formatWorkerRate(650, 'hr'), 'Rs. 650 / hr');
});
