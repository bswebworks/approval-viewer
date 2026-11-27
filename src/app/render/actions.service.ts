// COPIED from html-page-builder/src/app/actions.service.ts by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { Injectable, signal } from '@angular/core';
import { BuilderElement, startsHidden } from './model';
import { find } from './tree';

/** Runtime state for element actions (Preview mode in the builder, and the /render page):
 *  which elements are currently shown/hidden and which popups are open. Nothing here is saved - it is
 *  reset whenever Preview is switched on/off or a page is (re)loaded. Popups are simply elements that
 *  start hidden; "open popup" shows one, "close popup" hides it. */
@Injectable({ providedIn: 'root' })
export class ActionRuntime {
  /** the element tree actions look targets up in (the builder's page, or the render page's schema) */
  root = signal<BuilderElement[]>([]);
  /** where "Scroll to" looks for its target - the renderer's own host, so embedded pages don't reach into each other */
  scope: ParentNode = document;
  /** id -> hidden? (overrides the element's starting state) */
  private state = signal<Record<string, boolean>>({});

  private onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') this.closePopups(); };   // Esc closes popups
  constructor() { document.addEventListener('keydown', this.onKey); }
  /** called by Angular when a renderer that provides its own instance is destroyed */
  ngOnDestroy() { document.removeEventListener('keydown', this.onKey); }
  reset() { this.state.set({}); }
  isHidden(e: BuilderElement) { return this.state()[e.id] ?? startsHidden(e); }
  private set(id: string, hidden: boolean) { this.state.set({ ...this.state(), [id]: hidden }); }
  private el(id?: string) { return id ? find(this.root(), id)?.el ?? null : null; }

  /** Hide every open popup (used by "Close popup" with no target, the × button and the backdrop). */
  closePopups(id?: string) {
    if (id) { this.set(id, true); return; }
    const next = { ...this.state() };
    for (const k of Object.keys(next)) if (this.el(k)?.type === 'popup') next[k] = true;
    this.state.set(next);
  }

  /** Runs the element's on-click action. Returns true if it had one (so the click shouldn't bubble further). */
  run(e: BuilderElement): boolean {
    const a = e.action;
    if (!a?.type) return false;
    const t = this.el(a.target);
    switch (a.type) {
      case 'toggle': if (t) this.set(t.id, !this.isHidden(t)); break;
      case 'show': if (t) this.set(t.id, false); break;
      case 'hide': if (t) this.set(t.id, true); break;
      case 'open-popup': if (t) { this.closePopups(); this.set(t.id, false); } break;
      case 'close-popup': this.closePopups(t?.id); break;
      case 'scroll': if (t) this.scope.querySelector(`[data-id="${t.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
      case 'url': if (a.url) window.open(a.url, a.newTab ? '_blank' : '_self'); break;
    }
    return true;
  }
}
