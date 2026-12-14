import { TOEIC_LISTENING_DRILLS } from './toeicV3FoundationData';
import { TOEIC_B1_LISTENING_SETS } from './toeicPhaB1ListeningData';
import { TOEIC_MINI_TEST_CATALOG } from './toeicPhaB1TestsData';

export interface ToeicAudioSlot {
  slotId: string;
  source: 'drill' | 'b1_set' | 'catalog_exam';
  part: 1 | 2 | 3 | 4;
  accent: 'en-US' | 'en-GB' | 'en-AU';
  assetUrl?: string;
  transcriptText: string;
  testId?: string;
}

export function inferAccentCode(accentHint?: string): 'en-US' | 'en-GB' | 'en-AU' {
  const raw = (accentHint || '').toLowerCase();
  if (/anh|uk|gb/.test(raw)) return 'en-GB';
  if (/úc|au|aus/.test(raw)) return 'en-AU';
  return 'en-US';
}

function buildToeicAudioManifest(): ToeicAudioSlot[] {
  const slots: ToeicAudioSlot[] = [];

  for (const drill of TOEIC_LISTENING_DRILLS) {
    slots.push({
      slotId: drill.id,
      source: 'drill',
      part: drill.part,
      accent: inferAccentCode(drill.accentHint),
      assetUrl: drill.audioUrl,
      transcriptText: drill.audioText,
    });
  }

  for (const set of TOEIC_B1_LISTENING_SETS) {
    slots.push({
      slotId: set.id,
      source: 'b1_set',
      part: set.part,
      accent: inferAccentCode(set.accentHint),
      assetUrl: set.audioUrl,
      transcriptText: set.audioText,
    });
  }

  for (const test of TOEIC_MINI_TEST_CATALOG) {
    const seenKeys = new Set<string>();
    for (const q of test.questions) {
      if (!q.audioText || q.part > 4) continue;
      const groupKey = q.audioGroupId || q.id;
      const slotId = `${test.id}::${groupKey}`;
      if (seenKeys.has(slotId)) continue;
      seenKeys.add(slotId);
      slots.push({
        slotId,
        source: 'catalog_exam',
        part: q.part as 1 | 2 | 3 | 4,
        accent: 'en-US',
        transcriptText: q.audioText,
        testId: test.id,
      });
    }
  }

  return slots;
}

export const TOEIC_AUDIO_MANIFEST: readonly ToeicAudioSlot[] = buildToeicAudioManifest();

const SLOT_BY_ID = new Map<string, ToeicAudioSlot>(
  TOEIC_AUDIO_MANIFEST.map((slot) => [slot.slotId, slot])
);

export function getToeicAudioSlot(slotId: string): ToeicAudioSlot | undefined {
  return SLOT_BY_ID.get(slotId);
}

export function getToeicAudioSlotByText(text: string): ToeicAudioSlot | undefined {
  const norm = text.trim();
  if (!norm) return undefined;
  return TOEIC_AUDIO_MANIFEST.find((slot) => slot.transcriptText.trim() === norm);
}
