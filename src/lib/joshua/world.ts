export type Side = "usa" | "ussr";

export type City = {
  id: string;
  name: string;
  side: Side;
  lon: number;
  lat: number;
  popM: number;
};

export type UnitKind = "silo" | "sub" | "bomber";

export type UnitTemplate = {
  id: string;
  side: Side;
  kind: UnitKind;
  lon: number;
  lat: number;
  missiles: number;
};

export const CITIES: City[] = [
  { id: "was", name: "WASHINGTON", side: "usa", lon: -77.04, lat: 38.91, popM: 3.9 },
  { id: "nyc", name: "NEW YORK", side: "usa", lon: -74.01, lat: 40.71, popM: 16.8 },
  { id: "lax", name: "LOS ANGELES", side: "usa", lon: -118.24, lat: 34.05, popM: 12.1 },
  { id: "chi", name: "CHICAGO", side: "usa", lon: -87.63, lat: 41.88, popM: 8.4 },
  { id: "hou", name: "HOUSTON", side: "usa", lon: -95.37, lat: 29.76, popM: 4.6 },
  { id: "sea", name: "SEATTLE", side: "usa", lon: -122.33, lat: 47.61, popM: 3.2 },
  { id: "den", name: "DENVER", side: "usa", lon: -104.99, lat: 39.74, popM: 2.4 },
  { id: "mia", name: "MIAMI", side: "usa", lon: -80.19, lat: 25.76, popM: 5.1 },
  { id: "sfo", name: "SAN FRANCISCO", side: "usa", lon: -122.42, lat: 37.77, popM: 6.0 },
  { id: "mos", name: "MOSCOW", side: "ussr", lon: 37.62, lat: 55.75, popM: 11.5 },
  { id: "len", name: "LENINGRAD", side: "ussr", lon: 30.34, lat: 59.93, popM: 5.0 },
  { id: "kie", name: "KIEV", side: "ussr", lon: 30.52, lat: 50.45, popM: 3.4 },
  { id: "min", name: "MINSK", side: "ussr", lon: 27.56, lat: 53.9, popM: 2.0 },
  { id: "nov", name: "NOVOSIBIRSK", side: "ussr", lon: 82.93, lat: 55.03, popM: 1.6 },
  { id: "vla", name: "VLADIVOSTOK", side: "ussr", lon: 131.89, lat: 43.12, popM: 0.9 },
  { id: "vol", name: "VOLGOGRAD", side: "ussr", lon: 44.51, lat: 48.71, popM: 1.4 },
  { id: "sve", name: "SVERDLOVSK", side: "ussr", lon: 60.6, lat: 56.84, popM: 1.5 },
  { id: "mur", name: "MURMANSK", side: "ussr", lon: 33.08, lat: 68.97, popM: 0.5 },
];

export const DEFAULT_UNITS: UnitTemplate[] = [
  { id: "u-s1", side: "usa", kind: "silo", lon: -104.8, lat: 47.1, missiles: 2 },
  { id: "u-s2", side: "usa", kind: "silo", lon: -98.5, lat: 41.2, missiles: 2 },
  { id: "u-s3", side: "usa", kind: "silo", lon: -110.8, lat: 43.6, missiles: 2 },
  { id: "u-s4", side: "usa", kind: "silo", lon: -93.2, lat: 38.7, missiles: 2 },
  { id: "u-s5", side: "usa", kind: "silo", lon: -112.1, lat: 33.5, missiles: 2 },
  { id: "u-b1", side: "usa", kind: "bomber", lon: -99.9, lat: 41.1, missiles: 1 },
  { id: "u-b2", side: "usa", kind: "bomber", lon: -147.7, lat: 64.8, missiles: 1 },
  { id: "u-n1", side: "usa", kind: "sub", lon: -65.0, lat: 35.0, missiles: 2 },
  { id: "u-n2", side: "usa", kind: "sub", lon: -145.0, lat: 38.0, missiles: 2 },
  { id: "s-s1", side: "ussr", kind: "silo", lon: 40.3, lat: 62.9, missiles: 2 },
  { id: "s-s2", side: "ussr", kind: "silo", lon: 35.8, lat: 54.0, missiles: 2 },
  { id: "s-s3", side: "ussr", kind: "silo", lon: 59.6, lat: 51.1, missiles: 2 },
  { id: "s-s4", side: "ussr", kind: "silo", lon: 83.8, lat: 53.3, missiles: 2 },
  { id: "s-s5", side: "ussr", kind: "silo", lon: 104.3, lat: 52.3, missiles: 2 },
  { id: "s-b1", side: "ussr", kind: "bomber", lon: 46.1, lat: 51.5, missiles: 1 },
  { id: "s-b2", side: "ussr", kind: "bomber", lon: 128.4, lat: 50.3, missiles: 1 },
  { id: "s-n1", side: "ussr", kind: "sub", lon: 36.0, lat: 72.0, missiles: 2 },
  { id: "s-n2", side: "ussr", kind: "sub", lon: 155.0, lat: 48.0, missiles: 2 },
];

export const LON0 = -168;
export const LON1 = 188;
export const LAT0 = 76;
export const LAT1 = -56;

export function project(lon: number, lat: number, w: number, h: number) {
  return {
    x: ((lon - LON0) / (LON1 - LON0)) * w,
    y: ((LAT0 - lat) / (LAT0 - LAT1)) * h,
  };
}

