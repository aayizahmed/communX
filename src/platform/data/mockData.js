/* ==========================================================================
   communX — Clearly Labelled Fictional Demonstration Data
   NO real members, NO real credentials, NO real financials, NO real events.
   Replace with backend API queries during Phase 3 backend integration.
   ========================================================================== */

export const DEMO_ACCOUNT = {
  email: 'demo@communx.local',
  password: 'communx-demo',
  label: 'Demonstration Member Profile',
};

export const INITIAL_USER_PROFILE = {
  id: 'CX-DEMO-0001',
  fullName: 'Amina Rahman',
  initials: 'AR',
  email: 'demo@communx.local',
  phone: '+00 000 000 0000',
  education: 'Secondary & Higher Secondary — [School Name Placeholder]',
  batchYear: '2019',
  department: 'Communications',
  profession: 'Editorial Designer (Sample)',
  organisation: '[Organisation Placeholder]',
  location: '[City Placeholder]',
  bio: 'This is a fictional demonstration profile used to preview the editable communX member workspace. Changes remain strictly in local browser memory.',
  skills: ['Editorial Design', 'Community Research', 'Writing'],
  avatarPreset: 'forest',
  avatarUrl: null,
  membershipStatus: 'Founding Stage — Sample',
  verificationStatus: 'Pending Backend Verification',
  joinedLabel: 'Demo Session Only',
  volunteerInterest: true,
};

export const AVATAR_PRESETS = [
  { id: 'forest', label: 'Forest Ink', bg: '#192923', fg: '#F6F5F0' },
  { id: 'sage', label: 'Sage Green', bg: '#718B79', fg: '#F6F5F0' },
  { id: 'champagne', label: 'Champagne', bg: '#C2A982', fg: '#192923' },
  { id: 'charcoal', label: 'Charcoal', bg: '#292D2A', fg: '#F6F5F0' },
];

export const SAMPLE_DIRECTORY = [
  {
    id: 'SAMPLE-01',
    fullName: 'Rohan Nair',
    initials: 'RN',
    batchYear: '2017',
    department: 'Archive & Records',
    roleLabel: 'Sample Profile',
    profession: 'Urban Planner (Sample)',
    location: '[City Placeholder]',
    skills: ['Urban Research', 'Documentation'],
    tone: 'forest',
  },
  {
    id: 'SAMPLE-02',
    fullName: 'Maya Thomas',
    initials: 'MT',
    batchYear: '2019',
    department: 'Communications',
    roleLabel: 'Sample Profile',
    profession: 'Independent Writer (Sample)',
    location: '[City Placeholder]',
    skills: ['Editorial', 'Storytelling'],
    tone: 'sage',
  },
  {
    id: 'SAMPLE-03',
    fullName: 'Daniel George',
    initials: 'DG',
    batchYear: '2015',
    department: 'Finance & Records',
    roleLabel: 'Sample Profile',
    profession: 'Financial Analyst (Sample)',
    location: '[City Placeholder]',
    skills: ['Bookkeeping', 'Reporting'],
    tone: 'charcoal',
  },
  {
    id: 'SAMPLE-04',
    fullName: 'Farah Siddiqui',
    initials: 'FS',
    batchYear: '2020',
    department: 'Community & Outreach',
    roleLabel: 'Sample Profile',
    profession: 'Software Developer (Sample)',
    location: '[City Placeholder]',
    skills: ['Frontend', 'Accessibility'],
    tone: 'champagne',
  },
  {
    id: 'SAMPLE-05',
    fullName: 'Karthik Menon',
    initials: 'KM',
    batchYear: '2018',
    department: 'Archive & Records',
    roleLabel: 'Sample Profile',
    profession: 'Architectural Researcher (Sample)',
    location: '[City Placeholder]',
    skills: ['Photography', 'Archival Systems'],
    tone: 'forest',
  },
  {
    id: 'SAMPLE-06',
    fullName: 'Elena Joseph',
    initials: 'EJ',
    batchYear: '2016',
    department: 'Community & Outreach',
    roleLabel: 'Sample Profile',
    profession: 'Educator (Sample)',
    location: '[City Placeholder]',
    skills: ['Curriculum', 'Mentoring'],
    tone: 'sage',
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'n-01',
    type: 'System Demo',
    title: 'Welcome to the communX frontend prototype',
    message:
      'All dashboards, roles, profiles, and sample entries operate strictly in local memory. No backend services are connected yet.',
    time: 'Sample entry',
    read: false,
  },
  {
    id: 'n-02',
    type: 'Profile Preview',
    title: 'Profile editing is available in local mode',
    message:
      'Try updating your name, batch year, bio, or skills inside My Profile to see the Overview and Membership card update live.',
    time: 'Sample entry',
    read: false,
  },
  {
    id: 'n-03',
    type: 'Verification Slot',
    title: 'Verification workflow placeholder',
    message:
      'Real membership verification and email confirmation will be connected during the backend integration phase.',
    time: 'Sample entry',
    read: true,
  },
  {
    id: 'n-04',
    type: 'Updates',
    title: 'Events & projects remain intentionally empty',
    message:
      'Because communX is in its founding stage, no completed events, programmes, or achievements are listed.',
    time: 'Sample entry',
    read: true,
  },
];

