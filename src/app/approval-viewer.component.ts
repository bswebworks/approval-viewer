import { DatePipe } from '@angular/common';
import {
  Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewEncapsulation, computed, inject, signal,
} from '@angular/core';
import { ActionRuntime } from './render/actions.service';
import { setSharedIcons } from './render/icons';
import { BuilderElement, collectCss, expandRepeats, withRepeatIndex } from './render/model';
import { RenderNodeComponent } from './render/render-node.component';
import { ShortCardComponent } from './render/short-card.component';
import { ApprovalRequest, PublishedTemplate, ViewerApi } from './viewer-api';

/**
 * <approval-viewer> - opens ONE approval request with the page-builder template published for its request type.
 *
 *   <approval-viewer app="ams" reference="AMS-2026-0007"
 *                    api-base="http://localhost:8000/api/" app-key="…"
 *                    actor-id="M201" actor-name="Priya Sharma"></approval-viewer>
 *
 * - The request (GET /apps/{app}/requests/{ref}/) is the template's data: {{reference}}, {{employee.name}},
 *   {{data.from}}, a table repeating over {{history}} … (merged over the template's sample data, so extra
 *   labels the designer added there still show).
 * - No published template for the type yet -> a standard view (details + approval history).
 * - actor-id = the request's manager and it is pending -> Approve / Reject bar (comment needed to reject);
 *   actor-id = the employee -> Cancel. Set hide-actions to show the request read-only.
 * Events (CustomEvent.detail): loaded {request, template}, decided {request, action}, failed {message}.
 *
 * mode="card": only the template's SHORT CARD for the request (or a default card when the type has no template /
 * no card) - for lists. Pass the request object as the `request` property to skip fetching it.
 */
/** card mode: one template lookup per application + type for 30 s, however many cards a list shows */
const templateCache = new Map<string, { at: number; value: Promise<PublishedTemplate | null> }>();
function cachedTemplate(api: ViewerApi, scope: string, type: string): Promise<PublishedTemplate | null> {
  const key = scope + '|' + type, hit = templateCache.get(key);
  if (hit && Date.now() - hit.at < 30_000) return hit.value;
  const value = api.template(type);
  value.catch(() => templateCache.delete(key));
  templateCache.set(key, { at: Date.now(), value });
  return value;
}

