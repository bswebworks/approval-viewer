// COPIED from html-page-builder/src/app/model.ts by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { emulateBpClasses } from './responsive-classes';
import { iconSvg } from './icons';
export type BP = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export const BPS: BP[] = ['xs', 'sm', 'md', 'lg', 'xl'];

// ---------------------------------------------------------------------------
// Breakpoints / device preview. Boosted switches layouts on VIEWPORT media queries, which a narrow editor frame
// can't trigger - so the editor (and render page) resolve the active breakpoint themselves and apply column
// widths inline. Same rule everywhere: below `md` the stacked 12-col span applies, from `md` up the free-% width wins.
// ---------------------------------------------------------------------------
export const BP_MIN: Record<BP, number> = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200 };
export const bpFor = (w: number): BP => (w >= 1200 ? 'xl' : w >= 992 ? 'lg' : w >= 768 ? 'md' : w >= 576 ? 'sm' : 'xs');

export type DeviceId = 'mobile' | 'tablet' | 'medium' | 'large';
export interface DeviceDef { id: DeviceId; label: string; width: number | null }   // width null = fluid
export const DEVICES: DeviceDef[] = [
  { id: 'mobile', label: 'Mobile', width: 375 },
  { id: 'tablet', label: 'Tablet', width: 768 },
  { id: 'medium', label: 'Medium', width: 1024 },
  { id: 'large', label: 'Large desktop', width: null },
];
export const LARGE_MAX_WIDTH = 1440;

export interface BuilderElement {
  id: string;
  type: string;
  children?: BuilderElement[];
  content?: string;
  classes?: string[];
  styles?: Record<string, string>;
  responsive?: Partial<Record<BP, number | string>>;
  props?: Record<string, any>;
  locked?: boolean;
  /** Turns this element into a template repeated once per item of an array found at `source` in the
   *  current data scope (dot-path, e.g. "products" or "page.items"). Each copy gets `as` (default "item")
   *  and "index" added to its scope, so children can bind with {{item.name}}, {{index}}, etc. */
  repeat?: { source: string; as?: string };
  /** What happens when this element is clicked (Preview mode, render page, exported HTML). */
  action?: ElementAction;
}

export type ActionType = 'toggle' | 'show' | 'hide' | 'open-popup' | 'close-popup' | 'scroll' | 'url';
export interface ElementAction { type: ActionType | ''; target?: string; url?: string; newTab?: boolean }
export const ACTION_TYPES: { id: ActionType; label: string; needs: 'element' | 'popup' | 'popup?' | 'url' }[] = [
  { id: 'toggle', label: 'Toggle (show / hide) an element', needs: 'element' },
  { id: 'show', label: 'Show an element', needs: 'element' },
  { id: 'hide', label: 'Hide an element', needs: 'element' },
  { id: 'open-popup', label: 'Open popup', needs: 'popup' },
  { id: 'close-popup', label: 'Close popup', needs: 'popup?' },
  { id: 'scroll', label: 'Scroll to an element', needs: 'element' },
  { id: 'url', label: 'Open URL', needs: 'url' },
];
/** Popups always start hidden; any other element can be set to start hidden (until an action shows it). */
export const startsHidden = (e: BuilderElement) => e.type === 'popup' || e.props?.['startHidden'] === 'true';

/** One registry entry = one element type. Add a `def(...)` line to add a new element - no if/else anywhere else. */
export interface ElementDef {
  type: string; category: string; label: string; icon: string;
  tag: string;             // tag used in exported HTML
  cls: string;             // builder/Boosted classes
  allow?: string[];        // present => container-type; lists allowed child types
  containerType?: boolean; // marker: fill `allow` with every visible type in the post-pass below
  hidden?: boolean;        // not shown in the left palette (internal sub-parts, e.g. accordion items)
  textLeaf?: boolean;      // directly, inline editable on the canvas via its `content`
  content?: string;
  prop?: string;           // main editable prop (src / href)
  defaultProps?: Record<string, any>;
  styles?: Record<string, string>;
  inner?: (e: BuilderElement) => string;   // static leaf markup
  attrs?: (e: BuilderElement) => string;   // extra tag attributes
}

