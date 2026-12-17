# Logic Tree

Think things through as a tree of questions, by tapping, on your phone or computer.

Write a claim, a decision or a thesis. Each arrow carries a question, so every new block answers the question above it. Answer one, press Enter, and the next question is already there.

![A claim worked through question by question in Logic Tree](docs/images/tree.png)

## What you can do

### Answer five quick questions
1. Why is this true?
2. Why does it matter?
3. What will it lead to?
4. Why can't it be solved another way?
5. Why does it outweigh the other side's arguments?

They come up in this order along a branch, and a question you have already answered there is not suggested again. Pick any other one with a tap, or write two answers to the same question side by side.

### Add your own questions
Tap the list-and-plus button at the bottom and write your own. Your questions belong to that tree only: they are saved inside its file and never show up in other trees. A new tree starts with the five quick questions and a clean list.

### See both sides and speak
- Keep several trees in one file, for example **For** and **Against**, and switch between them with the tabs at the top. The copy-and-plus button at the bottom adds the second tree; tap the open tab to rename or delete it.
- Mark blocks as the other side's (blue) and tap **Reply** to answer them.
- **Speech plan** turns the tree into a note: each claim with its questions and answers as a list.
- **Speaking practice** (the timer icon) gives you a random topic, 15 minutes of guided prep and a 7-minute speech with time marks. Each session is saved as a note.

### Everyday tree editing
- Tap a block to get pluses below it and beside it. Tap the selected block again to edit its text.
- The bottom-right key on the keyboard saves the block and starts the next one.
- Tap an arrow label to see every question at once. On desktop, press a digit key, or Alt plus a digit while typing.
- Press, hold and drag a block to move it under or beside another one.
- Collapse a branch, focus on one branch, merge branches into one block, or link blocks with an arrow.
- **Export to PDF** saves the whole tree as a one-page PDF next to the file.

## Getting started
1. Install **Logic Tree** from *Settings → Community plugins → Browse* and enable it.
2. Tap the **New tree** ribbon icon (on a phone it is in the menu at the bottom), or run the command **Logic Tree: New tree**.
3. Type your first thought and press Enter: the first question is already on the arrow.

Help is always available in the tab's ⋮ menu under **How to use**.

## Files and privacy
- Trees are stored as `.tree` files (JSON) in your vault, next to your notes. Speech plans and practice sessions are ordinary Markdown notes.
- The plugin makes no network requests and collects nothing.

## Language
The interface is in English, with Russian available. By default it follows Obsidian's language; you can change this in *Settings → Logic Tree → Language*. Trees made in one language keep working in the other.

## Manual installation
Copy `main.js`, `manifest.json` and `styles.css` from the latest release into `<your vault>/.obsidian/plugins/logic-tree/`, then enable the plugin in *Settings → Community plugins*.

## Development
There is no build step: `main.js` is the source.
```bash
node --test tests/logic.test.js
```
`node tests/e2e-obsidian.js` drives a real Obsidian install on Windows with phone emulation. It uses a temporary profile and vault and leaves your own vault untouched.

## License
[MIT](LICENSE)

---

## По-русски

**Logic Tree** — деревья вопросов для решений, учёбы и выступлений на телефоне и компьютере. Каждая стрелка — вопрос, каждый блок — ответ на него.
- Пять быстрых вопросов подставляются по очереди: почему это правда, почему это важно, к чему приведёт, почему нельзя решить иначе, почему это важнее доводов другой стороны.
- Свои вопросы добавляются к конкретному дереву и в другие деревья не попадают.
- В одном файле может быть несколько деревьев, например «За» и «Против»: они переключаются вкладками сверху.
- Есть план речи заметкой и тренировка выступлений со случайной темой и таймером.
- Язык интерфейса меняется в *Настройки → Logic Tree → Язык*. Русский включается сам, если Obsidian на русском.
