import { CURRICULUM_LESSONS } from '../src/data/curriculumData';
import { HOLISTIC_LESSONS } from '../src/data/holisticDevelopmentData';
import { TOEIC_B1_LISTENING_SETS } from '../src/data/toeicPhaB1ListeningData';
import {
  TOEIC_B1_READING_BANK,
  TOEIC_MINI_TEST_CATALOG,
} from '../src/data/toeicPhaB1TestsData';
import {
  AssessmentQuestion,
  analyzeQuestionBankIntegrity,
  isShortSingleWordGrammarOptions,
  normalizeLegacyQuestion,
  shuffleAssessmentQuestion,
} from '../src/utils/assessmentCore';

const strictMode = process.argv.includes('--strict');

const holisticQuestions: AssessmentQuestion[] = HOLISTIC_LESSONS.flatMap((lesson) => [
  ...lesson.quiz.map((q) =>
    normalizeLegacyQuestion({
      id: `${lesson.id}::quiz::${q.id}`,
      source: 'holistic_quiz',
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      optionExplanations: q.optionExplanations,
    })
  ),
  ...lesson.transferCheck.map((t) =>
    normalizeLegacyQuestion({
      id: `${lesson.id}::transfer::${t.id}`,
      source: 'holistic_transfer',
      prompt: t.prompt,
      options: t.options,
      correctIndex: t.correctIndex,
      explanation: t.explanation,
    })
  ),
]);

const cppMcqQuestions: AssessmentQuestion[] = [];
const toeicCurriculumMcqQuestions: AssessmentQuestion[] = [];
const calculusMcqQuestions: AssessmentQuestion[] = [];
const discreteMcqQuestions: AssessmentQuestion[] = [];

for (const lesson of CURRICULUM_LESSONS) {
  for (const ex of lesson.exercises) {
    if (!ex.mcqExercise) continue;
    const isToeic = lesson.trackId === 'toeic';
    const isCalc = lesson.trackId === 'calculus';
    const isDisc = lesson.trackId === 'discrete';
    const q = normalizeLegacyQuestion({
      id: `${lesson.id}::${ex.id}`,
      source: isToeic ? 'toeic_mcq' : isCalc ? 'calculus_mcq' : isDisc ? 'discrete_mcq' : 'cpp_mcq',
      prompt: ex.prompt,
      options: ex.mcqExercise.options,
      correctIndex: ex.mcqExercise.correctIndex,
      optionExplanations: ex.mcqExercise.optionExplanations,
      explanation: `${ex.solutionMarkdown || ''}\n${ex.mcqExercise.takeaway || ''}`,
      singleWordGrammar: isToeic && isShortSingleWordGrammarOptions(ex.mcqExercise.options),
    });
    if (isToeic) {
      toeicCurriculumMcqQuestions.push(q);
    } else if (lesson.trackId === 'cpp') {
      cppMcqQuestions.push(q);
    } else if (isCalc) {
      calculusMcqQuestions.push(q);
    } else if (isDisc) {
      discreteMcqQuestions.push(q);
    }
  }
}

const toeicB1ListeningQuestions: AssessmentQuestion[] = TOEIC_B1_LISTENING_SETS.flatMap(
  (setItem) =>
    setItem.questions.map((q) =>
      normalizeLegacyQuestion({
        id: `${setItem.id}::${q.id}`,
        source: 'toeic_listening',
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        part: setItem.part,
      })
    )
);

const toeicB1ReadingQuestions: AssessmentQuestion[] = TOEIC_B1_READING_BANK.map((q) =>
  normalizeLegacyQuestion({
    id: q.id,
    source: 'toeic_reading',
    prompt: q.prompt,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    part: q.part,
    singleWordGrammar:
      (q.part === 5 || q.part === 6) && isShortSingleWordGrammarOptions(q.options),
  })
);

const toeicCatalogTestsQuestions: AssessmentQuestion[] = TOEIC_MINI_TEST_CATALOG.flatMap(
  (testItem) =>
    testItem.questions.map((q) =>
      normalizeLegacyQuestion({
        id: `${testItem.id}::${q.id}`,
        source: 'toeic_test',
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        part: q.part,
        testId: testItem.id,
        singleWordGrammar:
          (q.part === 5 || q.part === 6) && isShortSingleWordGrammarOptions(q.options),
      })
    )
);

