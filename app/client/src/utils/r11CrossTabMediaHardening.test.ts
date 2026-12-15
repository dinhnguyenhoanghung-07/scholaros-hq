import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  ACTIVE_GENERATION_LS_KEY,
  canPersist,
  commitGenerationSnapshot,
  getBootState,
  getHydratedGenerationState,
  initializeStorageBoot,
  isStaleGenerationFenced,
  markGenerationHydrated,
  markRecoveryRequired,
  resetBootStateForTests,
  setActiveDriverForTests,
  subscribeBootState,
  type BootInitResult,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  RESTORE_LEASE_LS_KEY,
  RESTORE_LEASE_TTL_MS,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import {
  buildFullScholarOSBackupPayloadAsync,
  buildScholarOSBackupPayload,
  computeBackupMediaSha256,
  computeBackupStorageChecksum,
  restoreScholarOSBackup,
  validateBackupFile,
} from './backupStorage';
import { CHAT_THREADS_KEY } from './chatStorage';
import { LS_KEY, saveLocalData } from './storage';
import { makeValidTestPngDataUrl } from './testPngFixture';

function recomputePngCrc32ForBytes(bytes: Uint8Array): void {
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const len =
      ((bytes[offset] << 24) |
        (bytes[offset + 1] << 16) |
        (bytes[offset + 2] << 8) |
        bytes[offset + 3]) >>>
      0;
    const typeAndData = bytes.subarray(offset + 4, offset + 8 + len);
    let c = 0xffffffff;
    for (let i = 0; i < typeAndData.length; i++) {
      c ^= typeAndData[i];
      for (let k = 0; k < 8; k++) {
        c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
      }
    }
    const crc = (c ^ 0xffffffff) >>> 0;
    bytes[offset + 8 + len] = (crc >>> 24) & 0xff;
    bytes[offset + 9 + len] = (crc >>> 16) & 0xff;
    bytes[offset + 10 + len] = (crc >>> 8) & 0xff;
    bytes[offset + 11 + len] = crc & 0xff;
    offset += 12 + len;
  }
}

