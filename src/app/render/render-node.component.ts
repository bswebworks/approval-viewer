// COPIED from html-page-builder/src/app/render-node.component.ts by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { Component, ElementRef, Input, signal, inject } from '@angular/core';
import { ActionRuntime } from './actions.service';
import { DomSanitizer } from '@angular/platform-browser';
import { ViewportService } from './viewport.service';
import { BuilderElement, REGISTRY, exportClasses, expandRepeats, interpolate, scopedElement, styleMap, withRepeatIndex } from './model';

/**
 * Pure, read-only-except-for-tabs/accordion recursive renderer: BuilderElement + a data scope -> real HTML,
 * with `repeat` loops and {{dot.path}} bindings resolved. No BuilderStore, no drag/drop, no selection - safe
 * to drop into any page. Tab switching and accordion open/close work locally (no backend round-trip needed).
 *
 * <app-render-node *ngFor="let n of nodes" [el]="n.el" [scope]="n.scope" />
 */
@Component({
  selector: 'app-render-node',
  standalone: true,
  imports: [RenderNodeComponent],
  host: { '[class]': 'cls()', '[style]': 'sty()', '[attr.data-id]': 'el.id', '(click)': 'click($event)' },
  template: `
    @if (def.textLeaf) {
      <span class="inner">{{ content() }}</span>
    } @else if (def.allow) {
      @if (el.type === 'tabs') {
        <div class="tab-heads">
          @for (t of el.children; track t.id) {
            <span class="tab-head-static" [class.active]="t.id === activeTab()" (click)="setActive(t.id, $event)">{{ t.props?.['title'] ?? 'Tab' }}</span>
          }
        </div>
      }
      @if (el.type === 'popup') {
        <div class="pp-head"><span class="pp-title">{{ resolvedProp('title') }}</span>
          <button class="pp-x" title="Close" (click)="rt.closePopups(el.id); $event.stopPropagation()">×</button></div>
        <div class="drop pp-body">
          @for (k of kids(); track k.el.id + '_' + k.ri) { <app-render-node [el]="k.el" [scope]="k.scope" /> }
        </div>
      }
      @if (el.type === 'accordion-item') {
        <div class="acc-head" (click)="toggleOpen($event)"><span class="chev">{{ isOpen() ? '▾' : '▸' }}</span><span class="acc-title">{{ resolvedProp('title') }}</span></div>
      }
      @if (isOpen() && el.type !== 'popup') {
        @for (k of kids(); track k.el.id + '_' + k.ri) {
          @if (!(k.el.type === 'tab-item' && k.el.id !== activeTab())) {
            <app-render-node [el]="k.el" [scope]="k.scope" />
          }
        }
      }
    } @else {
      <div class="inner" [innerHTML]="html()"></div>
    }
  `,
})
export class RenderNodeComponent {
  @Input({ required: true }) el!: BuilderElement;
  @Input() scope: Record<string, any> = {};
  private san = inject(DomSanitizer);
  private vp = inject(ViewportService);
  rt = inject(ActionRuntime);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private activeOverride = signal<string | null>(null);
  private openOverride = signal<boolean | null>(null);

  get def() { return REGISTRY[this.el.type]; }
  cls() {
    const hidden = this.rt.isHidden(this.el);
    return ['el', 'el-' + this.el.type, ...exportClasses(this.el), hidden ? 'rt-hidden' : '', this.el.type === 'popup' && !hidden ? 'pp-open' : '', this.el.action?.type ? 'has-action' : ''].join(' ');
  }
  click(ev: Event) {
    if (this.el.type === 'popup' && ev.target === this.host.nativeElement) { this.rt.closePopups(this.el.id); ev.stopPropagation(); return; }   // backdrop
    if (this.rt.run(this.el)) { ev.stopPropagation(); ev.preventDefault(); }
  }
  sty() { return styleMap(this.el, true, this.vp.bp()); }
  content() { return interpolate(this.el.content ?? '', this.scope); }
  resolvedProp(k: string) { return interpolate(this.el.props?.[k] ?? '', this.scope); }
  isOpen() { return this.el.type !== 'accordion-item' || (this.openOverride() ?? this.el.props?.['open'] !== 'false'); }
  toggleOpen(ev: Event) { ev.stopPropagation(); this.openOverride.set(!this.isOpen()); }
  activeTab() { return this.activeOverride() ?? this.el.props?.['active'] ?? this.el.children?.[0]?.id; }
  setActive(id: string, ev: Event) { ev.stopPropagation(); this.activeOverride.set(id); }
  kids() { return withRepeatIndex(expandRepeats(this.el.children ?? [], this.scope)); }
  html() {
    const se = scopedElement(this.el, this.scope);
    return this.san.bypassSecurityTrustHtml(this.def.inner ? this.def.inner(se) : se.content ?? '');
  }
}

