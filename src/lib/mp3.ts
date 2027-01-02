const KBPS = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const HZ = [44_100, 48_000, 32_000];

/**
 * Where the sound of an mp3 begins: after its names and pictures, and after the card («Info» or «Xing») that tells a
 * player how much silence to cut. Joined cuts by ear, and the card would only hide that silence from it.
 * `hz` is the sample rate. Null when `b` ends before that place.
 */
export function soundStart(b: Uint8Array): { at: number; hz: number } | null {
  let o = 0;
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) o = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  if (o + 4 > b.length) return null;
  const { length, hz } = frameAt(b, o);
  if (!length) return { at: o, hz: 44_100 };
  if (o + length > b.length) return null;
  const head = String.fromCharCode(...b.subarray(o, o + 60));
  return { at: /Info|Xing|VBRI/.test(head) ? o + length : o, hz };
}

function frameAt(b: Uint8Array, o: number) {
  const version = (b[o + 1] >> 3) & 3; // 3: MPEG 1, 2: MPEG 2, 0: MPEG 2.5
  if (b[o] !== 0xff || (b[o + 1] & 0xe6) !== 0xe2 || version === 1) return { length: 0, hz: 0 };
  const kbps = KBPS[version === 3 ? 1 : 2][b[o + 2] >> 4];
  const hz = HZ[(b[o + 2] >> 2) & 3] / (version === 3 ? 1 : version === 2 ? 2 : 4);
  const length = kbps && hz ? Math.floor(((version === 3 ? 144_000 : 72_000) * kbps) / hz) + ((b[o + 2] >> 1) & 1) : 0;
  return { length, hz };
}
