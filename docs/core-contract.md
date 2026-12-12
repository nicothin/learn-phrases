# Контракт ядра данных

**Статус:** accepted
**Дата:** 2026-12-09
**Область:** домен, персистентность (IndexedDB), стор, сессия обучения, импорт.
**Вне области:** рендеринг UI, грамматика текстового импорта (`importParser`), стили.

Термины `Meaning`, `ExamplePhrase`, `Lemma`, `Session`, `Level` — по `CONTEXT.md`. Документ вводит уточнения и обязательства слоёв. Требования имеют id: `I*` (инварианты), `R*` (контракты), `UI*` (обязательства интерфейса), `T*` (приёмочные тесты).

---

## 0. Базовый принцип

Ядро разделяет две вещи, которые сейчас смешаны:

- **Выбор** — какие карточки и какая фраза входят в цикл. Это стабильный снапшот `Session`.
- **Содержимое** — сами `Meaning` и `ExamplePhrase`. Оно никогда не копируется в сессию, а резолвится из стора при отображении.

Запись в данные — это **патч по id**, а не замена сущности. Консистентность — **производная** от данных (reconcile), а не ручная синхронизация.

---

## 1. Инварианты

**I1. Единица обучения.** Обучаемая сущность — `Meaning` минимум с одной существующей `ExamplePhrase`. Одиночная фраза без `Meaning` обучаемой не является.

**I2. Патч, не замена.** Любая мутация пишет только изменённые поля. Поля, отсутствующие в патче, сохраняются. Следствие: правка `translation` не меняет `lastShowTimestamp`, `knowledgeLvl`, `exampleIds`.

**I3. Сессия хранит выбор, не контент.** `Session.items` содержит только `{ meaningId, phraseId }`. UI получает `LearningItem` резолвом из стора.

**I4. Порядок заморожен.** `reconcile` никогда не пересортировывает существующие items. Разрешено только: удалить невалидные, заменить `phraseId` fallback-фразой на той же позиции, добавить новые в конец.

**I5. Выбор фразы заморожен.** `phraseId` в item не меняется, пока фраза существует и привязана к `meaning.exampleIds`. Исключения: фраза удалена или отвязана → fallback на другую фразу того же meaning. Если фраз не осталось → item удаляется.

**I6. Планирование — на следующий цикл.** Изменение `knowledgeLvl` или `showAfterTimestamp` не выдёргивает карточку из текущей сессии. Оно учитывается при следующем `buildSession`. При этом meaning, ставший eligible и отсутствующий в сессии, попадает в неё через `reconcile` как добавление (I4).

**I7. Атомарность импорта.** Импорт (текстовый или JSON) применяется одной транзакцией: либо всё, либо ничего. Стор обновляется только после коммита.

**I8. Идемпотентность импорта.** Повторный импорт тех же данных не создаёт дубликатов `Meaning`/`ExamplePhrase` и не теряет существующие `exampleIds`.

**I9. Референциальная целостность.** Ссылки, попадающие в запись через `patch`/`create`/`applyImport`, фильтруются до существующих фраз в той же транзакции. Удаление фразы вычищает её id из всех meanings. Удаление meaning не удаляет фразы (они могут быть общими). Legacy-мусор в неперезаписанных записях при чтении игнорируется; массовый ремонт не выполняется (Q4).

**I10. Успех записи = коммит.** Промис записи резолвится по `transaction.oncomplete`, отклоняется по `onabort`/`onerror`. `request.onsuccess` не считается подтверждением записи.

**I11. Один источник истины.** Доменные перечисления и лейблы (`PartOfSpeech`, CEFR, интервалы) определены в одном модуле и импортируются парсером, валидацией и формами. Дублирование запрещено.

**I12. Версия и миграции.** Схема IDB версионируется с явными миграциями. `meta.version` в JSON проверяется на совместимость; несовместимая версия — отказ с ошибкой, а не молчаливый импорт.

**I13. Детерминизм.** Порядок сессии детерминирован для одинаковых входных данных. `Math.random` допустим только в `refresh` (равномерный Fisher–Yates), не в сортировке и не в reconcile.

---

## 2. Карточный поток (главное)

Поведение при редактировании и удалении карточки — часть контракта, а не побочный эффект.

