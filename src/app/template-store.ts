import { setSharedIcons } from './render/icons';
import { PublishedTemplate, ViewerApi } from './viewer-api';

/**
 * The published templates of ONE application (all request types), loaded once and shared by every
 * <approval-viewer> on the page - full views and cards alike. Opening a request then only needs its data.
 *
 * Freshness: at most once per CHECK_EVERY the store asks the API "still version X?" - the answer is a few bytes
 * when nothing was published since, or the new layouts when something was.
 */
const CHECK_EVERY = 60_000;

export class TemplateStore {
  private version = '';
  private templates: Record<string, PublishedTemplate> = {};
  private checkedAt = 0;
  private inflight: Promise<void> | null = null;

  constructor(private api: ViewerApi) {}

  /** loads the templates the first time; afterwards re-checks the version when the last check is older than maxAge */
  ensure(maxAge = CHECK_EVERY): Promise<void> {
    if (this.inflight) return this.inflight;
    if (this.checkedAt && Date.now() - this.checkedAt < maxAge) return Promise.resolve();
    this.inflight = this.api.templates(this.version)
      .then(r => {
        if (!r.unchanged) {
          this.templates = r.templates ?? {};
          setSharedIcons(r.theme?.icons ?? null);
        }
        this.version = r.version;
        this.checkedAt = Date.now();
      })
      .finally(() => { this.inflight = null; });
    return this.inflight;
  }

  get(type: string): PublishedTemplate | null { return this.templates[type] ?? null; }
}

const stores = new Map<string, TemplateStore>();

/** one store per API + application (+ key) */
export function templateStore(apiBase: string, appKey: string, app: string): TemplateStore {
  const k = `${apiBase}|${app}|${appKey}`;
  let s = stores.get(k);
  if (!s) { s = new TemplateStore(new ViewerApi(apiBase, appKey, app)); stores.set(k, s); }
  return s;
}