export const REGISTRY: Record<string, ElementDef> = {};
/** Fallback used if a saved element's `type` isn't in the current registry (e.g. old data from a
 *  previous version of the app) - renders as a plain, harmless div instead of throwing and breaking
 *  the whole render tree. */
const FALLBACK_DEF: ElementDef = { type: '_unknown', category: '', label: 'Unknown element', icon: '?', tag: 'div', cls: '' };
export const defOf = (type: string): ElementDef => REGISTRY[type] ?? FALLBACK_DEF;
const def = (type: string, category: string, label: string, icon: string, tag: string, cls: string, o: Partial<ElementDef> = {}) =>
  (REGISTRY[type] = { type, category, label, icon, tag, cls, ...o });
const esc = (v: any) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
const F = (l: string, c: string) => `<label class="form-label">${l}</label>${c}`;
const IMG = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200'><rect width='100%' height='100%' fill='%23dfe3ec'/><text x='50%' y='50%' text-anchor='middle' fill='%238a93a6' font-size='20'>Image</text></svg>";

def('container', 'Layout', 'Container', '▣', 'div', 'container', { containerType: true });
def('div', 'Layout', 'Div', '▢', 'div', '', { containerType: true });   // plain wrapper: no default look, style it with Boosted classes
def('row', 'Layout', 'Row', '☰', 'div', 'row', { allow: ['column'] });   // anything non-column dropped here is auto-wrapped in a column
def('column', 'Layout', 'Column', '▥', 'div', '', { containerType: true });
def('box', 'Layout', 'Box', '☐', 'div', 'box', { containerType: true });
def('popup', 'Layout', 'Popup', '⧉', 'div', 'pb-dialog', { containerType: true });   // hidden on the page until an "Open popup" action shows it
def('spacer', 'Layout', 'Spacer', '↕', 'div', 'spacer', { styles: { height: '32px' } });
def('divider', 'Layout', 'Divider', '―', 'div', 'divider');
def('heading', 'Content', 'Heading', 'H', 'h2', 'h2', { content: 'Heading', textLeaf: true });
def('text', 'Content', 'Text', 'T', 'div', 'text', { content: 'Text block', textLeaf: true });
def('paragraph', 'Content', 'Paragraph', '¶', 'p', '', { content: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.', textLeaf: true });
def('link', 'Content', 'Link', '🔗', 'a', '', { content: 'Link', textLeaf: true, prop: 'href', attrs: e => ` href="${e.props?.['href'] ?? '#'}"` });
def('button', 'Content', 'Button', '▭', 'button', 'btn btn-primary', { content: 'Button', textLeaf: true, attrs: () => ' type="button"' });
def('image', 'Media', 'Image', '🖼', 'div', '', { prop: 'src', inner: e => `<img class="img-fluid" alt="" src="${e.props?.['src'] || IMG}">` });
// Icon from the icon set (IcoMoon when imported, else built-in): props icon / size (px) / color - all can use {{bindings}}
def('icon', 'Media', 'Icon', '★', 'span', 'pb-icon', { inner: e => iconSvg(e.props?.['icon'] || 'star', Number(e.props?.['size']) || 24, e.props?.['color'] || 'currentColor') });
def('video', 'Media', 'Video', '▶', 'div', '', { prop: 'src', inner: e => `<video class="w-100" controls src="${e.props?.['src'] ?? ''}"></video>` });
def('list', 'Data', 'List', '≣', 'ul', 'list-group', { allow: ['list-item'] });
def('list-item', 'Data', 'List Item', '•', 'li', 'list-group-item', { hidden: true, textLeaf: true, content: 'List item' });
def('table', 'Data', 'Table', '▦', 'table', 'table', { allow: ['table-head', 'table-body', 'table-row'] });   // table-row: older pages without thead/tbody
def('table-head', 'Data', 'Table Head', '▀', 'thead', '', { hidden: true, allow: ['table-row'] });
def('table-body', 'Data', 'Table Body', '▄', 'tbody', '', { hidden: true, allow: ['table-row'] });
def('table-row', 'Data', 'Table Row', '▤', 'tr', '', { hidden: true, allow: ['table-cell', 'table-header-cell'] });
/** colspan of a table cell (merged cells span 2+ columns); 1 for everything else */
export const cellSpan = (e: BuilderElement) => Math.max(1, Math.floor(Number(e.props?.['colspan'] ?? 1)) || 1);
const spanAttr = (e: BuilderElement) => (cellSpan(e) > 1 ? ` colspan="${cellSpan(e)}"` : '');
def('table-header-cell', 'Data', 'Header Cell', '▪', 'th', '', { hidden: true, containerType: true, attrs: spanAttr });
def('table-cell', 'Data', 'Table Cell', '▫', 'td', '', { hidden: true, containerType: true, attrs: spanAttr });
export const TABLE_PARTS = ['table', 'table-head', 'table-body', 'table-row', 'table-header-cell', 'table-cell'];
export const isCellType = (t: string) => t === 'table-cell' || t === 'table-header-cell';
def('card', 'Data', 'Card', '🃏', 'div', 'card card-body', { containerType: true });
def('accordion', 'Data', 'Accordion', '☷', 'div', 'accordion', { allow: ['accordion-item'] });
def('accordion-item', 'Data', 'Accordion Item', '▸', 'div', 'accordion-item', { containerType: true, hidden: true, defaultProps: { title: 'Accordion Item', open: 'true' } });
def('tabs', 'Data', 'Tabs', '⊟', 'div', 'tabs', { allow: ['tab-item'] });
def('tab-item', 'Data', 'Tab', '▸', 'div', 'tab-pane', { containerType: true, hidden: true, defaultProps: { title: 'Tab' } });
def('form', 'Forms', 'Form', '▤', 'form', '', { containerType: true });
def('input', 'Forms', 'Input', '⌸', 'div', 'mb-3', { inner: () => F('Label', '<input class="form-control" placeholder="Text input">') });
def('textarea', 'Forms', 'Textarea', '▭', 'div', 'mb-3', { inner: () => F('Label', '<textarea class="form-control" rows="3"></textarea>') });
def('select', 'Forms', 'Select', '▾', 'div', 'mb-3', { inner: () => F('Label', '<select class="form-select"><option>Option 1</option><option>Option 2</option></select>') });
const flag = (e: BuilderElement, k: string) => (e.props?.[k] === 'true' ? ` ${k}` : '');
def('checkbox', 'Forms', 'Checkbox', '☑', 'div', 'form-check', { content: 'Checkbox',
  inner: e => `<input type="checkbox" class="form-check-input"${flag(e, 'disabled')}${flag(e, 'checked')}><label class="form-check-label">${esc(e.content)}</label>` });
def('radio', 'Forms', 'Radio', '◉', 'div', 'form-check', { content: 'Radio',
  inner: e => `<input type="radio" class="form-check-input"${flag(e, 'disabled')}${flag(e, 'checked')}><label class="form-check-label">${esc(e.content)}</label>` });
def('date', 'Forms', 'Date', '📅', 'div', 'mb-3', { inner: () => F('Date', '<input type="date" class="form-control">') });
def('submit', 'Forms', 'Submit Button', '✔', 'button', 'btn btn-primary', { content: 'Submit', textLeaf: true, attrs: () => ' type="submit"' });

// Form elements are no longer offered (palette / "+ Add element" menus); their definitions stay so pages that
// already contain them (incl. the sample templates) still render and can be edited or deleted.
for (const d of Object.values(REGISTRY)) if (d.category === 'Forms') d.hidden = true;

/** Every non-hidden type. Containers marked `containerType` accept ALL of these - the palette (or drag & drop)
 *  never gets "rejected"; only Row/Accordion/Tabs keep a restricted, structural child list. */
export const ALL_TYPES = Object.keys(REGISTRY).filter(t => !REGISTRY[t].hidden);
for (const d of Object.values(REGISTRY)) if (d.containerType) d.allow = ALL_TYPES;
export const ROOT_ALLOW = ALL_TYPES;

export const kebab = (s: string) => s.replace(/[A-Z]/g, m => '-' + m.toLowerCase());

// ---------------------------------------------------------------------------
// Per-device custom CSS. "All devices" lives in props.customCss; each device has its own props['customCss.<device>']
// that applies ONLY on that device (exact range, not mobile-first) on top of the All-devices CSS.
// ---------------------------------------------------------------------------
export type CssDevice = 'mobile' | 'tablet' | 'medium' | 'large';
export const CSS_DEVICES: { id: CssDevice; label: string; range: string; media: string }[] = [
  { id: 'mobile', label: 'Mobile', range: 'below 768px', media: '(max-width:767.98px)' },
  { id: 'tablet', label: 'Tablet', range: '768–991px', media: '(min-width:768px) and (max-width:991.98px)' },
  { id: 'medium', label: 'Medium', range: '992–1199px', media: '(min-width:992px) and (max-width:1199.98px)' },
  { id: 'large', label: 'Large', range: '1200px and up', media: '(min-width:1200px)' },
];
export const cssDeviceOf = (bp: BP): CssDevice => (bp === 'xs' || bp === 'sm' ? 'mobile' : bp === 'md' ? 'tablet' : bp === 'lg' ? 'medium' : 'large');
export const cssKey = (d: CssDevice | 'all') => (d === 'all' ? 'customCss' : 'customCss.' + d);

export function parseDecl(css = ''): Record<string, string> {
  const o: Record<string, string> = {};
  if (css.includes('{')) return o;               // full rule blocks are injected as a stylesheet instead, see collectCss()
  css.split(';').forEach(p => { const i = p.indexOf(':'); if (i > 0) o[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  return o;
}

/** builder classes + Boosted grid classes + user classes - user classes never overwrite the others */
export function exportClasses(e: BuilderElement, bp?: BP): string[] {
  const r = e.responsive ?? {};
  const col = e.type === 'column' ? BPS.map(b => r[b] == null ? '' : b === 'xs' ? `col-${r[b]}` : `col-${b}-${r[b]}`) : [];
  const all = [REGISTRY[e.type].cls, ...col, ...(e.classes ?? [])].filter(Boolean);
  return bp ? emulateBpClasses(all.flatMap(c => c.split(/\s+/)).filter(Boolean), bp) : all;   // bp = editor frame: emulate media queries
}

/** Column span in effect at `bp`, cascading mobile-first exactly like Boosted's col-* classes. */
export function colSpan(e: BuilderElement, bp: BP): number | 'auto' | null {
  let n: number | 'auto' | null = null;
  for (const b of BPS) {
    if (BP_MIN[b] > BP_MIN[bp]) break;
    const v = e.responsive?.[b];
    if (v === 'auto') n = 'auto';
    else if (v != null && v !== '' && !isNaN(Number(v))) n = Number(v);
  }
  return n;
}
/** Width (%) in effect at `bp`; null = leave it to the CSS classes (e.g. col-md-auto). */
export function colPercent(e: BuilderElement, bp: BP): number | null {
  const free = parseFloat(e.styles?.['width'] ?? '');
  const span = colSpan(e, bp);
  if (!isNaN(free) && (BP_MIN[bp] >= BP_MIN.md || span == null)) return free;
  return typeof span === 'number' ? span / 12 * 100 : null;
}

/** Container-type elements render as an outer wrapper (the flex item) plus an inner `.drop` box (the visible box AND
 *  the real drop target). Classes that size/position the flex item (col-*, offset-*, order-*, w-*, d-none...) belong on
 *  the wrapper; everything else (row, container, card, p-3, border, d-flex, gap-3, fw-bold...) belongs on the inner box,
 *  which is what corresponds to the single element in the exported HTML. */
const HOST_CLASS = /^(col($|-)|offset-|order-|w-|mw-|flex-(fill|grow|shrink)|align-self-|d-((sm|md|lg|xl|xxl)-)?none$)/;
export const splitClasses = (list: string[]) => ({
  host: list.filter(c => HOST_CLASS.test(c)),
  drop: list.filter(c => !HOST_CLASS.test(c)),
});

/** Effective style (kebab-case). `defaults` adds canvas-only visual defaults (flex layout, box look) so an
 *  untouched element still looks right; export always passes defaults=false and relies on the exported stylesheet. */
export function styleMap(e: BuilderElement, defaults: boolean, bp?: BP): Record<string, string> {
  const o: Record<string, string> = {};
  if (defaults) {
    if (e.type === 'row') Object.assign(o, { display: 'flex', 'flex-wrap': 'wrap' });
    if (e.type === 'column') Object.assign(o, { flex: '0 0 auto' });
    if (e.type === 'box') Object.assign(o, { padding: '16px', background: '#f4f6fb', border: '1px solid #dde2ee', 'border-radius': '8px', 'min-height': '90px' });
    if (e.type === 'container') Object.assign(o, { width: '100%', 'max-width': '1140px', margin: '0 auto', padding: '16px' });
    // table parts: cells sit side by side, and row/table keep a small padding so they stay clickable once filled
    if (e.type === 'table' || e.type === 'table-head' || e.type === 'table-body') Object.assign(o, { padding: '6px', display: 'flex', 'flex-direction': 'column', gap: '4px' });
    if (e.type === 'table-head') Object.assign(o, { 'font-weight': '700', 'border-bottom': '2px solid #c3c9d6' });

    if (e.type === 'table-row') Object.assign(o, { padding: '6px', display: 'flex', gap: '4px' });
    // a merged cell (colspan N) takes N shares of the row's width, so columns still line up across rows
    if (e.type === 'table-cell' || e.type === 'table-header-cell') { const n = cellSpan(e); Object.assign(o, { flex: `${n} ${n} 0`, 'min-width': '0', 'overflow-wrap': 'anywhere', padding: '6px', 'min-height': '36px' }); }
    if (e.type === 'accordion-item')Object.assign(o, { padding: '10px', border: '1px solid #e1e5ee', 'border-radius': '8px', 'margin-bottom': '8px' });
  }
  Object.assign(o, REGISTRY[e.type].styles);
  for (const [k, v] of Object.entries(e.styles ?? {})) o[kebab(k)] = v;
  if (bp && e.type === 'column') {          // responsive width for the active breakpoint (editor frame / real viewport)
    const pct = colPercent(e, bp);
    if (pct != null) { o['width'] = Math.round(pct * 100) / 100 + '%'; o['flex'] = '0 0 auto'; }
  }
  Object.assign(o, parseDecl(e.props?.['customCss']));
  if (bp) Object.assign(o, parseDecl(e.props?.[cssKey(cssDeviceOf(bp))]));   // this device's own CSS wins
  return o;
}

/** Style keys that must stay on the outer (flex-item / positioned) host element. Everything else - background,
 *  border, padding, typography, box-shadow, display/flex-wrap/gap - moves onto the actual CDK drop-list element,
 *  so the visible box and the real drop target are always the exact same rectangle (no dead-zone at the edges). */
export const HOST_KEYS = new Set([
  'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'flex', 'flex-grow', 'flex-shrink', 'flex-basis', 'position', 'top', 'right', 'bottom', 'left',
  'z-index', 'opacity', 'transform', 'order',
]);
export const splitStyle = (m: Record<string, string>) => {
  const host: Record<string, string> = {}, drop: Record<string, string> = {};
  for (const [k, v] of Object.entries(m)) (HOST_KEYS.has(k) ? host : drop)[k] = v;
  return { host, drop };
};

/** Rule-block CSS (".x { ... }") from every element. With `bp` (editor frame / render page) a device's blocks are
 *  included only when that device is active; without it (HTML export) they're wrapped in their @media query. */
export function collectCss(list: BuilderElement[], bp?: BP): string[] {
  return list.flatMap(e => {
    const out: string[] = [];
    const all = (e.props?.['customCss'] ?? '').trim();
    if (all.includes('{')) out.push(all);
    for (const d of CSS_DEVICES) {
      const v = (e.props?.[cssKey(d.id)] ?? '').trim();
      if (!v.includes('{')) continue;
      if (!bp) out.push(`@media ${d.media}{\n${v}\n}`); else if (cssDeviceOf(bp) === d.id) out.push(v);
    }
    return [...out, ...collectCss(e.children ?? [], bp)];
  }).filter(Boolean);
}

// ---------------------------------------------------------------------------
// Dynamic data: {{dot.path}} interpolation + per-element "repeat" (for loop)
// ---------------------------------------------------------------------------

/** Reads a dot-path ("item.price", "index", "products") out of a data/scope object. */
export function getPath(obj: any, path: string): any {
  if (obj == null || !path) return undefined;
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** Replaces every {{dot.path}} in a string with the matching value from `scope`. Plain strings with no
 *  `{{` are returned untouched (cheap no-op), so this is safe to call on every content/prop value. */
export function interpolate(s: string, scope: Record<string, any>): string {
  if (!s || s.indexOf('{{') === -1) return s ?? '';
  return s.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => { const v = getPath(scope, p); return v == null ? '' : String(v); });
}

/** Returns a shallow copy of `e` with `content` and every string prop resolved against `scope`.
 *  Used only for rendering (canvas preview / export / runtime); never mutates the stored element. */
export function scopedElement(e: BuilderElement, scope: Record<string, any>): BuilderElement {
  if (!scope || !Object.keys(scope).length) return e;
  const props = e.props ? Object.fromEntries(Object.entries(e.props).map(([k, v]) => [k, typeof v === 'string' ? interpolate(v, scope) : v])) : e.props;
  return { ...e, content: interpolate(e.content ?? '', scope), props };
}

/** Expands a list of (template) children into the flat list actually rendered: an element with `repeat`
 *  becomes one entry per array item (each carrying its own extended scope); everything else passes through
 *  unchanged with the parent's scope. */
export function expandRepeats(list: BuilderElement[], scope: Record<string, any>): { el: BuilderElement; scope: Record<string, any> }[] {
  const out: { el: BuilderElement; scope: Record<string, any> }[] = [];
  for (const e of list) {
    if (e.repeat?.source) {
      const items = getPath(scope, e.repeat.source);
      (Array.isArray(items) ? items : []).forEach((it, i) => out.push({ el: e, scope: { ...scope, [e.repeat!.as || 'item']: it, index: i } }));
    } else out.push({ el: e, scope });
  }
  return out;
}

/** Tags each expanded entry with `ri`: how many times its source element has already appeared (0 for the
 *  first copy). Renderers use `ri === 0` to know which copy is "the template" (editable / draggable). */
export function withRepeatIndex<T extends { el: BuilderElement }>(list: T[]): (T & { ri: number })[] {
  const counts: Record<string, number> = {};
  return list.map(k => { const n = counts[k.el.id] ?? 0; counts[k.el.id] = n + 1; return { ...k, ri: n }; });
}
