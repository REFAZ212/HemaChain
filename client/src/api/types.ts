export type Role =
  | 'ADMIN'
  | 'STOCK_OFFICER'
  | 'HOSPITAL_STAFF'
  | 'DONOR_OFFICER'
  | 'LAB_OFFICER';

export type FeatureId =
  | 'donorManagement'
  | 'labTesting'
  | 'fractionation'
  | 'temperatureMonitoring'
  | 'excursionAlert'
  | 'delivery'
  | 'expiryAlert'
  | 'csvExport';

export type ComponentType = 'PRBC' | 'TC' | 'FFP';
export type AllocationStrategy = 'MANUAL' | 'FEFO';
export type FacilityType = 'UTD' | 'BDRS';

export interface ProductFeatures {
  componentTypes: ComponentType[];
  allocation: AllocationStrategy;
  donorManagement: boolean;
  labTesting: boolean;
  fractionation: boolean;
  temperatureMonitoring: boolean;
  excursionAlert: boolean;
  delivery: boolean;
  expiryAlert: boolean;
  csvExport: boolean;
}

export interface ProductRules {
  expiryWarningDays: number;
  minDonationIntervalDays: number;
}

export interface RuntimeConfig {
  product: string;
  facilityType: FacilityType;
  features: ProductFeatures;
  rules: ProductRules;
  allowedRoles: Role[];
}

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  roles: Role[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

export interface UsersPageResult {
  data: PublicUser[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateUserPayload {
  email: string;
  name: string;
  password: string;
  roles: Role[];
  isActive?: boolean;
}

export interface UpdateUserPayload {
  name?: string;
  roles?: Role[];
  isActive?: boolean;
}

export type ComponentStatus =
  | 'AVAILABLE'
  | 'QUARANTINED'
  | 'ALLOCATED'
  | 'DISTRIBUTED'
  | 'EXPIRED'
  | 'DISCARDED';
export type BloodGroup = 'A' | 'B' | 'AB' | 'O';
export type Rhesus = 'POSITIVE' | 'NEGATIVE';
export type Urgency = 'ROUTINE' | 'URGENT' | 'EMERGENCY';
export type RequestStatus = 'NEW' | 'PARTIALLY_FULFILLED' | 'FULFILLED' | 'CANCELLED';
export type DiscardReason = 'EXPIRED' | 'DAMAGED' | 'EXCURSION' | 'OTHER';

export interface ComponentStatusLog {
  id: number;
  componentId: number;
  status: ComponentStatus;
  reason: string | null;
  changedById: number | null;
  changedAt: string;
  changedBy?: { id: number; name: string; email: string } | null;
}

export interface BloodComponentRecord {
  id: number;
  code: string;
  type: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  volume: number;
  productionDate: string;
  expiresAt: string;
  source: string;
  status: ComponentStatus;
  bagId?: number | null;
  equipmentId?: number | null;
  requestLineId?: number | null;
  discardedAt?: string | null;
  discardReason?: string | null;
  createdAt: string;
  updatedAt: string;
  statusLogs?: ComponentStatusLog[];
}

export interface ComponentListResult {
  data: BloodComponentRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateComponentPayload {
  code?: string;
  type: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  volume: number;
  productionDate: string;
  expiresAt: string;
  source: string;
}

export interface Hospital {
  id: number;
  name: string;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
}

export interface RequestLineRecord {
  id: number;
  requestId: number;
  componentType: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  quantity: number;
  fulfilledQuantity: number;
  components?: Array<{
    id: number;
    code: string;
    status: ComponentStatus;
    expiresAt: string;
  }>;
}

export interface BloodRequestRecord {
  id: number;
  code: string;
  hospitalId: number;
  hospital: { id: number; name: string; code?: string | null };
  requestedById: number;
  requestedBy: { id: number; name: string; email: string };
  status: RequestStatus;
  urgency: Urgency;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  lines: RequestLineRecord[];
}

export interface RequestListResult {
  data: BloodRequestRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateRequestPayload {
  hospitalId: number;
  urgency: Urgency;
  note?: string;
  lines: Array<{
    componentType: ComponentType;
    bloodGroup: BloodGroup;
    rhesus: Rhesus;
    quantity: number;
  }>;
}

export interface CreateHospitalPayload {
  name: string;
  code?: string;
  address?: string;
  phone?: string;
}

export interface StockReportRow {
  componentType: ComponentType;
  bloodGroup: BloodGroup;
  status: ComponentStatus;
  count: number;
  totalVolume: number;
}

export interface StockReportResult {
  data: StockReportRow[];
  generatedAt: string;
}

export interface EquipmentComponentSummary {
  id: number;
  code: string;
  type: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  volume: number;
  expiresAt: string;
  status: ComponentStatus;
}

export interface TemperatureReading {
  id: number;
  equipmentId: number;
  temperature: number;
  recordedAt: string;
  isExcursion: boolean;
  note: string | null;
  recordedById: number | null;
  createdAt: string;
}

export interface EquipmentRecord {
  id: number;
  code: string;
  name: string;
  type: string | null;
  minTemperature: number;
  maxTemperature: number;
  location: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  temperatureLogs?: TemperatureReading[];
  components?: EquipmentComponentSummary[];
}

export interface ComponentTemperatureRange {
  componentType: ComponentType;
  min: number;
  max: number;
}

export interface EquipmentListResult {
  data: EquipmentRecord[];
  componentRanges?: ComponentTemperatureRange[];
}

export interface CreateEquipmentPayload {
  code: string;
  name: string;
  type?: string;
  minTemperature: number;
  maxTemperature: number;
  location: string;
}

export interface UpdateEquipmentPayload {
  name?: string;
  type?: string | null;
  minTemperature?: number;
  maxTemperature?: number;
  location?: string;
  isActive?: boolean;
}

export interface TemperatureLogRecord extends TemperatureReading {
  recordedBy?: { id: number; name: string; email: string } | null;
}

export interface TemperatureLogListResult {
  data: TemperatureLogRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateTemperatureLogPayload {
  temperature: number;
  recordedAt?: string;
  note?: string;
}

export interface ExcursionRecord extends TemperatureLogRecord {
  equipment: EquipmentRecord & { components: EquipmentComponentSummary[] };
}

export interface ExpiringComponentRecord extends BloodComponentRecord {
  effectiveStatus: ComponentStatus;
  daysUntilExpiry: number;
}

export interface ExpiringComponentsResult {
  data: ExpiringComponentRecord[];
  warningDays: number;
  generatedAt: string;
}

export type ShipmentStatus = 'PREPARING' | 'IN_TRANSIT' | 'RECEIVED' | 'CANCELLED';

export interface ShipmentComponentSummary {
  id: number;
  code: string;
  type: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  volume: number;
  status: ComponentStatus;
  expiresAt: string;
}

export interface ShipmentItemRecord {
  id: number;
  shipmentId: number;
  componentId: number;
  component: ShipmentComponentSummary;
}

export interface ShipmentRecord {
  id: number;
  code: string;
  hospitalId: number;
  hospital: { id: number; name: string; code?: string | null };
  requestId: number | null;
  request?: { id: number; code: string; status: RequestStatus; hospitalId: number } | null;
  coolBoxId: number | null;
  coolBox: {
    id: number;
    code: string;
    name: string;
    location: string;
    minTemperature: number;
    maxTemperature: number;
  } | null;
  status: ShipmentStatus;
  departedAt: string | null;
  arrivedAt: string | null;
  departureTemp: number | null;
  arrivalTemp: number | null;
  createdById: number | null;
  createdBy?: { id: number; name: string; email: string } | null;
  receivedById: number | null;
  receivedBy?: { id: number; name: string; email: string } | null;
  receivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: ShipmentItemRecord[];
}

export interface ShipmentListResult {
  data: ShipmentRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateShipmentPayload {
  hospitalId: number;
  coolBoxId: number;
  requestId?: number;
  componentIds: number[];
  departedAt: string;
  departureTemp: number;
}

export interface ReceiveShipmentPayload {
  arrivalTemp: number;
  receivedAt?: string;
}

export type BagEligibility = 'PENDING' | 'ELIGIBLE' | 'NOT_ELIGIBLE';

export interface DonorSummary {
  id: number;
  code: string;
  fullName: string;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
}

export interface WholeBloodBagSummary {
  id: number;
  code: string;
  volume: number;
  collectedAt: string;
  eligibility: BagEligibility;
  expiresAt?: string | null;
  donationEvent?: {
    id: number;
    eventDate: string;
    donor: DonorSummary;
  };
  labTests?: LabTestRecord[];
  components?: BloodComponentRecord[];
  _count?: { labTests: number; components: number };
}

export interface DonationSummary {
  id: number;
  eventDate: string;
  isAccepted: boolean;
  volume: number;
  wholeBloodBag: WholeBloodBagSummary | null;
}

export interface DonorRecord {
  id: number;
  code: string;
  fullName: string;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  phone: string | null;
  dateOfBirth: string | null;
  address: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  donations?: DonationSummary[];
  _count?: { donations: number };
}

export interface DonorListResult {
  data: DonorRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateDonorPayload {
  code?: string;
  fullName: string;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
}

export interface UpdateDonorPayload {
  code?: string;
  fullName?: string;
  bloodGroup?: BloodGroup;
  rhesus?: Rhesus;
  phone?: string | null;
  dateOfBirth?: string | null;
  address?: string | null;
  isActive?: boolean;
}

export interface DonationRecord {
  id: number;
  donorId: number;
  eventDate: string;
  hemoglobin: number;
  systolic: number | null;
  diastolic: number | null;
  volume: number;
  isAccepted: boolean;
  rejectionNote: string | null;
  recordedById: number | null;
  createdAt: string;
  donor?: DonorSummary;
  recordedBy?: { id: number; name: string; email: string } | null;
  wholeBloodBag?: WholeBloodBagSummary | null;
}

export interface DonationListResult {
  data: DonationRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateDonationPayload {
  donorId: number;
  eventDate?: string;
  hemoglobin: number;
  systolic?: number;
  diastolic?: number;
  volume: number;
}

export interface LabTestRecord {
  id: number;
  bagId: number;
  testName: string;
  result: string;
  confirmedBloodGroup: BloodGroup | null;
  confirmedRhesus: Rhesus | null;
  testedAt: string;
  testedById: number | null;
  note: string | null;
  createdAt: string;
  testedBy?: { id: number; name: string; email: string } | null;
}

export interface WholeBloodBagRecord extends WholeBloodBagSummary {
  donationEventId: number;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  createdAt: string;
  updatedAt: string;
}

export interface BagListResult {
  data: WholeBloodBagRecord[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateLabTestPayload {
  testName: string;
  result: string;
  confirmedBloodGroup?: BloodGroup;
  confirmedRhesus?: Rhesus;
  testedAt?: string;
  note?: string;
}

export interface FractionateBagPayload {
  productionDate?: string;
  volumes?: Partial<Record<ComponentType, number>>;
}

export interface FractionateBagResult {
  bag: WholeBloodBagRecord;
  components: BloodComponentRecord[];
}
