// DC zoning engine. Distances are feet unless a name ends in M (meters).
// Source: Title 11 DCMR (Zoning Regulations of 2016), District compilation dated Oct 1, 2025,
// plus Z.C. Orders 25-08 (RA-1, effective July 10, 2026) and 25-06 (omnibus, alley lots, effective July 17, 2026). Height Act: D.C. Code 6-601.05.
(function (root) {
  const FT = 3.280839895, SF = FT * FT;

  // far/farIz: floor area ratio without and with the inclusionary (IZ) bonus. null = not set by FAR.
  // h/hIz: height limit. st: story limit. occ/occIz: share of lot a building may cover.
  // rear: minimum rear yard, or [inches per foot of height, minimum]. side: side yards on each building.
  // per: homes per lot, on lots of at least `min` sq ft and `w` ft wide. eq: FAR used for IZ Plus math.
  // nr: most non-residential FAR. street: true = height set by street-width table in Subtitle I.
  // six: a proposal, not a current zone. No setback, lot-size or parking minimums; form is set by stories and lot coverage.
  const Z = {
    'SIX': { g: 'Missing middle (proposed)', d: 'up to six homes, three stories', name: 'Sixplexes', far: null, h: 40, st: 3, occ: .7, rear: 5, side: 0, six: 6, plate: 2900, min: 0 },
    'FOUR': { g: 'Missing middle (proposed)', d: 'up to four homes, three stories', name: 'Fourplexes', far: null, h: 40, st: 3, occ: .6, rear: 20, side: 0, six: 4, plate: 2200, min: 1400 },
    'COURT4': { g: 'Courtyard blocks (proposed)', d: 'four stories around a shared courtyard', name: 'Courtyard block, 4 stories', far: null, h: 48, st: 4, occ: .6, rear: 0, side: 0, court: 1, min: 0 },
    'COURT6': { g: 'Courtyard blocks (proposed)', d: 'six stories around a shared courtyard', name: 'Courtyard block, 6 stories', far: null, h: 70, st: 6, occ: .6, rear: 0, side: 0, court: 1, min: 0 },
    'R-1A': { g: 'House and rowhouse', d: 'detached houses, 7,500 sq ft lots', far: null, h: 40, st: 3, occ: .4, rear: 25, side: 8, per: 1, min: 7500, w: 75, eq: .4 },
    'R-1B': { g: 'House and rowhouse', d: 'detached houses, 5,000 sq ft lots', far: null, h: 40, st: 3, occ: .4, rear: 25, side: 8, per: 1, min: 5000, w: 50, eq: .4 },
    'R-2': { g: 'House and rowhouse', d: 'semi-detached houses', far: null, h: 40, st: 3, occ: .4, rear: 20, side: 8, semi: 1, per: 1, min: 3000, w: 30, eq: .4 },
    'R-3': { g: 'House and rowhouse', d: 'rowhouses, one home each', far: null, h: 40, st: 3, occ: .6, rear: 20, side: 0, per: 1, min: 2000, w: 20, eq: .6 },
    'RF-1': { g: 'House and rowhouse', d: 'rowhouses, two homes each', far: null, h: 35, st: 3, occ: .6, rear: 20, side: 0, per: 2, min: 1800, w: 18, eq: .9 },
    'RF-4': { g: 'House and rowhouse', d: 'rowhouses, three homes each', far: 1.8, h: 40, st: 3, occ: .6, rear: 20, side: 0, per: 3, min: 1800, w: 18, eq: 1.8 },
    'RF-5': { g: 'House and rowhouse', d: 'rowhouses, four homes each', far: 1.8, h: 50, st: 4, occ: .6, rear: 20, side: 0, per: 4, min: 1800, w: 18, eq: 1.8 },
    'RA-1': { g: 'Apartment', d: 'garden apartments', far: .9, farIz: 1.08, h: 40, st: 3, occ: .4, rear: 20, side: 8, ra1: 1 },
    'RA-2': { g: 'Apartment', d: 'moderate density, 50 ft', far: 1.8, farIz: 2.16, h: 50, occ: .6, rear: [4, 15], side: 0 },
    'RA-3': { g: 'Apartment', d: 'medium density, 60 ft', far: 3, farIz: 3.6, h: 60, occ: .75, rear: [4, 15], side: 0 },
    'RA-4': { g: 'Apartment', d: 'medium to high density, 90 ft', far: 3.5, farIz: 4.2, h: 90, occ: .75, rear: [4, 15], side: 0 },
    'RA-5': { g: 'Apartment', d: 'high density, 90 ft', far: 6, farIz: 7.2, h: 90, occ: .75, occIz: .8, rear: [3, 12], side: 0 },
    'MU-3A': { g: 'Mixed use', d: 'low density, 40 ft', far: 1, farIz: 1.2, nr: 1, h: 40, st: 3, occ: .6, rear: 20 },
    'MU-3B': { g: 'Mixed use', d: 'low density, 50 ft', far: 2, farIz: 2.4, nr: 1.5, h: 50, st: 4, occ: .6, occIz: .75, rear: 20 },
    'MU-4': { g: 'Mixed use', d: 'moderate density, 50 ft', far: 2.5, farIz: 3, nr: 1.5, h: 50, occ: .6, occIz: .75, rear: 15 },
    'MU-5A': { g: 'Mixed use', d: 'medium density, 65 to 70 ft', far: 3.5, farIz: 4.2, nr: 1.5, h: 65, hIz: 70, occ: .8, rear: 15 },
    'MU-5B': { g: 'Mixed use', d: 'medium density, 75 ft', far: 3.5, farIz: 4.2, nr: 1.5, h: 75, occ: .8, rear: 15 },
    'MU-7B': { g: 'Mixed use', d: 'medium density, 65 ft', far: 4, farIz: 4.8, nr: 2.5, h: 65, occ: .75, occIz: .8, rear: [2.5, 12] },
    'MU-8B': { g: 'Mixed use', d: 'medium density, 70 ft', far: 5, farIz: 6, nr: 4, h: 70, occ: 1, rear: [2.5, 12], mid: 1 },
    'MU-6B': { g: 'Mixed use', d: 'medium to high density, 90 to 100 ft', far: 6, farIz: 7.2, nr: 2, h: 90, hIz: 100, occ: .75, occIz: .8, rear: 15 },
    'MU-10': { g: 'Mixed use', d: 'medium to high density, 90 to 100 ft', far: 6, farIz: 7.2, nr: 3, h: 90, hIz: 100, occ: .75, occIz: .8, rear: [2.5, 12], mid: 1 },
    'MU-9B': { g: 'Mixed use', d: 'high density, 90 to 100 ft', far: 6.5, farIz: 7.8, nr: 6.5, h: 90, hIz: 100, occ: 1, rear: [2.5, 12], mid: 1 },
    'MU-1': { g: 'Mixed use', d: 'residential and office, 65 to 70 ft', far: 4, farIz: 4.8, nr: 2.5, h: 65, hIz: 70, occ: .8, rear: [2.5, 12], mid: 1 },
    'MU-2': { g: 'Mixed use', d: 'residential and office, 90 ft', far: 6, farIz: 7.2, nr: 3.5, h: 90, occ: .8, occIz: .9, rear: [2.5, 12], mid: 1 },
    'MU-12': { g: 'Mixed use', d: 'waterfront, 45 to 50 ft', far: 2.5, farIz: 3, nr: 1, h: 45, hIz: 50, occ: .8, rear: 12 },
    'MU-13': { g: 'Mixed use', d: 'waterfront, 60 to 80 ft', far: 4, farIz: 4.8, nr: 2, h: 60, hIz: 80, occ: .75, rear: 12 },
    'MU-14': { g: 'Mixed use', d: 'waterfront, 90 to 100 ft', far: 6, farIz: 7.2, nr: 5, h: 90, hIz: 100, occ: .75, occIz: .8, rear: 12 },
    'D-2': { g: 'Downtown', d: '90 to 100 ft', far: 6, farIz: 7.2, nr: 3.5, h: 90, hIz: 100, occ: 1, rear: [2.5, 12], mid: 1 },
    'D-3': { g: 'Downtown', d: '110 ft', far: 9, nr: 6.5, h: 110, occ: 1, rear: [2.5, 12], mid: 1, noIz: 1 },
    'D-4': { g: 'Downtown', d: '90 ft', far: 6.5, farIz: 7.8, nr: 6.5, h: 90, occ: 1, rear: [2.5, 12], mid: 1 },
    'D-4-R': { g: 'Downtown', d: 'residential required, up to 130 ft', far: null, nr: 3.5, h: 130, street: 1, occ: 1, rear: [2.5, 12], mid: 1, noIz: 1 },
    'D-5': { g: 'Downtown', d: 'up to 130 ft', far: null, nr: 6.5, h: 130, street: 1, occ: 1, rear: [2.5, 12], mid: 1, noIz: 1 },
    'D-5-R': { g: 'Downtown', d: 'residential required, up to 130 ft', far: null, nr: 6.5, h: 130, street: 1, occ: 1, rear: [2.5, 12], mid: 1, noIz: 1 },
    'D-6': { g: 'Downtown', d: 'highest density, up to 130 ft', far: null, nr: 8.5, h: 130, street: 1, occ: 1, rear: [2.5, 12], mid: 1, noIz: 1 },
    'D-8': { g: 'Downtown', d: 'south of the Mall, up to 130 ft', far: null, nr: 6.5, h: 130, street: 1, occ: 1, rear: [2.5, 12], mid: 1, noIz: 1 },
    'NMU-8A/CP': { g: 'Pending, not final', d: 'Cleveland Park, 75 ft', far: 5 / 1.2, farIz: 5, nr: 2, h: 75, occ: 1, rear: 12, pend: 1 },
    'NMU-9A/WP': { g: 'Pending, not final', d: 'Woodley Park, west side of Connecticut Ave, 90 ft', far: 5, farIz: 6, nr: 2, h: 90, occ: 1, rear: 12, pend: 1 },
    'MU-10/FHM': { g: 'Pending, not final', d: 'Friendship Heights Metro, 130 ft', far: 6.5, farIz: 7.8, nr: 3, h: 130, occ: .8, rear: 12, pend: 1 },
    'MU-10/TTM': { g: 'Pending, not final', d: 'Tenleytown Metro, 110 ft', far: 6, farIz: 7.2, nr: 3, h: 110, occ: .8, rear: 12, pend: 1 },
    'MU-8A/WA': { g: 'Pending, not final', d: 'Wisconsin Avenue, 75 ft', far: 4.5, farIz: 5.4, nr: 2, h: 75, occ: .8, rear: 12, pend: 1 },
    'PDR-1': { g: 'Industrial', d: 'no housing, 50 ft', far: 3.5, h: 50, occ: 1, rear: [2.5, 12], pdr: 1 },
    'PDR-2': { g: 'Industrial', d: 'no housing, 60 ft', far: 4.5, h: 60, occ: 1, rear: [2.5, 12], pdr: 1 },
    'PDR-3': { g: 'Industrial', d: 'no housing, 90 ft', far: 6, h: 90, occ: 1, rear: [2.5, 12], pdr: 1 },
    'PDR-4': { g: 'Industrial', d: 'no housing, 90 ft', far: 6, h: 90, occ: 1, rear: [2.5, 12], pdr: 1 }
  };
  for (const k in Z) Z[k].k = k;

  // Zones that appear on today's map but are not offered as a rezoning target.
  const X = {
    // Special-purpose zones, Subtitle K. note 1: limits vary inside the zone and the highest is used.
    'StE-1': ['MU-4', { far: 0.2, farIz: 0.2, h: 25, hIz: 25, occ: 0.25, occIz: 0.25, sp: 1, rear: 0, nr: 1 }],
    'StE-2': ['MU-4', { far: 4, farIz: 4, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 2, rear: 0, nr: 1 }],
    'StE-3': ['MU-4', { far: 2.5, farIz: 2.5, h: 80, hIz: 80, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-4': ['MU-4', { far: 0.5, farIz: 0.5, h: 25, hIz: 25, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-5': ['MU-4', { far: 1.5, farIz: 1.5, h: 65, hIz: 65, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-6': ['MU-4', { far: 3.2, farIz: 3.2, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'StE-7': ['MU-4', { far: 1.5, farIz: 1.5, h: 80, hIz: 80, occ: 0.6, occIz: 0.6, sp: 2, rear: 0, nr: 1 }],
    'StE-8': ['MU-4', { far: 0.4, farIz: 0.4, h: 25, hIz: 25, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-9': ['MU-4', { far: 1.5, farIz: 1.5, h: 65, hIz: 65, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-10': ['MU-4', { far: 1.5, farIz: 1.5, h: 40, hIz: 40, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-11': ['MU-4', { far: 0.7, farIz: 0.7, h: 25, hIz: 25, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-12': ['MU-4', { far: 3, farIz: 3, h: 80, hIz: 80, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'StE-13': ['MU-4', { far: 4, farIz: 4, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'StE-14': ['MU-4', { far: 1.5, farIz: 1.5, h: 40, hIz: 40, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-15': ['MU-4', { far: 2.5, farIz: 2.5, h: 80, hIz: 80, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'StE-16': ['MU-4', { far: 3.2, farIz: 3.2, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'StE-17': ['MU-4', { far: 1, farIz: 1, h: 70, hIz: 70, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'StE-18': ['MU-4', { far: 4, farIz: 4, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'WR-2': ['MU-4', { far: 3.75, farIz: 3.75, h: 85, hIz: 85, occ: 0.8, occIz: 0.8, sp: 2, rear: 0, nr: 1 }],
    'WR-3': ['MU-4', { far: 3.5, farIz: 3.5, h: 75, hIz: 75, occ: 0.8, occIz: 0.8, sp: 2, rear: 0, nr: 1 }],
    'WR-4': ['MU-4', { far: 2, farIz: 2, h: 50, hIz: 50, occ: 0.75, occIz: 0.75, sp: 2, rear: 0, nr: 1 }],
    'WR-5': ['MU-4', { far: 1, farIz: 1, h: 50, hIz: 50, occ: 0.75, occIz: 0.75, sp: 2, rear: 0, nr: 1 }],
    'WR-7': ['MU-4', { far: 1.25, farIz: 1.25, h: 55, hIz: 55, occ: 0.5, occIz: 0.5, sp: 2, rear: 0, nr: 1 }],
    'WR-8': ['MU-4', { far: 3.25, farIz: 3.25, h: 65, hIz: 65, occ: 0.8, occIz: 0.8, sp: 1, rear: 0, nr: 1 }],
    'WR-10': ['MU-4', { far: 4.5, farIz: 4.5, h: 60, hIz: 60, occ: 1, occIz: 1, sp: 1, rear: 0, nr: 1 }],
    'WR-11': ['MU-4', { far: 4.5, farIz: 4.5, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'WR-12': ['MU-4', { far: 2, farIz: 2, h: 65, hIz: 65, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'WR-13': ['MU-4', { far: 6, farIz: 6, h: 110, hIz: 110, occ: 1, occIz: 1, sp: 1, rear: 0, nr: 1 }],
    'WR-14': ['MU-4', { far: 4.5, farIz: 4.5, h: 110, hIz: 110, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'WR-15': ['MU-4', { far: 2.5, farIz: 2.5, h: 85, hIz: 85, occ: 0.6, occIz: 0.6, sp: 1, rear: 0, nr: 1 }],
    'WR-1': ['RF-5', { far: null, h: 55, st: 5, occ: .7, rear: 0, per: 2, min: 1000, w: 18, sp: 2 }],
    'WR-6': ['MU-4', { open: 1, sp: 1 }], 'StE-19': ['MU-4', { open: 1, sp: 1 }],
    'HE-1': ['MU-4', { far: 3, farIz: 3, h: 50, hIz: 50, occ: 0.8, occIz: 0.8, sp: 1, rear: 0, nr: 1 }],
    'HE-2': ['MU-4', { far: 4.8, farIz: 4.8, h: 80, hIz: 80, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'HE-3': ['MU-4', { far: 7.2, farIz: 7.2, h: 110, hIz: 110, occ: 0.8, occIz: 0.8, sp: 1, rear: 0, nr: 1 }],
    'HE-4': ['MU-4', { far: 6, farIz: 6, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'BF-1A': ['MU-4', { far: 4, farIz: 4, h: 65, hIz: 65, occ: 0.8, occIz: 0.8, sp: 1, nr: 1 }],
    'BF-1B': ['MU-4', { far: 6, farIz: 6, h: 65, hIz: 65, occ: 0.8, occIz: 0.8, sp: 1, nr: 1 }],
    'BF-2A': ['RF-1', { far: null, h: 40, st: 3, occ: .8, rear: 12, per: 2, min: 1000, w: 16, sp: 2 }],
    'BF-2B': ['RF-1', { far: null, h: 40, st: 3, occ: .8, rear: 12, per: 2, min: 1000, w: 16, sp: 2 }],
    'BF-2C': ['RF-1', { far: null, h: 40, st: 3, occ: .2, rear: 12, per: 2, min: 1000, w: 16, sp: 1 }],
    'BF-2D': ['RF-1', { far: null, h: 40, st: 3, occ: .8, rear: 12, per: 2, min: 1000, w: 16, sp: 2 }],
    'SEFC-1A': ['MU-9B', { far: 6, farIz: 6, h: 130, hIz: 130, occ: 0.75, occIz: 0.75, sp: 2, rear: 0, nr: 6 }],
    'SEFC-1B': ['MU-9B', { far: 6, farIz: 6, h: 110, hIz: 110, occ: 0.75, occIz: 0.75, sp: 2, rear: 0, nr: 3 }],
    'SEFC-2': ['MU-9B', { far: 6, farIz: 6, h: 110, hIz: 110, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 3 }],
    'SEFC-3': ['MU-9B', { far: 3.5, farIz: 3.5, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: 1 }],
    'SEFC-4': ['MU-9B', { far: 0.5, farIz: 0.5, h: 40, hIz: 40, occ: 0.75, occIz: 0.75, sp: 1, rear: 0, nr: .5 }],
    'CG-1': ['MU-9B', { far: 6, farIz: 7.2, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 15, nr: 3 }],
    'CG-2': ['MU-9B', { far: 6, farIz: 7.2, h: 90, hIz: 110, occ: 0.8, occIz: 0.8, sp: 1, rear: 15, nr: 2 }],
    'CG-3': ['MU-9B', { far: 6.5, farIz: 7.8, h: 90, hIz: 90, occ: 0.75, occIz: 0.75, sp: 1, rear: 12, nr: 6.5 }],
    'CG-4': ['MU-9B', { far: 6, farIz: 7.2, h: 90, hIz: 100, occ: 0.75, occIz: 0.75, sp: 1, rear: 15, nr: 3 }],
    'CG-5': ['MU-9B', { far: 4, farIz: 4.8, h: 60, hIz: 80, occ: 0.75, occIz: 0.75, sp: 1, rear: 15, nr: 2 }],
    'CG-6': ['MU-12', { sp: 1 }], 'CG-7': ['MU-14', { sp: 1 }],
    'USN': ['D-5', { far: 6.5, h: 130, street: 0, noIz: 1, sp: 2 }], 'NHR': ['D-5', { far: 9, noIz: 1, sp: 1 }], 'NYE': ['D-5', { far: 7, h: 130, street: 0, occ: .8, noIz: 1, sp: 1 }],
    'MU-7A': ['MU-7B', { nr: 1 }], 'MU-8A': ['MU-8B', { nr: 1 }], 'MU-9A': ['MU-9B', { nr: 1 }],
    'MU-11': ['MU-12', { far: .5, farIz: .5, nr: .5, h: 40, hIz: 40, pdr: 1 }],
    'D-1-R': ['D-2', { far: 6, farIz: 6, nr: .5, h: 90, hIz: 90, noIz: 1 }],
    'D-6-R': ['D-6', {}], 'D-7': ['D-6', {}],
    'ARTS-1': ['MU-4', {}], 'ARTS-2': ['MU-5A', {}], 'ARTS-3': ['MU-7B', { hIz: 75 }],
    'ARTS-4': ['MU-10', { h: 90, hIz: 100 }],
    'MU-2/CAP': ['MU-2', { far: 1.8, farIz: 2.16, nr: 1.8, h: 40, st: 3 }],
    'MU-4/CAP': ['MU-4', { far: 1.8, farIz: 2.16, h: 40, st: 3 }],
    'MU-4/CHC': ['MU-4', { far: 3, farIz: 3, nr: 3 }],
    'MU-4/CAP/CHC': ['MU-4', { far: 2.5, farIz: 2.5, nr: 2.5, h: 40, st: 3 }],
    'NMU-4/CP': ['MU-4', { far: 2, farIz: 2.4, nr: 1, h: 40, hIz: 45 }],
    'NMU-4/WP': ['MU-4', { nr: 1, h: 40, hIz: 50 }],
    'NMU-5A/WP': ['MU-5A', { far: 3, farIz: 3.6, nr: 1, h: 50, hIz: 55 }],
    'NMU-7B/ES': ['MU-7B', { far: 3, farIz: 3.6, nr: 3, h: 45, hIz: 55 }],
    'NMU-4/GA': ['MU-4', { hIz: 55, occ: .7, occIz: .75 }],
    'NMU-4/CC2': ['MU-4', { far: 3, farIz: 3.6, h: 65 }],
    'NMU-4/H-H': ['MU-4', { nr: .5, occ: .7 }], 'NMU-4/H-A': ['MU-4', { nr: 1, occ: .7 }], 'NMU-4/H-R': ['MU-4', { occ: .7 }],
    'NMU-5A/H-H': ['MU-5A', { nr: .5, occ: .7, occIz: .8 }], 'NMU-5A/H-R': ['MU-5A', { occ: .7, occIz: .8 }],
    'NMU-6B/H-H': ['MU-6B', { nr: .5, occ: .7 }], 'NMU-7B/H-H': ['MU-7B', { nr: .5 }], 'NMU-7B/H-A': ['MU-7B', { nr: 1 }], 'NMU-8B/H-H': ['MU-8B', { nr: .5 }],
    'MU-4/NO': ['MU-4', { h: 40 }], 'MU-10/FT': ['MU-10', { far: 5, farIz: 6, h: 65, hIz: 90, occIz: .75 }],
    'MU-4/RC': ['MU-4', { h: 40 }], 'MU-5A/RC': ['MU-5A', { h: 40, hIz: 50 }]
  };
  // Current zone -> standards. Suffixes (/DC, /CAP, ...) fall back to the base zone; `approx` marks that.
  function lookup(name) {
    if (Z[name]) return Z[name];
    if (X[name]) return Object.assign({}, Z[X[name][0]], X[name][1], { k: name });
    const b = name.split('/')[0].replace(/^NMU/, 'MU');
    if (b !== name && (Z[b] || X[b])) return Object.assign({}, lookup(b), { k: name, approx: 1 });
    return null;
  }

  // Street width measured from lot lines is good to about a foot, so snap near-misses to a multiple of 5.
  const snap = w => { const s = Math.round(w / 5) * 5; return Math.abs(s - w) <= 1.6 ? s : w; };
  function heightAct(z, W) {
    if (W == null) return /^R/.test(z.k) ? 90 : 130;                         // width unknown: overall cap only
    if (!/^R/.test(z.k)) return Math.min(130, W + 20);                       // business street
    return Math.min(90, W <= 60 ? W : W <= 65 ? 60 : W - 10);                // residence street
  }
  const streetTable = W => W == null ? 90 : W >= 110 ? 130 : W >= 100 ? 120 : W >= 90 ? 110 : W + 20;

  // ---- polygon helpers, meters, [x,y] rings ----
  const area = r => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const S = 1000, C = root.ClipperLib || (typeof require !== 'undefined' ? require('clipper-lib') : null);
  const to = P => P.map(r => r.map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) })));
  const from = P => P.filter(r => r.length > 2).map(r => r.map(p => [p.X / S, p.Y / S]));
  function bool(op, A, B) { const c = new C.Clipper(), o = new C.Paths(); c.AddPaths(to(A), 0, true); if (B && B.length) c.AddPaths(to(B), 1, true); c.Execute(op, o, 1, 1); return from(o); }
  const inter = (A, B) => bool(0, A, B), union = A => bool(1, A), diff = (A, B) => bool(2, A, B);
  function offset(A, d) { const c = new C.ClipperOffset(4, .25), o = new C.Paths(); c.AddPaths(to(A), 2, 4); c.Execute(o, d * S); return from(o); }
  const parea = P => Math.abs(P.reduce((s, r) => s + area(r), 0));         // holes are wound the other way
  const rect = (f, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [f.o[0] + f.t[0] * u + f.n[0] * v, f.o[1] + f.t[1] * u + f.n[1] * v]);

  // Frame of a lot: front street edge, inward normal, depth and width.
  function frame(ring, codes, lane) {
    if (lane) codes = codes.map(c => c === 1 ? 15 : c);
    const E = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6; return { a, l, t: [dx / l, dy / l], n: [-dy / l, dx / l], c: codes[i] }; });
    const st = E.filter(e => e.c >= 10 && e.l > 2.5); if (!st.length) return null;
    // group nearly parallel street edges into faces, front = longest face
    const F = []; st.forEach(e => { const g = F.find(g => g.t[0] * e.t[0] + g.t[1] * e.t[1] > .94); if (g) { g.L += e.l; if (e.l > g.l) Object.assign(g, { l: e.l, t: e.t, n: e.n, a: e.a, c: e.c }); } else F.push({ L: e.l, l: e.l, t: e.t, n: e.n, a: e.a, c: e.c }); });
    F.sort((a, b) => b.L - a.L); const f = F[0], pr = p => [(p[0] - f.a[0]) * f.t[0] + (p[1] - f.a[1]) * f.t[1], (p[0] - f.a[0]) * f.n[0] + (p[1] - f.a[1]) * f.n[1]];
    const Q = ring.map(pr), us = Q.map(q => q[0]), vs = Q.map(q => q[1]);
    const alley = E.filter(e => e.c === 1).reduce((s, e) => s + e.l, 0), rearAlley = E.some(e => e.c === 1 && e.t[0] * f.t[0] + e.t[1] * f.t[1] < -.7);
    return { o: f.a, t: f.t, n: f.n, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs), front: f.L * FT, W: (w => w.length ? snap(Math.max(...w)) : null)(st.map(e => e.c).filter(c => c < 225)), frontW: f.c < 225 ? f.c : 90,
      through: F.some(g => g !== f && g.t[0] * f.t[0] + g.t[1] * f.t[1] < -.7), corner: F.length > 1, alley, rearAlley, streetLen: F.reduce((s, g) => s + g.L, 0) * FT };
  }

  // Lifted height: the Height Act and the zone's own height rise together, and floor area rises in step.
  // Only mixed-use, downtown, special-purpose and 60 ft-plus apartment zones move. Houses stay as they are.
  const lifts = z => !z.six && !z.court && !z.per && !z.pdr && !z.open && z.h >= 60;
  function liftTo(z, H) { if (!H || !lifts(z)) return z; const k = Math.max(1, H / (z.hIz || z.h)); return Object.assign({}, z, { h: H, hIz: H, street: 0, far: z.far == null ? null : z.far * k, farIz: z.farIz == null ? undefined : z.farIz * k, lifted: H, eq: undefined }); }
  const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const near = (r, x, y) => { for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k) < .25) return true; } return false; };
  // Largest simple rectangle near the wanted size that stays on the lot.
  function fitRect(ring, f, w, d, v0, v1, u0, u1) {
    for (let s = 1; s > .3; s -= .06) for (let e = 1; e > .45; e -= .11) { const W = w * s, L = Math.min(d * e, v1 - v0); if (W < 3.6 || L < 6) continue;
      for (const v of [v0, v0 + 1, v0 + 2.5, v0 + 5]) { if (v + L > v1 + .01) continue; for (const k of [.5, .3, .7, 0, 1]) { const u = u0 + Math.max(0, u1 - u0 - W) * k, R = rect(f, u, u + W, v, v + L), T = [...R, ...[.25, .5, .75].flatMap(q => [[u + W * q, v], [u + W * q, v + L], [u, v + L * q], [u + W, v + L * q]].map(([a, b]) => [f.o[0] + f.t[0] * a + f.n[0] * b, f.o[1] + f.t[1] * a + f.n[1] * b]))]; if (T.every(p => inside(ring, p[0], p[1]) || near(ring, p[0], p[1]))) return { u, w: W, v, d: L, ring: area(R) > 0 ? R : R.reverse() }; } } }
    return null;
  }
  const small = (f, q, z, o, Asf, A, n, homes, H, extra) => Object.assign({ fps: [[q.ring]], floors: n, height: H, ground: 10.2, up: 10.2, gfa: q.w * q.d * n * SF, res: q.w * q.d * n * SF, shopSf: 0, homes, far: q.w * q.d * n * SF / Asf, cover: q.w * q.d / A, izHomes: 0, izRule: 'Under 10 homes, so no set-aside', izShare: 0, lots: 1, limH: z.h, zoneH: z.h, act: 999, W: f.W, actBinds: false, farMax: null, frame: f, envelope: null, z, rect: q }, extra);
  function plex(site, z, o, f) {
    const M = 1 / FT, A = site.area, Asf = A * SF, U = f.u1 - f.u0, D = f.v1 - f.v0;
    if (Asf < Math.max(700, z.min || 0) || U < 3.6) return { error: z.min && Asf >= 700 ? `This lot is under the ${z.min.toLocaleString('en-US')} sq ft minimum.` : 'This lot is too small for a building of this kind.' };
    const want = Math.min(z.occ * A, z.plate / SF), w = U > 11 ? Math.min(14, U - 1.8) : U, rear = f.through ? 0 : z.rear * M, need = Math.min(22, want / w);
    const v0 = f.v0 + Math.max(0, Math.min(site.front == null ? 3 : site.front, 9, D - rear - need)), q = fitRect(site.ring, f, w, need, v0, f.v1 - rear, f.u0 + (U > 11 ? .9 : 0), f.u1 - (U > 11 ? .9 : 0)) || fitRect(site.ring, f, w * .8, need, f.v0, f.v1 - rear, f.u0, f.u1);
    if (!q) return { error: 'This lot is too small or irregular for a building of this kind.' };
    const gfa = q.w * q.d * 3 * SF, homes = Math.max(1, Math.min(z.six, Math.floor(gfa / 600 + .02))); q.gl = q.u - f.u0 > .7; q.gr = f.u1 - q.u - q.w > .7;
    return small(f, q, z, o, Asf, A, 3, homes, 36, { bind: 'six', envelope: [inter([site.ring], [rect(f, f.u0, f.u1, f.v0, f.v1 - rear)])] });
  }
  // Alley lots, Z.C. 25-06: 25 ft and 2 stories in most zones, 30 ft and 3 stories in the denser mixed-use zones.
  function alley(site, z, o) {
    const f = frame(site.ring, site.codes, 1); if (!f || z.pdr || z.open || /^D/.test(z.k)) return null; const M = 1 / FT, A = site.area, Asf = A * SF; if (Asf < 450) return { error: 'This alley lot is under 450 sq ft, too small to build on.' };
    const tall = /^N?MU-(6|8|9|10|15)/.test(z.k), H = tall ? 30 : 25, n = tall ? 3 : 2, house = !!(z.per || z.six), occ = /^R-3/.test(z.k) ? (Asf < 1800 ? 1 : Asf <= 2000 ? .9 : .8) : house ? (Asf < 3000 ? .8 : Asf <= 5000 ? .6 : .4) : .8;
    const side = Math.min(5 * M, (f.u1 - f.u0 - 4) / 2), w = Math.min(14, f.u1 - f.u0 - 2 * Math.max(0, side)), d = Math.min(20, occ * A / w), q = fitRect(site.ring, f, w, d, f.v0 + .3, f.v1 - 5 * M, f.u0 + Math.max(0, side), f.u1 - Math.max(0, side)); if (!q) return { error: 'This alley lot is too small or irregular to build on.' };
    q.gl = q.gr = true; const gfa = q.w * q.d * n * SF; return small(f, q, Object.assign({}, z, { h: H }), o, Asf, A, n, house ? 1 : Math.max(1, Math.floor(gfa / o.perHome)), H, { bind: 'alley', alley: 1, limH: H, zoneH: H, ground: H / n, up: H / n });
  }

  const FLOOR = 9.5, GROUND = 14, HOUSE = 11, IND = 16;
  // Design one stand-in building. site: {ring (counter-clockwise), codes, area (sq m)}
  // o: {iz, shops, perHome, from: lookup(current zone) or null, map: true when this is a map amendment}
  // ---- courtyard blocks: point-access buildings, wall to wall along the streets, around one shared yard ----
  // Dimensions follow Courtyard Urbanist: about 60 ft of frontage, 40 ft deep, no front or side setback.
  const DEEP = 40 / FT, WIDE = 60 / FT;
  const inPoly = (P, x, y) => P.reduce((c, r) => c !== inside(r, x, y), false);
  // lots: [{k, ring, codes}] to rebuild. keep: rings of nearby lots that stay. Returns one entry per block piece.
  const bb = r => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]), hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  function blocks(lots, keep) {
    lots.forEach(l => { l.bb = bb(l.ring); l.a = area(l.ring); });
    let U = offset(offset(lots.map(l => l.ring), 5), -5).filter(r => area(r) > 0); if (keep.length) U = diff(U, keep); U = offset(offset(U, -1), 1);
    const E = []; lots.forEach(l => l.ring.forEach((a, i) => { if (l.codes[i] < 10) return; const b = l.ring[(i + 1) % l.ring.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (n > 1) E.push({ a, n, t: [(b[0] - a[0]) / n, (b[1] - a[1]) / n], c: l.codes[i] }); }));
    const out = [];
    for (const R0 of U) { if (area(R0) < 250) continue;
      let R = R0.slice(); for (let go = true; go;) { go = false; for (let i = 0; i < R.length && R.length > 3; i++) { const a = R[(i + R.length - 1) % R.length], p = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / L < .7) { R.splice(i, 1); go = true; break; } } }
      const N = R.length, S = R.map((a, i) => { const b = R[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]]; let hit = 0, W = null; for (let q = 0; q < 1; q += .1) { const x = a[0] + (b[0] - a[0]) * (q + .05), y = a[1] + (b[1] - a[1]) * (q + .05); const e = E.find(e => Math.abs(e.t[0] * t[0] + e.t[1] * t[1]) > .93 && Math.abs((x - e.a[0]) * -e.t[1] + (y - e.a[1]) * e.t[0]) < 2.5 && (k => k > -6 && k < e.n + 6)((x - e.a[0]) * e.t[0] + (y - e.a[1]) * e.t[1])); if (e) { hit++; if (e.c < 225) W = Math.max(W || 0, e.c); } } return { a, L, t, n, st: hit >= 5, W }; });
      const placed = [], B = [];
      const order = S.map((s, i) => i).filter(i => S[i].st && S[i].L > 7).sort((i, j) => S[j].L - S[i].L);
      for (const i of order) { const s = S[i], c = Math.max(1, Math.round(s.L / WIDE)), P0 = placed.slice(); const free = []; let u0 = null; for (let u = .5; u <= s.L + .5; u += .5) { const x = s.a[0] + s.t[0] * u + s.n[0] * 6, y = s.a[1] + s.t[1] * u + s.n[1] * 6, ok = u <= s.L && inside(R0, x, y) && !P0.some(p => inside(p, x, y)); if (ok && u0 == null) u0 = u - .5; if (!ok && u0 != null) { free.push([u0, Math.min(s.L, u)]); u0 = null; } }
        for (const [p, q] of free) { const L = q - p; if (L < 7.5) continue; const n = Math.max(1, Math.round(L / WIDE)), w = L / n; for (let k = 0; k < n; k++) { const f = { o: s.a, t: s.t, n: s.n }, back = P0.length ? parea(inter([rect(f, p + k * w + 1, p + (k + 1) * w - 1, DEEP + .5, DEEP + 7)], P0)) / ((w - 2) * 6.5) : 0; if (back > .55) continue; let fp = inter([R0], [rect(f, p + k * w - (k ? 0 : .02), p + (k + 1) * w, -.6, DEEP)]); if (P0.length) fp = diff(fp, P0); fp = fp.filter(r => area(r) > 60); if (!fp.length) continue; const g = fp.sort((a, b) => area(b) - area(a))[0]; if (area(g) < 75) continue; placed.push(g); B.push({ fp: g, W: s.W == null ? null : snap(s.W), corner: k === 0 && p < 1 || k === n - 1 && q > s.L - 1, a: area(g) }); } } }
      if (!B.length) continue; B.forEach(b => { const q = bb(b.fp); b.lots = lots.filter(l => hits(q, l.bb) && parea(inter([b.fp], [l.ring])) > Math.min(.06 * area(l.ring), 12)).map(l => l.k); });
      const rb = bb(R0), near = E.filter(e => e.a[0] > rb[0] - 80 && e.a[0] < rb[2] + 80 && e.a[1] > rb[1] - 80 && e.a[1] < rb[3] + 80), on = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, e = near.find(e => Math.abs(e.t[0] * (b[0] - a[0]) + e.t[1] * (b[1] - a[1])) / L > .93 && Math.abs((x - e.a[0]) * -e.t[1] + (y - e.a[1]) * e.t[0]) < 2.5 && (k => k > -8 && k < e.n + 8)((x - e.a[0]) * e.t[0] + (y - e.a[1]) * e.t[1])); return e ? e.c : 0; };
      out.push({ ring: R0, codes: R0.map((a, i) => on(a, R0[(i + 1) % R0.length])), E: near, B, lots: lots.filter(l => { if (!hits(rb, l.bb)) return false; const c = l.ring.reduce((q, p) => [q[0] + p[0] / l.ring.length, q[1] + p[1] / l.ring.length], [0, 0]); return inside(R0, c[0], c[1]) || parea(inter([R0], [l.ring])) > .5 * area(l.ring); }).map(l => l.k) }); }
    return out;
  }
  // Size each building in a courtyard block. o: {lift, iz, shops, from, unzoned}
  function court(B, land, z, o) {
    const G = o.shops ? 14 : 12, UP = 10.5; let gfa = 0, homes = 0, iz = 0, shop = 0, H = 0, F = 0, A = 0, cap = false, wide = null;
    const cur = o.from ? far0(o.from) : null, out = B.map(b => { const act = o.lift ? 999 : heightAct({ k: o.shops ? 'MU' : 'R' }, b.W), lim = Math.min(z.h, act), n = Math.max(1, Math.min(z.st, 1 + Math.floor((lim - G) / UP + .001))); if (n < z.st) { cap = true; wide = b.W; } const plate = b.a * SF, per = Math.max(1, Math.min(4, Math.round(plate / 1200))), fl = o.shops ? n - 1 : n, h = per * Math.max(fl, n > 1 ? 1 : 1), hh = G + (n - 1) * UP; gfa += plate * n; homes += h; if (o.shops && n > 1) shop += plate; A += b.a; H = Math.max(H, hh); F = Math.max(F, n); return { fp: b.fp, n, h: hh, g: G, homes: h }; });
    const far = gfa / (land * SF), inc = cur ? far / cur - 1 : 9, p = o.unzoned || o.from && o.from.pdr ? .2 : inc <= .2 ? .125 : inc <= .4 ? .14 : inc <= .6 ? .16 : inc <= .8 ? .18 : .2; let none = !o.iz;
    out.forEach(b => { if (b.homes >= 10) iz += Math.ceil(b.homes * p - .001); });
    return { fps: out.map(b => [b.fp]), blds: out, floors: F, height: H, ground: G, up: UP, gfa, res: gfa - shop, shopSf: shop, homes, far, cover: A / land, izHomes: cur == null && !o.unzoned ? null : iz, izRule: '', izShare: p, lots: B.length, limH: z.h, zoneH: z.h, act: 999, W: wide, bind: 'court', capped: cap, farMax: null, envelope: null, z };
  }
  function design(site, z, o) {
    if (z.court) return { error: 'Courtyard blocks are built from groups of lots.' };
    // Above 130 ft a slim tower can hold less than a full-coverage 130 ft block, so take whichever is larger.
    if (o.lift > 130 && lifts(z)) { const a = core(site, z, o), b = core(site, z, Object.assign({}, o, { lift: 130 })); return !a.error && b.gfa > a.gfa ? b : a; }
    return core(site, z, o);
  }
  function core(site, z, o) {
    const f = frame(site.ring, site.codes); if (!f) return alley(site, z, o) || { error: site.codes.includes(1) ? 'Buildings on alley lots are not modeled in this zone.' : 'No street or alley frontage found, so nothing is drawn here.' };
    if (z.open) return { error: 'This zone is set aside as open space.' };
    if (z.six) return plex(site, z, o, f);
    z = liftTo(z, o.lift);
    const A = site.area, Asf = A * SF, row = !!z.per, iz = o.iz && !z.noIz && !row && !z.pdr;
    const far = iz && z.farIz ? z.farIz : z.far, occ = iz && z.occIz ? z.occIz : z.occ;
    let H = iz && z.hIz ? z.hIz : z.h; const zoneH = z.street ? streetTable(f.W) : (z.k === 'D-4' && f.W != null && f.W < 90 ? Math.min(90, f.W + 20) : H), act = z.lifted ? 999 : heightAct(z, f.W);
    H = Math.min(zoneH, act);
    let lots = 1, homesCap = Infinity;
    if (row) { lots = Math.max(1, Math.floor(Asf / z.min + .02)); homesCap = lots * z.per; }
    const shops = o.shops && z.nr && !z.pdr, g = z.pdr ? IND : row || z.st ? HOUSE : shops ? GROUND : FLOOR + 1.5, up = z.pdr ? IND : row || z.st ? HOUSE : FLOOR;
    let nmax = Math.max(1, 1 + Math.floor((H - g) / up + .001)); if (z.st) nmax = Math.min(nmax, z.st);
    const mid = z.mid && f.rearAlley ? 8 : 0;                                 // may measure from mid-alley, taken as 8 ft
    const rearFt = f.through || (/^D/.test(z.k) && f.corner) ? 0 : Math.max(0, (Array.isArray(z.rear) ? Math.max(z.rear[1], z.rear[0] * H / 12) : z.rear) - mid);
    const D = f.v1 - f.v0, U = f.u1 - f.u0;
    const frontFt = /^R-[12]/.test(z.k) && D * FT > 80 ? 15 : 0;
    // blocks: whole site, or invented blocks on very large sites
    let cells = [];
    if (row && (lots > 1)) {
      const deep = D * FT > 170, bd = deep ? 58 / FT * 2 * 1.45 : D, gap = deep ? 50 / FT : 0; let left = lots;
      const nb = deep ? Math.max(1, Math.round((D + gap) / (bd + gap))) : 1, bdd = (D - gap * (nb - 1)) / nb;
      for (let b = 0; b < nb; b++) { const v = f.v0 + b * (bdd + gap), rows = bdd * FT > 120 ? 2 : 1; for (let r = 0; r < rows; r++) cells.push({ v0: v + r * bdd / rows, v1: v + (r + 1) * bdd / rows, flip: r === 1 }); }
      const tot = cells.length; let out = [];
      cells.forEach((c, i) => { const nn = Math.min(Math.ceil(left / (tot - i)), Math.max(1, Math.floor(U * FT / z.w))); left -= nn; const w = U / nn; for (let k = 0; k < nn; k++) out.push({ u0: f.u0 + k * w, u1: f.u0 + (k + 1) * w, v0: c.v0, v1: c.v1, flip: c.flip, i: k }); });
      cells = out; lots = cells.length; homesCap = lots * z.per;
    } else if (Asf > 80000 && !z.pdr) {
      const gap = 60 / FT, nu = Math.max(1, Math.round((U + gap) / (300 / FT + gap))), nv = Math.max(1, Math.round((D + gap) / (220 / FT + gap))), w = (U - gap * (nu - 1)) / nu, d = (D - gap * (nv - 1)) / nv;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) cells.push({ u0: f.u0 + i * (w + gap), u1: f.u0 + i * (w + gap) + w, v0: f.v0 + j * (d + gap), v1: f.v0 + j * (d + gap) + d, block: 1 });
    } else cells = [{ u0: f.u0, u1: f.u1, v0: f.v0, v1: f.v1 }];
    // buildable area of each cell after yards
    const M = 1 / FT, base = [site.ring];
    cells.forEach(c => {
      let l = 0, r = 0; const w = (c.u1 - c.u0) * FT, s = z.side || 0;
      if (s) { if (z.semi) { if ((c.i || 0) % 2) r = s; else l = s; } else if (z.ra1 && (w < 30 || f.alley < 0)) { l = r = 0; } else l = r = s; const k = Math.min(1, Math.max(0, w - 15) / Math.max(1, l + r)); l *= k; r *= k; }
      if (c.block) l = r = 0;
      const rear = c.block || (f.through && cells.length === 1) ? 0 : rearFt * M, v0 = c.v0 + (c.flip ? rear : frontFt * M), v1 = c.v1 - (c.flip ? frontFt * M : rear);
      c.a = c.u0 + l * M; c.b = c.u1 - r * M; c.p = v0; c.q = Math.max(v0 + 5, v1);
      c.max = inter(base, [rect(f, c.a, c.b, c.p, c.q)]);
      // light court on deep floor plates: apartments need windows, so wings stay about 65 ft deep
      const dep = (c.q - c.p) * FT, wid = (c.b - c.a) * FT; c.court = [];
      if (!z.pdr && !row && dep > 160 && wid > 160) c.court = offset(c.max, -65 * M).filter(r => Math.abs(area(r)) > 90);
      c.fp = c.court.length ? diff(c.max, c.court) : c.max; c.A = parea(c.fp);
    });
    const cut = (c, k) => { if (k >= 1) return c.fp; const L = (c.q - c.p) * k; const R = c.flip ? rect(f, c.a, c.b, c.q - L, c.q) : rect(f, c.a, c.b, c.p, c.p + L); return inter(c.fp, [R]); };
    const sum = k => cells.reduce((s, c) => s + parea(cut(c, k)), 0);
    const fit = want => { if (sum(1) <= want) return 1; let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; sum(m) > want ? b = m : a = m; } return a; };
    const yards = sum(1), plate = Math.min(yards, (H > 130 ? Math.min(occ, .6) : occ) * A, H > 130 ? cells.length * 1400 : Infinity), target = far == null ? Infinity : far * A;
    let n = nmax, plateUsed = plate, bind = 'height';
    if (target < plate * nmax * 1.001) { n = Math.min(nmax, Math.max(1, Math.ceil(target / plate - .001))); plateUsed = Math.min(plate, target / n); bind = 'far'; }
    else if (row) bind = 'homes';
    const k = fit(plateUsed); const fps = cells.map(c => cut(c, k)).filter(p => p.length && parea(p) > 8), fpA = fps.reduce((s, p) => s + parea(p), 0);
    const hB = g + (n - 1) * up, gfa = fpA * n * SF;
    const shopSf = shops && n > 1 ? Math.min(fpA * SF, z.nr * Asf) : 0, res = z.pdr ? 0 : gfa - shopSf;
    const homes = z.pdr ? 0 : row ? Math.min(homesCap, Math.max(1, Math.floor(gfa / 550))) : Math.max(1, Math.floor(res / o.perHome));
    // inclusionary set-aside
    let set = 0, rule = '', plus = false; const farU = gfa / Asf, eq = far0(z), cur = o.from ? far0(o.from) : null, typeI = hB > 85;
    if (homes >= 10 && !z.pdr && o.map) {
      const fromPdr = o.from && o.from.pdr, unl = z.far == null && !z.eq;
      plus = o.unzoned || fromPdr || unl && !(o.from && o.from.far == null && !o.from.eq) || (eq != null && cur != null && eq > cur + .001);
      if (cur == null && !o.unzoned) { set = null; rule = 'Not calculated: today\'s special-purpose zone is not modeled.'; }
      else if (plus) {
        let p; const inc = cur ? farU / cur - 1 : 9;
        if (o.unzoned || fromPdr || unl) p = .2;
        else p = typeI ? (inc <= .2 ? .085 : inc <= .5 ? .1 : inc <= .75 ? .12 : inc <= 1 ? .14 : inc <= 1.25 ? .16 : .18) : (inc <= .2 ? .125 : inc <= .4 ? .14 : inc <= .6 ? .16 : inc <= .8 ? .18 : .2);
        const bonus = z.far == null ? 0 : Math.max(0, gfa - z.far * Asf); set = Math.max(p * res, (typeI ? .7 : .95) * bonus); rule = 'IZ Plus';
      }
    }
    if (homes >= 10 && !z.pdr && !plus && set !== null) {
      if (z.noIz) { set = 0; rule = 'No inclusionary requirement in this zone'; }
      else { const bonus = z.far == null ? 0 : Math.max(0, gfa - z.far * Asf), hi = typeI || z.h > 85; set = Math.max((hi ? .08 : .1) * res, (hi ? .5 : .75) * bonus); rule = 'Inclusionary Zoning'; }
    }
    const izHomes = set == null ? null : Math.min(homes, Math.ceil(set / (res / homes) - .001));
    return { fps, floors: n, height: hB, ground: g, up, gfa, res, shopSf, homes, far: farU, cover: fpA / A, izHomes, izRule: homes < 10 ? 'Under 10 homes, so no set-aside' : rule, izShare: set && res ? set / res : 0, lots,
      limH: H, zoneH, act, W: f.W, bind, actBinds: act < zoneH, farMax: far, frame: f, envelope: cells.map(c => c.max), z };
  }
  const far0 = z => z.eq != null ? z.eq : z.far;

  const api = { blocks, court, inPoly, diff, FT, SF, Z, X, lifts, lookup, design, heightAct, area, union, offset, parea, frame, inter };
  if (typeof module !== 'undefined') module.exports = api; root.Zoning = api;
})(typeof window !== 'undefined' ? window : globalThis);
