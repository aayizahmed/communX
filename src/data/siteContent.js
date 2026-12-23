/* ==========================================================================
   communX — Official Brand Identity, Content & Media Manifest
   Founding-stage school-connected alumni organisation.
   No invented events, milestones, statistics, programmes, bios, or partners.
   ========================================================================== */

export const BRAND = {
  name: 'communX',
  slogan: 'FOR CHANGE.',
  tagline: 'Connected by community. United by purpose.',
  phaseLabel: 'FOR CHANGE.',
  year: '2026',
  contactEmailPlaceholder: '[EMAIL ADDRESS TO BE PROVIDED]',
  locationPlaceholder: '[SCHOOL / LOCATION TO BE PROVIDED]',
};

/**
 * Navigation links — concise labels mapped to existing sections.
 */
export const NAV_LINKS = [
  { id: 'intro', index: '01', label: 'Introduction', href: '#intro' },
  { id: 'visual', index: '02', label: 'The Beginning', href: '#visual' },
  { id: 'showcase', index: '03', label: 'Looking Ahead', href: '#showcase' },
  { id: 'info', index: '04', label: 'Information', href: '#info' },
];

/**
 * Media Manifest — Reusable slots for every visual frame.
 * To add authentic school photography later: set `src` to a local import or URL.
 * While `src` is null, EditorialMedia renders a Forest Ink / Soft Sage architectural
 * placeholder plate preserving exact ratios, parallax, and clip-path reveal animations.
 */
export const MEDIA_SLOTS = {
  heroMain: {
    id: 'SLOT 01',
    slotLabel: '[TEMPORARY REFERENCE — SCHOOL CORRIDOR]',
    ratio: '16 / 9',
    src: '/images/temporary/school-corridor-hero.jpg',
    alt: 'Sunlit empty school corridor architectural reference photograph',
    objectPosition: '50% 56%',
    variant: 'campus-light',
  },
  storyWide: {
    id: 'SLOT 02',
    slotLabel: '[TEMPORARY REFERENCE — HISTORIC LIBRARY]',
    ratio: '16 / 9',
    src: '/images/temporary/library-longroom.jpg',
    alt: 'Vaulted wooden library interior architectural reference photograph',
    objectPosition: '50% 50%',
    variant: 'hall-columns',
  },
  storySecondary: {
    id: 'SLOT 03',
    slotLabel: '[TEMPORARY REFERENCE — CAMPUS ARCHITECTURE]',
    ratio: '16 / 9',
    src: '/images/temporary/campus-architecture.jpg',
    alt: 'Collegiate brick architecture and trees reference photograph',
    objectPosition: '50% 42%',
    variant: 'campus-steps',
  },
  typeAccent: {
    id: 'SLOT 04',
    slotLabel: '[TEMPORARY REFERENCE — LIBRARY READING HALL]',
    ratio: '4 / 5',
    src: '/images/temporary/library-amphitheatre.jpg',
    alt: 'Curved wooden library reading hall reference photograph',
    objectPosition: '50% 55%',
    variant: 'courtyard-window',
  },
  imageLedPrimary: {
    id: 'SLOT 05',
    slotLabel: '[TEMPORARY REFERENCE — CAMPUS ENTRANCE]',
    ratio: '3 / 4',
    src: '/images/temporary/ivy-campus-entrance.jpg',
    alt: 'Ivy-covered stone academic building entrance reference photograph',
    objectPosition: '50% 62%',
    variant: 'colonnade-arches',
  },
  imageLedSecondary: {
    id: 'SLOT 06',
    slotLabel: '[TEMPORARY REFERENCE — LECTURE SEATING]',
    ratio: '16 / 10',
    src: '/images/temporary/lecture-hall-wood.jpg',
    alt: 'Wooden lecture hall seating geometry reference photograph',
    objectPosition: '50% 50%',
    variant: 'library-light',
  },
  imageLedDetail: {
    id: 'SLOT 07',
    slotLabel: '[TEMPORARY REFERENCE — SUNLIT HALLWAY]',
    ratio: '4 / 5',
    src: '/images/temporary/school-corridor-detail.jpg',
    alt: 'Quiet sunlit institutional corridor reference photograph',
    objectPosition: '50% 52%',
    variant: 'courtyard-window',
  },
  closingAperture: {
    id: 'SLOT 08',
    slotLabel: '[TEMPORARY REFERENCE — AUDITORIUM INTERIOR]',
    ratio: '16 / 9',
    src: '/images/temporary/auditorium-minimal.jpg',
    alt: 'Minimal auditorium wooden seating in deep shadow reference photograph',
    objectPosition: '50% 78%',
    variant: 'sanctuary-arch',
  },
};

