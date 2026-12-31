/**
 * The script for the dress rehearsal: half an hour that starts again every hour
 * and half hour. It plays a real stretch of NASA's Artemis II data as if it
 * were measured now, and lets the things that can go wrong go wrong.
 */
import { AROW_FORMAT } from './missions.js';

const MINUTE = 60e3;
export const CYCLE_MS = 30 * MINUTE;

/** From minute, what NASA does, and what the app has to show (for the owner). */
export const STEPS = [
  { from: 0, nasa: 'climb', title: 'Oppskyting', app: 'Streker. NASA har ikke sendt posisjon ennå.' },
  { from: 2, nasa: 'good', title: 'NASA sender', app: 'Ekte tall etter ett til to minutter. De endrer seg omtrent hvert minutt.' },
  { from: 6, nasa: 'late', title: 'NASA henger', app: 'Tallene står stille. Etter to minutter står det at de er forsinket.' },
  { from: 10, nasa: 'good', title: 'NASA er tilbake', app: 'Tallene oppdateres igjen.' },
  { from: 12, nasa: 'wrong', title: 'NASA sender feil', app: 'De siste riktige tallene, aldri de gale. Til slutt står det at de er forsinket.' },
  { from: 15, nasa: 'good', title: 'NASA sender riktig igjen', app: 'Tallene oppdateres igjen.' },
  { from: 17, nasa: 'silent', title: 'NASA er borte', app: 'Først gamle tall med beskjed om forsinkelse. Etter fem minutter bare streker.' },
  { from: 24, nasa: 'good', title: 'NASA er tilbake', app: 'Tallene kommer igjen av seg selv.' },
  { from: 27, nasa: 'good', title: 'Ferden er over', app: 'Streker, og beskjed om at ferden er over.' },
];
const ENDS_AT = 27 * MINUTE;
/** NASA's file reached us about five seconds after the measurement. */
const DELAY_MS = 5000;

/** Seconds from the first row, then position and velocity as NASA wrote them. */
const RECORDED = [
  [0, -70311174.88471, -13741682.26551, -8825995.350537, -13180, -12260, -6878],
  [59.418, -71089865.75108, -14469172.29565, -9234133.068015, -13030, -12230, -6859],
  [128.414, -71982715.94261, -15311582.14746, -9706565.154474, -12850, -12190, -6836],
  [188.41, -72749497.8319, -16042066.57784, -10116078.45757, -12710, -12160, -6816],
  [248.406, -73507603.62115, -16770638.27798, -10524385.18335, -12570, -12130, -6796],
  [308.399, -74257265.78, -17497284.00146, -10931482.75246, -12430, -12100, -6775],
  [368.395, -74998707.48585, -18221993.12275, -11337370.02053, -12290, -12060, -6755],
  [428.391, -75732142.89296, -18944757.3688, -11742046.84922, -12160, -12030, -6735],
  [488.387, -76457777.61149, -19665570.58062, -12145514.04665, -12030, -12000, -6715],
  [548.383, -77175809.19068, -20384428.51739, -12547773.29744, -11910, -11970, -6695],
  [608.375, -77886427.51707, -21101328.82723, -12948827.01826, -11780, -11930, -6675],
  [668.371, -78589815.26395, -21816270.50838, -13348678.46155, -11660, -11900, -6655],
  [728.367, -79286148.16895, -22529254.05614, -13747331.45017, -11550, -11870, -6635],
  [788.363, -79975595.4272, -23240281.2931, -14144790.3797, -11440, -11840, -6615],
  [848.359, -80658319.98628, -23949355.22133, -14541060.14237, -11320, -11800, -6595],
  [908.352, -81334478.85097, -24656479.87569, -14936146.07311, -11220, -11770, -6575],
  [968.348, -82004223.3737, -25361660.24542, -15330053.90877, -11110, -11740, -6556],
  [1028.344, -82667699.52283, -26064902.18969, -15722789.75037, -11010, -11710, -6536],
  [1087.34, -83314140.89332, -26754538.65172, -16107842.80972, -10910, -11670, -6517],
  [1147.336, -83965596.69748, -27453956.36529, -16498273.44693, -10810, -11640, -6498],
  [1206.328, -84600476.66879, -28139846.83115, -16881073.196, -10710, -11610, -6479],
  [1265.324, -85229808.8332, -28823891.15791, -17262765.59302, -10620, -11580, -6461],
  [1324.32, -85853709.69906, -29506098.82086, -17643357.72572, -10530, -11550, -6442],
  [1382.316, -86461850.57758, -30174961.17294, -18016433.08449, -10440, -11520, -6424],
  [1441.313, -87075311.35673, -30853553.60471, -18394864.56679, -10350, -11490, -6405],
  [1501.309, -87693935.59697, -31541793.62027, -18778604.51447, -10270, -11460, -6387],
  [1560.301, -88297204.64667, -32216748.08306, -19154868.07781, -10180, -11430, -6369],
  [1619.297, -88895571.94335, -32889914.17314, -19530068.10707, -10100, -11400, -6351],
  [1678.293, -89489133.64105, -33561302.38614, -19904212.20545, -10020, -11370, -6333],
  [1738.289, -90087924.18335, -34242258.68862, -20283623.21834, -9941, -11330, -6315],
];

