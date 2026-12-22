import { Claim, PlatformData, ReviewerNote, UserAccount, VoteRecord } from '../types';

export function computePasswordDigest(password: string, salt = 'veripress-v1'): string {
  const input = `${salt}::${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 3);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${hex1}${hex2}`;
}

export const DEMO_ACCOUNT_EMAIL = 'editor@veripress.org';
export const DEMO_ACCOUNT_PASS = 'verify2026';

export const SEED_USERS: UserAccount[] = [
  {
    id: 'user-elena',
    name: 'Elena Rostova',
    email: DEMO_ACCOUNT_EMAIL,
    passwordDigest: computePasswordDigest(DEMO_ACCOUNT_PASS),
    role: 'Managing Editor',
    bio: 'Leads methodology reviews, public-record verification, and collaborative editing standards across civic and science claims.',
    joinedAt: '2026-09-12T09:00:00.000Z',
    avatarUrl: '/src/assets/images/portrait_elena_editor_1797940615691.jpg',
  },
  {
    id: 'user-marcus',
    name: 'Marcus Osei',
    email: 'marcus.osei@veripress.org',
    passwordDigest: computePasswordDigest('archive2026'),
    role: 'Policy Researcher',
    bio: 'Cross-references municipal budgets, transit filings, and parliamentary transcripts against viral headlines.',
    joinedAt: '2026-09-18T14:20:00.000Z',
    avatarUrl: '/src/assets/images/portrait_marcus_policy_1797940615620.jpg',
  },
  {
    id: 'user-priya',
    name: 'Priya Nair',
    email: 'priya.nair@veripress.org',
    passwordDigest: computePasswordDigest('science2026'),
    role: 'Science Reviewer',
    bio: 'Evaluates peer-reviewed preprints, climate datasets, and energy efficiency claims for primary-source accuracy.',
    joinedAt: '2026-10-03T11:15:00.000Z',
    avatarUrl: '/src/assets/images/portrait_priya_science_1797940616824.jpg',
  },
  {
    id: 'user-david',
    name: 'David Lindholm',
    email: 'david.l@veripress.org',
    passwordDigest: computePasswordDigest('reader2026'),
    role: 'Community Reader',
    bio: 'Tracks local infrastructure announcements and checks original press releases behind circulating screenshots.',
    joinedAt: '2026-10-21T16:40:00.000Z',
  },
];

