/**
 * What counts as a believable measurement, per mission.
 *
 * Limits describe the spacecraft in orbit. Ascent and re-entry fall outside
 * them on purpose: for those minutes the app shows dashes, not numbers.
 */
export const MISSIONS = {
  'artemis-3': {
    name: 'Artemis III',
    // NASA's announced orbit is about 440 km. The ceiling is the edge of low
    // Earth orbit, because the final flight plan is not published.
    altitudeKm: [120, 2000],
    speedKmS: [6.5, 8.5],
    // Set to an ISO time after splashdown. Stops polling and hides numbers.
    endedAt: null,
  },
};

/** Parameter numbers and units NASA used in AROW during Artemis II. */
export const AROW_FORMAT = {
  position: ['2003', '2004', '2005'],
  velocity: ['2009', '2010', '2011'],
  kmPerUnit: 0.0003048,
};

/** NASA renewed the file about once a minute during Artemis II. */
export const LIVE_FOR_S = 120;
export const SHOW_FOR_S = 300;
