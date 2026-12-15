import { describe, expect, test } from 'vitest';
import {
  buildSession,
  indexPhrases,
  reconcileSession,
  resolveActiveIndex,
  selectPhrase,
  shuffleItems,
} from '../session';
import { createInMemoryRepository } from '../../services/repository/createInMemoryRepository';
import { makeMeaning, makePhrase } from '../../test/factories';
import type { ExamplePhrase, Meaning } from '../../types';

const NOW = 1_000_000;

const readMaps = async (repository: ReturnType<typeof createInMemoryRepository>) => {
  const [meanings, phrases] = await Promise.all([
    repository.getAllMeanings(),
    repository.getAllPhrases(),
  ]);

  return {
    meanings,
    phrases,
    meaningsById: new Map(meanings.map((meaning) => [meaning.id, meaning])),
    phrasesById: indexPhrases(phrases),
  };
};

const buildFromRepository = async (
  repository: ReturnType<typeof createInMemoryRepository>,
  now = NOW,
  size?: number,
) => {
  const { meanings, phrasesById } = await readMaps(repository);

  return buildSession({ meanings, phrasesById, now, size });
};

const reconcileFromRepository = async (
  repository: ReturnType<typeof createInMemoryRepository>,
  session: ReturnType<typeof buildSession>,
  now = NOW,
  size?: number,
) => {
  const { meaningsById, phrasesById } = await readMaps(repository);

  return reconcileSession({ session, meaningsById, phrasesById, now, size });
};

