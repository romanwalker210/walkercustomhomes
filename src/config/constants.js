// User Accounts
export const ADMIN_ACCOUNTS = [
  {
    email: 'kcwalkercustomhomes@gmail.com',
    password: 'WalkerKC2',
    role: 'admin',
    name: 'Admin',
    displayName: 'Walker Custom Homes Admin',
  },
];

export const PM_ACCOUNTS = [
  { email: 'tylerwalkercustomhomes@gmail.com', password: 'Lockler#1', role: 'pm', name: 'Tyler Walker' },
  { email: 'petewalkercustomhomes@gmail.com', password: 'Pines#2', role: 'pm', name: 'Pete Walker' },
  { email: 'austinwalkercustomhomes@gmail.com', password: 'Ewy#3', role: 'pm', name: 'Austin Walker' },
  { email: 'lukewalkercustomhomes@gmail.com', password: 'Meeks#4', role: 'pm', name: 'Luke Walker' },
  { email: 'donniewalkercustomhomes@gmail.com', password: 'Edwards#5', role: 'pm', name: 'Donnie Walker' },
];

// The 21 standard checklist items in order
export const CHECKLIST_ITEMS = [
  'Permits Obtained',
  'Site Excavation & Basement Dig',
  'Foundation Completed',
  'Framing Completed',
  'Window Installation',
  'Siding Installation',
  'Roofing Completed',
  'HVAC Rough-In',
  'Plumbing Rough-In',
  'Electrical Rough-In',
  'Insulation Installed',
  'Drywall Hung & Finished',
  'Cabinet Installation',
  'Interior Trim & Millwork',
  'Paint Completed',
  'Tile Installation',
  'Hardwood Flooring',
  'Carpet Installation',
  'Hardware & Fixtures',
  'Exterior Finishes Completed',
  'Interior Finishes Completed',
];

export const TOTAL_CHECKLIST_ITEMS = CHECKLIST_ITEMS.length; // 21

// Change Order Status Options
export const CO_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

// Payment Status Options
export const PAYMENT_STATUS = {
  NOT_YET_PAID: 'Not Yet Paid',
  PAID: 'Paid',
};

// Airtable Table Names
export const TABLES = {
  LEADS: 'Leads',
  CHANGE_ORDERS: 'Change Orders',
  CHECKLIST: 'Checklist',
  PROJECTS: 'Projects',
};

// Color maps
export const STATUS_COLORS = {
  Pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
  Approved: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
  Rejected: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' },
  'Not Yet Paid': { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' },
  Paid: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
};

export const ROLE_LABELS = {
  admin: 'Administrator',
  pm: 'Project Manager',
  client: 'Client',
};
