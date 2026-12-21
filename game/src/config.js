// TANKER MOTH campaign constants. The scale in the title is the scale in code:
// 36 routes flown once a day for 60 days is 2,160 sorties, all on one tank rule.
export const ROUTE_COUNT = 36;
export const CAMPAIGN_DAYS = 60;
export const TOTAL_SORTIES = ROUTE_COUNT * CAMPAIGN_DAYS; // 2,160
export const AIRFIELD_COUNT = 12;
export const TANK_LITRES = 900; // fuel and cargo share this single tank
export const TITLE = 'TANKER MOTH: You Burn Your Own Cargo';
export const SCALE_LINE = '36 ROUTES x 60 DAYS = 2,160 SORTIES, ONE TANK';

// One accent (burnt orange) means exactly one thing everywhere: cargo already
// burned, plus the destination it was burned to reach. Green means deliverable.
export const PALETTE = {
  sky: '#c9d8d4',
  paper: '#f4efe0',
  ink: '#17211b',
  muted: '#43534a',
  burn: '#b23a08',
  deliver: '#177245',
  water: '#2c6e6a',
  runway: '#2b2f2c',
};
