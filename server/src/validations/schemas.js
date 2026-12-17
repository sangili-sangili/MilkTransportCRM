const PHONE_RE = /^[0-9]{10}$/;
const STAFF_NAME_RE = /^[a-zA-Z\s.]{2,120}$/;
const ORG_NAME_RE = /^[a-zA-Z0-9\s.&,-]{2,150}$/;
const AADHAAR_RE = /^[0-9]{12}$/;
const BANK_ACC_RE = /^[0-9]{6,20}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const bankFields = {
  accountNumber: {
    type: 'string',
    label: 'Bank Account Number',
    minLength: 6,
    maxLength: 20,
    pattern: BANK_ACC_RE,
    patternMessage: 'Bank Account Number must contain 6–20 digits only',
  },
  bankName: {
    type: 'string',
    label: 'Bank Name',
    minLength: 2,
    maxLength: 100,
    pattern: ORG_NAME_RE,
    patternMessage: 'Bank Name contains invalid characters',
  },
  ifscCode: {
    type: 'string',
    label: 'IFSC Code',
    minLength: 11,
    maxLength: 11,
    pattern: IFSC_RE,
    patternMessage: 'IFSC Code must be 11 characters (e.g. HDFC0001245)',
  },
  upiId: { type: 'string', label: 'UPI ID', minLength: 3, maxLength: 100 },
};

const loginSchema = {
  email: { type: 'string', label: 'Email / Login ID', minLength: 3, maxLength: 150 },
  identifier: { type: 'string', label: 'Login ID', minLength: 3, maxLength: 150 },
  password: { type: 'string', label: 'Password', required: true, minLength: 4, maxLength: 100 },
};

const refreshSchema = {
  refreshToken: { type: 'string', label: 'Refresh Token', required: true, minLength: 10, maxLength: 1000 },
};

const staffSchema = {
  name: {
    type: 'string',
    label: 'Staff Name',
    required: true,
    minLength: 2,
    maxLength: 120,
    pattern: STAFF_NAME_RE,
    patternMessage: 'Full Name can only contain letters, spaces, and dots',
  },
  email: { type: 'email', label: 'Work Email', maxLength: 150 },
  phone: {
    type: 'string',
    label: 'Phone Number',
    required: true,
    minLength: 10,
    maxLength: 10,
    pattern: PHONE_RE,
    patternMessage: 'Phone Number must be exactly 10 digits (numbers only)',
  },
  role: { type: 'string', label: 'Role', enum: ['ADMIN', 'SUB_ADMIN', 'STAFF'] },
  baseSalary: { type: 'number', label: 'Base Salary', min: 0, max: 10000000 },
  joinedDate: { type: 'date', label: 'Joined Date' },
  routes: {
    type: 'array',
    label: 'Assigned Routes',
    maxItems: 25,
    itemRule: { type: 'string', label: 'Route', minLength: 2, maxLength: 120 },
  },
  kyc: {
    type: 'object',
    label: 'KYC Details',
    fields: {
      aadhaarNumber: {
        type: 'string',
        label: 'Aadhaar Number',
        minLength: 12,
        maxLength: 12,
        pattern: AADHAAR_RE,
        patternMessage: 'Aadhaar Number must be exactly 12 digits',
      },
      panNumber: {
        type: 'string',
        label: 'PAN Number',
        minLength: 10,
        maxLength: 10,
        pattern: PAN_RE,
        patternMessage: 'PAN must match format ABCDE1234F',
      },
      drivingLicense: { type: 'string', label: 'Driving License', maxLength: 50 },
      emergencyContact: { type: 'string', label: 'Emergency Contact', maxLength: 120 },
      address: { type: 'string', label: 'Address', maxLength: 500 },
    },
  },
  bank: { type: 'object', label: 'Bank Details', fields: bankFields },
};

const clientSchema = {
  name: {
    type: 'string',
    label: 'Farm / Client Name',
    required: true,
    minLength: 2,
    maxLength: 120,
    pattern: ORG_NAME_RE,
    patternMessage: 'Farm / Client Name contains disallowed symbols',
  },
  phone: {
    type: 'string',
    label: 'Phone Number',
    required: true,
    minLength: 10,
    maxLength: 10,
    pattern: PHONE_RE,
    patternMessage: 'Phone Number must be exactly 10 digits (numbers only)',
  },
  village: { type: 'string', label: 'Village', minLength: 2, maxLength: 120 },
  cowsCount: { type: 'integer', label: 'Cows Count', min: 0, max: 10000 },
  avgDailyLiters: { type: 'number', label: 'Average Daily Liters', min: 0, max: 100000 },
  ratePerLiter: { type: 'number', label: 'Rate Per Liter', min: 1, max: 500 },
  cycle: { type: 'string', label: 'Settlement Cycle', enum: ['15_DAY', '30_DAY'] },
  kyc: {
    type: 'object',
    label: 'KYC Details',
    fields: {
      aadhaarNumber: {
        type: 'string',
        label: 'Aadhaar Number',
        minLength: 12,
        maxLength: 12,
        pattern: AADHAAR_RE,
        patternMessage: 'Aadhaar Number must be exactly 12 digits',
      },
      address: { type: 'string', label: 'Address', maxLength: 500 },
    },
  },
  bank: { type: 'object', label: 'Bank Details', fields: bankFields },
};

