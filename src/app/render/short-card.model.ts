// COPIED from html-page-builder/src/app/short-card.model.ts by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { BuilderElement, getPath } from './model';
import { findIcon } from './icons';

/** A short card is a compact summary of a template: a title plus a handful of fields picked from the main page.
 *  Label and value are binding templates, so a field can combine several keys: "{{staff.0.firstName}} {{staff.0.lastName}}". */
export interface ShortCardField {
  label: string; value: string;
  /** icon name from the icon set (IcoMoon / built-in); empty = picked automatically from the label */
  icon?: string;
  /** Boosted/custom classes for this field's row, e.g. "d-none d-md-flex" = hidden on mobile */
  classes?: string;
}
/** Card look. Every design is now "custom" = a free-form mini canvas that starts from one of the starter layouts
 *  below (or blank) and can then be changed freely. 'profile' / 'header' as fixed designs only remain for cards
 *  saved earlier. Same fixed width everywhere: 100%, max SHORT_CARD_MAX_WIDTH. */
export type CardDesign = 'profile' | 'header' | 'custom';
export type CardStarter = 'profile' | 'header' | 'status' | 'ticket' | 'blank';
export interface CardPick { id: string; design: CardDesign; starter?: CardStarter; label: string; hint: string }
export const CARD_PICKS: CardPick[] = [
  { id: 'profile', design: 'custom', starter: 'profile', label: 'Profile', hint: 'Photo (optional), name & role, icon list, accent edge' },
  { id: 'header', design: 'custom', starter: 'header', label: 'Header', hint: 'Tinted title band over a label / value table' },
  { id: 'status', design: 'custom', starter: 'status', label: 'Status', hint: 'Icon badge, status pill, icon rows' },
  { id: 'ticket', design: 'custom', starter: 'ticket', label: 'Ticket', hint: 'Colour band, 2-column info, tear line' },
  { id: 'blank', design: 'custom', starter: 'blank', label: 'Blank', hint: 'An empty card - build it from scratch' },
];
/** Older saved cards used other design ids - map them onto the current set. */
export function cardDesignOf(c: ShortCardConfig): CardDesign {
  const d = c.design as string | undefined;
  if (d === 'profile' || d === 'header' || d === 'custom') return d;
  return d === 'accent' ? 'header' : 'profile';            // classic / compact / spotlight / tiles / none -> profile
}
/** Which picker entry is active */
export const cardPickOf = (c: ShortCardConfig) => { const d = cardDesignOf(c); return d === 'custom' ? (c.customStarter ?? 'status') : d; };
export const CARD_ACCENTS = ['#1f5eff', '#ff7900', '#12a454', '#7b3fe4', '#1b2a41', '#e0336f'];
export const DEFAULT_ACCENT = CARD_ACCENTS[0];
export type CardMedia = 'auto' | 'photo' | 'initials' | 'icon' | 'none';
export const CARD_MEDIA: { id: CardMedia; label: string }[] = [
  { id: 'auto', label: 'Auto - photo if there is one' }, { id: 'photo', label: 'Photo' }, { id: 'initials', label: 'Name initials' },
  { id: 'icon', label: 'Icon badge' }, { id: 'none', label: 'None' },
];

const ICON_RULES: [RegExp, string][] = [
  [/leave|holiday|vacation|absence|off\b|pto/i, 'plane'], [/sick|medical|health/i, 'umbrella'],
  [/transport|bus|shuttle|cab|vehicle|commute/i, 'bus'], [/car|parking|driver/i, 'car'], [/route|pickup|drop|stop|trip/i, 'route'],
  [/insurance|policy|security|access/i, 'shield'],
  [/compan|org|employer|office|dept|department/i, 'building'], [/team|member|staff|people|size|count/i, 'users'],
  [/locat|city|address|place|country|region/i, 'pin'], [/exper|year|join|date|since|start|end|from|till|until|dob|birth|day/i, 'calendar'],
  [/role|position|job|designation/i, 'briefcase'], [/mail/i, 'mail'], [/phone|mobile|tel|contact/i, 'phone'],
  [/time|hour|duration|shift/i, 'clock'], [/rating|score|rank|level/i, 'star'], [/salary|price|amount|cost|budget|fee|pay/i, 'money'],
  [/manager|owner|lead|name|person/i, 'user'], [/\bid\b|code|number/i, 'id'], [/web|url|site|lang/i, 'globe'], [/status|state/i, 'check-circle'],
];
/** Field icon: the one chosen for it, else a guess from its label, else a tag. */
export const iconFor = (f: { label: string; icon?: string }) =>
  f.icon && findIcon(f.icon) ? f.icon : ICON_RULES.find(([re]) => re.test(f.label))?.[1] ?? 'tag';

