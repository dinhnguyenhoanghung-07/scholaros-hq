import assert from 'node:assert/strict';
import { TOEIC_AUDIO_MANIFEST, getToeicAudioSlot } from '../src/data/toeicAudioManifest';
import {
  PART1_QUESTION_SCENE_MAP,
  TOEIC_PART1_SCENES,
  resolveToeicPart1Scene,
} from '../src/data/toeicImageManifest';
import { TOEIC_LISTENING_DRILLS } from '../src/data/toeicV3FoundationData';
import { TOEIC_B1_LISTENING_SETS } from '../src/data/toeicPhaB1ListeningData';
import { TOEIC_MINI_TEST_CATALOG } from '../src/data/toeicPhaB1TestsData';

function runAudit(): void {
  // 1. Validate audio slots completeness & uniqueness
  const slotIds = new Set<string>();
  for (const slot of TOEIC_AUDIO_MANIFEST) {
    assert.ok(slot.slotId.length > 0, 'Empty slotId in TOEIC_AUDIO_MANIFEST');
    assert.ok(!slotIds.has(slot.slotId), `Duplicate slotId in TOEIC_AUDIO_MANIFEST: ${slot.slotId}`);
    slotIds.add(slot.slotId);
    assert.ok(slot.transcriptText.trim().length > 0, `Empty transcriptText for slot ${slot.slotId}`);
  }

  for (const d of TOEIC_LISTENING_DRILLS) {
    assert.ok(getToeicAudioSlot(d.id), `Missing drill audio slot: ${d.id}`);
  }
  for (const s of TOEIC_B1_LISTENING_SETS) {
    assert.ok(getToeicAudioSlot(s.id), `Missing B1 listening set audio slot: ${s.id}`);
  }
  for (const test of TOEIC_MINI_TEST_CATALOG) {
    for (const q of test.questions) {
      if (!q.audioText || q.part > 4) continue;
      const slotId = `${test.id}::${q.audioGroupId || q.id}`;
      assert.ok(getToeicAudioSlot(slotId), `Missing catalog audio slot: ${slotId}`);
    }
  }

  // 2. Validate Part 1 SVG scene library & coverage
  assert.ok(
    TOEIC_PART1_SCENES.length >= 12,
    `Expected >= 12 unique SVG scenes, found ${TOEIC_PART1_SCENES.length}`
  );
  const seenSvg = new Set<string>();
  for (const scene of TOEIC_PART1_SCENES) {
    assert.ok(
      scene.svgDataUri.startsWith('data:image/svg+xml;utf8,'),
      `Invalid SVG data URI for scene ${scene.sceneId}`
    );
    assert.ok(!seenSvg.has(scene.svgDataUri), `Duplicate SVG artwork for scene ${scene.sceneId}`);
    seenSvg.add(scene.svgDataUri);
  }

  let part1Checked = 0;
  for (const d of TOEIC_LISTENING_DRILLS) {
    if (d.part !== 1) continue;
    assert.ok(PART1_QUESTION_SCENE_MAP[d.id], `Missing Part 1 map for drill ${d.id}`);
    assert.ok(resolveToeicPart1Scene(d.id, d.audioText).svgDataUri.startsWith('data:image/svg+xml'));
    part1Checked += 1;
  }
  for (const s of TOEIC_B1_LISTENING_SETS) {
    if (s.part !== 1) continue;
    assert.ok(PART1_QUESTION_SCENE_MAP[s.id], `Missing Part 1 map for B1 set ${s.id}`);
    assert.ok(resolveToeicPart1Scene(s.id, s.audioText).svgDataUri.startsWith('data:image/svg+xml'));
    part1Checked += 1;
  }
  for (const test of TOEIC_MINI_TEST_CATALOG) {
    for (const q of test.questions) {
      if (q.part !== 1) continue;
      assert.ok(PART1_QUESTION_SCENE_MAP[q.id], `Missing Part 1 map for exam question ${q.id}`);
      assert.ok(resolveToeicPart1Scene(q.id, q.audioText).svgDataUri.startsWith('data:image/svg+xml'));
      part1Checked += 1;
    }
  }

  console.log(
    `[audit:toeic] PASS — ${TOEIC_AUDIO_MANIFEST.length} audio slots verified, ${TOEIC_PART1_SCENES.length} unique SVG scenes verified across ${part1Checked}/16 Part 1 items.`
  );
}

runAudit();