const customerSchema = {
  name: {
    type: 'string',
    label: 'Buyer / Factory Name',
    required: true,
    minLength: 2,
    maxLength: 150,
    pattern: ORG_NAME_RE,
    patternMessage: 'Buyer Name contains disallowed symbols',
  },
  type: { type: 'string', label: 'Channel Type', enum: ['Factory', 'Retail Customer'] },
  isMainFactory: { type: 'boolean', label: 'Main Factory' },
  phone: {
    type: 'string',
    label: 'Phone Number',
    required: true,
    minLength: 10,
    maxLength: 10,
    pattern: PHONE_RE,
    patternMessage: 'Phone Number must be exactly 10 digits (numbers only)',
  },
  dailyCommitmentL: { type: 'number', label: 'Daily Commitment (L)', min: 0, max: 500000 },
  factoryRatePerLiter: { type: 'number', label: 'Factory Rate/L', min: 1, max: 500 },
  creditLimit: { type: 'number', label: 'Credit Limit', min: 0, max: 100000000 },
  gstNumber: {
    type: 'string',
    label: 'GST Number',
    minLength: 15,
    maxLength: 15,
    pattern: GST_RE,
    patternMessage: 'GST Number must be a valid 15-character GSTIN',
  },
  address: { type: 'string', label: 'Address', maxLength: 500 },
  bank: { type: 'object', label: 'Bank Details', fields: bankFields },
};

const customerPaymentSchema = {
  amount: { type: 'number', label: 'Payment Amount', required: true, min: 1, max: 100000000 },
  paymentMode: { type: 'string', label: 'Payment Mode', enum: ['Hand Cash', 'Bank / UPI'] },
  referenceNo: { type: 'string', label: 'Reference / UTR', maxLength: 80 },
  notes: { type: 'string', label: 'Notes', maxLength: 500 },
};

const procurementSchema = {
  date: { type: 'date', label: 'Date' },
  morningLiters: { type: 'number', label: 'Morning Liters', min: 0, max: 100000 },
  eveningLiters: { type: 'number', label: 'Evening Liters', min: 0, max: 100000 },
  ratePerLiter: { type: 'number', label: 'Rate Per Liter', min: 1, max: 500 },
};

const salesSchema = {
  date: { type: 'date', label: 'Sale Date' },
  dispatchedLiters: { type: 'number', label: 'Dispatched Liters', required: true, min: 0.1, max: 500000 },
  acceptedLiters: { type: 'number', label: 'Accepted Liters', min: 0, max: 500000 },
  ratePerLiter: { type: 'number', label: 'Rate Per Liter', min: 1, max: 500 },
};

const enquiryCreateSchema = {
  category: {
    type: 'string',
    label: 'Category',
    required: true,
    enum: ['Cow Food', 'Advance', 'Loan', 'COW_FOOD', 'ADVANCE', 'LOAN'],
  },
  itemDetail: { type: 'string', label: 'Item / Loan Purpose', required: true, minLength: 2, maxLength: 500 },
  amount: { type: 'number', label: 'Amount', required: true, min: 1, max: 50000000 },
  packetCount: { type: 'integer', label: 'Packet Count', min: 1, max: 10000 },
  deductionPlan: { type: 'string', label: 'Deduction Plan', maxLength: 150 },
  notes: { type: 'string', label: 'Notes', maxLength: 500 },
};

const enquiryDecideSchema = {
  status: {
    type: 'string',
    label: 'Decision Status',
    required: true,
    enum: ['Approved', 'Rejected', 'Under Review', 'APPROVED', 'REJECTED', 'UNDER_REVIEW'],
  },
  remarks: { type: 'string', label: 'Remarks', maxLength: 500 },
};

const settlementPaySchema = {
  utrNumber: { type: 'string', label: 'UTR / Reference Number', minLength: 3, maxLength: 80 },
  feedDeduction: { type: 'number', label: 'Feed Deduction', min: 0, max: 10000000 },
  loanDeduction: { type: 'number', label: 'Loan Deduction', min: 0, max: 10000000 },
  advanceDeduction: { type: 'number', label: 'Advance Deduction', min: 0, max: 10000000 },
  settledPendingIds: { type: 'array', label: 'Pending Cycles', maxItems: 50 },
};