export interface ShortCardConfig {
  title: string; fields: ShortCardField[]; linkLabel: string;
  design?: CardDesign;
  /** second line under the title, e.g. a role - can use {{bindings}} */
  subtitle?: string;
  /** photo URL or {{binding}} */
  image?: string;
  /** what sits next to the title: auto = the photo if there is one, else nothing */
  media?: CardMedia;
  /** icon for media = 'icon' (default: the first field's icon) - any name from the icon set */
  mediaIcon?: string;
  /** Custom design: which starter layout it was built from */
  customStarter?: CardStarter;
  /** (older cards) tags */
  tags?: string;
  /** accent colour of the ready-made designs */
  accent?: string;
  /** Custom design: the card's own free-form element tree (same elements as the page builder) */
  layout?: BuilderElement[];
  /** older cards: classes per part + CSS for the card (no longer edited) */
  classes?: string; style?: string; titleClass?: string; rowClass?: string; labelClass?: string; valueClass?: string; linkClass?: string;
}
export type CardDesignKey = 'classes' | 'style' | 'titleClass' | 'rowClass' | 'labelClass' | 'valueClass' | 'linkClass';

export const SHORT_CARD_MAX_FIELDS = 6;
/** The card fills its container (width: 100%) but never grows past this. */
export const SHORT_CARD_MAX_WIDTH = 400;

/** "staffId" -> "Staff Id", "transfer-staff" -> "Transfer Staff" */
export function humanize(s: string): string {
  return s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_.]+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
}

export const defaultCard = (pageId: string): ShortCardConfig => ({ title: humanize(pageId), fields: [], linkLabel: 'View details' });

export interface FieldOption { path: string; value: string }
const isScalar = (v: any) => ['string', 'number', 'boolean'].includes(typeof v);
const BINDING = /\{\{\s*([\w.]+)\s*\}\}/g;

/** Data paths the main page actually uses. A binding inside a loop, e.g. member.lastName, is mapped back to the
 *  real data path it reads on the first item (staff.0.lastName) so it can be used outside the loop. */
function usedPaths(list: BuilderElement[], aliases: Record<string, string>, out: Set<string>) {
  for (const e of list) {
    const al = e.repeat?.source ? { ...aliases, [e.repeat.as || 'item']: e.repeat.source + '.0' } : aliases;
    const strings = [e.content, ...Object.values(e.props ?? {}).filter(v => typeof v === 'string')] as (string | undefined)[];
    for (const str of strings) {
      if (!str) continue;
      for (const m of str.matchAll(BINDING)) {
        const root = m[1].split('.')[0];
        out.add(al[root] ? al[root] + m[1].slice(root.length) : m[1]);
      }
    }
    if (e.children) usedPaths(e.children, al, out);
  }
}

/** Every scalar leaf of the data (arrays: first 3 items), depth-limited so huge payloads stay cheap. */
function flatten(o: any, prefix: string, out: FieldOption[], depth = 0) {
  if (out.length > 300 || depth > 5) return;
  if (Array.isArray(o)) { o.slice(0, 3).forEach((v, i) => flatten(v, prefix ? `${prefix}.${i}` : String(i), out, depth + 1)); return; }
  if (o && typeof o === 'object') { for (const [k, v] of Object.entries(o)) flatten(v, prefix ? `${prefix}.${k}` : k, out, depth + 1); return; }
  if (isScalar(o) && prefix) out.push({ path: prefix, value: String(o) });
}

export function listFieldPaths(schema: BuilderElement[], data: Record<string, any>): { used: FieldOption[]; other: FieldOption[] } {
  const set = new Set<string>(); usedPaths(schema, {}, set);
  const used: FieldOption[] = [];
  for (const path of set) { const v = getPath(data, path); if (isScalar(v)) used.push({ path, value: String(v) }); }
  const usedSet = new Set(used.map(u => u.path));
  const all: FieldOption[] = []; flatten(data, '', all);
  return { used, other: all.filter(f => !usedSet.has(f.path)) };
}