export function unproject(x: number, y: number, w: number, h: number) {
  return {
    lon: LON0 + (x / w) * (LON1 - LON0),
    lat: LAT0 - (y / h) * (LAT0 - LAT1),
  };
}

export function lerpArc(
  a: { lon: number; lat: number },
  b: { lon: number; lat: number },
  t: number,
) {
  const lon = a.lon + (b.lon - a.lon) * t;
  const lat = a.lat + (b.lat - a.lat) * t;
  const lift = Math.sin(Math.PI * t) * 16;
  return { lon, lat: lat + lift };
}

export type Ring = [number, number][];

export const CONTINENTS: Ring[] = [
  // North America
  [
    [-166, 64], [-154, 59], [-141, 60], [-130, 55], [-125, 49], [-124, 40],
    [-117, 32.5], [-114, 27], [-105, 22], [-97, 16], [-90, 15], [-87, 21],
    [-97, 26], [-97, 28], [-84, 30], [-80.5, 25.2], [-81.8, 24.6], [-80, 27],
    [-76, 35], [-75, 39], [-70, 41.5], [-67, 44.5], [-60, 47], [-56, 51],
    [-62, 58], [-78, 62], [-85, 66], [-88, 73], [-107, 73], [-128, 70],
    [-141, 70], [-156, 71], [-166, 69], [-168, 66],
  ],
  // Alaska panhandle already in NA; Greenland
  [
    [-73, 78], [-60, 82], [-22, 81], [-20, 70], [-43, 60], [-45, 68],
    [-53, 71], [-68, 76],
  ],
  // South America
  [
    [-81, 8], [-77, 7], [-68, 10], [-60, 8], [-51, 4], [-35, -5],
    [-35, -8], [-39, -16], [-40, -22], [-48, -28], [-53, -34],
    [-58, -38], [-63, -40], [-65, -43], [-71, -52], [-68, -55],
    [-74, -52], [-73, -42], [-71, -33], [-72, -18], [-76, -12],
    [-81, -5], [-80, 1],
  ],
  // Europe + UK
  [
    [-10, 43], [-9, 38], [-6, 36], [-5, 43], [0, 43], [3, 42], [8, 44],
    [10, 38], [16, 38], [18, 40], [21, 37], [26, 37], [28, 41], [29, 45],
    [28, 45.5], [30, 46], [28, 48], [22, 45], [14, 45], [13, 54], [10, 54],
    [8, 49], [4, 51], [1, 51], [-5, 48], [-4.5, 48.5], [-10, 44],
  ],
  [
    [-10, 51], [-5, 50], [-1, 50.5], [1.5, 52.5], [-2, 58], [-5, 58.5],
    [-6, 56], [-8, 54], [-10, 54],
  ],
  [
    [5, 53], [8, 57], [10, 59], [12, 56], [10, 54.5], [7, 53.5],
  ],
  // Scandinavia + Kola
  [
    [5, 58], [10, 59], [12, 63], [18, 69], [26, 71], [31, 70], [41, 68],
    [40, 64], [32, 64], [30, 60], [24, 60], [18, 59], [12, 58], [11, 55],
    [8, 58],
  ],
  // Africa
  [
    [-17, 15], [-16, 21], [-10, 29], [-6, 35], [0, 35], [10, 37], [11, 33],
    [20, 32], [25, 32], [32, 31], [34, 28], [43, 12], [51, 12], [51, 0],
    [42, -11], [40, -15], [35, -20], [32, -29], [27, -33], [18, -34],
    [18, -28], [14, -18], [12, -6], [9, 4], [8, 4], [-5, 5], [-10, 6],
    [-16, 12],
  ],
  // Arabia
  [
    [34, 30], [36, 28], [44, 17], [52, 23], [56, 26], [48, 30], [40, 32],
  ],
  // Eurasia (USSR + China + India + SE Asia)
  [
    [28, 48], [30, 46], [36, 47], [40, 47], [44, 42], [48, 38], [56, 37],
    [61, 25], [68, 23], [73, 20], [77, 8], [80, 6], [80, 15], [88, 22],
    [92, 21], [94, 16], [98, 8], [102, 2], [104, 1], [109, 14], [108, 21],
    [120, 23], [122, 30], [121, 38], [126, 40], [130, 43], [140, 50],
    [156, 51], [162, 55], [170, 66], [180, 68], [170, 70], [140, 73],
    [110, 76], [80, 73], [60, 70], [45, 68], [40, 64], [35, 56], [30, 52],
  ],
  // Japan
  [
    [130, 32], [131, 31], [136, 34], [141, 36], [146, 43], [145, 45],
    [140, 43], [140, 35], [133, 34],
  ],
  // Australia
  [
    [114, -22], [114, -34], [125, -33], [135, -35], [138, -38], [150, -38],
    [153, -28], [145, -15], [142, -11], [132, -12], [125, -14], [121, -18],
  ],
  // Cuba
  [
    [-85, 22], [-82, 23.2], [-77, 21.5], [-82, 21.6], [-85, 21.8],
  ],
];

export function haversine(
  a: { lon: number; lat: number },
  b: { lon: number; lat: number },
) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function inOwnTerritory(side: Side, lon: number, lat: number) {
  if (lat < 15 || lat > 75) return false;
  if (side === "usa") return lon > -170 && lon < -50;
  return lon > 20 && lon < 175;
}

export function enemyOf(side: Side): Side {
  return side === "usa" ? "ussr" : "usa";
}

export function sideLabel(side: Side) {
  return side === "usa" ? "UNITED STATES" : "SOVIET UNION";
}
