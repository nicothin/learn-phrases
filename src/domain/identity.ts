import type { ExamplePhrase, Meaning, PartOfSpeech } from '../types';
import { meaningIdentityKey, phraseIdentityKey } from './normalize';

export const findMeaningIdentityConflict = ({
  meanings,
  lemma,
  pos,
  excludeId,
}: {
  meanings: Iterable<Meaning>;
  lemma: string;
  pos: PartOfSpeech;
  excludeId?: string;
}): Meaning | undefined => {
  const key = meaningIdentityKey({ lemma, pos });

  return [...meanings].find(
    (meaning) => meaning.id !== excludeId && meaningIdentityKey(meaning) === key,
  );
};

export const findPhraseIdentityConflict = ({
  phrases,
  text,
  excludeId,
}: {
  phrases: Iterable<ExamplePhrase>;
  text: string;
  excludeId?: string;
}): ExamplePhrase | undefined => {
  const key = phraseIdentityKey(text);

  return [...phrases].find(
    (phrase) => phrase.id !== excludeId && phraseIdentityKey(phrase.text) === key,
  );
};