const ledgerEntrySchema = {
  date: { type: 'date', label: 'Transaction Date' },
  account: { type: 'string', label: 'Account Name', minLength: 2, maxLength: 100 },
  paymentMode: { type: 'string', label: 'Payment Mode', enum: ['Hand Cash', 'Bank / UPI', 'Adjustment'] },
  category: { type: 'string', label: 'Category', required: true, minLength: 2, maxLength: 80 },
  description: { type: 'string', label: 'Description', required: true, minLength: 2, maxLength: 500 },
  type: { type: 'string', label: 'Type', required: true, enum: ['CREDIT', 'DEBIT'] },
  amount: { type: 'number', label: 'Amount', required: true, min: 1, max: 100000000 },
};

const cowFoodPurchaseSchema = {
  dealerName: { type: 'string', label: 'Dealer Store', required: true, minLength: 2, maxLength: 150 },
  feedName: { type: 'string', label: 'Cow Food Item', required: true, minLength: 2, maxLength: 150 },
  packetCount: { type: 'integer', label: 'Packet Count', required: true, min: 1, max: 10000 },
  unitPrice: { type: 'number', label: 'Rate Per Packet', min: 1, max: 100000 },
  cycleDeductionAmount: { type: 'number', label: 'Cycle Deduction', min: 0, max: 10000000 },
  paymentMode: { type: 'string', label: 'Payment Mode', enum: ['Cycle Deduction', 'Hand Cash', 'Bank / UPI'] },
};

const payrollPaySchema = {
  paymentMode: { type: 'string', label: 'Payment Mode', enum: ['Hand Cash', 'Bank / UPI'] },
  loanDeduction: { type: 'number', label: 'Loan Deduction', min: 0, max: 10000000 },
  advanceDeduction: { type: 'number', label: 'Advance Deduction', min: 0, max: 10000000 },
};

const deductionUpdateSchema = {
  cycleDeductionAmount: { type: 'number', label: 'Cycle Deduction Amount', required: true, min: 0, max: 10000000 },
};

const recoverySchema = {
  amount: { type: 'number', label: 'Recovery Amount', required: true, min: 1, max: 100000000 },
  paymentMode: { type: 'string', label: 'Payment Mode', enum: ['Hand Cash', 'Bank / UPI'] },
};

const routeSchema = {
  name: { type: 'string', label: 'Route Name', required: true, minLength: 2, maxLength: 120 },
  code: { type: 'string', label: 'Route Code', minLength: 2, maxLength: 40 },
  vehicleNo: { type: 'string', label: 'Vehicle Number', maxLength: 50 },
  isActive: { type: 'boolean', label: 'Active Status' },
};

const settingsUpdateSchema = {
  cycleRules: {
    type: 'object',
    label: 'Cycle Rules',
    fields: {
      companyName: { type: 'string', label: 'Company Name', minLength: 2, maxLength: 150 },
      companyAddress: { type: 'string', label: 'Company Address', maxLength: 500 },
      companyLogo: {
        type: 'string',
        label: 'Company Logo',
        maxLength: 1500000,
        pattern: /^(data:image\/(png|jpeg|jpg|webp|svg\+xml|gif);base64,|https?:\/\/)/i,
        patternMessage: 'Company Logo must be a valid image Data URL or http(s) URL',
      },
      companyPhone: { type: 'string', label: 'Company Phone', maxLength: 30 },
      companyEmail: { type: 'email', label: 'Company Email', maxLength: 150 },
      smtpHost: { type: 'string', label: 'SMTP Host', maxLength: 150 },
      smtpPort: { type: 'integer', label: 'SMTP Port', min: 1, max: 65535 },
      smtpUser: { type: 'string', label: 'SMTP User', maxLength: 150 },
      smtpPass: { type: 'string', label: 'SMTP Password', maxLength: 255 },
      smtpFromEmail: { type: 'email', label: 'Sender From Email', maxLength: 150 },
      clientInhouseRatePerLiter: { type: 'number', label: 'Client Milk Rate/L', min: 1, max: 500 },
      retailInhouseRatePerLiter: { type: 'number', label: 'Retail Milk Rate/L', min: 1, max: 500 },
      maxAdvancePercentOfCycleMilk: { type: 'number', label: 'Max Advance %', min: 0, max: 100 },
      shrinkageAlertThresholdPercent: { type: 'number', label: 'Shrinkage Threshold %', min: 0, max: 100 },
    },
  },
};

module.exports = {
  loginSchema,
  refreshSchema,
  staffSchema,
  clientSchema,
  customerSchema,
  customerPaymentSchema,
  procurementSchema,
  salesSchema,
  enquiryCreateSchema,
  enquiryDecideSchema,
  settlementPaySchema,
  ledgerEntrySchema,
  cowFoodPurchaseSchema,
  payrollPaySchema,
  deductionUpdateSchema,
  recoverySchema,
  routeSchema,
  settingsUpdateSchema,
};
