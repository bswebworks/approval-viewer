# approval-viewer

A micro-frontend: the **`<approval-viewer>` web component** (Angular 17 Element). It opens **one approval request**, drawn with the page-builder template **published for that request type**. Absence Management (AMS) and Employee Expense Management (EEM) both include it.

```html
<script type="module" src="http://localhost:4203/main.js"></script>

<approval-viewer app="ams" reference="AMS-2026-0007"
                 api-base="http://localhost:8000/api/" app-key="…"
                 actor-id="M201" actor-name="Priya Sharma"></approval-viewer>
```

## What it does
1. It loads the request: `GET /api/apps/{app}/requests/{reference}/` (htmlBuilder-api, header `X-App-Key`).
2. It loads the newest **published** template for the request's type: `GET /api/apps/{app}/templates/{type}/`.
   The template's page is rendered with **the request as its data**, so you can use `{{reference}}`, `{{title}}`, `{{employee.name}}`, `{{manager.name}}`, `{{data.from}}`, `{{status_label}}`, and a table whose row repeats over `history`.
   The request is merged over the template's `static_data`: the values the designer added to the template's data that a request doesn't have, such as `labels`. So texts kept in data still show. The request-shaped sample data the template is designed with stays in the editor; the API doesn't send it.
   Popups, toggles, tabs and accordions in the template work.
3. **No template published yet?** It shows a standard view instead: the details and the approval history.
4. **Actions:**
   - When `actor-id` is the request's **manager** and the request is pending, an **Approve / Reject** bar appears. A comment is required to reject.
   - When `actor-id` is the **employee**, a **Cancel** button appears.
   - Add `hide-actions` to make the viewer read-only.

| Attribute | |
|---|---|
| `app` | `ams` or `eem` |
| `reference` | e.g. `AMS-2026-0007` |
| `api-base` | htmlBuilder-api, default `http://localhost:8000/api/` |
| `app-key` | the application's key (`AMS_API_KEY` / `EEM_API_KEY`) |
| `actor-id`, `actor-name` | who is looking |
| `hide-actions` | any value except `false` hides the action bar |
| `mode` | `full` (default) - the whole request · `card` - only the template's **short card** for the request (or a default card when the type has no template / no card), for lists |
| `request` (property) | the request object, when the host already has it - then it isn't fetched again (handy for lists of cards) |

| Event (`CustomEvent.detail`) | When |
|---|---|
| `loaded` `{request, template}` | after loading (`template` is `null` for the standard view) |
| `decided` `{request, action}` | after approve / reject / cancel |
| `failed` `{message}` | the request could not be loaded |

### Templates are loaded once, then only data
The viewer doesn't fetch a template for every request. All published templates of the application are loaded **once**: `GET /api/apps/{app}/templates/` returns all request types plus the theme. Every viewer on the page shares them, both full views and cards.
- **Freshness:** at most once a minute, a viewer asks "still version X?". When nothing was published since, the answer is a few bytes; otherwise the new layouts come back.
- **Preload:** a host can load the templates up front, as the apps do for managers when they start:
  ```js
  window.approvalViewer.preload({ app: 'ams', apiBase: 'http://localhost:8000/api/', appKey: '…' })
  ```
- **Request data:** pass the request object as the `request` property when you already have it (e.g. from a list), and opening it costs **no** API call at all.

### Lists of short cards
The apps' **Approvals** page shows the waiting requests as short cards on the left (`mode="card"`) and the selected one in full on the right.
The card is the **Card** view of the same template in the editor, so designers control both the list and the detail.

## Run it
```bash
npm install
npm start          # http://localhost:4203 - demo page; the apps load http://localhost:4203/main.js
npm run build      # dist/approval-viewer/browser/main.js (+ chunks), no hashes - host it anywhere
```
- **Demo page:** it lists an app's requests and opens them in the viewer. Enter the app key there; it stays in your browser only.
  htmlBuilder-api must allow `http://localhost:4203` in `CORS_ALLOWED_ORIGINS`.
- **Host apps:** they load the script themselves (`viewerUrl` in their `src/assets/app-config.json`).
  Angular host apps already load zone.js, and the element reuses it. On a plain HTML page it loads its own.

## The renderer is shared with the page builder
`src/app/render/` is a **copy** of the page builder's read-only renderer: model, render node, actions, icons, the short card and the render CSS rules. That keeps a template looking the same in the builder's `/render` page and here.
After changing the renderer in `html-page-builder`, run:
```bash
npm run sync-renderer      # copies from ../html-page-builder
```
