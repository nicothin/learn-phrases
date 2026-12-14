# Архитектура

Документ про то, как разложен код и какие импорты допустимы. Если правило из этого файла и код расходятся, правило важнее: код правится, либо правило меняется осознанно, с правкой этого файла в том же PR.

## Одно правило

Зависимости идут в одну сторону: сверху вниз по схеме. Нижний слой не знает про верхний.

```
pages, components, hooks      экраны, формы, связывание данных
            │
            ▼
services                      побочные эффекты: IndexedDB, файлы, сеть, тосты
            │
            ▼
domain                        правила: оценка, сессии, импорт, identity
            │
            ▼
types.ts, constants.ts        словарь домена, общий для всех

shared                        тупые компоненты и чистые хелперы, ничего не знают о приложении
```

`shared` стоит отдельно: им может пользоваться любой слой, но сам он импортирует только `types`, `constants` и другие файлы `shared`.

## Слои

| Слой | Ответственность | Может импортировать | Не должен импортировать |
|---|---|---|---|
| `src/pages` | роуты и экраны: Learn, Admin, Settings, About | что угодно ниже | — |
| `src/components` | компоненты фич и модалки | `hooks`, `services`, `domain`, `shared`, типы | — |
| `src/hooks` | связка UI и сервисов, состояние экрана | `services`, `domain`, `shared`, типы | `pages` |
| `src/services/store` | zustand-состояние, команды, `sessionStore` | `services/repository`, `domain`, `shared`, типы | `services/db` напрямую, React-компоненты |
| `src/services/*` | `notification`, `fileService`, `gist`, `jsonValidation`, `backupImport` | `domain`, `services/store`, `shared`, типы | `pages`, `components`, `hooks` |
| `src/services/repository` | порт `EntityRepository` + адаптеры `inMemory` и `indexedDb` | `domain`, `services/db`, типы | `services/store`, UI |
| `src/services/db` | соединение с IDB, низкоуровневые записи | `domain/errors`, типы | всё остальное |
| `src/domain` | чистые правила: `evaluate`, `buildSession`, `planImport`, `identity`, `normalize` | `domain`, `types`, `constants` | React, IndexedDB, `services`, `shared` |
| `src/shared` | переиспользуемые компоненты, чистые хелперы, layout | `shared`, `types`, `constants` | `services`, `domain`, `pages`, `components`, `hooks` |
| `src/types.ts`, `src/constants.ts` | словарь домена и перечисления | ничего | всё остальное |

Практическая эвристика: если файлу нужен React-стейт, браузерное хранилище, сеть или тост - он не может жить в `domain` и `shared`.

## Куда положить новый файл

1. Правило или решение без побочных эффектов - `src/domain`.
2. Чистая функция без знаний о приложении - `src/shared/helpers`.
3. React-компонент без данных приложения - `src/shared/components`.
4. React-компонент, знающий про данные, модалку или фичу - `src/components`.
5. Работа с IDB, файлами, сетью, уведомлениями - `src/services`.
6. Экран или роут - `src/pages`.

## Правила ревью

- Импорт «вверх» - ошибка. `shared` не тянет `services`, `domain` не тянет `services`, `services` не тянет UI.
- Циклов нет. Если два модуля нужны друг другу, значит один из них не на своём слое.
- `domain` не импортирует React, IDB и `fetch`. Платформенные вызовы (`Date.now`, `crypto.randomUUID`, `Math.random`) допустимы только как значения по умолчанию у параметров, которые можно подменить в тесте.
- `services/store` работает с данными только через `EntityRepository`. Конкретный адаптер выбирается в одном месте - `src/services/repository/index.ts`.
- Побочных эффектов на уровне модуля нет: подписки и инициализация запускаются явно из приложения, а не при импорте файла.
- Хелперы живут в `src/shared/helpers`. Каталог `src/helpers` - наследие, новый код туда не добавляется.

## Известные отклонения

Правила выше описывают целевое состояние. Сейчас в коде есть четыре места, которые им не соответствуют; они перечислены, чтобы это не выглядело случайностью.

- `shared/components/NotificationItem` и `NotificationList` импортируют `services/notification`. Компонент списка знает про сервис, поэтому его место - `src/components`, а `NotificationItem` должен получать данные пропсами. Пока оба лежат в `shared`, любой потребитель барреля `@shared/components` в dev и тестах поднимает стор уведомлений.
- `shared/components/DatePicker` импортирует `../../../helpers`, то есть корневой каталог в обход `@shared`. Причина - два каталога хелперов: форматирование дат в `src/helpers`, сообщения об ошибках и `isStringArray` в `src/shared/helpers`. Каталоги нужно слить в `src/shared/helpers`.
- `services/store/index.ts` читает настройки из `services/db/settingsRepo` мимо порта. Значения и фразы идут через `EntityRepository`, настройки - нет, поэтому store знает про адаптер и в тестах требует двух моков вместо одного. Настройки должны войти в порт.
- `services/store/sessionStore.ts` подписывается на `useStore` на уровне модуля. Импорт файла включает реактивность, отписаться нельзя, в dev при HMR подписка дублируется. Нужна явная инициализация с `unsubscribe`, вызываемая из загрузки приложения.

Автоматической проверки импортов пока нет: правила держатся на ревью. Следующий шаг - `dependency-cruiser` в CI с запретами на обратные стрелки, циклы и импорт `services/db` из store.

## Тесты по слоям

| Слой | Чем проверяется |
|---|---|
| `domain` | чистые юнит-тесты, включая границы: уровни 1-8, интервалы повторения, identity, планирование импорта, выбор сессии |
| `services/repository` | общий contract-набор `src/services/repository/__tests__/repositoryContract.ts`, один и тот же для `inMemory` и `indexedDb` |
| `services/store` | моки порта и `settingsRepo`, проверка гидратации, отказов и повторов |
| `components`, `hooks` | `@testing-library/react`, поведение с точки зрения пользователя |
| сквозной сценарий | пока руками: импорт, сессия, оценка, перезагрузка, бэкап |

Пороги покрытия заданы в `vitest.config.ts` и проверяются в CI шагом `Test with coverage`. Пороги - полы, а не цели: они ловят шаг назад, а не заставляют писать тесты ради процента.

## Договорённости по коду

- Алиас `@shared` указывает на `src/shared`; в новом коде используются алиасы, а не `../../../`.
- Общие типы - в `src/types.ts`, константы и перечисления - в `src/constants.ts`.
- Текст ошибки для пользователя получается через `getErrorMessage` из `@shared/helpers`.
- CSS - по BEM, переменные вместо хардкода, стили лежат рядом с компонентом.
