import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const out = process.env.CSSCOV;
const live = [];

export const covStart = async page => {
  if (!out) return;
  await page.coverage.startCSSCoverage({ resetOnNavigation: false });
  live.push(page);
};

export const covStop = async page => {
  if (!out || !live.includes(page)) return;
  live.splice(live.indexOf(page), 1);
  const entries = await page.coverage.stopCSSCoverage();
  const used = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : [];
  entries.filter(e => e.text && e.text.length > 20000).forEach(e => e.ranges.forEach(r => used.push([r.start, r.end, e.text.length])));
  writeFileSync(out, JSON.stringify(used));
};
