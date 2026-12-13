export {
  HOLISTIC_CLUSTERS,
  type HolisticClusterMeta,
  type HolisticLesson,
  type HolisticPillar,
  type HolisticQuizQuestion,
  type HolisticSm2CardSeed,
  type HolisticTier,
  type HolisticTransferQuestion,
} from './holisticDevelopmentTypes';

import { HOLISTIC_SKILLS_LESSONS } from './holisticSkillsLessons';
import { HOLISTIC_FOUNDATIONS_LESSONS } from './holisticFoundationsLessons';
import { HolisticLesson } from './holisticDevelopmentTypes';

export const HOLISTIC_LESSONS: HolisticLesson[] = [
  ...HOLISTIC_SKILLS_LESSONS,
  ...HOLISTIC_FOUNDATIONS_LESSONS,
].sort((a, b) => a.order - b.order);
