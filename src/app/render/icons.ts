// COPIED from html-page-builder/src/app/icons.ts by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/** One icon from any set. Built-in icons are 24x24 line icons (stroke); IcoMoon icons are filled paths. */
export interface IconDef { name: string; paths: string[]; viewBox: string; mode: 'stroke' | 'fill'; set: string }

const BUILTIN_PATHS: Record<string, string> = {
  building: 'M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 9h4a1 1 0 0 1 1 1v11M2 21h20M8 7h2M8 11h2M8 15h2M11 7h1M11 11h1M11 15h1',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M22 19v-1a4 4 0 0 0-3-3.87M16 4.13a3 3 0 0 1 0 5.74',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  calendar: 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 10h18M8 3v4M16 3v4',
  briefcase: 'M3 8h18v12H3zM8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  phone: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  money: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 9v.01M18 15v.01',
  user: 'M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  id: 'M3 5h18v14H3zM7 15h4M7 11h2M15 10a2 2 0 1 0 0-.01M13.5 15h3',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  check: 'M20 6L9 17l-5-5',
  'check-circle': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 12l3 3 5-6',
  tag: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.5 7.5v.01',
  plane: 'M10.5 13.5L3 11l1.5-1.5 7 1 4-4.5c.8-.8 2.2-.8 2.5 0 .3.3.3 1.7-.5 2.5l-4.5 4 1 7L13 21l-2.5-7.5zM6 18l2-2',
  umbrella: 'M3 12a9 9 0 0 1 18 0zM12 12v6a2 2 0 0 0 4 0M12 3v1',
  bus: 'M5 17V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v11zM5 11h14M8 20v-3M16 20v-3M8 14.5h.01M16 14.5h.01',
  car: 'M5 16V12l2-5h10l2 5v4zM3 12h18M7 19v-3M17 19v-3M7.5 13.5h.01M16.5 13.5h.01',
  route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 8h.01',
  alert: 'M12 3l10 18H2zM12 10v4M12 17h.01',
  doc: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
  home: 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z',
  arrow: 'M4 12h15M13 6l6 6-6 6',
};
const BUILTIN: IconDef[] = Object.entries(BUILTIN_PATHS).map(([name, d]) => ({ name, paths: [d], viewBox: '0 0 24 24', mode: 'stroke', set: 'Built-in' }));

/** Reads an IcoMoon "selection.json" (IcoMoon app -> Generate Font / SVG -> Download -> selection.json). */
export function parseIcoMoon(json: string | any): IconDef[] {
  const sel = typeof json === 'string' ? JSON.parse(json) : json;
  const h = sel?.height ?? 1024;
  return (sel?.icons ?? []).map((it: any) => ({
    name: String(it.properties?.name ?? it.icon?.tags?.[0] ?? 'icon').split(',')[0].trim(),
    paths: it.icon?.paths ?? [],
    viewBox: `0 0 ${it.icon?.width ?? h} ${h}`,
    mode: 'fill' as const, set: 'IcoMoon',
  })).filter((i: IconDef) => i.paths.length);
}

/** All icons you can pick: the shared IcoMoon set first (from the server's theme), then the built-in set.
 *  Same-name icons: IcoMoon wins. */
export const iconSet = signal<IconDef[]>([...BUILTIN]);
/** Installs the shared IcoMoon set (null = built-in icons only). Called by ThemeService after login / on share pages. */
export function setSharedIcons(selection: any | null) {
  let icons: IconDef[] = [];
  try { icons = selection ? parseIcoMoon(selection) : []; } catch { icons = []; }
  iconSet.set([...icons, ...BUILTIN]);
}
/** Set by ThemeService for admins only: uploading / removing the shared icon set. null = the picker hides those buttons. */
export const iconAdmin = signal<{ upload(text: string): Promise<number>; clear(): Promise<void> } | null>(null);
export const findIcon = (name?: string | null) => (name ? iconSet().find(i => i.name === name) : undefined);

/** Inline SVG markup for an icon - used by the Icon element (canvas, render page, HTML export) and the card designs. */
export function iconSvg(name: string | undefined, size = 24, color = 'currentColor'): string {
  const i = findIcon(name) ?? findIcon('star')!;
  const paint = i.mode === 'fill' ? `fill="${color}"` : `fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${i.viewBox}" width="${size}" height="${size}" ${paint} aria-hidden="true" style="display:block">` +
    i.paths.map(d => `<path d="${d}"/>`).join('') + `</svg>`;
}