@Component({
  selector: 'av-approval-viewer',
  standalone: true,
  imports: [DatePipe, RenderNodeComponent, ShortCardComponent],
  providers: [ActionRuntime],               // own popups / toggles per viewer
  encapsulation: ViewEncapsulation.None,     // the template's Boosted classes + the renderer's rules must reach the rendered nodes
  styleUrls: ['./render/render.css', './approval-viewer.component.css'],
  template: `
  @if (mode === 'card') {
    <div class="av-card">
      @if (loading()) { <div class="av-card-msg" role="status">Loading…</div> }
      @else if (error()) { <div class="av-card-msg text-danger">{{ error() }}</div> }
      @else if (req()) {
        @if (req(); as r) {
          @if (hasCard()) {
            <app-short-card [config]="tpl()!.card" [data]="scope()" [interactive]="false" />
          } @else {
            <div class="av-dcard">
              <div class="av-dc-head"><span class="av-dc-type">{{ r.type_name }}</span><span class="badge" [class]="badge[r.status]">{{ r.status_label }}</span></div>
              <div class="av-dc-title">{{ r.title }}</div>
              <div class="av-dc-meta">{{ r.employee.name }} · {{ r.employee.department }}</div>
              <div class="av-dc-meta">{{ r.reference }} · {{ r.submitted_on || (r.created_at | date: 'd MMM y, HH:mm') }}</div>
            </div>
          }
        }
      }
    </div>
  } @else {
  <div class="av">
    @if (loading()) {
      <div class="av-msg" role="status">Loading {{ reference }}…</div>
    } @else if (error()) {
      <div class="alert alert-danger mb-0" role="alert">{{ error() }}</div>
    } @else if (req()) {
      @if (req(); as r) {
      <div class="av-bar">
        <span class="av-ref">{{ r.reference }}</span>
        <span class="badge" [class]="badge[r.status]">{{ r.status_label }}</span>
        <span class="av-src">{{ tpl() ? 'Template: ' + tpl()!.name : 'Standard view - no template published for "' + r.type_name + '" yet' }}</span>
      </div>

      @if (tpl()) {
        <div class="render-page av-page">
          @for (k of nodes(); track k.el.id + '_' + k.ri) { <app-render-node [el]="k.el" [scope]="k.scope" /> }
        </div>
      } @else {
        <div class="av-std">
          <h2 class="h4 mb-1">{{ r.title }}</h2>
          <p class="text-muted">{{ r.type_name }} · {{ r.employee.name }}, {{ r.employee.department }} · submitted {{ r.created_at | date: 'd MMM y, HH:mm' }}</p>
          <div class="row g-4">
            <div class="col-lg-5">
              <h3 class="h6">Details</h3>
              <dl class="row small mb-0">
                <dt class="col-5">Approver</dt><dd class="col-7">{{ r.manager.name }}</dd>
                @for (f of fields(); track f.key) { <dt class="col-5">{{ f.label }}</dt><dd class="col-7">{{ f.value }}</dd> }
                @if (r.decision_comment) { <dt class="col-5">Decision note</dt><dd class="col-7">{{ r.decision_comment }}</dd> }
              </dl>
            </div>
            <div class="col-lg-7">
              <h3 class="h6">Approval history</h3>
              <table class="table table-sm small mb-0">
                <thead><tr><th scope="col">When</th><th scope="col">Action</th><th scope="col">By</th><th scope="col">Comment</th></tr></thead>
                <tbody>
                  @for (h of r.history; track $index) {
                    <tr><td class="text-nowrap">{{ h.created_at | date: 'd MMM y, HH:mm' }}</td><td>{{ h.action_label }}</td><td>{{ h.actor_name }}</td><td>{{ h.comment || '—' }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      @if (canDecide() || canCancel()) {
        <div class="av-actions">
          @if (actionError()) { <div class="alert alert-danger py-2" role="alert">{{ actionError() }}</div> }
          @if (canDecide()) {
            <label class="form-label fw-bold" [for]="uid + '-c'">Your comment <span class="fw-normal text-muted">(needed to reject)</span></label>
            <textarea class="form-control" rows="2" [id]="uid + '-c'" [value]="comment()" (input)="comment.set($any($event.target).value)"></textarea>
            <div class="d-flex gap-2 mt-2">
              <button type="button" class="btn btn-success" [disabled]="busy()" (click)="decide('approve')">Approve</button>
              <button type="button" class="btn btn-outline-danger" [disabled]="busy()" (click)="decide('reject')">Reject</button>
            </div>
          } @else {
            <button type="button" class="btn btn-outline-secondary" [disabled]="busy()" (click)="decide('cancel')">Cancel this request</button>
          }
        </div>
      }
      }
    }
  </div>
  }`,
})
export class ApprovalViewerComponent implements OnChanges, OnDestroy {
  /** application code: ams | eem */
  @Input() app = '';
  /** request reference, e.g. AMS-2026-0007 */
  @Input() reference = '';
  /** htmlBuilder-api base, e.g. http://localhost:8000/api/ */
  @Input() apiBase = 'http://localhost:8000/api/';
  /** the application's key (X-App-Key) */
  @Input() appKey = '';
  /** who is looking: the manager can approve / reject, the employee can cancel */
  @Input() actorId = '';
  @Input() actorName = '';
  /** any value except "false" hides the Approve / Reject / Cancel bar */
  @Input() hideActions: string | boolean | null = null;
  /** full (default): the whole request with its template · card: only its short card, for lists */
  @Input() mode: 'full' | 'card' | string = 'full';
  /** optional: the request object itself (property, not attribute) - then it isn't fetched again */
  @Input() request: ApprovalRequest | null = null;

  @Output() loaded = new EventEmitter<{ request: ApprovalRequest; template: PublishedTemplate | null }>();
  @Output() decided = new EventEmitter<{ request: ApprovalRequest; action: string }>();
  @Output() failed = new EventEmitter<{ message: string }>();

  private rt = inject(ActionRuntime);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private styleEl: HTMLStyleElement | null = null;
  private pending: ReturnType<typeof setTimeout> | null = null;
  uid = 'av' + Math.random().toString(36).slice(2, 8);

