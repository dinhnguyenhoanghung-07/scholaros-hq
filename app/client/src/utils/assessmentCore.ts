export type AssessmentSource =
  | 'holistic_quiz'
  | 'holistic_transfer'
  | 'cpp_mcq'
  | 'calculus_mcq'
  | 'discrete_mcq'
  | 'toeic_mcq'
  | 'toeic_reading'
  | 'toeic_listening'
  | 'toeic_test';

export interface AssessmentOption {
  id: string;
  text: string;
  explanation?: string;
}

export interface AssessmentQuestion {
  id: string;
  source: AssessmentSource;
  prompt: string;
  options: AssessmentOption[];
  correctOptionId: string;
  explanation?: string;
  singleWordGrammar?: boolean;
  preserveOptionOrder?: boolean;
  part?: number;
  testId?: string;
}

export interface ShuffledAttemptItem {
  questionId: string;
  attemptSeed: string;
  orderedOptions: AssessmentOption[];
  correctShuffledIndex: number;
  optionIdOrder: string[];
}

export interface LegacyQuestionInput {
  id: string;
  source: AssessmentSource;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  optionExplanations?: readonly string[];
  explanation?: string;
  singleWordGrammar?: boolean;
  preserveOptionOrder?: boolean;
  part?: number;
  testId?: string;
}

export function normalizeLegacyQuestion(raw: LegacyQuestionInput): AssessmentQuestion {
  const safeCorrectIdx =
    raw.correctIndex >= 0 && raw.correctIndex < raw.options.length ? raw.correctIndex : 0;
  const options: AssessmentOption[] = raw.options.map((text, idx) => ({
    id: `opt_${idx}`,
    text,
    ...(raw.optionExplanations?.[idx] !== undefined
      ? { explanation: raw.optionExplanations[idx] }
      : {}),
  }));

  return {
    id: raw.id,
    source: raw.source,
    prompt: raw.prompt,
    options,
    correctOptionId: `opt_${safeCorrectIdx}`,
    ...(raw.explanation !== undefined ? { explanation: raw.explanation } : {}),
    ...(raw.singleWordGrammar ? { singleWordGrammar: true } : {}),
    ...(raw.preserveOptionOrder ? { preserveOptionOrder: true } : {}),
    ...(raw.part !== undefined ? { part: raw.part } : {}),
    ...(raw.testId !== undefined ? { testId: raw.testId } : {}),
  };
}

function hashSeedString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleAssessmentQuestion(
  question: AssessmentQuestion,
  attemptSeed: string
): ShuffledAttemptItem {
  const orderedOptions = question.options.map((o) => ({ ...o }));
  if (!question.preserveOptionOrder && orderedOptions.length > 1) {
    const rng = createMulberry32(hashSeedString(`${attemptSeed}::${question.id}`));
    for (let i = orderedOptions.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = orderedOptions[i];
      orderedOptions[i] = orderedOptions[j];
      orderedOptions[j] = tmp;
    }
  }

  const correctShuffledIndex = orderedOptions.findIndex(
    (o) => o.id === question.correctOptionId
  );

  return {
    questionId: question.id,
    attemptSeed,
    orderedOptions,
    correctShuffledIndex,
    optionIdOrder: orderedOptions.map((o) => o.id),
  };
}

export function getOriginalOptionIndex(optionId: string): number {
  const parsed = Number(optionId.slice(4));
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}

const HARDCODED_LETTER_PATTERNS: RegExp[] = [
  /(?:[Đđ]áp\s*án(?:\s*(?:đúng|chuẩn))?|[Cc]họn(?:\s*đáp\s*án)?|[Pp]hương\s*án(?:\s*đúng)?|[Cc]âu\s*đúng|[Ll]ựa\s*chọn(?:\s*đúng)?|[Oo]ption|[Cc]orrect\s*answer(?:\s*is)?)\s*(?:là|:)?\s*\(?[A-D]\)?(?=[\s.,;:!?)]|$)/,
  /^\s*\(?[A-D]\)\s*(?:đúng|sai|là\s+đáp\s*án|is\s+correct)\b/im,
  /^\s*\([A-D]\)\s+\S/m,
  /(?:->|=>|→)\s*(?:[Cc]họn\s*)?`?\(?[A-D]\)?(?=[\s`.,;:!?)]|$)/,
];