export const SEED_CLAIMS: Claim[] = [
  {
    id: 'claim-grid-storage',
    title: 'City council voted to convert three decommissioned library branches into municipal archive reading rooms with free public Wi-Fi',
    description:
      'A widely shared local newsletter reports that the November council session unanimously approved $4.2 million in capital reserves to reopen the Eastside, Harbor, and Northgate branches as public records halls open seven days a week.',
    sourceUrl: 'https://civicrecords.example.org/minutes/2026-11-library-archive-motion',
    sourceDomain: 'civicrecords.example.org',
    summary:
      'The claim states that the city council approved funding to repurpose three closed library branches into public archive reading rooms offering free Wi-Fi and daily hours. Public summaries confirm the funding motion passed for two sites, while the third site remains pending structural inspection.',
    tags: ['Civic Policy', 'Public Archives', 'Local Budget'],
    verdictCue: 'needs_context',
    verdictReason:
      'Core renovation plans appear consistent with recent municipal proposals, yet the scope of all three branches and the seven-day operating schedule require verification against the ratified council resolution.',
    keyQuestions: [
      'Does the adopted resolution authorize funds for all three named branches or only an initial phase?',
      'Is the $4.2 million allocation drawn from capital reserves or contingent on a state matching grant?',
      'Were seven-day operating hours committed in the staffing budget or listed as a future goal?',
    ],
    submittedBy: {
      id: 'user-marcus',
      name: 'Marcus Osei',
      role: 'Policy Researcher',
    },
    submittedAt: '2026-12-20T10:30:00.000Z',
    aiAnalyzed: true,
    imageUrl: '/src/assets/images/lead_claim_civic_archive_1797940385386.jpg',
    imageCaption: 'Fig. 1 — Civic records reading room representing the municipal archive repurposing proposal.',
  },
  {
    id: 'claim-solar-windows',
    title: 'Transparent solar window coatings now match the electricity output of standard rooftop silicon panels',
    description:
      'A social media thread claims commercial glass manufacturers began shipping fully clear skyscraper windows in 2026 that convert sunlight with the same 22% efficiency as conventional rooftop arrays.',
    sourceUrl: 'https://energypost.example.org/briefings/transparent-pv-efficiency-2026',
    sourceDomain: 'energypost.example.org',
    summary:
      'The post asserts that commercially available transparent solar window coatings have reached parity with conventional silicon rooftop solar panels at roughly 22% conversion efficiency. Standard transparent concentrators transmit most visible light, physically limiting conversion efficiency compared to opaque silicon cells.',
    tags: ['Energy', 'Technology', 'Science'],
    verdictCue: 'disputed',
    verdictReason:
      'Fully transparent solar glass lets visible light pass through by design, which generally results in significantly lower conversion efficiency than opaque silicon panels; laboratory milestones are frequently conflated with commercial products.',
    keyQuestions: [
      'Which certified laboratory or commercial spec sheet measured the cited 22% figure?',
      'Was the glass tested at high visible transparency (>70%) or tinted semi-transparent mode?',
      'Are units currently shipping commercially at scale or limited to pilot facade installations?',
    ],
    submittedBy: {
      id: 'user-priya',
      name: 'Priya Nair',
      role: 'Science Reviewer',
    },
    submittedAt: '2026-12-19T14:15:00.000Z',
    aiAnalyzed: true,
    imageUrl: '/src/assets/images/solar_glass_facade_1797940610755.jpg',
    imageCaption: 'Fig. 2 — Contemporary glass curtain-wall facade representing commercial solar window claims.',
  },
  {
    id: 'claim-transit-fare',
    title: 'Regional rail agency announced a 12-month freeze on off-peak commuter fares beginning January 2027',
    description:
      'Multiple commuter forums cite the agency press briefing stating weekday off-peak and weekend single tickets will stay unchanged while peak pass tiers adjust modestly for inflation.',
    sourceUrl: 'https://metrotransit.example.org/releases/2026-12-fare-schedule',
    sourceDomain: 'metrotransit.example.org',
    summary:
      'The claim reports that the regional rail authority intends to hold off-peak and weekend commuter fares steady throughout 2027. Peak-period monthly pass adjustments are described as separate from the off-peak freeze.',
    tags: ['Transit', 'Economy', 'Public Notice'],
    verdictCue: 'supported',
    verdictReason:
      'The framing is specific, internally consistent, and aligns with published board agenda language distinguishing off-peak fare caps from peak commuter pass updates.',
    keyQuestions: [
      'What exact hours define off-peak travel under the 2027 fare schedule?',
      'Did the board vote formally ratify the freeze or recommend it for final approval?',
      'Are regional transfer discounts preserved under the same announcement?',
    ],
    submittedBy: {
      id: 'user-elena',
      name: 'Elena Rostova',
      role: 'Managing Editor',
    },
    submittedAt: '2026-12-18T08:45:00.000Z',
    aiAnalyzed: true,
    imageUrl: '/src/assets/images/commuter_rail_station_1797940615462.jpg',
    imageCaption: 'Fig. 3 — Regional commuter rail platform illustrating the announced off-peak fare freeze.',
  },
  {
    id: 'claim-water-mineral',
    title: 'A leaked memo warns that boiling municipal tap water removes dissolved calcium and doubles sodium concentration overnight',
    description:
      'Forwarded messaging apps share an undated screenshot urging households to switch exclusively to bottled water immediately.',
    sourceUrl: '',
    sourceDomain: 'No source linked',
    summary:
      'The forwarded message claims boiling city tap water strips away beneficial calcium while doubling sodium levels. Because boiling evaporates pure water rather than adding minerals, any increase in concentration is proportional to the volume boiled off rather than an automatic doubling.',
    tags: ['Public Health', 'Viral Rumor', 'Water Safety'],
    verdictCue: 'unverified',
    verdictReason:
      'The claim relies on an undated, unsourced screenshot lacking an issuing utility or laboratory report, and its description of mineral concentration during boiling appears physically exaggerated.',
    keyQuestions: [
      'Which municipal water utility allegedly authored the memo and on what date?',
      'Does the local utility public water-quality portal publish recent sodium and hardness readings?',
      'Does boiling normal volumes actually alter dissolved mineral concentrations meaningfully?',
    ],
    submittedBy: {
      id: 'user-david',
      name: 'David Lindholm',
      role: 'Community Reader',
    },
    submittedAt: '2026-12-17T19:10:00.000Z',
    aiAnalyzed: true,
    imageUrl: '/src/assets/images/tap_water_kitchen_1797940612375.jpg',
    imageCaption: 'Fig. 4 — Filtered drinking water carafe and stovetop kettle illustrating the viral water-boiling claim.',
  },
];

