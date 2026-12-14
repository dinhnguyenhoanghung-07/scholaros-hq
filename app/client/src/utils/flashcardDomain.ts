import type { DomainId } from '../types';

export type FlashcardStudyDomain = 'language' | 'code' | 'concept';

export function resolveDeckStudyDomain(deck: {
  id?: string;
  title?: string;
  domain?: DomainId;
  isLanguageDeck?: boolean;
  speechLang?: string;
  studyDomain?: FlashcardStudyDomain;
}): FlashcardStudyDomain {
  if (deck.studyDomain) {
    return deck.studyDomain;
  }
  if (deck.isLanguageDeck === true) {
    return 'language';
  }

  const label = `${deck.id || ''} ${deck.title || ''}`;
  const isCodeLike =
    deck.domain === 'it' ||
    /\b(c\+\+|cpp|code|web|sql|git|algo|cs101|web202)\b/i.test(label);

  if (deck.isLanguageDeck === false) {
    return isCodeLike ? 'code' : 'concept';
  }

  if (
    deck.domain === 'language' ||
    (deck.speechLang || '').toLowerCase().startsWith('en')
  ) {
    return 'language';
  }
  if (isCodeLike) {
    return 'code';
  }
  return 'concept';
}

export function getAllowedPracticeModes(
  studyDomain: FlashcardStudyDomain
): Array<'sm2' | 'cloze' | 'dictation'> {
  if (studyDomain === 'language') {
    return ['sm2', 'cloze', 'dictation'];
  }
  if (studyDomain === 'code') {
    return ['sm2', 'cloze'];
  }
  return ['sm2'];
}