| Событие | Ожидаемый результат |
|---|---|
| Правка `lemma/translation/description` meaning | Контент карточки обновляется сразу, позиция и `phraseId` не меняются |
| Правка `pos/cefrLevel` | То же: контент, без перестановки |
| Правка `knowledgeLvl/showAfterTimestamp` | Текущая сессия не меняется; значения применятся при следующем `buildSession` |
| Правка `exampleIds`: выбранная фраза осталась | Карточка не меняется |
| Правка `exampleIds`: выбранная фраза отвязана | Fallback на другую фразу meaning, позиция сохраняется |
| Правка текста/перевода фразы | Контент обновляется, item не двигается |
| Удаление не выбранной фразы | Ничего не меняется |
| Удаление выбранной фразы, есть другие | На той же позиции подставляется другая фраза meaning |
| Удаление последней фразы meaning | Item удаляется; активная карточка переходит на ближайшую |
| Удаление meaning | Item удаляется; активная карточка переходит на ближайшую; при пустой сессии — empty state |
| Добавление/импорт meaning | Новый item добавляется в конец, если есть место; иначе ждёт `refresh` |
| Оценка карточки | Патч meaning `{knowledgeLvl, showAfterTimestamp, lastShowTimestamp}` и фразы `{lastShownTimestamp}` одной транзакцией; `translation`/`exampleIds` не затрагиваются |

**UI1.** Активная карточка идентифицируется по `meaningId`, а не по индексу.

**UI2.** При изменении `items` активная карточка сохраняется, если её `meaningId` ещё в сессии. Иначе активным становится item с тем же индексом (следующая карточка), при выходе за границу — последняя. Пустой массив — empty state без обращения к `items[activeIndex]`.

**UI3.** UI не пишет сущности целиком. Редактирование вызывает команды патча.

**UI4.** Конфликты и частичные ошибки показываются пользователем (счётчики/список), не `console.warn`.

---

## 3. Типы и порты

```ts
type SelectedItem = { meaningId: string; phraseId: string };

type Session = {
  id: string;
  startedAt: number;
  items: SelectedItem[];   // порядок стабилен, см. I4
};

// Резолвнутое представление для UI; существует только в рендере
type LearningItem = { meaning: Meaning; phrase: ExamplePhrase };

type MeaningPatch = Partial<Omit<Meaning, 'id'>>;
type PhrasePatch = Partial<Omit<ExamplePhrase, 'id'>>;
```

Доменные функции (чистые, без React и IDB):

```ts
isEligible(meaning, phrasesById, now): boolean
selectPhrase(meaning, phrasesById): ExamplePhrase | null
buildSession(args: {
  meanings: Meaning[];
  phrasesById: Map<string, ExamplePhrase>;
  now: number;
  size: number;
}): Session

reconcileSession(args: {
  session: Session;
  meaningsById: Map<string, Meaning>;
  phrasesById: Map<string, ExamplePhrase>;
  now: number;
  size: number;
}): Session

resolveItems(session, meaningsById, phrasesById): LearningItem[]
```

Порт репозитория (единственная точка записи; реализации: IDB, in-memory для тестов):

```ts
type EntityRepository = {
  getAllMeanings(): Promise<Meaning[]>;
  getAllPhrases(): Promise<ExamplePhrase[]>;

  // Read helpers used by the store to resolve patches and session items.
  getMeaningById(id: string): Promise<Meaning | undefined>;
  getPhraseById(id: string): Promise<ExamplePhrase | undefined>;

  patchMeaning(id: string, patch: MeaningPatch): Promise<Meaning>;
  patchPhrase(id: string, patch: PhrasePatch): Promise<ExamplePhrase>;

  createMeaning(draft: Omit<Meaning, 'id'>, options?: { id?: string }): Promise<Meaning>;
  createPhrase(draft: Omit<ExamplePhrase, 'id'>, options?: { id?: string }): Promise<ExamplePhrase>;

  deleteMeaning(id: string): Promise<void>;
  deletePhrase(id: string): Promise<void>; // I9: вычищает id из meanings в той же транзакции

  evaluate(args: {
    meaningId: string;
    phraseId: string;
    result: 'correct' | 'incorrect';
    now: number;
  }): Promise<{ meaning: Meaning; phrase: ExamplePhrase }>; // планировочные поля meaning + lastShownTimestamp фразы, одна транзакция

  applyImport(plan: ImportPlan): Promise<ImportResult>; // I7
};

// R1. patch* читает текущую запись и сливает патч внутри одной readwrite-транзакции.
// R2. deletePhrase и applyImport выполняют все затрагиваемые сторы в одной транзакции.
// R3. Все методы резолвятся по oncomplete (I10).
```

План импорта вычисляется отдельно, чисто:

