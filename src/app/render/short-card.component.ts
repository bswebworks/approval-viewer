// COPIED from html-page-builder/src/app/short-card.component.ts (ShortCardComponent only) by scripts/sync-renderer.mjs - edit it there, then re-run the sync.
import { Component, Input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { BP, expandRepeats, interpolate, withRepeatIndex } from './model';
import { emulateBpClasses } from './responsive-classes';
import { RenderNodeComponent } from './render-node.component';
import { IconComponent } from './icons';
import { DEFAULT_ACCENT, SHORT_CARD_MAX_FIELDS, SHORT_CARD_MAX_WIDTH, ShortCardConfig, ShortCardField, cardDesignOf, iconFor } from './short-card.model';

/** The card itself: width 100% of its container, capped at SHORT_CARD_MAX_WIDTH, in every design.
 *  Pure presentation - give it a config and a data object. Embed anywhere:
 *  <app-short-card [config]="cfg" [data]="record" pageId="invoice" /> */
@Component({
  selector: 'app-short-card',
  standalone: true,
  imports: [NgTemplateOutlet, RenderNodeComponent, IconComponent],
  template: `
    @switch (design()) {
      <!-- Profile: media column | name, role, divider, icon list, divider, link -->
      @case ('profile') {
        <div class="short-card scx sc-profile" [style]="cardStyle()">
          <div class="scp-grid">
            @if (media() !== 'none') { <div class="scp-media"><ng-container *ngTemplateOutlet="avatar; context: { $implicit: 92 }" /></div> }
            <div class="scp-main">
              <ng-container *ngTemplateOutlet="name" />
              <div class="scp-list">
                <ng-container *ngTemplateOutlet="empty" />
                @for (f of config.fields; track $index) {
                  <div [class]="c('scp-row', f.classes)" [title]="text(f.label) + ': ' + text(f.value)">
                    <app-icon class="sc-ic" [name]="iconOf(f)" [size]="20" />
                    <span class="sc-txt">{{ text(f.label) }}: {{ text(f.value) }}</span>
                  </div>
                }
              </div>
              <ng-container *ngTemplateOutlet="link; context: { $implicit: 'sc-more scp-more' }" />
            </div>
          </div>
        </div>
      }
      <!-- Header: tinted title band over a label / value table -->
      @case ('header') {
        <div class="short-card scx sc-head" [style]="cardStyle()">
          <div class="sch-band">
            <ng-container *ngTemplateOutlet="avatar; context: { $implicit: 52 }" />
            <div class="sc-id"><ng-container *ngTemplateOutlet="name" /></div>
          </div>
          <div class="sch-table">
            <ng-container *ngTemplateOutlet="empty" />
            @for (f of config.fields; track $index) {
              <div [class]="c('sch-row', f.classes)" [title]="text(f.label) + ': ' + text(f.value)"><span class="sc-lbl sc-txt">{{ text(f.label) }}:</span><span class="sch-v sc-txt">{{ text(f.value) }}</span></div>
            }
          </div>
          <ng-container *ngTemplateOutlet="link; context: { $implicit: 'sc-more' }" />
        </div>
      }
      <!-- Custom: free-form layout built with the page elements -->
      @default {
        <div class="short-card scx sc-free" [style]="cardStyle()">
          @if (!config.layout?.length) { <p class="sc-blank">Blank card</p> }
          @for (k of freeNodes(); track k.el.id + '_' + k.ri) { <app-render-node [el]="k.el" [scope]="k.scope" /> }
        </div>
      }
    }

    <ng-template #avatar let-size>
      @switch (media()) {
        @case ('photo') { <img class="sc-av" [src]="img()" alt="" [style.width.px]="size" [style.height.px]="size"> }
        @case ('initials') { <div class="sc-av sc-ini" [style.width.px]="size" [style.height.px]="size" [style.font-size.px]="size * .36">{{ initials() }}</div> }
        @case ('icon') { <div class="sc-av sc-badge" [style.width.px]="size" [style.height.px]="size"><app-icon [name]="badgeIcon()" [size]="size * .5" /></div> }
      }
    </ng-template>
    <ng-template #name>
      <h3 class="sc-name" [title]="text(config.title)">{{ text(config.title) }}</h3>
      @if (sub()) { <div class="sc-sub" [title]="sub()">{{ sub() }}</div> }
    </ng-template>
    <ng-template #empty>
      @if (!config.fields.length) { <p class="sc-empty">No fields yet - pick up to {{ maxFields }} from the main page.</p> }
    </ng-template>
    <ng-template #link let-cls>
      @if (config.linkLabel) {
        <div [class]="cls">
          @if (interactive && pageId) {
            <a [attr.href]="'/render/' + pageId">{{ config.linkLabel }} <app-icon class="sc-arr" name="arrow" [size]="20" /></a>
          } @else {
            <span class="sc-a">{{ config.linkLabel }} <app-icon class="sc-arr" name="arrow" [size]="20" /></span>
          }
        </div>
      }
    </ng-template>`,
  styles: [`
    :host{display:block}
    .scx{position:relative;background:#fff;border:1px solid #e3e7f0;border-radius:14px;box-shadow:0 6px 22px rgba(20,32,70,.08);overflow:hidden;
         color:#0f1729;font-size:15px;transition:transform .18s ease,box-shadow .18s ease}
    .scx:hover{transform:translateY(-2px);box-shadow:0 12px 30px rgba(20,32,70,.13)}
    .sc-name{margin:0;font-size:1.3rem;font-weight:800;line-height:1.25;letter-spacing:-.01em;color:#101a33;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .sc-sub{color:#2f3a55;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .sc-txt{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .sc-id{min-width:0;flex:1}
    .sc-lbl{color:#4b5570}
    .sc-empty{color:#8a93a6;font-size:.85rem;margin:12px 0}
    .sc-av{flex:none;border-radius:16px;object-fit:cover;background:#eef1f7}
    .sc-ini{display:grid;place-items:center;color:#fff;font-weight:800;letter-spacing:.02em;
            background:linear-gradient(135deg,var(--acc),color-mix(in srgb,var(--acc) 55%,#000))}
    .sc-badge{display:grid;place-items:center;color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,#fff)}
    .sc-ic{color:#3e4864}
    .sc-more{display:flex;justify-content:flex-end;padding:12px 18px 14px;margin:0 18px;border-top:1px solid #e8ebf2}
    .sc-more a,.sc-more .sc-a{display:inline-flex;align-items:center;gap:6px;color:var(--acc);font-weight:700;text-decoration:none;cursor:pointer}
    .sc-arr{transition:transform .15s}.sc-more a:hover .sc-arr{transform:translateX(3px)}
    /* Profile */
    .sc-profile{border-left:6px solid var(--acc)}
    .scp-grid{display:flex;gap:18px;padding:20px 20px 0 18px}
    .scp-media{flex:none;padding-bottom:16px}
    .scp-media .sc-av{border-radius:16px;height:auto!important;aspect-ratio:4/5;object-position:top}
    .scp-media .sc-badge,.scp-media .sc-ini{aspect-ratio:1;height:auto!important}
    .scp-main{flex:1;min-width:0}
    .scp-list{margin-top:10px;border-top:1px solid #e3e7ef;border-bottom:1px solid #e3e7ef;padding:6px 0}
    .scp-row{display:flex;gap:14px;align-items:center;padding:6px 0;color:#1d2640}
    .scp-more{margin:0;padding:10px 0 14px;border-top:0}
    /* Header */
    .sch-band{display:flex;gap:14px;align-items:center;margin:10px 10px 4px;padding:14px 18px;border-radius:10px;background:color-mix(in srgb,var(--acc) 14%,#fff)}
    .sch-table{padding:4px 18px 4px}
    .sch-row{display:grid;grid-template-columns:42% 1fr;gap:10px;padding:9px 0;border-bottom:1px solid #e3e7ef;align-items:baseline}
    .sch-row .sc-lbl{color:#46506b;font-weight:600}
    .sch-v{color:#101a33}
    .sc-head .sc-more{border-top:0}
    /* Custom (free-form) */
    .sc-free{padding:16px 18px}
    .sc-blank{margin:0;min-height:60px;display:grid;place-items:center;color:#a0a8ba;font-size:.9rem;border:1.5px dashed #d5dae5;border-radius:10px}
  `],
})
export class ShortCardComponent {
  @Input({ required: true }) config!: ShortCardConfig;
  @Input() data: Record<string, any> = {};
  /** Template id; when set (and linkLabel is not empty) the card links to /render/<pageId>. */
  @Input() pageId?: string;
  /** false inside the builder, so the link doesn't navigate away from the editor. */
  @Input() interactive = true;
  /** Editor only: the frame's breakpoint (responsive field classes are resolved here instead of by media queries). */
  @Input() bp: BP | null = null;
  maxFields = SHORT_CARD_MAX_FIELDS;

  design = () => cardDesignOf(this.config);
  /** fixed width in EVERY design: 100% of the container, never wider than 400px */
  cardStyle() { return { '--acc': this.config.accent || DEFAULT_ACCENT, width: '100%', 'max-width': SHORT_CARD_MAX_WIDTH + 'px' }; }
  text(t?: string) { return interpolate(t ?? '', this.data ?? {}); }
  sub() { return this.text(this.config.subtitle).trim(); }
  img() { return this.text(this.config.image).trim(); }
  /** Auto: the photo when there is one, otherwise nothing - not every card has a person behind it. */
  media(): 'photo' | 'initials' | 'icon' | 'none' {
    const m = this.config.media ?? 'auto', has = !!this.img();
    if (m === 'auto' || m === 'photo') return has ? 'photo' : 'none';
    return m;
  }
  initials() {
    const w = this.text(this.config.title).trim().split(/\s+/).filter(Boolean);
    return ((w[0]?.[0] ?? '?') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
  }
  iconOf(f: ShortCardField) { return iconFor({ label: this.text(f.label), icon: f.icon }); }
  badgeIcon() { return this.config.mediaIcon || (this.config.fields[0] ? this.iconOf(this.config.fields[0]) : 'info'); }
  freeNodes() { return withRepeatIndex(expandRepeats(this.config.layout ?? [], this.data ?? {})); }
  /** base classes + a field's own classes, with per-device classes resolved; hidden parts are ghosted while editing. */
  c(base: string, ...extra: (string | undefined)[]): string {
    let list = [base, ...extra].join(' ').split(/\s+/).filter(Boolean);
    if (!this.bp) return list.join(' ');
    list = emulateBpClasses(list, this.bp);
    if (list.includes('d-none') && !this.interactive) list = [...list.filter(x => x !== 'd-none'), 'dev-hidden'];
    return list.join(' ');
  }
}