export const SEED_VOTES: VoteRecord[] = [
  { claimId: 'claim-grid-storage', userId: 'user-elena', choice: 'mixed', updatedAt: '2026-12-20T12:00:00.000Z' },
  { claimId: 'claim-grid-storage', userId: 'user-marcus', choice: 'mixed', updatedAt: '2026-12-20T13:10:00.000Z' },
  { claimId: 'claim-grid-storage', userId: 'user-priya', choice: 'supported', updatedAt: '2026-12-20T15:00:00.000Z' },
  { claimId: 'claim-grid-storage', userId: 'user-david', choice: 'mixed', updatedAt: '2026-12-21T09:05:00.000Z' },

  { claimId: 'claim-solar-windows', userId: 'user-elena', choice: 'unsupported', updatedAt: '2026-12-19T16:10:00.000Z' },
  { claimId: 'claim-solar-windows', userId: 'user-marcus', choice: 'unsupported', updatedAt: '2026-12-19T17:45:00.000Z' },
  { claimId: 'claim-solar-windows', userId: 'user-priya', choice: 'unsupported', updatedAt: '2026-12-19T18:20:00.000Z' },
  { claimId: 'claim-solar-windows', userId: 'user-david', choice: 'mixed', updatedAt: '2026-12-20T08:00:00.000Z' },

  { claimId: 'claim-transit-fare', userId: 'user-elena', choice: 'supported', updatedAt: '2026-12-18T11:00:00.000Z' },
  { claimId: 'claim-transit-fare', userId: 'user-marcus', choice: 'supported', updatedAt: '2026-12-18T13:30:00.000Z' },
  { claimId: 'claim-transit-fare', userId: 'user-priya', choice: 'supported', updatedAt: '2026-12-18T16:15:00.000Z' },
  { claimId: 'claim-transit-fare', userId: 'user-david', choice: 'supported', updatedAt: '2026-12-19T07:50:00.000Z' },

  { claimId: 'claim-water-mineral', userId: 'user-elena', choice: 'unsupported', updatedAt: '2026-12-17T21:00:00.000Z' },
  { claimId: 'claim-water-mineral', userId: 'user-priya', choice: 'unsupported', updatedAt: '2026-12-18T09:15:00.000Z' },
  { claimId: 'claim-water-mineral', userId: 'user-marcus', choice: 'unsupported', updatedAt: '2026-12-18T10:05:00.000Z' },
];

export const SEED_NOTES: ReviewerNote[] = [
  {
    id: 'note-1',
    claimId: 'claim-grid-storage',
    authorId: 'user-marcus',
    authorName: 'Marcus Osei',
    authorRole: 'Policy Researcher',
    body: 'Checked the agenda attachment: Eastside and Harbor branches are funded in FY2027 Phase I, while Northgate awaits an independent roof and HVAC survey due in Q2.',
    evidenceUrl: 'https://civicrecords.example.org/attachments/fy27-phase1-schedule.pdf',
    createdAt: '2026-12-20T13:18:00.000Z',
  },
  {
    id: 'note-2',
    claimId: 'claim-solar-windows',
    authorId: 'user-priya',
    authorName: 'Priya Nair',
    authorRole: 'Science Reviewer',
    body: 'Clear luminescent solar concentrators typically operate around 1% to 5% efficiency while tinted photovoltaic glass reaches higher outputs by blocking visible light. No commercially shipping fully clear window meets 22% parity.',
    evidenceUrl: 'https://energypost.example.org/data/pv-transparency-curve',
    createdAt: '2026-12-19T18:30:00.000Z',
  },
  {
    id: 'note-3',
    claimId: 'claim-transit-fare',
    authorId: 'user-elena',
    authorName: 'Elena Rostova',
    authorRole: 'Managing Editor',
    body: 'Cross-checked against the adopted resolution summary; off-peak single rides remain unchanged through December 2027.',
    evidenceUrl: 'https://metrotransit.example.org/board/resolution-2026-44',
    createdAt: '2026-12-18T11:10:00.000Z',
  },
];

export function createInitialPlatformData(): PlatformData {
  return {
    users: SEED_USERS,
    currentUserId: null,
    claims: SEED_CLAIMS,
    votes: SEED_VOTES,
    notes: SEED_NOTES,
  };
}