export function detectHardcodedLetterLeak(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  return HARDCODED_LETTER_PATTERNS.some((re) => re.test(text));
}

export function isShortSingleWordGrammarOptions(options: readonly string[]): boolean {
  if (options.length === 0) return false;
  return options.every((opt) => {
    const trimmed = opt.trim();
    if (!trimmed) return false;
    if (/[.,!?;:]/.test(trimmed)) return false;
    const words = trimmed.split(/\s+/);
    return words.length <= 2 && trimmed.length <= 24;
  });
}

export interface QuestionBankAuditConfig {
  datasetName: string;
  maxFourOptShare?: number;
  maxThreeOptShare?: number;
  maxLongestAdvantagePp?: number;
  maxShortestAdvantagePp?: number;
  checkDuplicatesWithinBank?: boolean;
}

export interface QuestionBankAuditReport {
  datasetName: string;
  total: number;
  fourOptCount: number;
  threeOptCount: number;
  distribution4: [number, number, number, number];
  distribution3: [number, number, number];
  maxShare4: number;
  maxShare3: number;
  uniquelyLongestCount: number;
  uniquelyLongestEligible: number;
  uniquelyLongestRate: number;
  uniquelyShortestCount: number;
  uniquelyShortestEligible: number;
  uniquelyShortestRate: number;
  randomBaselineRate: number;
  longestAdvantagePp: number;
  shortestAdvantagePp: number;
  hardcodedLetterLeakIds: string[];
  invalidPart2Ids: string[];
  duplicatePromptGroups: Array<{ prompt: string; ids: string[] }>;
  violations: string[];
  pass: boolean;
}

