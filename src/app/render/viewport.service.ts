// COPIED from html-page-builder/src/app/viewport.service.ts by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { Injectable, computed, signal } from '@angular/core';
import { bpFor } from './model';

/** The real browser viewport's breakpoint - used by the render page so columns stack on an actual phone.
 *  (The builder uses the device frame's width instead, see BuilderStore.bp.) */
@Injectable({ providedIn: 'root' })
export class ViewportService {
  width = signal(typeof window === 'undefined' ? 1200 : window.innerWidth);
  bp = computed(() => bpFor(this.width()));
  constructor() {
    if (typeof window !== 'undefined') window.addEventListener('resize', () => this.width.set(window.innerWidth));
  }
}