async function withMockEnv<T>(
  opts: { withIndexedDB?: boolean },
  fn: (env: {
    store: Map<string, string>;
    listeners: Map<string, Array<(e: unknown) => void>>;
    dispatched: string[];
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const listeners = new Map<string, Array<(e: unknown) => void>>();
  const dispatched: string[] = [];
  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;

  const winObj: Record<string, unknown> = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
    addEventListener: (name: string, cb: (e: unknown) => void) => {
      const list = listeners.get(name) || [];
      list.push(cb);
      listeners.set(name, list);
    },
    dispatchEvent: (ev: { type?: string; detail?: unknown }) => {
      if (ev?.type) dispatched.push(ev.type);
      const list = listeners.get(ev?.type || '') || [];
      for (const cb of list) cb(ev);
      return true;
    },
  };
  if (opts.withIndexedDB) {
    winObj.indexedDB = undefined;
  }

  g.window = winObj;
  try {
    return await fn({ store, listeners, dispatched });
  } finally {
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
  }
}

test('R11 P0-R10-01 & P1-R10-01: Stale tab autosave is fenced across generations and runtime recovery notifies root subscribers', async () => {
  await withMockEnv({}, async ({ store, dispatched }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();
    assert.deepEqual(getHydratedGenerationState(), { hydratedGeneration: 'G1', hydratedRevision: 1 });

    const tabBStaleProfile = createSeedData();
    tabBStaleProfile.scratchpad = 'EDIT IN STALE TAB B';

    const tabANewProfile = createSeedData();
    tabANewProfile.scratchpad = 'RESTORED IN TAB A';
    store.set(LS_KEY, JSON.stringify(tabANewProfile));

    // Simulate Tab A committing G2 in the shared driver + LS marker while Tab B is still on G1
    await driver.switchGenerationAtomic({
      expectedActiveGeneration: 'G1',
      expectedRevision: 1,
      nextGeneration: 'G2',
      records: [{ store: 'profile', key: LS_KEY, value: tabANewProfile }],
    });
    store.set(
      ACTIVE_GENERATION_LS_KEY,
      JSON.stringify({ activeGeneration: 'G2', revision: 2, updatedAt: new Date().toISOString() })
    );

    // Tab B ordinary autosave MUST refuse to overwrite Tab A's G2 profile
    const saved = await saveLocalData(tabBStaleProfile);
    assert.equal(saved, false);
    assert.equal(isStaleGenerationFenced(), true);
    assert.equal(canPersist(), false);
    assert.ok(dispatched.includes('scholaros:core-generation-changed'));
    assert.equal(
      (JSON.parse(store.get(LS_KEY)!) as typeof tabANewProfile).scratchpad,
      'RESTORED IN TAB A'
    );

    // Hydrating Tab B cleanly to G2 lifts the fence
    markGenerationHydrated('G2', 2);
    assert.equal(isStaleGenerationFenced(), false);
    assert.equal(canPersist(), true);

    // P1-R10-01: Runtime markRecoveryRequired immediately pushes recovery state to StorageBoot subscribers
    const events: BootInitResult[] = [];
    const unsub = subscribeBootState((state) => events.push(state));
    markRecoveryRequired('Simulated post-commit journal delete error');
    unsub();

    assert.equal(getBootState(), 'recovery');
    assert.equal(canPersist(), false);
    assert.equal(events.length, 1);
    assert.equal(events[0].status, 'recovery');
    assert.match(events[0].error || '', /Simulated post-commit/);
  });
});

test('R11 P1-R10-02 & P1-R10-03: Missing IndexedDB fails closed on restore & renewable lease/atomic fence protect live restore', async () => {
  const sampleProfile = createSeedData();
  const validBackup = validateBackupFile(JSON.stringify(buildScholarOSBackupPayload(sampleProfile)));
  assert.equal(validBackup.valid, true);

  // P1-R10-02 & P1-R11-02: Window without indexedDB API & without injected test driver -> enters recovery & blocks persist/restore
  await withMockEnv({}, async () => {
    const boot = await initializeStorageBoot();
    assert.equal(boot.status, 'recovery');
    assert.equal(canPersist(), false);
    await assert.rejects(
      () => restoreScholarOSBackup(validBackup, sampleProfile),
      /không có bộ nhớ bền vững IndexedDB/i
    );
  });

  // P1-R10-03: Active external renewable lease (when Web Locks unavailable) blocks boot replay + switchGenerationAtomic verifies ownerTabId
  const navDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {},
  });
  try {
    await withMockEnv({}, async ({ store }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();

      const journal: PendingRestoreJournal = {
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        expectedGeneration: 'G1',
        expectedRevision: 1,
        restoreScope: 'legacy_scholar_data',
        ownerTabId: 'tab_active_other',
        heartbeatAt: Date.now() - RESTORE_LEASE_TTL_MS - 5000, // stale journal timestamp...
        localStorageSnapshot: [[LS_KEY, JSON.stringify(sampleProfile)]],
        storeSnapshots: {
          legacyIdb: { captured: true, present: true, value: sampleProfile },
          chatThreads: { captured: false },
          overlay: { captured: false },
        },
      };
      await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, journal);
      // ...kept alive by active renewable lease in LS!
      store.set(
        RESTORE_LEASE_LS_KEY,
        JSON.stringify({
          ownerTabId: 'tab_active_other',
          updatedAt: Date.now(),
          expiresAt: Date.now() + 5000,
        })
      );

      resetBootStateForTests();
      setActiveDriverForTests(driver);
      const bootRes = await initializeStorageBoot();
      assert.equal(bootRes.status, 'recovery');
      assert.match(bootRes.error || '', /ACTIVE_RESTORE_IN_ANOTHER_TAB/);
      assert.ok(await driver.get('journal', PENDING_RESTORE_JOURNAL_KEY));

      // Atomic commit ownership fence must reject commit if ownerTabId does not match live WAL
      store.delete(RESTORE_LEASE_LS_KEY);
      await assert.rejects(
        () =>
          commitGenerationSnapshot({
            expectedJournalOwnerTabId: 'tab_wrong_owner',
            records: [{ store: 'profile', key: LS_KEY, value: sampleProfile }],
          }),
        /ownership fence/i
      );
    });
  } finally {
    if (navDesc) {
      Object.defineProperty(globalThis, 'navigator', navDesc);
    } else {
      delete (globalThis as Record<string, unknown>).navigator;
    }
  }
});