export const PLACEHOLDER_DEPARTMENTS = [
  {
    id: 'dept-comm',
    code: 'D.01',
    name: 'Communications',
    status: '[Proposed Slot]',
    description: 'Reserved structure for future identity, editorial updates, and public communication.',
  },
  {
    id: 'dept-community',
    code: 'D.02',
    name: 'Community & Outreach',
    status: '[Proposed Slot]',
    description: 'Reserved structure for future alumni connection and welcoming pathways.',
  },
  {
    id: 'dept-archive',
    code: 'D.03',
    name: 'Archive & Records',
    status: '[Proposed Slot]',
    description: 'Reserved structure for future documentation, membership records, and institutional continuity.',
  },
  {
    id: 'dept-finance',
    code: 'D.04',
    name: 'Finance & Administration',
    status: '[Proposed Slot]',
    description: 'Reserved structure for future governance records and transparent administration.',
  },
];

export const PLACEHOLDER_DOCUMENTS = [
  {
    id: 'doc-01',
    category: 'Governance',
    title: '[Constitution / Charter — Pending]',
    meta: 'Placeholder entry • No file stored',
    status: 'Awaiting upload',
  },
  {
    id: 'doc-02',
    category: 'Membership',
    title: '[Membership Guidelines — Pending]',
    meta: 'Placeholder entry • No file stored',
    status: 'Awaiting upload',
  },
  {
    id: 'doc-03',
    category: 'Identity',
    title: '[Brand & Visual Standards — Pending]',
    meta: 'Placeholder entry • No file stored',
    status: 'Awaiting upload',
  },
  {
    id: 'doc-04',
    category: 'Records',
    title: '[Meeting Minutes Archive — Empty]',
    meta: 'Placeholder entry • No file stored',
    status: 'Not yet created',
  },
];

export const INITIAL_VERIFICATION_QUEUE = [
  {
    id: 'APP-01',
    fullName: 'Rohan Nair (Sample)',
    batchYear: '2017',
    education: '[School Name Placeholder]',
    submitted: 'Sample entry',
    status: 'pending', // 'pending' | 'approved' | 'review'
  },
  {
    id: 'APP-02',
    fullName: 'Maya Thomas (Sample)',
    batchYear: '2019',
    education: '[School Name Placeholder]',
    submitted: 'Sample entry',
    status: 'pending',
  },
  {
    id: 'APP-03',
    fullName: 'Farah Siddiqui (Sample)',
    batchYear: '2020',
    education: '[School Name Placeholder]',
    submitted: 'Sample entry',
    status: 'review',
  },
];

export const INITIAL_ANNOUNCEMENTS = [
  {
    id: 'ann-01',
    title: '[Draft Placeholder] Founding Stage Introduction',
    audience: 'All Demonstration Roles',
    status: 'Local Draft',
    body: 'Sample announcement preview. Real publishing and delivery will be enabled during the backend phase.',
  },
];
