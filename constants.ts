// Lab Chemical Ledger
export const EXPIRY_WARNING_DAYS = 90; // Warn if a chemical expires within 90 days
export const LEDGER_PASSWORD = "QC_Delete_123"; // Simple password for delete confirmations

// Stability Suite
export const DEFAULT_TEST_PROFILES = {
  "Tablet/Capsule": [
    { name: 'Description', subTests: [{ name: 'Appearance', limits: 'As per spec', result: '' }] },
    { name: 'Identification', subTests: [{ name: 'By HPLC/UV', limits: 'As per spec', result: '' }] },
    { name: 'Assay', subTests: [{ name: '(%)', limits: '95.0 - 105.0', result: '' }] },
    { name: 'Dissolution', subTests: [{ name: '(% in 45 min)', limits: 'NLT 75%', result: '' }] },
  ],
  "Liquid/Syrup": [
    { name: 'Description', subTests: [{ name: 'Appearance', limits: 'As per spec', result: '' }] },
    { name: 'Identification', subTests: [{ name: 'By HPLC/UV', limits: 'As per spec', result: '' }] },
    { name: 'Assay', subTests: [{ name: '(%)', limits: '95.0 - 105.0', result: '' }] },
    { name: 'pH', subTests: [{ name: 'Value', limits: '4.0 - 6.0', result: '' }] },
  ],
  "API/Raw Material": [
    { name: 'Description', subTests: [{ name: 'Appearance', limits: 'As per spec', result: '' }] },
    { name: 'Identification', subTests: [{ name: 'By HPLC/UV/IR', limits: 'As per spec', result: '' }] },
    { name: 'Assay', subTests: [{ name: '(%)', limits: '99.0 - 101.0', result: '' }] },
    { name: 'Loss on Drying', subTests: [{ name: '(%)', limits: 'NMT 0.5%', result: '' }] },
  ],
};

export const MASTER_SCHEDULE_INTERVALS = ['1M', '2M', '3M', '6M', '9M', '12M', '18M', '24M', '36M'];
export const HISTORY_INTERVALS = ['0M', '1M', '2M', '3M', '6M', '9M', '12M', '18M', '24M', '36M'];

// Label Generator
export const DEFAULT_RAW_MATERIAL_SOP = {
  released: 'QC/SOP/RM/001',
  rejected: 'QC/SOP/RM/002',
  sampled: 'QC/SOP/RM/003',
};

export const DEFAULT_PACKING_MATERIAL_SOP = {
  released: 'QC/SOP/PM/001',
  rejected: 'QC/SOP/PM/002',
};

export const DEFAULT_FINISHED_PRODUCT_SOP = {
  released: 'QC/SOP/FP/001',
  rejected: 'QC/SOP/FP/002',
};