```ts
planImport(args: {
  entries: ParsedMeaning[];
  currentMeanings: Meaning[];
  currentPhrases: ExamplePhrase[];
  createId?: () => string;
  now?: number;
}): ImportPlan
// ImportPlan: {
//   meaningsToCreate: Meaning[];
//   meaningsToPatch: { id; patch: MeaningPatch; addExampleIds?: string[] }[];
//   phrasesToCreate: ExamplePhrase[];
//   phrasesToPatch: { id; patch: PhrasePatch }[];
//   stats: ImportStats;   // created/merged/phrasesCreated/phrasesReused/translationConflicts
//   errors: ImportError[];
// }
```

---

## 4. Алгоритмы

### 4.0 Жизненный цикл сессии

- `Session` живёт в памяти, не персистится.
- `generate` вызывается только при отсутствии активной сессии (первый заход в Learn).
- Переход Admin ↔ Learn сессию сохраняет.
- Перезагрузка страницы = новая сессия (по `CONTEXT.md`).
- `refresh` — явная полная пересборка с перемешиванием.

### 4.1 `buildSession`

1. Отобрать meanings с `isEligible`: `knowledgeLvl < 8`, `showAfterTimestamp` пуст/0/`<= now`, есть хотя бы одна существующая фраза.
2. Стабильная сортировка: `(lastShowTimestamp ?? 0)`, tie-break по `id`.
3. Взять первые `size`.
4. Для каждого — `selectPhrase`: фраза с минимальным `lastShownTimestamp` (`?? 0`), tie-break по `id`.
5. Вернуть `Session` с `items` в этом порядке.

### 4.2 `reconcileSession`

Инвариант: `reconcile(reconcile(s)) === reconcile(s)`.

1. Для каждого существующего item по порядку:
   - meaning отсутствует → удалить item;
   - `phraseId` отсутствует или не входит в `meaning.exampleIds` → `selectPhrase`; найден → заменить `phraseId` на месте; не найден → удалить item.
2. `known = множество meaningId` из результата шага 1.
3. Кандидаты = eligible meanings, которых нет в `known`, в порядке `buildSession`-приоритета.
4. Добавить кандидатов в конец, пока `items.length < size`.
5. Порядок выживших не менялся (I4).

### 4.3 Порядок и случайность

- `buildSession` и `reconcile` детерминированы (I13).
- `refresh` = `buildSession` + равномерное перемешивание `items` (Fisher–Yates).

### 4.4 Оценка

Единственная команда, которая пишет планировочные поля:

```ts
evaluate(args: {
  meaningId: string;
  phraseId: string;
  result: 'correct' | 'incorrect';
  now: number;
}): Promise<{ meaning: Meaning; phrase: ExamplePhrase }>
```

Пишет две сущности одной транзакцией:

- meaning: `knowledgeLvl`, `showAfterTimestamp`, `lastShowTimestamp`;
- фраза: `lastShownTimestamp` (нужно для ротации примеров в `selectPhrase`).

Оценка не берёт сущность из сессии как источник данных — только `meaningId`/`phraseId` и текущее состояние из репозитория. `resolveItems` при отсутствии резолва пропускает элемент, но такой случай считается ошибкой reconcile (I3/I4), а не нормой.

---

## 5. Импорт

### 5.1 Текстовый импорт

1. Парсинг блоков → `ParsedMeaning[]` (вне области контракта).
2. `planImport` с живым индексом `identityKey → Meaning`, который обновляется по мере планирования.
3. `identityKey` meaning: `normalizeLemma(lemma) + '\x00' + pos`, где `normalizeLemma` = trim + collapse пробелов + lowercase (display-значение `lemma` сохраняется как есть). Это расширяет `Meaning identity` из `CONTEXT.md` (сравнение без учёта регистра и лишних пробелов) — при принятии контракта обновить глоссарий.
4. Фраза идентифицируется по нормализованному тексту: `normalizeText(text)` = trim + collapse пробелов + lowercase + удаление завершающей `.` или `…` (`?` и `!` сохраняются). Перевод в identity не входит. При совпадении текста фраза переиспользуется; если перевод отличается, существующий перевод сохраняется, конфликт учитывается в `ImportResult.translationConflicts`.
5. Merge meaning: `translation` из входящего, `description` (если непустой) и `cefrLevel` из входящего, `exampleIds = union(existing, resolvedNew)`, display-`lemma` остаётся существующим. Планировочные поля не трогаются (I2).
6. `applyImport` — одна транзакция; при ошибке состояние не меняется (I7). Валидные блоки применяются, ошибки парсинга/валидации возвращаются в `ImportResult` (Q5); атомарность относится к записи плана, а не ко всему тексту.
7. Конфликты (merge существующего meaning) возвращаются в `ImportResult` и показываются пользователю (UI4).

