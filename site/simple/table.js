// Simple mode's one editable table: what each choice draws. These are visual stand-ins chosen for this map.
// They are not zoning equivalents of DC 2050 Place Types, and the Office of Planning has not reviewed them.
//
// types   One entry per button, smallest first within each group. `place` is the name in the March 2026 draft map (field PT_Update).
//         A choice is a ceiling. Every smaller choice in the same group is tried too, each under its own rules. The one with the most homes is drawn; a tie goes to the smaller.
//   steps   Tried in order. The first that fits the lot, adds homes and loses no floor area is that scale's candidate.
//     zone    A rule set in zoning.js. sf, w: smallest lot (sq ft) and width (ft). maxW, maxSf: largest. form: row, semi or detached, read from today's building.
//   keep    Leave a building alone when its floor area is more than this share of the new one. 1 = only refuse a loss. The same everywhere since December 27, 2026.
//   cap     Do not use this choice when today's zone already allows a higher floor area ratio than this. Then the drawing would not be an upzoning.
// shops   Ground-floor shops are drawn only where one of these holds. Elsewhere mixed-use buildings are all homes.
(root => {
  const T = {
    types: {
      small: { name: 'Small', group: 'res', place: 'Small Scale Residential Neighborhood', says: 'Houses and rowhouses, one or two homes each', keep: 1, cap: 1.2, steps: [
        { zone: 'R-1A', sf: 15000, w: 75, form: 'detached' }, { zone: 'R-1B', sf: 5000, w: 50, form: 'detached' }, { zone: 'R-2', sf: 3000, w: 30, form: 'detached' }, { zone: 'R-2', sf: 3000, w: 30, form: 'semi' },
        { zone: 'R-3', sf: 2000, w: 20, form: 'row' }, { zone: 'RF-1', sf: 1400, w: 15, maxW: 60 }] },
      moderate: { name: 'Moderate', group: 'res', place: 'Moderate Scale Residential Neighborhood', says: 'Four to six homes in a house-sized building, garden apartments on big lots', keep: 1, cap: 1.9, steps: [
        { zone: 'RA-1', sf: 9000, w: 70 }, { zone: 'FOUR', sf: 1400, w: 15, maxW: 30 }, { zone: 'SIX', sf: 1400, w: 18 }, { zone: 'RF-4', sf: 1800, w: 18 }, { zone: 'RF-5', sf: 1800, w: 18 }] },
      medium: { name: 'Medium', group: 'res', place: 'Medium Scale Residential Neighborhood', says: 'Apartment buildings of about four to six floors', keep: 1, cap: 3.7, steps: [
        { zone: 'RA-3', sf: 5000, w: 45 }, { zone: 'RA-2', sf: 1500, w: 18 }] },
      large: { name: 'Large', group: 'res', place: 'Large Scale Residential Neighborhood', says: 'Apartment buildings up to about nine floors', keep: 1, cap: 7.3, steps: [
        { zone: 'RA-5', sf: 12000, w: 80 }, { zone: 'RA-4', sf: 5000, w: 40 }] },
      neighborhood: { name: 'Neighborhood Center', group: 'mix', place: 'Neighborhood Center', says: 'Three to five floors, shops where the street suits them', keep: 1, cap: 3.1, steps: [
        { zone: 'MU-4', sf: 3000, w: 28 }, { zone: 'MU-3B', sf: 1500, w: 18 }, { zone: 'MU-3A', sf: 1500, w: 18 }] },
      urban: { name: 'Urban Center', group: 'mix', place: 'Urban Center', says: 'About six floors, shops where the street suits them', keep: 1, cap: 4.9, steps: [
        { zone: 'MU-7B', sf: 9000, w: 60 }, { zone: 'MU-5B', sf: 5000, w: 45 }, { zone: 'MU-5A', sf: 3000, w: 30 }] },
      regional: { name: 'Regional Center', group: 'mix', place: 'Regional Center', says: 'About nine or ten floors, shops where the street suits them', keep: 1, cap: 7.9, steps: [
        { zone: 'MU-9B', sf: 15000, w: 90 }, { zone: 'MU-10', sf: 6000, w: 50 }] }
    },
    shops: { street: 80, zone: true, use: /^(Store|Retail|Commercial|Restaurant|Office|Bank|Hotel|Theat|Tavern|Garage|Vehicle)/i },   // street: lot-line width in feet. zone: today's zone already allows shops
    options: { iz: true, perHome: 930, lift: 0 },     // same starting values as Advanced, but separate from it
    narrowest: 14,                                    // ft. A drawn building thinner than this is refused
    shared: { share: .15, area: 15 },                 // a building this much on a neighbor's lot (share of its outline, and sq m) keeps both lots as they are
    share: 'Some', type: 'medium', miles: .5,
    why: {
      landmark: 'individual landmark', park: 'mapped public park', reserve: 'mapped public reservation', way: 'median, traffic island, sidewalk or roadway', federal: 'federal land with nothing built (an assumption from ownership, not a mapped park)', edge: 'what can be built on is too small once the park or street part is left out', contributing: 'contributes to a historic district', public: 'park, school, embassy, hospital or other public site', shared: 'building stands on more than one lot', unknown: 'today’s homes are not on record', street: 'no street frontage',
      zoned: 'today’s zoning already allows more than this scale', small: 'lot too small or narrow for the forms allowed', shape: 'lot shape does not fit the forms allowed', homes: 'would not add a home', built: 'would lose floor area' },
    far: ['zoned', 'small', 'shape', 'homes', 'built']   // how far a lot got. When several forms fail, the reason shown is the furthest
  };
  root.SimpleTable = T; if (typeof module !== 'undefined') module.exports = T;
})(globalThis);
