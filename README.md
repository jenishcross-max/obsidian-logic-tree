# Logic Tree

Think things through as a tree of questions, by tapping, on your phone or computer.

Write a claim, a decision or a thesis and press Enter: the next block starts by itself, joined by a plain arrow. Put a question on any arrow with one tap, now or later, so the block below answers it.

![A claim worked through question by question in Logic Tree](docs/images/tree.png)

## What you can do

### Answer seven quick questions
1. Why is this true?
2. What will it lead to?
3. Why does it matter?
4. Why can't it be solved another way?
5. Why does it outweigh the other side's arguments?
6. What is an example?
7. What will the opponent say?

The buttons show just a number and a short word, such as **2 Leads to**; the full question is on the arrow.

A new arrow starts without a question. Pick one with the buttons below the text while you type, or tap the arrow later to see all of them. Tap the chosen question again to remove it.

### Add your own questions
Tap the list-and-plus button at the bottom and write your own. Your questions belong to that tree only: they are saved inside its file and never show up in other trees. A new tree starts with the seven quick questions and a clean list.

### See both sides and speak
- Keep several trees in one file, for example **For** and **Against**, and switch between them with the tabs at the top. The **+ Tree** button at the top left adds another tree to the file or starts a new file; tap the open tab to rename or delete it.
- Mark blocks as the other side's (blue) and tap **Reply** to answer them.
- **Speech plan** turns the tree into a note in speaking order: the claim, each argument (why it is true, an example, what it leads to, why it matters), the comparison, and a rebuttal section at the end. The top line estimates the speaking time at 130 words per minute and warns you above 7 minutes. **Speech plan for all tabs** puts the plans of every tree in the file into one note.
- **Timer** at the top right: tap the time to start or pause it, and pick 7:30, 7:00, 6:30, 5:00 or your own time. It keeps running when you switch trees, vibrates at zero on a phone and then shows how far over time you are.
- **Speaking practice** (in the ⋮ menu) gives you a random topic, 15 minutes of guided prep and a 7-minute speech with time marks. Each session is saved as a note.

### Everyday tree editing
- Tap a block to get pluses on all four sides: below starts the next block, left and right add one beside it, and above inserts a block between this one and the one over it, so you can explain a step in more detail later. Tap the selected block again to edit its text.
- The bottom-right key on the keyboard saves the block and starts the next one.
- Tap an arrow or its label to see every question at once. On desktop, select a block and press a digit from 1 to 7 to start a block with that question below it, or press Alt plus a digit while typing to change the question.
- Press, hold and drag a block to move it under or beside another one.
- Collapse a branch, focus on one branch, merge branches into one block, or link blocks with an arrow.
- **Export to PDF** saves the whole tree as a one-page PDF next to the file.

## Getting started
1. Install **Logic Tree** from *Settings → Community plugins → Browse* and enable it.
2. Run the command **Logic Tree: New tree**, or press and hold (right-click on desktop) a folder in the file list and choose **New tree**. On desktop there is also a ribbon icon.
3. Type your first thought and press Enter: the next block starts below it.

With the native interface of Obsidian 1.16, phones have no ribbon menu. To keep a **New tree** button at the bottom of the screen, add the command in *Settings → Interface → Navigation → Add a command*.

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
`node tests/e2e-parallel.js` drives a real Obsidian install on Windows with phone emulation, in three parts at once (`node tests/e2e-obsidian.js` runs the same steps one by one). It uses a temporary profile and vault and leaves your own vault untouched.

## License
[MIT](LICENSE)

---

## По-русски

**Logic Tree** — деревья вопросов для решений, учёбы и выступлений на телефоне и компьютере. Каждая стрелка — вопрос, каждый блок — ответ на него.
- Новая стрелка появляется без вопроса. Вопрос выбирается кнопкой под полем или позже, нажатием на стрелку. Быстрых вопросов семь: почему это правда, к чему приведёт, почему это важно, почему нельзя решить иначе, почему это важнее доводов другой стороны, какой пример, что ответит соперник. На ПК цифра от 1 до 7 начинает под выбранным блоком ответ на вопрос с этим номером.
- Плюсы у выбранного блока стоят с четырёх сторон; верхний вставляет новый блок между двумя уже написанными.
- Свои вопросы добавляются к конкретному дереву и в другие деревья не попадают.
- Кнопка «＋ Дерево» слева вверху добавляет ещё одно дерево в этот файл, например «За» и «Против», или создаёт новый файл. Деревья одного файла переключаются вкладками сверху.
- Новое дерево также создаёт команда «Logic Tree: Новое дерево» и меню папки. В Obsidian 1.16 на телефоне её можно поставить кнопкой вниз экрана: *Настройки → Интерфейс → Навигация*.
- Справа вверху маленький таймер: 7:30, 7:00, 6:30, 5:00 или своё время.
- Есть план речи заметкой (по порядку: тезис, аргументы, сравнение, отбивка, с примерным временем), в том числе для всех вкладок сразу, и тренировка выступлений со случайной темой и таймером.
- Язык интерфейса меняется в *Настройки → Logic Tree → Язык*. Русский включается сам, если Obsidian на русском.
