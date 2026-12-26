// Custom Muji-inspired geometric % & ledger icon for ca-gst-hst.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function mix(bg, fg, t) {
  const a = Math.max(0, Math.min(1, t));
  return [
    Math.round(bg[0] + (fg[0] - bg[0]) * a),
    Math.round(bg[1] + (fg[1] - bg[1]) * a),
    Math.round(bg[2] + (fg[2] - bg[2]) * a)
  ];
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const len2 = vx * vx + vy * vy;
  const t = len2 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function roundedBoxDist(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

const BG = [0x2c, 0x4c, 0x3e];     // Deep pine green (#2c4c3e)
const PAPER = [0xf5, 0xf3, 0xec];  // Warm paper (#f5f3ec)
const RUST = [0xc4, 0x52, 0x3b];   // Subtle Canadian maple terracotta accent (#c4523b)

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const aa = 1.2 / n;
  for (let y = 0; y < n; y++) {
    const rowStart = y * (n * 3 + 1);
    data[rowStart] = 0;
    for (let x = 0; x < n; x++) {
      const px = (x + 0.5) / n;
      const py = (y + 0.5) / n;
      let rgb = BG;

      // Subtle architectural frame
      const frameD = Math.abs(roundedBoxDist(px, py, 0.5, 0.5, 0.34, 0.34, 0.08));
      const frameCov = 1 - Math.max(0, Math.min(1, (frameD - 0.022 + aa) / (2 * aa)));
      if (frameCov > 0) rgb = mix(rgb, PAPER, frameCov * 0.28);

      // Diagonal slash of %
      const slashD = distToSegment(px, py, 0.34, 0.68, 0.66, 0.32);
      const slashCov = 1 - Math.max(0, Math.min(1, (slashD - 0.036 + aa) / (2 * aa)));
      if (slashCov > 0) rgb = mix(rgb, PAPER, slashCov);

      // Upper-left ring of %
      const c1Outer = Math.abs(Math.hypot(px - 0.37, py - 0.37) - 0.072);
      const c1Cov = 1 - Math.max(0, Math.min(1, (c1Outer - 0.028 + aa) / (2 * aa)));
      if (c1Cov > 0) rgb = mix(rgb, PAPER, c1Cov);

      // Lower-right ring of %
      const c2Outer = Math.abs(Math.hypot(px - 0.63, py - 0.63) - 0.072);
      const c2Cov = 1 - Math.max(0, Math.min(1, (c2Outer - 0.028 + aa) / (2 * aa)));
      if (c2Cov > 0) rgb = mix(rgb, PAPER, c2Cov);

      // Subtle Canadian terracotta square dot at upper-right
      const dotD = roundedBoxDist(px, py, 0.72, 0.28, 0.042, 0.042, 0.015);
      const dotCov = 1 - Math.max(0, Math.min(1, (dotD + aa) / (2 * aa)));
      if (dotCov > 0) rgb = mix(rgb, RUST, dotCov);

      const off = rowStart + 1 + x * 3;
      data[off] = rgb[0];
      data[off + 1] = rgb[1];
      data[off + 2] = rgb[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
