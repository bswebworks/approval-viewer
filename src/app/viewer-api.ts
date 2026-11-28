/** The two htmlBuilder-api calls the viewer needs, plus decisions. Plain fetch: no HttpClient, so the
 *  element stays small and works in any host page. */

export interface HistoryEvent { action: string; action_label: string; actor_id: string; actor_name: string; comment: string; created_at: string }

export interface ApprovalRequest {
  reference: string; application: string; request_type: string; type_name: string; title: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'; status_label: string;
  employee: { id: string; name: string; email: string; department: string };
  manager: { id: string; name: string };
  data: Record<string, any>; decision_comment: string; decided_at: string | null;
  created_at: string; updated_at: string; history: HistoryEvent[];
  /** display-ready dates, e.g. '28 Nov 2026, 10:15' */
  submitted_on?: string; decided_on?: string;
}

export interface PublishedTemplate {
  slug: string; name: string; application: string; request_type: string;
  /** the template's own values (e.g. labels) - its request-shaped sample data stays in the editor */
  page: any[]; static_data: Record<string, any> | null; card: any; published_at: string;
  theme?: { accent: string; icons: any | null } | null;
}

/** GET /apps/{app}/templates/?version= - all published templates of the app (newest per type) */
export interface TemplateBundle {
  version: string; unchanged: boolean;
  templates?: Record<string, PublishedTemplate>;
  theme?: { accent: string; icons: any | null } | null;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export class ViewerApi {
  constructor(private base: string, private key: string, private app: string) {
    if (!this.base.endsWith('/')) this.base += '/';
  }

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    let r: Response;
    try {
      r = await fetch(`${this.base}apps/${encodeURIComponent(this.app)}/${path}`, {
        ...init, headers: { 'X-App-Key': this.key, ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
      });
    } catch {
      throw new ApiError(`Can't reach the approvals API at ${this.base}`, 0);
    }
    const body = await r.json().catch(() => null);
    if (!r.ok) {
      const msg = body?.detail ?? (body && typeof body === 'object' ? Object.entries(body).map(([k, v]) => `${k}: ${v}`).join(' · ') : '');
      throw new ApiError(msg || (r.status === 401 ? 'The API refused the app key.' : `Error ${r.status}`), r.status);
    }
    return body as T;
  }

  request(reference: string) { return this.call<ApprovalRequest>(`requests/${encodeURIComponent(reference)}/`); }

  /** all published templates at once; pass the version you have to get just {unchanged: true} when nothing changed */
  templates(version = '') {
    return this.call<TemplateBundle>('templates/' + (version ? '?version=' + encodeURIComponent(version) : ''));
  }

  /** the newest published template for the type - null when none is published yet */
  async template(type: string): Promise<PublishedTemplate | null> {
    try { return await this.call<PublishedTemplate>(`templates/${encodeURIComponent(type)}/`); }
    catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
  }

  decide(reference: string, action: 'approve' | 'reject' | 'cancel', actor: { id: string; name: string }, comment = '') {
    return this.call<ApprovalRequest>(`requests/${encodeURIComponent(reference)}/${action}/`, {
      method: 'POST', body: JSON.stringify({ actor_id: actor.id, actor_name: actor.name, comment }),
    });
  }
}
