import { LayoutText } from '../../shared/layouts/LayoutText/LayoutText';

export function About() {
  return <LayoutText><h1>About</h1>

      <p>
        Learn Phrases is a flashcard app for learning foreign words with spaced repetition.
        Add meanings with translations and examples, then review them when they are due.
      </p>

      <p>
        All data is stored locally in your browser (IndexedDB). There is no server and no
        account. Keep a backup as a JSON file or in a private GitHub gist.
      </p>

      <h2>How to use</h2>

      <ol>
        <li>
          Open <strong>Admin</strong> and press <strong>+</strong>. Paste one or more blocks in
          the format from the{' '}
          <a href="https://github.com/nicothin/learn-phrases#llm-prompt">LLM Prompt</a>{' '}
          section, or add a phrase that is not attached to a meaning yet.
        </li>
        <li>Click a card in Admin to edit or delete it.</li>
        <li>Open <strong>Learn</strong>: the app picks up to 42 meanings that are due.</li>
        <li>
          Click the card to reveal the translation, then rate yourself with the buttons or the
          keys: <kbd>Enter</kbd> means you remembered, <kbd>Esc</kbd> means you did not, and the
          arrows move between cards.
        </li>
        <li>
          Keep a backup: Admin exports and imports a JSON file, Settings saves the same data to a
          secret GitHub gist and loads it back.
        </li>
      </ol>

      <h2>Links</h2>

      <ul>
        <li>
          Author: <a href="https://nicothin.pro/">Nikolay Gromov</a>.
        </li>
        <li>
          Github repository for this project:{' '}
          <a href="https://github.com/nicothin/learn-phrases">github.com/nicothin/learn-phrases</a>
        </li>
      </ul>

      <h2>Thanx</h2>

      <p>
        Thanks to <a href="https://www.instagram.com/english_playlists/">Alexander Bebris</a>. This project
        inspired by the video course{' '}
        <a href="https://www.youtube.com/watch?v=BAahBqreWZw&amp;list=PLD6SPjEPomasNzHuJpcS1Fxa2PYf1Bm-x&amp;index=1">
          English by playlists
        </a>
        .
      </p></LayoutText>;
}