describe('learning session domain', () => {
  test('T1: editing a meaning does not move the card or drop scheduling fields', async () => {
    const phrase = makePhrase({ id: 'p1' });
    const meaning = makeMeaning({
      id: 'm1',
      exampleIds: [phrase.id],
      lastShowTimestamp: 111,
    });
    const repository = createInMemoryRepository({ meanings: [meaning], phrases: [phrase] });
    const session = await buildFromRepository(repository);

    await repository.patchMeaning('m1', { translation: 'новый перевод' });

    const reconciled = await reconcileFromRepository(repository, session, NOW + 1);
    const [updated] = await repository.getAllMeanings();

    expect(reconciled.items).toEqual(session.items);
    expect(updated!.translation).toBe('новый перевод');
    expect(updated!.lastShowTimestamp).toBe(111);
  });

  test('T2: scheduling edits keep the current session but affect the next one', async () => {
    const phrase = makePhrase({ id: 'p1' });
    const first = makeMeaning({ id: 'm1', exampleIds: [phrase.id] });
    const second = makeMeaning({ id: 'm2', lemma: 'walk', exampleIds: [phrase.id] });
    const repository = createInMemoryRepository({ meanings: [first, second], phrases: [phrase] });
    const session = await buildFromRepository(repository);

    await repository.patchMeaning('m1', { showAfterTimestamp: NOW + 10_000 });
    await repository.patchMeaning('m2', { knowledgeLvl: 8 });

    const reconciled = await reconcileFromRepository(repository, session, NOW + 1);
    const nextSession = await buildFromRepository(repository, NOW + 1);

    expect(reconciled.items).toEqual(session.items);
    expect(nextSession.items).toHaveLength(0);
  });

  test('T3: deleting the chosen phrase swaps a fallback at the same index', async () => {
    const chosen = makePhrase({ id: 'p1', lastShownTimestamp: 0 });
    const fallback = makePhrase({ id: 'p2', lastShownTimestamp: 100 });
    const meaning = makeMeaning({ id: 'm1', exampleIds: [chosen.id, fallback.id] });
    const repository = createInMemoryRepository({ meanings: [meaning], phrases: [chosen, fallback] });
    const session = await buildFromRepository(repository);

    expect(session.items).toEqual([{ meaningId: 'm1', phraseId: 'p1' }]);

    await repository.deletePhrase('p1');

    const reconciled = await reconcileFromRepository(repository, session, NOW + 1);
    const [updatedMeaning] = await repository.getAllMeanings();
    const phrasesById = indexPhrases(await repository.getAllPhrases());

    expect(reconciled.items).toEqual([{ meaningId: 'm1', phraseId: 'p2' }]);
    expect(reconciled.items[0]!.phraseId).toBe(selectPhrase(updatedMeaning!, phrasesById)?.id);
  });

  test('T4: deleting the last phrase removes only its item and keeps the order', async () => {
    const firstPhrase = makePhrase({ id: 'p1' });
    const secondPhrase = makePhrase({ id: 'p2' });
    const first = makeMeaning({ id: 'm1', exampleIds: [firstPhrase.id] });
    const second = makeMeaning({ id: 'm2', lemma: 'walk', exampleIds: [secondPhrase.id] });
    const repository = createInMemoryRepository({
      meanings: [first, second],
      phrases: [firstPhrase, secondPhrase],
    });
    const session = await buildFromRepository(repository);

    await repository.deletePhrase('p1');

    const reconciled = await reconcileFromRepository(repository, session, NOW + 1);

    expect(reconciled.items).toEqual([{ meaningId: 'm2', phraseId: 'p2' }]);
  });

  test('T5: active card follows meaningId, then the same index, then the last card', () => {
    expect(resolveActiveIndex(['a', 'b', 'c'], 'b', 0)).toBe(1);
    expect(resolveActiveIndex(['a', 'b', 'c'], 'removed', 1)).toBe(1);
    expect(resolveActiveIndex(['a', 'b', 'c'], 'removed', 5)).toBe(2);
    expect(resolveActiveIndex([], 'a', 3)).toBe(0);
  });

  test('T6: a new meaning is appended when there is room and waits when full', async () => {
    const phrase = makePhrase({ id: 'p1' });
    const first = makeMeaning({ id: 'm1', exampleIds: [phrase.id], lastShowTimestamp: 1 });
    const repository = createInMemoryRepository({ meanings: [first], phrases: [phrase] });
    const session = await buildFromRepository(repository, NOW, 1);

    const second = makeMeaning({ id: 'm2', lemma: 'walk', exampleIds: [phrase.id], lastShowTimestamp: 2 });
    await repository.createMeaning(second, { id: second.id });

    const full = await reconcileFromRepository(repository, session, NOW + 1, 1);
    const withRoom = await reconcileFromRepository(repository, session, NOW + 1, 2);

    expect(full.items).toEqual([{ meaningId: 'm1', phraseId: 'p1' }]);
    expect(withRoom.items).toEqual([
      { meaningId: 'm1', phraseId: 'p1' },
      { meaningId: 'm2', phraseId: 'p1' },
    ]);
  });

  test('T13: build order is deterministic and refresh shuffle is Fisher-Yates', () => {
    const phrase = makePhrase({ id: 'p1' });
    const meanings: Meaning[] = [
      makeMeaning({ id: 'b', lemma: 'walk', exampleIds: [phrase.id] }),
      makeMeaning({ id: 'a', exampleIds: [phrase.id] }),
    ];
    const phrasesById = new Map<string, ExamplePhrase>([[phrase.id, phrase]]);

    const first = buildSession({ meanings, phrasesById, now: NOW });
    const second = buildSession({ meanings: [...meanings].reverse(), phrasesById, now: NOW });

    expect(first.items.map((item) => item.meaningId)).toEqual(['a', 'b']);
    expect(second.items.map((item) => item.meaningId)).toEqual(['a', 'b']);

    const seeded = () => {
      let state = 42;

      return () => {
        state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;

        return state / 4_294_967_296;
      };
    };
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const shuffled = shuffleItems(input, seeded());

    expect(shuffleItems(input, seeded())).toEqual(shuffled);
    expect([...shuffled].sort((left, right) => left - right)).toEqual(input);
    expect(shuffled).not.toEqual(input);
  });

  test('T14: reconcile is idempotent and keeps survivor order', () => {
    const phrase = makePhrase({ id: 'p1' });
    const otherPhrase = makePhrase({ id: 'p2' });
    const first = makeMeaning({ id: 'm1', exampleIds: [phrase.id] });
    const second = makeMeaning({ id: 'm2', lemma: 'walk', exampleIds: [otherPhrase.id] });
    const meaningsById = new Map<string, Meaning>([
      [first.id, first],
      [second.id, second],
    ]);
    const phrasesById = indexPhrases([phrase, otherPhrase]);
    const session = {
      id: 'session',
      startedAt: NOW,
      items: [
        { meaningId: 'm1', phraseId: 'p1' },
        { meaningId: 'missing', phraseId: 'p1' },
        { meaningId: 'm2', phraseId: 'p1' },
      ],
    };

    const once = reconcileSession({ session, meaningsById, phrasesById, now: NOW });
    const twice = reconcileSession({ session: once, meaningsById, phrasesById, now: NOW });

    expect(once.items).toEqual([
      { meaningId: 'm1', phraseId: 'p1' },
      { meaningId: 'm2', phraseId: 'p2' },
    ]);
    expect(twice).toEqual(once);
  });
});
