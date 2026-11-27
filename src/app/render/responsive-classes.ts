// COPIED from html-page-builder/src/app/responsive-classes.ts by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { BP, BP_MIN } from './model';

/**
 * Per-device classes use plain Boosted responsive utilities (d-none d-md-block, text-md-center, mb-lg-4 ...).
 * They already work on the real page and in exported HTML because the browser's media queries handle them.
 * The editor canvas is only a *frame* inside a wider window, so media queries would answer for the window.
 * emulateBpClasses() therefore rewrites the classes for the frame's breakpoint:
 *   ['d-none', 'd-md-block'] at md  ->  ['d-block']        at xs  ->  ['d-none']
 */
const RESP = /^(.+?)-(sm|md|lg|xl)-(.+)$/;

/** Prefixes whose values replace each other (d-none vs d-block, mb-2 vs mb-4); `true` = every value conflicts,
 *  a list = several independent families under one prefix (flex direction vs flex wrap). */
const GROUP: Record<string, RegExp | true | RegExp[]> = {
  d: true, m: true, mt: true, mb: true, ms: true, me: true, mx: true, my: true,
  p: true, pt: true, pb: true, ps: true, pe: true, px: true, py: true,
  g: true, gx: true, gy: true, gap: true, col: true, offset: true, order: true, float: true,
  'row-cols': true, 'justify-content': true, 'align-items': true, 'align-self': true, 'align-content': true,
  text: /^(start|center|end)$/,
  flex: [/^(row|column|row-reverse|column-reverse)$/, /^(wrap|nowrap|wrap-reverse)$/],
};

export function emulateBpClasses(list: string[], bp: BP): string[] {
  const out: string[] = [];
  const resp: { min: number; prefix: string; rest: string }[] = [];
  for (const c of list) {
    const m = RESP.exec(c);
    if (m && m[3] !== 'down') resp.push({ min: BP_MIN[m[2] as BP], prefix: m[1], rest: m[3] }); else out.push(c);
  }
  resp.sort((a, b) => a.min - b.min);
  for (const r of resp) {
    if (r.min > BP_MIN[bp]) continue;
    const g0 = GROUP[r.prefix];
    const g = Array.isArray(g0) ? g0.find(re => re.test(r.rest)) : g0;
    if (g) for (let i = out.length - 1; i >= 0; i--) {
      if (out[i].startsWith(r.prefix + '-') && (g === true || g.test(out[i].slice(r.prefix.length + 1)))) out.splice(i, 1);
    }
    out.push(r.prefix + '-' + r.rest);
  }
  return out;
}

/** mb-3 + md -> mb-md-3 ; justify-content-center + lg -> justify-content-lg-center ; flex-row-reverse + md -> flex-md-row-reverse */
export function prefixBp(cls: string, bp: BP | ''): string {
  if (!bp || bp === 'xs') return cls;
  const t = cls.split('-');
  if (t.length < 2) return cls;
  const n = t[t.length - 1] === 'reverse' && t.length > 2 ? 2 : 1;
  return [...t.slice(0, t.length - n), bp, ...t.slice(t.length - n)].join('-');
}

/** The four devices of the switcher and the Boosted breakpoint each one stands for. */
export const DEVICE_BPS: { label: string; bp: BP }[] = [
  { label: 'Mobile', bp: 'xs' }, { label: 'Tablet', bp: 'md' }, { label: 'Medium', bp: 'lg' }, { label: 'Large', bp: 'xl' },
];

export const visibleAt = (list: string[], bp: BP) => !emulateBpClasses(list, bp).includes('d-none');

const D_ANY = /^d-((sm|md|lg|xl)-)?(none|block|flex|grid|inline|inline-block|inline-flex)$/;
const D_BASE = /^d-(block|flex|grid|inline|inline-block|inline-flex)$/;

/** Rewrites the d-* display classes so the element is shown/hidden exactly on the chosen devices. */
export function setVisibility(list: string[], vis: boolean[], defaultDisplay: string): string[] {
  const had = list.find(c => D_BASE.test(c))?.slice(2);
  const disp = had ?? defaultDisplay;
  const add: string[] = [];
  let prev = true;
  DEVICE_BPS.forEach((d, i) => {
    const v = vis[i], pre = d.bp === 'xs' ? 'd-' : `d-${d.bp}-`;
    if (i === 0) { if (!v) add.push('d-none'); else if (had) add.push('d-' + had); }
    else if (v !== prev) add.push(pre + (v ? disp : 'none'));
    prev = v;
  });
  return [...list.filter(c => !D_ANY.test(c)), ...add];
}