export function analyzeQuestionBankIntegrity(
  questions: readonly AssessmentQuestion[],
  config: QuestionBankAuditConfig
): QuestionBankAuditReport {
  const maxFourOptShare = config.maxFourOptShare ?? 0.35;
  const maxThreeOptShare = config.maxThreeOptShare ?? 0.42;
  const maxLongestAdvantagePp = config.maxLongestAdvantagePp ?? 15;
  const maxShortestAdvantagePp = config.maxShortestAdvantagePp ?? 15;
  const checkDuplicatesWithinBank = config.checkDuplicatesWithinBank ?? true;

  const distribution4: [number, number, number, number] = [0, 0, 0, 0];
  const distribution3: [number, number, number] = [0, 0, 0];
  let fourOptCount = 0;
  let threeOptCount = 0;

  let uniquelyLongestCount = 0;
  let uniquelyShortestCount = 0;
  let uniquelyLongestEligible = 0;
  let weightedBaselineSum = 0;

  const hardcodedLetterLeakIds: string[] = [];
  const invalidPart2Ids: string[] = [];
  const promptMap = new Map<string, string[]>();

  for (const q of questions) {
    const correctIdx = q.options.findIndex((o) => o.id === q.correctOptionId);

    if (q.part === 2 && q.options.length !== 3) {
      invalidPart2Ids.push(q.id);
    }

    if (q.options.length === 4 && correctIdx >= 0 && correctIdx < 4) {
      fourOptCount += 1;
      distribution4[correctIdx] += 1;
    } else if (q.options.length === 3 && correctIdx >= 0 && correctIdx < 3) {
      threeOptCount += 1;
      distribution3[correctIdx] += 1;
    }

    if (!q.singleWordGrammar && correctIdx >= 0 && q.options.length >= 3) {
      uniquelyLongestEligible += 1;
      weightedBaselineSum += 1 / q.options.length;
      const correctLen = q.options[correctIdx].text.trim().length;
      const distractorLens = q.options
        .filter((_, idx) => idx !== correctIdx)
        .map((o) => o.text.trim().length);
      const maxDistractorLen = Math.max(...distractorLens);
      const minDistractorLen = Math.min(...distractorLens);
      if (correctLen > maxDistractorLen) {
        uniquelyLongestCount += 1;
      }
      if (correctLen < minDistractorLen) {
        uniquelyShortestCount += 1;
      }
    }

    const textsToCheck: string[] = [];
    if (q.explanation) textsToCheck.push(q.explanation);
    for (const opt of q.options) {
      if (opt.explanation) textsToCheck.push(opt.explanation);
    }
    if (textsToCheck.some((t) => detectHardcodedLetterLeak(t))) {
      hardcodedLetterLeakIds.push(q.id);
    }

    if (checkDuplicatesWithinBank) {
      const normalizedPrompt = q.prompt
        .replace(/^\[Part\s*\d+[^\]]*\]\s*/i, '')
        .trim()
        .toLowerCase();
      if (normalizedPrompt.length > 0) {
        const key = `${q.part ?? 'x'}::${normalizedPrompt}::${q.options.map((o) => o.text.trim().toLowerCase()).sort().join('|')}`;
        const list = promptMap.get(key) || [];
        list.push(q.id);
        promptMap.set(key, list);
      }
    }
  }

  const maxShare4 = fourOptCount > 0 ? Math.max(...distribution4) / fourOptCount : 0;
  const maxShare3 = threeOptCount > 0 ? Math.max(...distribution3) / threeOptCount : 0;
  const uniquelyLongestRate =
    uniquelyLongestEligible > 0 ? uniquelyLongestCount / uniquelyLongestEligible : 0;
  const uniquelyShortestRate =
    uniquelyLongestEligible > 0 ? uniquelyShortestCount / uniquelyLongestEligible : 0;
  const randomBaselineRate =
    uniquelyLongestEligible > 0 ? weightedBaselineSum / uniquelyLongestEligible : 0.25;
  const longestAdvantagePp = Number(
    ((uniquelyLongestRate - randomBaselineRate) * 100).toFixed(2)
  );
  const shortestAdvantagePp = Number(
    ((uniquelyShortestRate - randomBaselineRate) * 100).toFixed(2)
  );

  const duplicatePromptGroups: Array<{ prompt: string; ids: string[] }> = [];
  for (const [key, ids] of promptMap.entries()) {
    if (ids.length > 1) {
      duplicatePromptGroups.push({ prompt: key.slice(0, 90), ids });
    }
  }

  const violations: string[] = [];
  if (fourOptCount >= 8 && maxShare4 > maxFourOptShare) {
    violations.push(
      `4-option answer skew ${(maxShare4 * 100).toFixed(1)}% > ${(maxFourOptShare * 100).toFixed(0)}% [${distribution4.join('/')}]`
    );
  }
  if (threeOptCount >= 6 && maxShare3 > maxThreeOptShare) {
    violations.push(
      `3-option answer skew ${(maxShare3 * 100).toFixed(1)}% > ${(maxThreeOptShare * 100).toFixed(0)}% [${distribution3.join('/')}]`
    );
  }
  if (uniquelyLongestEligible >= 8 && longestAdvantagePp > maxLongestAdvantagePp) {
    violations.push(
      `Uniquely-longest option bias ${(uniquelyLongestRate * 100).toFixed(1)}% (+${longestAdvantagePp.toFixed(1)}pp > +${maxLongestAdvantagePp}pp baseline)`
    );
  }
  if (uniquelyLongestEligible >= 8 && shortestAdvantagePp > maxShortestAdvantagePp) {
    violations.push(
      `Uniquely-shortest option bias ${(uniquelyShortestRate * 100).toFixed(1)}% (+${shortestAdvantagePp.toFixed(1)}pp > +${maxShortestAdvantagePp}pp baseline)`
    );
  }
  if (hardcodedLetterLeakIds.length > 0) {
    violations.push(
      `${hardcodedLetterLeakIds.length} questions leak hardcoded answer letters in explanation/solution`
    );
  }
  if (invalidPart2Ids.length > 0) {
    violations.push(
      `${invalidPart2Ids.length} Part 2 questions do not have exactly 3 options`
    );
  }
  if (duplicatePromptGroups.length > 0) {
    violations.push(
      `${duplicatePromptGroups.length} duplicate prompt/option groups within bank`
    );
  }

  return {
    datasetName: config.datasetName,
    total: questions.length,
    fourOptCount,
    threeOptCount,
    distribution4,
    distribution3,
    maxShare4,
    maxShare3,
    uniquelyLongestCount,
    uniquelyLongestEligible,
    uniquelyLongestRate,
    uniquelyShortestCount,
    uniquelyShortestEligible: uniquelyLongestEligible,
    uniquelyShortestRate,
    randomBaselineRate,
    longestAdvantagePp,
    shortestAdvantagePp,
    hardcodedLetterLeakIds,
    invalidPart2Ids,
    duplicatePromptGroups,
    violations,
    pass: violations.length === 0,
  };
}
