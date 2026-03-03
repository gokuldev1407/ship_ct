export interface BlockField {
  id: string;
  label: string;
  value: string;
  type: 'text' | 'number' | 'date' | 'textarea';
}

export interface Block {
  id: string;
  label: string;
  visible: boolean;
  type: 'default' | 'custom';
  content?: string;
  fields?: BlockField[];
}

export interface Template {
  id: string;
  name: string;
  version: number;
  assignedCustomers: string[];
  blocks: Block[];
  isCustom?: boolean;
  createdAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  country: string;
  email: string;
}

export interface ShipmentItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface DocStatusEntry {
  status: string;
  timestamp: string;
  note?: string;
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
  type: 'text' | 'number' | 'date' | 'textarea';
}

export interface Shipment {
  id: string;
  refNumber: string;
  customerId: string;
  templateId: string;
  templateVersion: number;
  items: ShipmentItem[];
  blNumber: string;
  createdAt: string;
  stages: Record<string, StageStatus>;
  docStatus: string;
  docHistory: DocStatusEntry[];
  documentVersion: number;
  customFields: CustomField[];
}

export interface StageStatus {
  completed: boolean;
  fields: Record<string, boolean>;
}

export const STAGES = [
  'Contract',
  'Documentation',
  'Logistics',
  'Submission',
  'Bank',
  'Closure',
] as const;

export type StageName = (typeof STAGES)[number];

export const STAGE_FIELDS: Record<StageName, string[]> = {
  Contract: ['Contract Signed', 'Terms Agreed', 'PO Received'],
  Documentation: ['Invoice Generated', 'Packing List', 'Certificate of Origin'],
  Logistics: ['Shipping Line Booked', 'Container Loaded', 'BL Number'],
  Submission: ['Documents Submitted', 'Bank Notified'],
  Bank: ['LC Received', 'Discrepancies Resolved'],
  Closure: ['Payment Received', 'File Archived'],
};

export const DOC_STATUSES = [
  'Draft',
  'Submitted',
  'Query',
  'Corrected',
  'Resubmitted',
  'Approved',
] as const;

export const initialCustomers: Customer[] = [
  { id: 'cust-1', name: 'Starlight Trading Co.', country: 'UAE', email: 'ops@starlighttrading.ae' },
  { id: 'cust-2', name: 'Pacific Rim Imports', country: 'Japan', email: 'procurement@pacificrim.jp' },
  { id: 'cust-3', name: 'EuroConnect GmbH', country: 'Germany', email: 'logistics@euroconnect.de' },
];

export const initialTemplates: Template[] = [
  {
    id: 'tmpl-1',
    name: 'Standard Export Invoice',
    version: 1,
    assignedCustomers: ['cust-1', 'cust-2'],
    blocks: [
      { id: 'header', label: 'Header', visible: true, type: 'default' },
      { id: 'buyer', label: 'Buyer Info', visible: true, type: 'default' },
      { id: 'items', label: 'Item Table', visible: true, type: 'default' },
      { id: 'bank', label: 'Bank Details', visible: true, type: 'default' },
      { id: 'declaration', label: 'Declaration', visible: true, type: 'default' },
    ],
  },
  {
    id: 'tmpl-2',
    name: 'Pro-Forma Invoice',
    version: 1,
    assignedCustomers: ['cust-3'],
    blocks: [
      { id: 'header', label: 'Header', visible: true, type: 'default' },
      { id: 'buyer', label: 'Buyer Info', visible: true, type: 'default' },
      { id: 'items', label: 'Item Table', visible: true, type: 'default' },
      { id: 'bank', label: 'Bank Details', visible: true, type: 'default' },
      { id: 'declaration', label: 'Declaration', visible: false, type: 'default' },
    ],
  },
];

function createStageDefaults(): Record<string, StageStatus> {
  const stages: Record<string, StageStatus> = {};
  STAGES.forEach((s) => {
    const fields: Record<string, boolean> = {};
    STAGE_FIELDS[s].forEach((f) => (fields[f] = false));
    stages[s] = { completed: false, fields };
  });
  return stages;
}

export const initialShipments: Shipment[] = [
  {
    id: 'shp-1',
    refNumber: 'SHP-2026-001',
    customerId: 'cust-1',
    templateId: 'tmpl-1',
    templateVersion: 1,
    items: [
      { id: 'item-1', description: 'Industrial Bearings', quantity: 500, unitPrice: 12.5, total: 6250 },
      { id: 'item-2', description: 'Seal Kits', quantity: 200, unitPrice: 8.75, total: 1750 },
    ],
    blNumber: '',
    createdAt: '2026-02-28T10:00:00Z',
    stages: {
      ...createStageDefaults(),
      Contract: { completed: true, fields: { 'Contract Signed': true, 'Terms Agreed': true, 'PO Received': true } },
    },
    docStatus: 'Draft',
    docHistory: [{ status: 'Draft', timestamp: '2026-02-28T10:00:00Z', note: 'Invoice auto-generated' }],
    documentVersion: 1,
    customFields: [],
  },
  {
    id: 'shp-2',
    refNumber: 'SHP-2026-002',
    customerId: 'cust-2',
    templateId: 'tmpl-1',
    templateVersion: 1,
    items: [
      { id: 'item-1', description: 'Precision Gears', quantity: 300, unitPrice: 22.0, total: 6600 },
    ],
    blNumber: 'BL-90234',
    createdAt: '2026-03-01T08:30:00Z',
    stages: {
      ...createStageDefaults(),
      Contract: { completed: true, fields: { 'Contract Signed': true, 'Terms Agreed': true, 'PO Received': true } },
      Documentation: { completed: true, fields: { 'Invoice Generated': true, 'Packing List': true, 'Certificate of Origin': true } },
      Logistics: { completed: true, fields: { 'Shipping Line Booked': true, 'Container Loaded': true, 'BL Number': true } },
    },
    docStatus: 'Submitted',
    docHistory: [
      { status: 'Draft', timestamp: '2026-03-01T08:30:00Z' },
      { status: 'Submitted', timestamp: '2026-03-01T14:00:00Z' },
    ],
    documentVersion: 2,
    customFields: [],
  },
  {
    id: 'shp-3',
    refNumber: 'SHP-2026-003',
    customerId: 'cust-3',
    templateId: 'tmpl-2',
    templateVersion: 1,
    items: [
      { id: 'item-1', description: 'Hydraulic Pumps', quantity: 50, unitPrice: 185.0, total: 9250 },
      { id: 'item-2', description: 'Control Valves', quantity: 120, unitPrice: 45.0, total: 5400 },
      { id: 'item-3', description: 'Pressure Gauges', quantity: 80, unitPrice: 18.5, total: 1480 },
    ],
    blNumber: '',
    createdAt: '2026-03-02T09:15:00Z',
    stages: createStageDefaults(),
    docStatus: 'Draft',
    docHistory: [{ status: 'Draft', timestamp: '2026-03-02T09:15:00Z', note: 'Invoice auto-generated' }],
    documentVersion: 1,
    customFields: [],
  },
];
