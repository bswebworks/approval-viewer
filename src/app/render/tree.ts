import { BuilderElement } from './model';

/** Finds an element by id anywhere in the tree (same as the builder's store `find`, without the editor). */
export interface Found { el: BuilderElement; list: BuilderElement[]; index: number; parent: BuilderElement | null }

export function find(list: BuilderElement[], id: string | null, parent: BuilderElement | null = null): Found | null {
  if (!id) return null;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.id === id) return { el: e, list, index: i, parent };
    const f = e.children && find(e.children, id, e);
    if (f) return f;
  }
  return null;
}
