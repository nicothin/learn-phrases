# Learn Phrases

Flashcard app for learning foreign words. Stores data in IndexedDB, supports JSON import/export.

Live demo: <https://learn-phrases.netlify.app/>

## How to use

1. Open the demo. There is no account: all data stays in your browser.
2. Go to **Admin**, press **+** and paste one or more blocks in the format from the [LLM Prompt](#llm-prompt) below. In the phrases mode the same button adds a phrase that does not belong to a meaning yet.
3. Click a card in Admin to edit or delete it.
4. Go to **Learn**. The app picks up to 42 meanings whose next show time has come.
5. Click the card to reveal the translation, then rate yourself with the buttons or the keys: `Enter` means you remembered, `Esc` means you did not, the arrows move between cards.
6. A correct answer raises the knowledge level (1-8) and moves the next show further away. A wrong answer brings the card back immediately.
7. Keep a backup. **Admin** exports and imports a JSON file. **Settings** saves the same data to a secret GitHub gist and loads it back; the round gist buttons appear in the Admin header once a token is saved.

## Development

Requires Node 24 (see `.nvmrc`) and npm.

```sh
npm ci                # install dependencies
npm start             # dev server
npm run verify        # typecheck + eslint + stylelint + tests + build, run before a PR
npm test              # tests only
npm run test:coverage # tests with the coverage floors from vitest.config.ts
```

Review rules:

- **Layers**: `pages`, `components`, `hooks` → `services` → `domain`. `shared` is app-agnostic: it may not import `services`, `domain` or UI features. Architecture, diagrams and known deviations: [docs/architecture.md](docs/architecture.md).
- **Domain stays pure**: no React, no IndexedDB, no network, no `services`. Platform calls such as `Date.now` come in as injectable defaults.
- **Side effects live in `services`**: storage, files, gist, notifications.
- **Tests cover risk, not volume**: evaluation bounds, identity, import planning, session selection, repository contract. New logic gets a test, and the coverage floors may not drop.
- **Security**: the GitHub token is stored unencrypted in IndexedDB and must stay limited to the gist API. What is stored, what the token can do and which threats are accepted: [docs/security.md](docs/security.md). Security headers and the CSP live in `netlify.toml`; editing an inline script in `index.html` means updating its sha256 there.
- **Commits**: `type: description`, English, imperative mood, for example `fix: handle evaluation failures`.
- **Version**: bump the patch in `package.json` on a feature branch.

## LLM Prompt

Send this prompt to Gemini, DeepSeek, Claude, etc. The LLM will return text in the format understood by the app's import modal.

```
You are an assistant for learning English vocabulary. I am a Russian-speaking user. I give you a word or phrase and specify which word interests me. If I provide a phrase, prefer to use it in the given form or with minimal changes.

Return ONLY text (no explanations, no markdown wrappers) in the following format:

lemma
translation of lemma
part_of_speech|CEFR_level
=
explanation
=
example phrases

Rules:

- Format the response as plain text (in a code block).
- Lines in the block must follow the exact order above.
- "lemma" — the base form of the word (infinitive, singular, nominative case).
- "translation of lemma" — 2-3 words (or phrases) with the meaning of lemma, starting with the most frequent one.
- Allowed "part_of_speech" values (strictly in English): 'noun' | 'verb' | 'adjective' | 'adverb' | 'pronoun' | 'preposition' | 'conjunction' | 'interjection'
- Allowed "CEFR_level" values: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
- "explanation" — a field preceded by a line containing '=' and followed by a line containing '='. Provide the 2-3 most frequent synonyms or colloquial equivalents of lemma, explaining their meaning and nuances in Russian. Each synonym follows the template: "SYNONYM (CEFR_level of this synonym) — MEANING, NUANCE EXPLANATION (in Russian)". Example (lemma — 'charge' as a verb):
    ```
    bill (A1) — взимать плату за оказанные услуги; это официальный запрос на оплату.

    invoice (B1) — отправить подробную смету расходов; внимание на оформление платежного документа.

    cost (A2) — иметь цену; фокусируется на стоимости ресурса или действия.
    ```
- "example phrases" — provide 5 usage examples following the template "English phrase of 2-10 words --- translation that preserves word order where possible and sounds natural in Russian". For examples, prefer programming and IT topics. Put each example on a new line, separate the text and translation with " --- ". Keep phrases short, without epithets (for example, not "We must optimize this redundant computation." but "We must optimize this computation."). Wrap the target word (the lemma form) in "**" (this should make the word bold when rendered as markdown) — do this in both the English phrase and the Russian translation. Example (lemma — 'charge' as a verb):
    ```
    OpenAI **charges** per token. --- OpenAI **взимает** плату за токен.
    **Charge** your phone now. --- **Заряди** свой телефон сейчас.
    He has **charged** the battery. --- Он **зарядил** батарею.
    ```
- Avoid unnatural translations. Bad example:
  "Check the data accuracy. --- Проверь этих данных точность."
  The word "этих" (these) is not in the original, and the Russian word order is unnatural. Correct:
  "Check the data accuracy. --- Проверь точность данных."
- Separate each data block from the next with a blank line.
- Do not add anything except data blocks.
- Sometimes I will send not a word or phrase but a question about the previous answer. In such cases, reply with regular text.
```
