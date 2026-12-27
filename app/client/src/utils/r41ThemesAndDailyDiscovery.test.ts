import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BG_PATTERNS,
  DARK_MOOD_THEMES,
  LIGHT_MOOD_THEMES,
  MOOD_THEMES,
  MOOD_THEME_MAP,
  getDailySuggestedMood,
  getDailySuggestedPattern,
  isDarkMoodTheme,
  isValidBgPattern,
  isValidMoodTheme,
} from './moodTheme';
import {
  DAILY_DISCOVERIES,
  getDailyDiscoveryIndex,
} from '../data/dailyDiscoveriesData';

test('R41: 10 curated mood themes preserve legacy 4 IDs and balance 5 light / 5 dark', () => {
  assert.equal(MOOD_THEMES.length, 10);
  assert.equal(LIGHT_MOOD_THEMES.length, 5);
  assert.equal(DARK_MOOD_THEMES.length, 5);

  const ids = new Set(MOOD_THEMES.map((m) => m.id));
  assert.equal(ids.size, 10);

  for (const legacyId of ['paper', 'moss', 'amber', 'starlight']) {
    assert.equal(isValidMoodTheme(legacyId), true, `Missing legacy mood: ${legacyId}`);
  }
  assert.equal(isValidMoodTheme('nonexistent'), false);
  assert.equal(isDarkMoodTheme('starlight'), true);
  assert.equal(isDarkMoodTheme('pine'), true);
  assert.equal(isDarkMoodTheme('espresso'), true);
  assert.equal(isDarkMoodTheme('nebula'), true);
  assert.equal(isDarkMoodTheme('graphite'), true);
  assert.equal(isDarkMoodTheme('sea'), false);
  assert.equal(isDarkMoodTheme('sakura'), false);
  assert.equal(MOOD_THEME_MAP.paper.swatchBg, '#F7F6F2');
});

test('R41: 6 background patterns and daily auto-rotation helpers are deterministic and polarity-safe', () => {
  assert.equal(BG_PATTERNS.length, 6);
  const patIds = new Set(BG_PATTERNS.map((p) => p.id));
  assert.equal(patIds.size, 6);
  assert.equal(isValidBgPattern('dots'), true);
  assert.equal(isValidBgPattern('aurora'), true);
  assert.equal(isValidBgPattern('invalid'), false);

  const lightSet = new Set<string>();
  const darkSet = new Set<string>();
  const patternSet = new Set<string>();
  for (let d = 1; d <= 10; d++) {
    const date = `2026-12-${String(d).padStart(2, '0')}`;
    const lm = getDailySuggestedMood(date, 'light');
    const dm = getDailySuggestedMood(date, 'dark');
    assert.equal(isDarkMoodTheme(lm), false, `Expected light mood for ${date}`);
    assert.equal(isDarkMoodTheme(dm), true, `Expected dark mood for ${date}`);
    lightSet.add(lm);
    darkSet.add(dm);
    patternSet.add(getDailySuggestedPattern(date));
  }
  assert.equal(lightSet.size, 5, '10 consecutive days should cycle through all 5 light moods');
  assert.equal(darkSet.size, 5, '10 consecutive days should cycle through all 5 dark moods');
  assert.ok(patternSet.size >= 4, 'Pattern rotation should vary across consecutive days');
});

test('R41: 35 daily discoveries cover 5 balanced categories with valid quizzes and no adjacent category repeats', () => {
  assert.equal(DAILY_DISCOVERIES.length, 35);
  const ids = new Set(DAILY_DISCOVERIES.map((d) => d.id));
  assert.equal(ids.size, 35);

  const counts = new Map<string, number>();
  for (const item of DAILY_DISCOVERIES) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    assert.equal(item.quiz.options.length, 3, `${item.id} must have 3 options`);
    assert.ok(
      item.quiz.correctIndex >= 0 && item.quiz.correctIndex <= 2,
      `${item.id} invalid correctIndex`
    );
    assert.ok(item.title.length > 5 && item.fact.length > 20, `${item.id} content too short`);
  }
  for (const cat of ['cpp', 'math', 'english', 'brain', 'story']) {
    assert.equal(counts.get(cat), 7, `Category ${cat} should have 7 discoveries`);
  }

  for (let d = 1; d <= 15; d++) {
    const d1 = `2026-12-${String(d).padStart(2, '0')}`;
    const d2 = `2026-12-${String(d + 1).padStart(2, '0')}`;
    const c1 = DAILY_DISCOVERIES[getDailyDiscoveryIndex(d1)].category;
    const c2 = DAILY_DISCOVERIES[getDailyDiscoveryIndex(d2)].category;
    assert.notEqual(c1, c2, `Consecutive days ${d1} and ${d2} should rotate category`);
  }
});
