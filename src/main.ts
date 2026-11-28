import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { ApprovalViewerComponent } from './app/approval-viewer.component';
import { templateStore } from './app/template-store';

/**
 * Registers <approval-viewer>. One script tag in any page (an Angular host app or plain HTML):
 *   <script type="module" src="http://localhost:4203/main.js"></script>
 * Angular host apps already load zone.js - it is only loaded here when the page has none (plain HTML).
 */
/** Lets a host load an application's templates up front (e.g. when a manager signs in), so opening requests
 *  later only fetches their data:  window.approvalViewer.preload({ app: 'ams', apiBase, appKey }) */
(window as any).approvalViewer ??= {
  preload: (o: { app: string; apiBase?: string; appKey: string }) =>
    templateStore(o.apiBase ?? 'http://localhost:8000/api/', o.appKey, o.app).ensure(0),
};

async function start() {
  if (customElements.get('approval-viewer')) return;          // script included twice
  if (!(window as any).Zone) await import('zone.js');
  const app = await createApplication({ providers: [] });
  customElements.define('approval-viewer', createCustomElement(ApprovalViewerComponent, { injector: app.injector }));
}

start().catch(err => console.error('approval-viewer failed to start', err));