  loading = signal(true);
  error = signal('');
  req = signal<ApprovalRequest | null>(null);
  tpl = signal<PublishedTemplate | null>(null);
  busy = signal(false);
  actionError = signal('');
  comment = signal('');
  badge: Record<string, string> = { pending: 'text-bg-warning', approved: 'text-bg-success', rejected: 'text-bg-danger', cancelled: 'text-bg-secondary' };

  /** the template's data = its sample data, overridden by the live request */
  scope = computed<Record<string, any>>(() => ({ ...(this.tpl()?.sample_data ?? {}), ...(this.req() ?? {}) }));
  nodes = computed(() => withRepeatIndex(expandRepeats((this.tpl()?.page ?? []) as BuilderElement[], this.scope())));
  private actionsOn = () => this.hideActions === null || this.hideActions === undefined || this.hideActions === false || this.hideActions === 'false';
  canDecide = computed(() => { const r = this.req(); return this.actionsOn() && !!r && r.status === 'pending' && !!this.actorId && r.manager.id === this.actorId; });
  canCancel = computed(() => { const r = this.req(); return this.actionsOn() && !!r && r.status === 'pending' && !!this.actorId && r.employee.id === this.actorId; });

  hasCard = computed(() => { const c = this.tpl()?.card; return !!c && (!!c.fields?.length || !!c.layout?.length); });

  fields = computed(() => Object.entries(this.req()?.data ?? {})
    .filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false)
    .map(([key, v]) => ({ key, label: key.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()), value: typeof v === 'boolean' ? 'Yes' : String(v) })));

  ngOnChanges() {
    // attributes arrive one by one - load once they have settled
    if (this.pending) clearTimeout(this.pending);
    this.pending = setTimeout(() => this.load(), 0);
  }

  ngOnDestroy() { this.styleEl?.remove(); }

  private api() { return new ViewerApi(this.apiBase, this.appKey, this.app); }

  async load() {
    const given = this.request && (!this.reference || this.request.reference === this.reference) ? this.request : null;
    if (!this.app || !this.appKey || !(this.reference || given)) {
      this.loading.set(false);
      this.error.set('approval-viewer needs the attributes app, reference and app-key.');
      return;
    }
    this.loading.set(true); this.error.set(''); this.actionError.set('');
    try {
      const api = this.api();
      const r = given ?? await api.request(this.reference);
      // cards in a list share one template lookup per type; the full view always asks for the newest
      const t = this.mode === 'card' ? await cachedTemplate(api, this.apiBase + '|' + this.app, r.request_type) : await api.template(r.request_type);
      if (t?.theme) setSharedIcons(t.theme.icons ?? null);
      this.rt.scope = this.host.nativeElement;
      this.rt.root.set((t?.page ?? []) as BuilderElement[]); this.rt.reset();
      this.applyCss(t);
      this.tpl.set(t); this.req.set(r);
      this.loaded.emit({ request: r, template: t });
    } catch (e: any) {
      this.error.set(e?.message ?? String(e));
      this.failed.emit({ message: this.error() });
    } finally {
      this.loading.set(false);
    }
  }

  /** the template's rule-block custom CSS (".my-box {…}", device rules) - one <style> per viewer */
  private applyCss(t: PublishedTemplate | null) {
    if (!this.styleEl) { this.styleEl = document.createElement('style'); this.host.nativeElement.prepend(this.styleEl); }
    this.styleEl.textContent = t ? collectCss(t.page as BuilderElement[]).join('\n') : '';
  }

  async decide(action: 'approve' | 'reject' | 'cancel') {
    const r = this.req(); if (!r) return;
    const comment = this.comment().trim();
    if (action === 'reject' && !comment) { this.actionError.set('Please add a comment explaining why you reject it.'); return; }
    if (action === 'cancel' && !confirm(`Cancel ${r.reference}?`)) return;
    this.busy.set(true); this.actionError.set('');
    try {
      const updated = await this.api().decide(r.reference, action, { id: this.actorId, name: this.actorName }, comment);
      this.req.set(updated); this.comment.set('');
      this.decided.emit({ request: updated, action });
    } catch (e: any) {
      this.actionError.set(e?.message ?? String(e));
    } finally {
      this.busy.set(false);
    }
  }
}