/** <app-icon name="calendar" [size]="20" color="#1f5eff" /> */
@Component({
  selector: 'app-icon', standalone: true,
  host: { style: 'display:inline-flex;flex:none;line-height:0' },
  template: `<span [innerHTML]="svg()"></span>`,
})
export class IconComponent {
  @Input() name?: string;
  @Input() size = 20;
  @Input() color = 'currentColor';
  private san = inject(DomSanitizer);
  private key = ''; private safe: SafeHtml = '';
  svg() {
    const k = `${this.name}|${this.size}|${this.color}|${iconSet().length}`;
    if (k !== this.key) { this.key = k; this.safe = this.san.bypassSecurityTrustHtml(iconSvg(this.name, this.size, this.color)); }
    return this.safe;
  }
}

/** Visual icon chooser: current icon + a searchable grid of every available icon (IcoMoon + built-in). */
@Component({
  selector: 'app-icon-picker', standalone: true, imports: [IconComponent],
  template: `
    <div class="ip">
      <button type="button" class="ip-cur" (click)="open.set(!open())">
        <app-icon [name]="value || auto" [size]="18" />
        <span>{{ value || (allowAuto ? 'Auto' + (auto ? ' · ' + auto : '') : 'Choose…') }}</span><i>▾</i>
      </button>
      @if (open()) {
        <div class="ip-pop">
          <input type="search" placeholder="Search icons…" [value]="q()" (input)="q.set($any($event.target).value)">
          <div class="ip-grid">
            @if (allowAuto) { <button type="button" class="ip-auto" [class.on]="!value" (click)="pick('')" title="Pick automatically from the label">Auto</button> }
            @for (i of list(); track i.set + ':' + i.name) {
              <button type="button" [class.on]="i.name === value" (click)="pick(i.name)" [title]="i.name + ' · ' + i.set"><app-icon [name]="i.name" [size]="20" /></button>
            }
            @if (!list().length) { <span class="ip-none">No icon matches.</span> }
          </div>
          <div class="ip-foot">
            <span>{{ total() }} icons{{ hasIcoMoon() ? ' (IcoMoon + built-in)' : '' }}</span>
            @if (admin()) {
              <label class="ip-imp" title="IcoMoon app -> Generate SVG/Font -> Download -> selection.json. Shared with every user.">Import IcoMoon…<input type="file" accept=".json,application/json" (change)="importFile($event)"></label>
              @if (hasIcoMoon()) { <button type="button" class="ip-clear" (click)="clear()">Remove IcoMoon</button> }
            }
          </div>
          @if (msg()) { <div class="ip-msg">{{ msg() }}</div> }
        </div>
      }
    </div>`,
})
export class IconPickerComponent {
  @Input() value = '';
  /** shows an "Auto" choice (empty value) - e.g. a card field whose icon follows its label */
  @Input() allowAuto = false;
  /** the icon "Auto" currently resolves to, shown for clarity */
  @Input() auto = '';
  @Output() valueChange = new EventEmitter<string>();
  open = signal(false); q = signal(''); msg = signal('');
  total = computed(() => iconSet().length);
  hasIcoMoon = computed(() => iconSet().some(i => i.set === 'IcoMoon'));
  list = computed(() => { const q = this.q().trim().toLowerCase(); return iconSet().filter(i => !q || i.name.toLowerCase().includes(q)).slice(0, 400); });
  admin = iconAdmin;
  pick(name: string) { this.valueChange.emit(name); this.open.set(false); }
  importFile(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0], a = iconAdmin(); if (!f || !a) return;
    this.msg.set('Uploading…');
    f.text().then(t => a.upload(t)).then(n => this.msg.set(`Imported ${n} IcoMoon icons for everyone ✓`)).catch((e: any) => this.msg.set(e?.message ?? 'Import failed'));
  }
  clear() { iconAdmin()?.clear().then(() => this.msg.set('IcoMoon icons removed - built-in icons only.')).catch((e: any) => this.msg.set(e?.message ?? 'Failed')); }
}