test('R11 P1-R10-04, P1-R10-05 & P2-R10-01: Strict image binary checks, Data: prose survival, and strict v3 manifest rules', async () => {
  const realPng = makeValidTestPngDataUrl(1500, 'r11-strict');
  const noteProfile = createSeedData();
  noteProfile.notes = [
    {
      id: 'n-r11-png',
      title: 'PNG Validation Note',
      content: realPng,
      domain: 'it',
      tags: ['png'],
      pinned: false,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];
  const full = await buildFullScholarOSBackupPayloadAsync(noteProfile);
  assert.equal(validateBackupFile(JSON.stringify(full)).valid, true);

  const rawPngBytes = Buffer.from(
    full.mediaPayloads!.med_bkp_001.dataUrl.split(',')[1],
    'base64'
  );

  // P1-R10-04A: PNG with invalid bit depth (3) + valid recomputed CRC -> Reject
  const badDepthBytes = new Uint8Array(rawPngBytes);
  badDepthBytes[24] = 3;
  recomputePngCrc32ForBytes(badDepthBytes);
  const badDepthUrl = `data:image/png;base64,${Buffer.from(badDepthBytes).toString('base64')}`;
  const badDepthBackup = structuredClone(full);
  badDepthBackup.mediaPayloads!.med_bkp_001.dataUrl = badDepthUrl;
  badDepthBackup.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256(badDepthUrl);
  badDepthBackup.mediaPayloads!.med_bkp_001.sizeBytes = badDepthBytes.length;
  badDepthBackup.mediaManifest![0].sha256 = badDepthBackup.mediaPayloads!.med_bkp_001.sha256;
  badDepthBackup.mediaManifest![0].sizeBytes = badDepthBytes.length;
  assert.equal(validateBackupFile(JSON.stringify(badDepthBackup)).valid, false);

  // P1-R10-04B: PNG with invalid color type (5) + valid recomputed CRC -> Reject
  const badColorBytes = new Uint8Array(rawPngBytes);
  badColorBytes[25] = 5;
  recomputePngCrc32ForBytes(badColorBytes);
  const badColorUrl = `data:image/png;base64,${Buffer.from(badColorBytes).toString('base64')}`;
  const badColorBackup = structuredClone(full);
  badColorBackup.mediaPayloads!.med_bkp_001.dataUrl = badColorUrl;
  badColorBackup.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256(badColorUrl);
  badColorBackup.mediaPayloads!.med_bkp_001.sizeBytes = badColorBytes.length;
  badColorBackup.mediaManifest![0].sha256 = badColorBackup.mediaPayloads!.med_bkp_001.sha256;
  badColorBackup.mediaManifest![0].sizeBytes = badColorBytes.length;
  assert.equal(validateBackupFile(JSON.stringify(badColorBackup)).valid, false);

  // P1-R10-04C: Truncated 4-byte JPEG -> Reject
  const truncJpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const truncJpegUrl = `data:image/jpeg;base64,${Buffer.from(truncJpegBytes).toString('base64')}`;
  const truncJpegBackup = structuredClone(full);
  truncJpegBackup.mediaPayloads!.med_bkp_001.dataUrl = truncJpegUrl;
  truncJpegBackup.mediaPayloads!.med_bkp_001.mimeType = 'image/jpeg';
  truncJpegBackup.mediaPayloads!.med_bkp_001.sizeBytes = truncJpegBytes.length;
  truncJpegBackup.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256(truncJpegUrl);
  truncJpegBackup.mediaManifest![0].mimeType = 'image/jpeg';
  truncJpegBackup.mediaManifest![0].sizeBytes = truncJpegBytes.length;
  truncJpegBackup.mediaManifest![0].sha256 = truncJpegBackup.mediaPayloads!.med_bkp_001.sha256;
  assert.equal(validateBackupFile(JSON.stringify(truncJpegBackup)).valid, false);

  // P1-R10-04D: Malformed SVG with unclosed child element -> Reject
  const badSvg = '<svg xmlns="http://www.w3.org/2000/svg"><rect></svg>';
  const badSvgUrl = `data:image/svg+xml;base64,${Buffer.from(badSvg, 'utf8').toString('base64')}`;
  const badSvgBackup = structuredClone(full);
  badSvgBackup.mediaPayloads!.med_bkp_001.dataUrl = badSvgUrl;
  badSvgBackup.mediaPayloads!.med_bkp_001.mimeType = 'image/svg+xml';
  badSvgBackup.mediaPayloads!.med_bkp_001.sizeBytes = Buffer.byteLength(badSvg, 'utf8');
  badSvgBackup.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256(badSvgUrl);
  badSvgBackup.mediaManifest![0].mimeType = 'image/svg+xml';
  badSvgBackup.mediaManifest![0].sizeBytes = Buffer.byteLength(badSvg, 'utf8');
  badSvgBackup.mediaManifest![0].sha256 = badSvgBackup.mediaPayloads!.med_bkp_001.sha256;
  assert.equal(validateBackupFile(JSON.stringify(badSvgBackup)).valid, false);

  // P1-R10-04E: Invalid raw Base64 inside pastedImages[].data object -> Reject
  const badPastedObj = buildScholarOSBackupPayload(createSeedData());
  badPastedObj.storage[CHAT_THREADS_KEY] = [
    {
      id: 'thr_bad_obj',
      title: 'Broken pasted object',
      domain: 'it',
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      messages: [
        {
          id: 'm1',
          role: 'user',
          content: 'Check image',
          createdAt: '2026-12-14T00:00:00.000Z',
          pastedImages: [{ mimeType: 'image/png', data: 'SGVsbG8=' }],
        },
      ],
    },
  ];
  badPastedObj.integrityChecksum = computeBackupStorageChecksum(badPastedObj.storage);
  assert.equal(validateBackupFile(JSON.stringify(badPastedObj)).valid, false);

  // P1-R10-05: Ordinary educational text starting with "Data:" survives quick & full round-trips!
  const proseProfile = createSeedData();
  proseProfile.scratchpad = 'Data: 2026 practice results\nDATA: summary line';
  const quickProse = buildScholarOSBackupPayload(proseProfile, { mode: 'quick' });
  assert.equal(validateBackupFile(JSON.stringify(quickProse)).valid, true);
  const fullProse = await buildFullScholarOSBackupPayloadAsync(proseProfile);
  assert.equal(validateBackupFile(JSON.stringify(fullProse)).valid, true);

  // P2-R10-01: Schema v3 rejects +1 byte discrepancy, manifest size=1, and stripped mediaManifest
  const plusOne = structuredClone(full);
  plusOne.mediaPayloads!.med_bkp_001.sizeBytes += 1;
  plusOne.mediaManifest![0].sizeBytes = plusOne.mediaPayloads!.med_bkp_001.sizeBytes;
  assert.equal(validateBackupFile(JSON.stringify(plusOne)).valid, false);

  const badManifestSize = structuredClone(full);
  badManifestSize.mediaManifest![0].sizeBytes = 1;
  assert.equal(validateBackupFile(JSON.stringify(badManifestSize)).valid, false);

  const strippedManifest = structuredClone(full);
  delete strippedManifest.mediaManifest;
  assert.equal(validateBackupFile(JSON.stringify(strippedManifest)).valid, false);
});
