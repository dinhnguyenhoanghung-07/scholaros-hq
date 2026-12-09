import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HEAVY_MEDIA_THRESHOLD_BYTES,
  migrateV1ToV2,
  parseQuickImportSm2Cards,
} from './migrator.ts';

test('migrateV1ToV2 upgrades unversioned backup, strips secrets, and extracts heavy media > 50KB', () => {
  const heavyBase64 = 'A'.repeat(80_000);
  const v1Payload = {
    apiKey: 'AIza-secret-should-not-remain',
    pinHash: '1234',
    settings: {
      geminiApiKey: 'secret-nested',
      theme: 'giay-am',
    },
    courses: {
      ENG101: { status: 'active', currentLesson: 2, completedIds: ['l1'] },
      WEB202: { status: 'frozen', completedIds: [] },
    },
    sm2Cards: [
      { id: 'c1', tag: 'ENG101', front: 'mitigate', back: 'giảm nhẹ', interval: 6 },
    ],
    oakIllustrationDataUrl: `data:image/png;base64,${heavyBase64}`,
  };

  const res = migrateV1ToV2(v1Payload, {
    nowIso: '2026-12-09T12:00:00.000Z',
    deviceId: 'test-win11',
  });

  assert.equal(res.sourceSchemaVersion, 1);
  assert.equal(res.backup.schemaVersion, 2);
  assert.equal(res.backup.updatedAt, '2026-12-09T12:00:00.000Z');
  assert.equal(res.strippedSensitiveKeys, 3);
  assert.equal(res.extractedBlobs.length, 1);
  assert.ok(res.extractedBlobs[0].sizeBytes > HEAVY_MEDIA_THRESHOLD_BYTES);
  assert.equal(res.backup.mediaManifest.length, 1);
  assert.equal(res.backup.mediaManifest[0].type, 'image_8k');
  assert.equal(res.backup.legacyData?.oakIllustrationDataUrl, 'media-ref://med_auto_001');

  const serialized = JSON.stringify(res.backup);
  assert.ok(!serialized.includes('AIza-secret-should-not-remain'));
  assert.ok(!serialized.includes('secret-nested'));
  assert.ok(!serialized.includes('1234'));
  assert.ok(serialized.length < 5_000);
});

test('parseQuickImportSm2Cards parses Grok Bot SM2 lines cleanly', () => {
  const sample = [
    'Đáp án nhanh hôm nay:',
    '[SM2-CARD] mitigate (v) | làm dịu bớt, giảm nhẹ | ENG101',
    '[SM2-CARD] tràn số int + int | dùng long long sum = 0LL | CS101',
    'Dòng chữ thường không phải thẻ',
  ].join('\n');

  const parsed = parseQuickImportSm2Cards(sample);
  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0], {
    front: 'mitigate (v)',
    back: 'làm dịu bớt, giảm nhẹ',
    tag: 'ENG101',
  });
  assert.deepEqual(parsed[1], {
    front: 'tràn số int + int',
    back: 'dùng long long sum = 0LL',
    tag: 'CS101',
  });
});
