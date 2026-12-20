import {tr} from './i18n';
import {hitKey} from './keys';
import {extractYear} from './dossier';
import type {Hit} from './types';

export interface DecadeBucket {
  decade: number;
  label: string;
  hits: Hit[];
}

export function groupHitsByDecade(hits: Hit[]): {buckets: DecadeBucket[]; undated: Hit[]} {
  const map = new Map<number, Hit[]>();
  const undated: Hit[] = [];
  for (const hit of hits) {
    const year = extractYear(hit.title) ?? extractYear(hit.parentTitle);
    if (!year) {
      undated.push(hit);
      continue;
    }
    const decade = Math.floor(year / 10) * 10;
    const list = map.get(decade) ?? [];
    list.push(hit);
    map.set(decade, list);
  }
  const buckets = [...map.entries()]
    .sort(([a], [b]) => a - b)
    .map(([decade, list]) => ({decade, label: `${decade}s`, hits: list}));
  return {buckets, undated};
}

export interface GalleryEntry {
  id: string;
  kind: 'note' | 'passage';
  hit: Hit;
  text: string;
  folders: string[];
}

export function collectGalleryEntries(hits: Hit[], folderMap: Record<string, string[]>): GalleryEntry[] {
  const entries: GalleryEntry[] = [];
  for (const hit of hits) {
    const key = hitKey(hit);
    const folders = folderMap[key] ?? [];
    if (hit.note?.trim()) {
      entries.push({id: `${key}|note`, kind: 'note', hit, text: hit.note.trim(), folders});
    }
    (hit.passages ?? []).forEach((passage, idx) => {
      const zone =
        passage.y < 0.33
          ? tr('parte superior', 'parte superior')
          : passage.y < 0.66
            ? tr('centro', 'centro')
            : tr('parte inferior', 'parte inferior');
      entries.push({
        id: `${key}|passage|${idx}`,
        kind: 'passage',
        hit,
        text: tr(
          `Recorte ${idx + 1} · ${zone} (${Math.round(passage.w * 100)}% × ${Math.round(passage.h * 100)}%)`,
          `Recorte ${idx + 1} · ${zone} (${Math.round(passage.w * 100)}% × ${Math.round(passage.h * 100)}%)`
        ),
        folders,
      });
    });
  }
  return entries;
}
