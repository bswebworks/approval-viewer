import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { ApprovalViewerComponent } from './app/approval-viewer.component';

/**
 * Registers <approval-viewer>. One script tag in any page (an Angular host app or plain HTML):
 *   <script type="module" src="http://localhost:4203/main.js"></script>
 * Angular host apps already load zone.js - it is only loaded here when the page has none (plain HTML).
 */
async function start() {
  if (customElements.get('approval-viewer')) return;          // script included twice
  if (!(window as any).Zone) await import('zone.js');
  const app = await createApplication({ providers: [] });
  customElements.define('approval-viewer', createCustomElement(ApprovalViewerComponent, { injector: app.injector }));
}

start().catch(err => console.error('approval-viewer failed to start', err));