export const HERO_CONTENT = {
  eyebrow: 'School-Connected Alumni Organisation',
  topMetaRight: '',
  wordmark: 'communX',
  subtitle: 'Connected by community. United by purpose.',
  scrollLabel: 'Scroll to explore',
};

export const INTRO_CONTENT = {
  indexLabel: '01 / Introduction',
  openingPhrase: 'Same roots. Unwritten chapters.',
  headline: 'Introduction',
  statementLead: 'Different journeys. One shared beginning.',
  supportingCopy:
    'CommunX brings together people connected by a shared educational journey, creating a foundation for connection, collaboration and meaningful opportunities ahead.',
  tagline: 'Connected by community. United by purpose.',
  bodyColumns: [
    {
      label: 'Our Story',
      text: 'One shared educational journey can connect people across different paths in life. CommunX is being established as a space where those connections can grow into meaningful relationships, shared opportunities and collective purpose.',
    },
    {
      label: 'Founding Stage',
      text: 'This is the starting point of an organisation taking shape—establishing a clear identity, gathering thoughtful direction, and building a steady foundation.',
    },
  ],
  metaStrip: [
    { key: 'Organisation', value: 'communX' },
    { key: 'Stage', value: 'Founding Stage' },
    { key: 'Slogan', value: 'FOR CHANGE.' },
  ],
};

export const STORYTELLING_CONTENT = {
  indexLabel: '02 / The Beginning',
  captionLeft: 'A New Chapter Taking Shape',
  captionRight: 'Scroll to unfold',
  frames: [
    {
      tag: 'Chapter 01 / Taking Shape',
      title: 'A shared beginning can become the foundation for something meaningful.',
      note: 'Temporary architectural reference — replaceable with authentic school photography.',
    },
    {
      tag: 'Chapter 02 / Continuity',
      title: 'Rooted in where we started. Open to what can be built together.',
      note: 'Temporary architectural reference — replaceable with authentic campus photography.',
    },
  ],
};

export const TYPOGRAPHY_CONTENT = {
  indexLabel: '03 / Community & Connection',
  bandOne: 'communX',
  bandTwo: 'Shared Identity',
  bandThree: 'Lasting Purpose',
  note: 'Belonging grows from shared memory, steady relationships, and a clear sense of responsibility toward the community still ahead.',
};

export const IMAGE_LED_CONTENT = {
  indexLabel: '04 / Purpose & Vision',
  heading: 'A connection that goes beyond classrooms.',
  body: 'Different experiences, different ambitions and different journeys — connected by a common beginning. CommunX aims to create opportunities for people to reconnect, collaborate and contribute.',
  captions: {
    primary: 'Temporary reference — Stone entrance architecture (school photo pending)',
    secondary: 'Temporary reference — Lecture hall seating (school photo pending)',
    detail: 'Temporary reference — Sunlit corridor detail (school photo pending)',
  },
};