const reports = [
  analyzeQuestionBankIntegrity(holisticQuestions, { datasetName: 'holistic-all' }),
  analyzeQuestionBankIntegrity(cppMcqQuestions, { datasetName: 'cpp-curriculum-mcq' }),
  analyzeQuestionBankIntegrity(calculusMcqQuestions, { datasetName: 'calculus-mcq' }),
  analyzeQuestionBankIntegrity(discreteMcqQuestions, { datasetName: 'discrete-mcq' }),
  analyzeQuestionBankIntegrity(toeicCurriculumMcqQuestions, {
    datasetName: 'toeic-curriculum-mcq',
  }),
  analyzeQuestionBankIntegrity(toeicB1ListeningQuestions, {
    datasetName: 'toeic-b1-listening',
  }),
  analyzeQuestionBankIntegrity(toeicB1ReadingQuestions, {
    datasetName: 'toeic-b1-reading',
  }),
  analyzeQuestionBankIntegrity(toeicCatalogTestsQuestions, {
    datasetName: 'toeic-catalog-tests',
  }),
];

// Verify 10,000 shuffle rounds preserve correctOptionId and explanation alignment
const shuffleSample = [
  ...holisticQuestions.slice(0, 10),
  ...cppMcqQuestions.slice(0, 10),
  ...calculusMcqQuestions.slice(0, 10),
  ...discreteMcqQuestions.slice(0, 10),
  ...toeicCatalogTestsQuestions.slice(0, 10),
];
let shuffleFailures = 0;
for (let i = 0; i < 10_000; i++) {
  const q = shuffleSample[i % shuffleSample.length];
  const res = shuffleAssessmentQuestion(q, `seed_${i}`);
  if (
    res.correctShuffledIndex < 0 ||
    res.orderedOptions[res.correctShuffledIndex]?.id !== q.correctOptionId
  ) {
    shuffleFailures += 1;
  }
}

console.log('\n[audit:questions] Question Integrity Report:');
for (const r of reports) {
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  console.log(
    `  - ${r.datasetName}: total=${r.total} | 4-opt=[${r.distribution4.join('/')}] (max ${pct(r.maxShare4)}) | 3-opt=[${r.distribution3.join('/')}] (max ${pct(r.maxShare3)}) | longest=${r.uniquelyLongestCount}/${r.uniquelyLongestEligible} (${pct(r.uniquelyLongestRate)}, ${r.longestAdvantagePp >= 0 ? '+' : ''}${r.longestAdvantagePp}pp) | shortest=${r.uniquelyShortestCount}/${r.uniquelyShortestEligible} (${pct(r.uniquelyShortestRate)}, ${r.shortestAdvantagePp >= 0 ? '+' : ''}${r.shortestAdvantagePp}pp) | leaks=${r.hardcodedLetterLeakIds.length} | badP2=${r.invalidPart2Ids.length} | dups=${r.duplicatePromptGroups.length} => ${r.pass ? 'PASS' : 'FAIL'}`
  );
  if (!r.pass) {
    for (const v of r.violations) {
      console.log(`      * VIOLATION: ${v}`);
    }
    if (r.hardcodedLetterLeakIds.length > 0) {
      console.log(`      * Leak sample IDs: ${r.hardcodedLetterLeakIds.slice(0, 6).join(', ')}`);
    }
    if (r.invalidPart2Ids.length > 0) {
      console.log(`      * Invalid Part 2 IDs: ${r.invalidPart2Ids.join(', ')}`);
    }
    if (r.duplicatePromptGroups.length > 0) {
      console.log(
        `      * Duplicate sample: ${r.duplicatePromptGroups.slice(0, 4).map((g) => g.ids.join(' == ')).join(' ; ')}`
      );
    }
  }
}
console.log(
  `[audit:questions] Shuffle invariance (10,000 seeds): failures=${shuffleFailures} (${shuffleFailures === 0 ? 'PASS' : 'FAIL'})`
);

const failedCount = reports.filter((r) => !r.pass).length + (shuffleFailures > 0 ? 1 : 0);
if (strictMode && failedCount > 0) {
  console.error(`[audit:questions] STRICT FAIL — ${failedCount} audit check(s) failed.`);
  process.exit(1);
}
