// Copies the page-builder's read-only renderer into src/app/render/ so the viewer draws a template exactly
// like the builder's /render page does.  Usage:  npm run sync-renderer   (expects ../html-page-builder)
//
// Copied as-is: model.ts, responsive-classes.ts, icons.ts, viewport.service.ts, render-node.component.ts
// Patched:      actions.service.ts (its tree lookup comes from ./tree instead of the editor's store)
// Extracted:    render.css - the render-related rules of the builder's styles.css
import fs from 'fs';
import path from 'path';

const builder = path.resolve(process.argv[2] ?? '../html-page-builder');
const from = path.join(builder, 'src/app');
const to = path.resolve('src/app/render');
fs.mkdirSync(to, { recursive: true });
const header = f => `// COPIED from html-page-builder/src/app/${f} by scripts/sync-renderer.mjs - edit it there, then re-run the sync.\n`;

for (const f of ['model.ts', 'responsive-classes.ts', 'icons.ts', 'viewport.service.ts', 'render-node.component.ts']) {
  fs.writeFileSync(path.join(to, f), header(f) + fs.readFileSync(path.join(from, f), 'utf8'));
}
let actions = fs.readFileSync(path.join(from, 'actions.service.ts'), 'utf8');
if (!actions.includes("from './store.service'")) throw new Error('actions.service.ts changed - check the find() import');
actions = actions.replace("import { find } from './store.service';", "import { find } from './tree';");
fs.writeFileSync(path.join(to, 'actions.service.ts'), header('actions.service.ts') + actions);

// short card: the model as-is, and ONLY the ShortCardComponent (the presentational card) out of the builder's
// short-card.component.ts - the rest of that file is editor UI (field pickers, settings, gallery)
fs.writeFileSync(path.join(to, 'short-card.model.ts'), header('short-card.model.ts') + fs.readFileSync(path.join(from, 'short-card.model.ts'), 'utf8'));
const sc = fs.readFileSync(path.join(from, 'short-card.component.ts'), 'utf8');
const start = sc.indexOf('/** The card itself'), end = sc.indexOf('/** Left panel in Short Card view');
if (start < 0 || end < 0) throw new Error('short-card.component.ts changed - update the markers in sync-renderer.mjs');
fs.writeFileSync(path.join(to, 'short-card.component.ts'), header('short-card.component.ts (ShortCardComponent only)') + [
  "import { Component, Input } from '@angular/core';",
  "import { NgTemplateOutlet } from '@angular/common';",
  "import { BP, expandRepeats, interpolate, withRepeatIndex } from './model';",
  "import { emulateBpClasses } from './responsive-classes';",
  "import { RenderNodeComponent } from './render-node.component';",
  "import { IconComponent } from './icons';",
  "import { DEFAULT_ACCENT, SHORT_CARD_MAX_FIELDS, SHORT_CARD_MAX_WIDTH, ShortCardConfig, ShortCardField, cardDesignOf, iconFor } from './short-card.model';",
  // no router in the viewer: the card's (never shown here) link to /render becomes a plain href
  '', sc.slice(start, end).trimEnd()
    .replace('imports: [RouterLink, NgTemplateOutlet,', 'imports: [NgTemplateOutlet,')
    .replace(`[routerLink]="['/render', pageId]"`, `[attr.href]="'/render/' + pageId"`), ''].join('\n'));
const out = fs.readFileSync(path.join(to, 'short-card.component.ts'), 'utf8');
if (/routerLink|RouterLink/.test(out)) throw new Error('short-card.component.ts still uses the router - update sync-renderer.mjs');

// render-related CSS rules (one rule per line in the builder's styles.css)
const keep = [/^\.el\{/, /^\.el\.has-drop/, /^\.el-divider/, /^\.tab-head/, /^\.acc-head/, /^\.render-page/, /^\.page,\.render-page/,
  /^\.el\.rt-hidden/, /^\.el\.has-action/, /^\.el-popup/, /^\.el-icon/, /^\.el\.el-button/];
const css = fs.readFileSync(path.join(builder, 'src/styles.css'), 'utf8').split(/\r?\n/).filter(l => keep.some(r => r.test(l)));
fs.writeFileSync(path.join(to, 'render.css'), '/* COPIED from html-page-builder/src/styles.css by scripts/sync-renderer.mjs */\n' + css.join('\n') + '\n');
console.log(`synced renderer from ${from} (${css.length} css rules)`);