export const cycleStart = (now) => Math.floor(now / CYCLE_MS) * CYCLE_MS;
export const stepAt = (now) => STEPS.findLast((s) => now - cycleStart(now) >= s.from * MINUTE);

export const REHEARSAL = {
  name: 'Rehearsal',
  altitudeKm: [120, 420000],
  speedKmS: [0.05, 11.2],
  /** The flight in progress lands 27 minutes after it started. */
  get endedAt() {
    return new Date(cycleStart(Date.now()) + ENDS_AT).toISOString();
  },
};

const pad = (n, width = 2) => String(n).padStart(width, '0');
function arowTime(ms) {
  const d = new Date(ms);
  const day = Math.floor((ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400e3) + 1;
  return `${d.getUTCFullYear()}:${pad(day, 3)}:${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}.${pad(d.getUTCMilliseconds(), 3)}`;
}

/** What the pretend NASA answers right now: { status, body }. */
export function nasaAnswer(now) {
  const start = cycleStart(now);
  const step = stepAt(now);
  const file = { File: { Date: new Date(now).toISOString(), Activity: 'MIS', Type: 4 } };
  if (step.nasa === 'silent') return { status: 403, body: 'Rehearsal: NASA is down' };
  if (step.nasa === 'climb') return { status: 200, body: JSON.stringify(file) };

  const upTo = step.nasa === 'late' ? start + step.from * MINUTE : now;
  const [seconds, ...recorded] = RECORDED.findLast((r) => start + r[0] * 1000 + DELAY_MS <= upTo);
  let values = recorded;
  let status = 'Good';
  if (step.nasa === 'wrong') {
    // A new kind of fault every minute.
    const kind = Math.floor((now - start) / MINUTE) % 3;
    if (kind === 0) values = recorded.map((v, i) => (i < 3 ? v * 1.2 : v)); // Orion is suddenly far away
    if (kind === 1) status = 'Bad'; // NASA itself says that the value is bad
    if (kind === 2) file.File.Activity = 'SIM'; // NASA is rehearsing
  }
  [...AROW_FORMAT.position, ...AROW_FORMAT.velocity].forEach((number, i) => {
    file[`Parameter_${number}`] = {
      Number: number, Status: status, Time: arowTime(start + seconds * 1000), Type: '2', Value: String(values[i]),
    };
  });
  return { status: 200, body: JSON.stringify(file) };
}

/** What the pretend Launch Library answers: launched when the half hour began. */
export const launchAnswer = (now) => ({
  net: new Date(cycleStart(now)).toISOString(),
  net_precision: { id: 0, name: 'Second' },
  status: { id: 6, name: 'Launch in Flight' },
  last_updated: new Date(cycleStart(now)).toISOString(),
});
