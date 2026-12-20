import type { AppSettings, ScholarData } from '../types';

function canonicalizeValue(value: unknown): unknown {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : canonicalizeValue(item)));
  }
  const src = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(src).sort()) {
    const val = src[key];
    if (val === undefined || typeof val === 'function' || typeof val === 'symbol') continue;
    sorted[key] = canonicalizeValue(val);
  }
  return sorted;
}

export function canonicalEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  return JSON.stringify(canonicalizeValue(a)) === JSON.stringify(canonicalizeValue(b));
}

export function nextMonotonicProfileIso(
  a?: string,
  b?: string,
  strictlyAfterIso?: string
): string {
  const now = Date.now();
  const msA = a ? Date.parse(a) : 0;
  const msB = b ? Date.parse(b) : 0;
  let base = Math.max(
    now,
    Number.isFinite(msA) ? msA : 0,
    Number.isFinite(msB) ? msB : 0
  );
  if (strictlyAfterIso) {
    const floorMs = Date.parse(strictlyAfterIso);
    if (Number.isFinite(floorMs) && base <= floorMs) {
      base = floorMs + 1;
    }
  }
  return new Date(base).toISOString();
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

function mergeTextConflict(base: string, local: string, remote: string): string {
  if (local === remote) return local;
  if (local === base) return remote;
  if (remote === base) return local;
  if (!local.trim()) return remote;
  if (!remote.trim()) return local;
  if (remote.includes(local)) return remote;
  if (local.includes(remote)) return local;
  return `${remote}\n\n---\n[Đồng bộ từ tab khác]\n${local}`;
}

function mergeObject3Way<T extends Record<string, unknown>>(
  base: T | undefined,
  local: T | undefined,
  remote: T | undefined,
  conflictTextFields?: Set<string>
): T {
  const b = isPlainObject(base) ? base : ({} as Record<string, unknown>);
  const l = isPlainObject(local) ? local : ({} as Record<string, unknown>);
  const r = isPlainObject(remote) ? remote : ({} as Record<string, unknown>);

  const keys = new Set<string>([
    ...Object.keys(b),
    ...Object.keys(l),
    ...Object.keys(r),
  ]);
  const out: Record<string, unknown> = {};

  for (const key of keys) {
    const bv = b[key];
    const lv = l[key];
    const rv = r[key];
    const localChanged = !canonicalEqual(lv, bv);
    const remoteChanged = !canonicalEqual(rv, bv);

    if (!localChanged && !remoteChanged) {
      if (lv !== undefined) out[key] = lv;
      continue;
    }
    if (localChanged && !remoteChanged) {
      if (lv !== undefined) out[key] = lv;
      continue;
    }
    if (!localChanged && remoteChanged) {
      if (rv !== undefined) out[key] = rv;
      continue;
    }
    // Both changed
    if (canonicalEqual(lv, rv)) {
      if (lv !== undefined) out[key] = lv;
      continue;
    }
    if (isPlainObject(lv) && isPlainObject(rv)) {
      out[key] = mergeObject3Way(
        isPlainObject(bv) ? bv : undefined,
        lv,
        rv,
        conflictTextFields
      );
      continue;
    }
    if (
      conflictTextFields?.has(key) &&
      typeof lv === 'string' &&
      typeof rv === 'string'
    ) {
      out[key] = mergeTextConflict(typeof bv === 'string' ? bv : '', lv, rv);
      continue;
    }
    // Prefer local explicit update on non-text scalar conflict
    if (lv !== undefined) out[key] = lv;
    else if (rv !== undefined) out[key] = rv;
  }

  return out as T;
}

const ENTITY_ARRAY_KEYS = [
  'notes',
  'library',
  'decks',
  'cards',
  'quizzes',
  'mistakes',
  'tasks',
  'goals',
  'schedule',
  'sessions',
  'reflections',
] as const;

type EntityArrayKey = (typeof ENTITY_ARRAY_KEYS)[number];

interface IdEntity {
  id: string;
  [key: string]: unknown;
}

function mergeEntityArray3Way<T extends IdEntity>(
  baseArr: T[] | undefined,
  localArr: T[] | undefined,
  remoteArr: T[] | undefined,
  conflictTextFields?: Set<string>
): T[] {
  const bList = Array.isArray(baseArr) ? baseArr : [];
  const lList = Array.isArray(localArr) ? localArr : [];
  const rList = Array.isArray(remoteArr) ? remoteArr : [];

  const bMap = new Map<string, T>();
  const lMap = new Map<string, T>();
  const rMap = new Map<string, T>();

  for (const item of bList) if (item && typeof item.id === 'string') bMap.set(item.id, item);
  for (const item of lList) if (item && typeof item.id === 'string') lMap.set(item.id, item);
  for (const item of rList) if (item && typeof item.id === 'string') rMap.set(item.id, item);

  const orderedIds: string[] = [];
  const seen = new Set<string>();
  for (const item of lList) {
    if (item && typeof item.id === 'string' && !seen.has(item.id)) {
      seen.add(item.id);
      orderedIds.push(item.id);
    }
  }
  for (const item of rList) {
    if (item && typeof item.id === 'string' && !seen.has(item.id)) {
      seen.add(item.id);
      orderedIds.push(item.id);
    }
  }

  const out: T[] = [];
  for (const id of orderedIds) {
    const bItem = bMap.get(id);
    const lItem = lMap.get(id);
    const rItem = rMap.get(id);

    if (lItem && rItem) {
      if (!bItem) {
        out.push(
          canonicalEqual(lItem, rItem)
            ? lItem
            : mergeObject3Way(undefined, lItem, rItem, conflictTextFields)
        );
      } else {
        const localChanged = !canonicalEqual(lItem, bItem);
        const remoteChanged = !canonicalEqual(rItem, bItem);
        if (!localChanged && remoteChanged) {
          out.push(rItem);
        } else if (localChanged && !remoteChanged) {
          out.push(lItem);
        } else if (canonicalEqual(lItem, rItem)) {
          out.push(lItem);
        } else {
          out.push(mergeObject3Way(bItem, lItem, rItem, conflictTextFields));
        }
      }
      continue;
    }

    if (lItem && !rItem) {
      if (!bItem) {
        // Added in local only -> keep
        out.push(lItem);
      } else if (!canonicalEqual(lItem, bItem)) {
        // Edited locally while deleted remotely -> preserve local edit
        out.push(lItem);
      }
      // else deleted remotely and untouched locally -> respect deletion
      continue;
    }

    if (!lItem && rItem) {
      if (!bItem) {
        // Added in remote only -> keep
        out.push(rItem);
      } else if (!canonicalEqual(rItem, bItem)) {
        // Edited remotely while deleted locally -> preserve remote edit
        out.push(rItem);
      }
      // else deleted locally and untouched remotely -> respect deletion
    }
  }

  return out;
}

const NOTE_CONFLICT_FIELDS = new Set<string>(['content']);

export function reconcileProfileSnapshots3Way(
  base: ScholarData,
  local: ScholarData,
  remote: ScholarData
): ScholarData {
  const merged: Record<string, unknown> = {
    ...(remote as unknown as Record<string, unknown>),
  };

  merged.version = Math.max(local.version || 1, remote.version || 1);
  merged.updatedAt = nextMonotonicProfileIso(remote.updatedAt, local.updatedAt);
  merged.scratchpad = mergeTextConflict(
    base.scratchpad ?? '',
    local.scratchpad ?? '',
    remote.scratchpad ?? ''
  );

  merged.settings = mergeObject3Way(
    base.settings as unknown as Record<string, unknown>,
    local.settings as unknown as Record<string, unknown>,
    remote.settings as unknown as Record<string, unknown>
  ) as unknown as AppSettings;

  for (const key of ENTITY_ARRAY_KEYS) {
    const k = key as EntityArrayKey;
    merged[k] = mergeEntityArray3Way(
      (base[k] as unknown as IdEntity[]) || [],
      (local[k] as unknown as IdEntity[]) || [],
      (remote[k] as unknown as IdEntity[]) || [],
      k === 'notes' ? NOTE_CONFLICT_FIELDS : undefined
    );
  }

  return merged as unknown as ScholarData;
}