### 5.2 Импорт JSON-бэкапа

1. Валидация структуры (существующий `validateJson`).
2. Проверка `meta.version`: отсутствует → предупреждение и импорт; несовместимый major → отказ (I12).
3. `exampleIds` резолвятся против объединения фраз из файла и уже существующих в БД, а не только фраз файла.
4. Upsert по `id`; одинаковые `id` внутри файла — последний с ошибкой о дубликате, а не молчаливая перезапись.
5. Единая транзакция.
6. Бэкап из `Admin` пишется как `meta: { version: <package semver>, kind: 'backup' }`; `kind` — маркер происхождения, `version` — для проверки совместимости.

### 5.3 Результат

```ts
type ImportResult = {
  created: number;
  merged: number;
  phrasesCreated: number;
  phrasesReused: number;
  translationConflicts: number;
  errors: ImportError[];
};
```

`ImportError` — структурированный, не строка в консоли.

---

## 6. Персистентность

**R4.** Хелпер `runTx(storeNames, mode, fn)` — единственный способ писать; резолв по `oncomplete`, reject по `onerror`/`onabort`.

**R5.** `patch*` выполняет `get` + merge + `put` внутри одной `readwrite`-транзакции. Это исключает lost update при параллельной правке и оценке.

**R6.** Ошибка открытия БД не кэшируется: `dbPromise` сбрасывается при reject, следующий вызов пробует снова.

**R7.** На `db.onversionchange` соединение закрывается и `dbPromise` сбрасывается; `onblocked` возвращается как ошибка с понятным текстом.

**R8.** Миграции: `DB_VERSION` + `MIGRATIONS: Record<number, (db: IDBDatabase) => void>`, применяются последовательно в `onupgradeneeded`. Утверждение `CONTEXT.md` о миграциях должно стать правдой.

**R9.** Стор обновляется после коммита; сессия reconcile-ится по факту изменения `meanings`/`phrases`, а не по вызовам из мутаций.

**R10.** Ручное сохранение проверяет коллизию identity и отклоняет с ошибкой валидации (Q3): фраза — по `normalizeText(text)`, meaning — по `normalizeLemma(lemma) + pos`. Молчаливый merge из формы запрещён.

---

## 7. Запрещённые паттерны

- `{ ...entity, ... }` как способ сохранения после чтения из формы или сессии.
- Снапшот коллекции (`const storeMeanings = ...`) внутри асинхронного цикла импорта.
- Сортировка существующих items внутри `reconcile`.
- `request.onsuccess` как сигнал завершения записи.
- `Math.random` в порядке карточек.
- Дублирование `POS_VALUES`/`CEFR_VALUES`/лейблов.
- `console.warn` для пользовательских конфликтов.
- `items[activeIndex]` без проверки границ.

---

## 8. Трассировка дефектов

| Дефект | Требования |
|---|---|
| Протухшая сессия | I3, I4, R9, T6, T14 |
| Потеря `lastShowTimestamp` при правке | I2, T1 |
| Повторный импорт плодит дубликаты/сироты | I8, T7 |
| Импорт meanings-only теряет связи | I9, 5.2, T8 |
| Снапшот в батче импорта | I8, T9 |
| Оценка затирает правку | I2, R5, T10 |
| Нет референциальной целостности | I9, T12 |
| Удаление одной фразы убирает карточку | I5, T3, T4 |
| Запись «успешна» до коммита | I10, R4, T11 |
| Кэш упавшего соединения | R6 |
| Нет миграций | I12, R8 |
| `meta.version` игнорируется | I12, T15 |
| Индекс карусели вне границ | UI2, T5 |
| Дубли доменных перечислений | I11 |
| Смещённый шаффл | I13, T13 |
| Silent success при ошибках | UI4, T16 |
| Конфликт перевода при text-identity | Q2, T17 |
| Ручная правка в коллизию identity | Q3, R10, T18 |

Вне контракта (отдельная чистка UI): два экспортёра бэкапа, мёртвые `reverse/mixed`, `console.info` в Settings, фильтр админки от 3 символов, глобальная разметка `=` в парсере.

---

## 9. Приёмочные тесты

Домен — на in-memory репозитории; IDB-адаптер — на `fake-indexeddb` (добавить в devDependencies). Каждый тест ссылается на требование.