export const SHOWCASE_CONTENT = {
  indexLabel: '05 / Looking Ahead',
  heading: 'Foundations taking shape',
  hint: 'Select or hover a theme to preview its visual slot',
  items: [
    {
      id: 'theme-01',
      num: '01',
      title: 'A Shared Beginning',
      category: 'Identity',
      year: 'Foundation',
      summary:
        'communX is being built from the ground up — grounded in a common school identity rather than an assumed history.',
      media: {
        id: 'SLOT S1',
        slotLabel: '[TEMPORARY REFERENCE — CAMPUS ENTRANCE]',
        ratio: '4 / 5',
        src: '/images/temporary/ivy-campus-entrance.jpg',
        alt: 'Ivy-covered stone academic building entrance reference photograph',
        objectPosition: '50% 62%',
        variant: 'campus-light',
      },
    },
    {
      id: 'theme-02',
      num: '02',
      title: 'Community & Belonging',
      category: 'Connection',
      year: 'Principle',
      summary:
        'At its centre is the value of enduring relationships — honouring shared roots while welcoming genuine connection over time.',
      media: {
        id: 'SLOT S2',
        slotLabel: '[TEMPORARY REFERENCE — LIBRARY READING HALL]',
        ratio: '4 / 5',
        src: '/images/temporary/library-amphitheatre.jpg',
        alt: 'Curved wooden library reading hall reference photograph',
        objectPosition: '50% 55%',
        variant: 'colonnade-arches',
      },
    },
    {
      id: 'theme-03',
      num: '03',
      title: 'Purpose & Responsibility',
      category: 'Aspiration',
      year: 'Direction',
      summary:
        'Guided by trust, integrity, and mutual respect. Confirmed organisational objectives will be published here once finalised.',
      media: {
        id: 'SLOT S3',
        slotLabel: '[TEMPORARY REFERENCE — SUNLIT HALLWAY]',
        ratio: '4 / 5',
        src: '/images/temporary/school-corridor-detail.jpg',
        alt: 'Quiet sunlit institutional corridor reference photograph',
        objectPosition: '50% 52%',
        variant: 'campus-steps',
      },
    },
    {
      id: 'theme-04',
      num: '04',
      title: 'Future Initiatives',
      category: '[Pending Input]',
      year: 'To Be Shared',
      summary:
        '[OBJECTIVES & PLANS PLACEHOLDER] — Proposed activities, programmes, and community pathways will be introduced in a future phase.',
      media: {
        id: 'SLOT S4',
        slotLabel: '[TEMPORARY REFERENCE — LIBRARY STACKS]',
        ratio: '4 / 5',
        src: '/images/temporary/library-bookshelves.jpg',
        alt: 'Wooden library bookshelves reference photograph',
        objectPosition: '50% 45%',
        variant: 'hall-columns',
      },
    },
  ],
};

export const INFO_CONTENT = {
  indexLabel: '06 / Organisational Information',
  heading: 'Where communX stands today',
  lead: 'Only confirmed founding-stage identity details are presented here. Additional institutional information will be added as it is established.',
  rows: [
    {
      code: '01',
      label: 'Organisation Identity',
      value: 'communX — A school-connected alumni organisation currently in its founding stage.',
    },
    {
      code: '02',
      label: 'Core Expression',
      value: 'Connected by community. United by purpose.',
    },
    {
      code: '03',
      label: 'Objectives & Programmes',
      value: '[TO BE PROVIDED] — No programmes, events, or initiatives have been conducted yet.',
    },
    {
      code: '04',
      label: 'School, Governance & Contact',
      value: '[TO BE PROVIDED] — Confirmed details will be placed here once supplied.',
    },
  ],
};

export const CLOSING_CONTENT = {
  indexLabel: '07 / Closing',
  heading: 'The beginning of something meaningful.',
  tagline: 'We are laying the foundation for a connected community built around collaboration, participation and positive change.',
  ctaLabel: 'Contact Details Placeholder',
  backTopLabel: 'Return to Top',
};

export const FOOTER_CONTENT = {
  wordmark: 'communX',
  columns: [
    {
      title: 'Navigation',
      links: NAV_LINKS.map((link) => ({ label: link.label, href: link.href })),
    },
    {
      title: 'Channels',
      links: [
        { label: '[SOCIAL LINK 01 — PENDING]', action: 'contact' },
        { label: '[SOCIAL LINK 02 — PENDING]', action: 'contact' },
      ],
    },
    {
      title: 'Details Pending',
      links: [
        { label: '[EMAIL TO BE PROVIDED]', action: 'contact' },
        { label: '[SCHOOL / LOCATION PENDING]', action: 'contact' },
      ],
    },
  ],
  bottomNote:
    'Connected by community. United by purpose. CommunX is currently in its founding stage.',
};