**T1.** Правка `translation` meaning: позиция и `phraseId` в сессии не меняются; `lastShowTimestamp` сохранён.
**T2.** Правка `knowledgeLvl`/`showAfterTimestamp`: текущая сессия неизменна; следующий `buildSession` учитывает.
**T3.** Удаление выбранной фразы при наличии других: тот же индекс, другой `phraseId`, выбранный по `selectPhrase`.
**T4.** Удаление последней фразы: item удалён, остальные items сохраняют относительный порядок.
**T5.** Изменение `items`: если активный `meaningId` остался — карточка та же; если удалён — активным становится item с тем же индексом (следующая карточка), иначе последняя; пустая сессия — empty state.
**T6.** Добавление meaning на старте сессии: добавлен в конец; при заполненной сессии — не добавлен до `refresh`.
**T7.** Повторный импорт того же блока: `created = 0`, `merged = 1`, фразы переиспользованы, `exampleIds` не потеряны.
**T8.** Импорт JSON только с meanings: ссылки на существующие в БД фразы сохранены.
**T9.** Два блока с одинаковыми `lemma+pos` в одной вставке: один meaning, объединённые примеры.
**T10.** Параллельно: правка `translation` и `evaluate` → перевод сохранён, обновлены только планировочные поля meaning и `lastShownTimestamp` фразы.
**T11.** Ошибка во время `applyImport` → транзакция отменена, стор и БД без изменений.
**T12.** Удаление фразы → ни у одного meaning нет её id в `exampleIds`.
**T13.** `buildSession` детерминирован; `refresh` использует Fisher–Yates (проверка через seeded RNG/подмену).
**T14.** `reconcile(reconcile(s))` не меняет результат (идемпотентность, в т.ч. property-based набор).
**T15.** `meta.version` с несовместимым major → отказ, импорт не выполняется.
**T16.** Импорт с частичными ошибками → валидные данные применены, ошибки возвращены структурированно; UI получает счётчики.
**T17.** Тот же текст фразы с другим переводом: переиспользована одна запись, существующий перевод не перезаписан, `translationConflicts = 1`.
**T18.** Ручная правка в коллизию (текст фразы или `lemma+pos`) → сохранение отклонено с ошибкой валидации.

---

## 10. Порядок внедрения (strangler)

1. Домен: `buildSession`, `selectPhrase`, `isEligible`, `reconcileSession`, `resolveItems` + T1–T6, T13, T14.
2. Репозиторий: порт + in-memory + IDB-адаптер (`runTx`, `patch*`, `deletePhrase`, `applyImport`) + T11, T12.
3. Стор: команды поверх репозитория, reconcile по подписке; удалить `updateXInSession`/ручную синхронизацию.
4. Импорт: `planImport` + `applyImport`, перевести `ImportModal` и `Admin` на результат `ImportResult`; T7–T9, T15, T16.
5. UI: активная карточка по `meaningId`, кламп индекса, формы на патчи; T5.

Каждый шаг оставляет приложение рабочим; поведение карточного потока из раздела 2 — обязательный регресс-набор на всех шагах.

---

## 11. Решения по открытым вопросам

Приняты 2026-12-09.

| # | Решение |
|---|---|
| Q1 | Нормализация текста фразы срезает завершающую `.` и `…`; `?` и `!` сохраняются. |
| Q2 | При совпадении текста фраза переиспользуется; существующий перевод сохраняется; конфликт считается в `translationConflicts`. |
| Q3 | Ручная правка в коллизию identity блокируется ошибкой валидации; молчаливый merge запрещён. |
| Q4 | Массовый ремонт legacy не выполняется. Инварианты соблюдаются для записей, проходящих через новые команды записи; legacy-мусор терпится при чтении. |
| Q5 | Частичный импорт сохраняется: валидные блоки применяются, ошибочные возвращаются. Атомарность — на уровне записи плана. |
| Q6 | Merge: `translation`, непустой `description`, `cefrLevel` — из входящего; `exampleIds` — union; display-`lemma` — существующий. |
| Q7 | После удаления активной карточки активным становится item с тем же индексом (следующая), иначе последняя. |
| Q8 | Планировочные поля в модалке из Learn остаются редактируемыми; эффект со следующего цикла. |
| Q9 | `meta.version` — сравнение по major; отсутствует — предупреждение; новее — отказ. Бэкап: semver + `kind: 'backup'`. |
| Q10 | `fake-indexeddb` в devDependencies; решение зафиксировано в `ADR-0002`. |

Следствие Q4: `DB_VERSION` остаётся `1`, пока нет изменения схемы. Миграционная инфраструктура (R8) добавляется, но с пустым набором миграций.
