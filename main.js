'use strict';
// Logic Tree: плагин Obsidian для Android и ПК. Без сборки и без Node-API.
const obsidian = require('obsidian');
const { PluginSettingTab, Setting, ItemView, TextFileView, TFolder, Notice, Menu, Modal, Scope, Platform, normalizePath, setIcon } = obsidian;

// ---------- Языки ----------
// Русский текст в коде служит ключом, английский берётся из этого словаря.
// Тот же словарь сопоставляет вопросы на стрелках: дерево на одном языке работает в интерфейсе на другом.
const EN = {
  // Вопросы на стрелках
  "Почему это правда?": "Why is this true?",
  "К чему это приведёт?": "What will it lead to?",
  "Почему нельзя решить это другим способом?": "Why can't it be solved another way?",
  "Почему это важнее, чем аргументы соперников?": "Why does it outweigh the other side's arguments?",
  "Какой пример?": "What is an example?",
  "Что ответит соперник?": "What will the opponent say?",
  // Короткие слова на кнопках быстрых вопросов
  "Правда|кнопка": "True",
  "Приведёт|кнопка": "Leads to",
  "Важно|кнопка": "Matters",
  "Иначе|кнопка": "Other way",
  "Важнее|кнопка": "Outweighs",
  "Пример|кнопка": "Example",
  "Соперник|кнопка": "Opponent",
  // Вопросы прежних версий: по ним узнаются стрелки старых деревьев
  "Что происходит?": "What is happening?",
  "Почему так происходит?": "Why is this happening?",
  "Что это значит?": "What does it mean?",
  "Что именно?": "What exactly?",
  "К чему это приводит?": "What does it lead to?",
  "Почему это важно?": "Why does it matter?",
  "Что с этим делать?": "What should be done?",
  "Да": "Yes",
  "Нет": "No",
  "Что получает?": "What do they gain?",
  "Что теряет?": "What do they lose?",
  "Что защищает?": "What do they defend?",
  "Чем ответить?": "How to respond?",
  "Почему правда?": "Why is it true?",
  "Например?": "For example?",
  "К чему ведёт?": "What is the impact?",
  "Почему важнее?": "Why does it outweigh?",
  "Кого задевает сильнее?": "Who is affected most?",
  "Вероятность": "Likelihood",
  "Масштаб": "Scale",
  "Критичность": "Severity",
  "Меньшинства": "Minorities",
  "Необратимость": "Irreversibility",

  // Позиции британского формата
  "ОП": "OG",
  "Открывающее Правительство": "Opening Government",
  "Первый стол за": "First bench for",
  "ОО": "OO",
  "Открывающая Оппозиция": "Opening Opposition",
  "Первый стол против": "First bench against",
  "ЗП": "CG",
  "Закрывающее Правительство": "Closing Government",
  "Второй стол за": "Second bench for",
  "ЗО": "CO",
  "Закрывающая Оппозиция": "Closing Opposition",
  "Второй стол против": "Second bench against",

  // Вопросы прежнего «Разбора»: старые деревья узнаются на обоих языках
  "Как это будет работать?": "How will it work?",
  "Что происходит сейчас?": "What is happening now?",
  "Каким был бы мир без этого?": "What would the world be like without it?",
  "По какому критерию судить?": "By what criterion do we judge?",
  "Как это выглядит в жизни?": "What does it look like in real life?",
  "Что с чем сравниваем?": "What are we comparing?",
  "По какому критерию выбирать?": "By what criterion do we choose?",
  "Чего хочет этот участник?": "What does this actor want?",
  "Какие у него варианты?": "What are their options?",
  "Зачем мне это?": "Why do I want this?",
  "Что я получу?": "What will I gain?",
  "Что я потеряю?": "What will I lose?",
  "Что самое плохое может случиться?": "What is the worst that could happen?",
  "Что решаю?": "What do I decide?",
  "Что для меня важно?": "What matters to me?",
  "Какие есть варианты?": "What are the options?",
  "Какие плюсы?": "What are the pros?",
  "Какие минусы?": "What are the cons?",
  "Что выбираю?": "What do I choose?",
  "В чём именно проблема?": "What exactly is the problem?",
  "Что можно сделать?": "What could be done?",
  "Что сделаю первым?": "What will I do first?",
  "Что это такое?": "What is it?",
  "Из чего состоит?": "What is it made of?",
  "С чем это связано?": "What is it connected to?",
  "Что пока непонятно?": "What is still unclear?",
  "Что значат слова?": "What do the words mean?",
  "Что доказать?": "What must be proven?",
  "В каком мире спор?": "What world are we talking about?",
  "Кого это задевает сильнее всего?": "Who does this affect most?",
  "Кого это затрагивает?": "Who does this affect?",
  "Почему да?": "Why yes?",
  "Почему нет?": "Why no?",
  "Что нового?": "What is new?",
  "Где главный спор?": "Where is the main clash?",
  "Где главное столкновение сторон?": "Where do the sides clash most?",
  "Что скажет первый стол твоей стороны?": "What will the opening bench on your side say?",

  "Критерий": "Criterion",
  "Определения": "Definitions",

  // План речи
  "план речи": "speech plan",
  "план речи всех вкладок": "speech plan for all tabs",
  "Аргумент {n}": "Argument {n}",
  "Аргумент {n}:": "Argument {n}:",
  "Отбивка": "Rebuttal",
  "Соперник": "Opponent",
  "Ответ": "Answer",
  "≈ {time} из {limit}": "≈ {time} of {limit}",
  "слов: {words}, темп {pace} в минуту": "{words} words at {pace} per minute",
  "не укладывается: лишние {extra}": "too long by {extra}",
  "_Здесь пока пусто_": "_Nothing here yet_",
  "> Собрано из дерева «{title}». Меняй дерево: правки здесь пропадут при следующей сборке.": "> Built from the tree “{title}”. Edit the tree: changes made here are lost on the next build.",
  "_не заполнено_": "_not filled in_",
  "Почему правда": "Why it is true",
  "Пример": "Example",
  "К чему ведёт": "Impact",
  "Почему важнее": "Why it outweighs",
  "Ответ соперникам": "Rebuttal",

  // Тренажёр
  "Тренировки": "Speaking practice",
  "Тренировка {stamp}": "Practice {stamp}",
  "О чём спор": "The topic",
  "Пора выписывать идеи": "Time to list ideas",
  "Все идеи": "All ideas",
  "Пора писать лист речи": "Time to write the speech sheet",
  "Лист речи": "Speech sheet",
  "Слова: что значат": "Words: what they mean",
  "Ключевые слова резолюции и что ты под ними понимаешь": "The key words of the motion and what you take them to mean",
  "Что нам надо доказать": "What we must prove",
  "Одной фразой": "In one sentence",
  "Кто выигрывает": "Who wins",
  "Кого это касается и что они получат": "Who is affected and what they gain",
  "Кто теряет": "Who loses",
  "Кого задевает сильнее всего": "Who is hit hardest",
  "За нашу сторону": "For our side",
  "Одна идея — одна строка, 2–4 слова. Без отбора: лучшие станут аргументами.": "One idea per line, 2–4 words. Don't filter yet: the best ones become arguments.",
  "Что скажут против → чем ответим": "What they will say → our reply",
  "Одна строка — один их довод и твой ответ": "One line per point of theirs, with your reply",
  "Тезис": "Claim",
  "Одна фраза целиком": "One full sentence",
  "Шаг → шаг → вывод": "Step → step → conclusion",
  "2–3 слова": "2–3 words",
  "Для кого и что изменится": "For whom, and what changes",
  "Чем это весомее, чем у соперника": "Why this weighs more than the other side",
  "Время подготовки вышло: переходи к речи.": "Prep time is up: move on to your speech.",
  "{next}: прошло {min} мин.": "{next}: {min} min have passed.",
  "Вступление": "Opening",
  "Одна фраза целиком: о чём твоя речь": "One full sentence: what your speech is about",
  "Что значат слова резолюции и что именно вы предлагаете": "What the words of the motion mean and exactly what you propose",
  "2–3 главных: что они сказали → чем ответишь. Можно дописать во время раунда.": "The 2–3 main ones: what they said → your reply. You can add to this during the round.",
  "Аргумент 1": "Argument 1",
  "Расширение: то, чего точно не скажет первый стол": "Extension: something the opening bench surely won't say",
  "Самый сильный": "Your strongest",
  "Аргумент 2": "Argument 2",
  "Ещё одна сторона расширения или его углубление": "Another side of the extension, or a deeper take on it",
  "Второй по силе": "Your second strongest",
  "Вывод": "Closing",
  "Одна фраза целиком: почему вы выиграли": "One full sentence: why you won",
  "{spent} из {limit}": "{spent} of {limit}",
  "**Резолюция:** {motion}": "**Motion:** {motion}",
  "**Позиция:** {short}, {name}": "**Position:** {short}, {name}",
  "подготовка {time}": "prep {time}",
  "подготовка идёт": "prep in progress",
  "речь {time}": "speech {time}",
  "**Время:** {list}": "**Time:** {list}",
  "## Лист речи": "## Speech sheet",
  "## Подготовка": "## Prep",

  // Подсказки и справка
  "Плюс снизу начинает следующий блок, плюсы по бокам ставят блок слева или справа, плюс сверху вставляет блок между этим и верхним. Удержи блок, чтобы перенести его.": "The plus below starts the next block, the pluses on the sides add one to the left or right, and the plus above inserts one between this block and the one over it. Press and hold a block to move it.",
  "Нажми на блок: плюсы появятся с четырёх сторон. Нижний начинает следующий блок, боковые ставят блок слева или справа. Верхний вставляет блок между этим и верхним, чтобы подробнее объяснить мысль: ветка ниже остаётся на месте. Значок возле нижнего плюса сворачивает ветку.": "Tap a block: pluses appear on all four sides. The one below starts the next block, the ones on the sides add a block to the left or right. The one above inserts a block between this one and the one over it, to explain a step in more detail: the branch below stays in place. The button next to the lower plus collapses the branch.",
  "Кнопка справа внизу на клавиатуре сохраняет блок и сразу начинает следующий. «Рядом» начинает соседний блок.": "The bottom-right key on the keyboard saves the block and starts the next one. “Beside” starts a sibling block.",
  "Тренировка речи открывается из меню с тремя точками. Там случайная резолюция, 15 минут подготовки по шагам и 7 минут речи. Каждая тренировка сохраняется заметкой в папке «Тренировки».": "Speaking practice opens from the ⋮ menu. You get a random topic, 15 minutes of guided prep and a 7-minute speech. Each session is saved as a note in the “Speaking practice” folder.",
  "Повторное нажатие на выбранный блок открывает правку текста.": "Tap a selected block again to edit its text.",
  "Удержи блок и перетащи: на середину другого блока, чтобы поставить под него, на его край, чтобы поставить рядом.": "Press, hold and drag a block: onto the middle of another block to put it underneath, onto its edge to put it beside.",
  "Кнопка «Оппонент» перекрашивает блок вместе с веткой. «Ответить» у блока соперника начинает твой ответ на него. «Свести» соединяет несколько веток в один блок.": "“Opponent” recolours a block together with its branch. “Reply” on the other side's block starts your answer to it. “Merge” joins several branches into one block.",
  "Экспорт в PDF находится в меню с тремя точками в правом верхнем углу. Файл появится рядом со схемой, в нём всё дерево целиком на белом фоне.": "“Export to PDF” is in the three-dot menu at the top right. The file appears next to the tree and shows the whole tree on a white background.",

  // Схема
  "Добавить блок ниже": "Add block below",
  "Добавить блок справа": "Add block to the right",
  "Добавить блок слева": "Add block to the left",
  "Вставить блок сверху": "Insert block above",
  "Свернуть или развернуть ветку": "Collapse or expand branch",
  "Этот файл не читается как дерево, поэтому плагин его не меняет. Открой его в другом приложении или верни прошлую версию через «Восстановление файлов» в настройках Obsidian.": "This file can't be read as a tree, so the plugin leaves it untouched. Open it in another app, or restore an earlier version with “File recovery” in Obsidian settings.",
  "Закрыть подсказку": "Close tip",
  "Все вопросы": "All questions",
  "Свой вопрос": "Your own question",
  "Рядом": "Beside",
  "Как пользоваться": "How to use",
  "Закрыть справку": "Close help",
  "Вопрос на стрелке": "Arrow question",
  "Закрыть": "Close",
  "Без вопроса": "No question",
  "Развернуть ветку": "Expand branch",
  "Отметь блоки, которые сходятся в один": "Mark the blocks that merge into one",
  "Нажми блок, куда провести стрелку. Если стрелка уже есть, она уберётся": "Tap the block to draw an arrow to. If the arrow already exists, it is removed",
  "Назад": "Undo",
  "Фокус на ветке": "Focus on branch",
  "Вся схема": "Whole tree",
  "Тезис|кнопка": "Idea",
  "Новый тезис": "New idea",
  "Отмена": "Cancel",
  "Свести ({n})": "Merge ({n})",
  "Моя сторона": "My side",
  "Оппонент": "Opponent",
  "Ответить": "Reply",
  "Свести": "Merge",
  "Связать": "Link",
  "Ещё": "More",
  "Сейчас блок оппонента, сделать своим": "Opponent's block now; make it yours",
  "Сейчас мой блок, сделать блоком оппонента": "Your block now; make it the opponent's",
  "Свой…": "Own…",
  "Следующий блок": "Next block",
  "Дополнительный блок": "Block in between",
  "Главный тезис": "Main idea",
  "Текст блока": "Block text",
  "Какой вопрос решаешь?": "What are you deciding?",
  "Какую тему разбираешь?": "What topic are you studying?",
  "Какое это решение?": "What kind of decision is it?",
  "Какая у тебя позиция?": "What is your position?",
  "Logic Tree: план речи": "Logic Tree: speech plan",
  "Не получилось собрать план речи.": "Couldn't build the speech plan.",
  "Изменить текст": "Edit text",
  "Связать стрелкой": "Link with an arrow",
  "Ответить на блок": "Reply to block",
  "Экспорт в PDF": "Export to PDF",
  "Удалить блок": "Delete block",
  "Удалить ветку": "Delete branch",
  "Удалено блоков: {n}. Кнопка «Назад» вернёт их.": "Blocks deleted: {n}. “Undo” brings them back.",
  "Такая стрелка замкнёт схему в круг, поэтому её нельзя провести": "This arrow would create a loop, so it can't be drawn",
  "План речи": "Speech plan",
  "План речи всех вкладок": "Speech plan for all tabs",
  "В схеме пока нет блоков, сохранять нечего": "The tree has no blocks yet, nothing to save",
  "PDF сохранён рядом со схемой: {name}": "PDF saved next to the tree: {name}",
  "Logic Tree: экспорт в PDF": "Logic Tree: PDF export",
  "Не получилось сохранить PDF. Если схема очень большая, попробуй экспорт на компьютере.": "Couldn't save the PDF. If the tree is very large, try exporting on a computer.",
  "Дерево {n}": "Tree {n}",

  // Вкладка тренажёра
  "Тренировка": "Practice",
  "Открыть заметку": "Open note",
  "Новая тренировка": "New practice",
  "Резолюции": "Motions",
  "Напиши резолюцию или нажми «Другая».": "Write a motion or tap “Another”.",
  "Logic Tree: заметка тренировки": "Logic Tree: practice note",
  "Не получилось сохранить заметку тренировки. Записи остаются в тренажёре.": "Couldn't save the practice note. Your notes stay in the trainer.",
  "Заметка тренировки ещё не создана.": "The practice note hasn't been created yet.",
  "15 минут подготовки и 7 минут речи, как на турнире. Всё сохранится заметкой в папке «Тренировки».": "15 minutes of prep and a 7-minute speech. Everything is saved as a note in the “Speaking practice” folder.",
  "Резолюция": "Motion",
  "Другая резолюция": "Another motion",
  "Свои резолюции: создай заметку «Резолюции» и пиши по одной в строке.": "Your own motions: create a note called “Motions” with one motion per line.",
  "Позиция": "Position",
  "Начать: 15 минут подготовки": "Start: 15 minutes of prep",
  "Дальше: {title}": "Next: {title}",
  "Перейти к речи": "Go to speech",
  "Взять из идей": "Pick from ideas",
  "Закончить речь": "End speech",
  "Начать речь: 7 минут": "Start speech: 7 minutes",
  "Тезис не записан": "No claim written",
  "Пусто": "Empty",
  "Назад к подготовке": "Back to prep",
  "Тренировка закончена": "Practice complete",
  "дольше на {time}": "over by {time}",
  "Подготовка": "Prep",
  "Речь": "Speech",
  "Осталось пустым": "Left empty",
  "Все главные звенья заполнены.": "All key links are filled in.",
  "Осталось {time} из 15 минут": "{time} left of 15 minutes",
  "Лист речи. Встань и нажми, когда начнёшь говорить.": "Speech sheet. Stand up and tap when you start speaking.",
  "Время вышло: заканчивай фразу.": "Time is up: finish your sentence.",
  "Сейчас: {part}": "Now: {part}",

  // Команды и настройки
  "Новое дерево": "New tree",
  "Тренировка речи": "Speaking practice",
  "Язык": "Language",
  "Язык интерфейса плагина. Действует на вкладки, открытые после смены.": "The plugin's interface language. Applies to tabs opened after the change.",
  "Как в Obsidian": "Same as Obsidian",
  // Свои вопросы дерева
  "Вопросы этого дерева": "This tree's questions",
  // Несколько деревьев в файле
  "За": "For",
  "Против": "Against",
  "Добавить дерево": "Add a tree",
  "Дерево|кнопка": "Tree",
  "Ещё дерево в этом файле": "Another tree in this file",
  "Новый файл с деревом": "New file with a tree",
  // Таймер
  "Остановить таймер": "Pause the timer",
  "Запустить таймер": "Start the timer",
  "Сколько минут": "Set the minutes",
  "Таймер сначала": "Reset the timer",
  "Своё время…": "Custom time…",
  "Своё время": "Custom time",
  "Минуты": "Minutes",
  "Например, 7:30 или 7,5": "For example, 7:30 or 7.5",
  "Напиши минуты так: 7:30 или 7,5": "Write the minutes like this: 7:30 or 7.5",
  "Поставить": "Set",
  "Таймер справа вверху: нажми на время, чтобы запустить или остановить его. Стрелка рядом выбирает минуты, у остановленного таймера на её месте кнопка «сначала». После нуля он показывает, на сколько ты говоришь дольше.": "The timer is at the top right: tap the time to start or pause it. The arrow next to it sets the minutes; when the timer is paused, a reset button takes its place. After zero it shows how far over time you are.",
  "Переименовать": "Rename",
  "Удалить это дерево": "Delete this tree",
  "Имя дерева": "Tree name",
  "Дерево «{name}» удалено. Кнопка «Назад» вернёт его.": "Tree “{name}” deleted. “Undo” brings it back.",
  "Новое дерево добавляет кнопка с плюсом слева вверху: ещё одно в этот же файл, например «За» и «Против», или отдельным файлом. Деревья одного файла переключаются вкладками сверху. Нажми на открытую вкладку, чтобы переименовать или удалить её.": "The plus button at the top left adds a new tree: another one in the same file, for example For and Against, or a separate file. Switch between the trees of one file with the tabs at the top. Tap the open tab to rename or delete it.",
  "Убрать вопрос «{q}»": "Remove the question “{q}”",
  "Свой вопрос для этого дерева": "Your own question for this tree",
  "Добавить вопрос": "Add question",
  "оппонент": "opponent",
  "План речи собирается из дерева. Сначала напиши тезис.": "The speech plan is built from the tree. Write a claim first.",
  "Здесь пока пусто. Нажми «Тезис», чтобы начать схему.": "It's empty here. Tap “Claim” to start the tree.",
  "Напиши мысль и нажми кнопку справа внизу на клавиатуре: следующий блок начнётся сам. Между ними будет простая стрелка, вопрос на неё выбирается кнопкой под полем.": "Write a thought and press the bottom-right key on the keyboard: the next block starts by itself. The arrow between them is plain; pick a question for it with the buttons below the text.",
  "Новая стрелка появляется без вопроса. Быстрых вопросов семь: выбери кнопку под полем или нажми на саму стрелку позже, и откроются все сразу. На кнопках стоят номер и короткое слово, полный вопрос виден на стрелке. Повторное нажатие на выбранный вопрос убирает его. На ПК выбери блок и нажми цифру от 1 до 7: под ним начнётся блок с этим вопросом. Во время ввода вопрос меняется клавишей Alt с цифрой.": "A new arrow starts without a question. There are seven quick questions: pick one with the buttons below the text, or tap the arrow later to see them all. The buttons show a number and a short word; the full question is on the arrow. Tap the chosen question again to remove it. On desktop, select a block and press a digit from 1 to 7 to start a block with that question below it. While typing, Alt plus a digit changes the question.",
  "Свои вопросы добавляются кнопкой со списком и плюсом внизу. Они видны только в этом дереве, в новом дереве список чистый.": "Add your own questions with the list-and-plus button at the bottom. They belong to this tree only: a new tree starts with a clean list.",
  "План речи в меню с тремя точками собирает дерево в заметку в порядке речи: тезис, аргументы, сравнение и отбивка. Вверху видно, уложится ли она в 7 минут. Если вкладок несколько, там же есть план всех вкладок в одной заметке.": "Speech plan in the ⋮ menu turns the tree into a note in speaking order: claim, arguments, comparison and rebuttal. The top line shows whether it fits into 7 minutes. With several tabs, the same menu also has a plan for all tabs in one note.",
};

// Обратная карта только для вопросов на стрелках (и «Да» с «Нет»): по ней вопрос узнаётся на любом языке.
const REV = {};
Object.keys(EN).forEach(ru => {
  if (ru.endsWith('?') || ru === 'Да' || ru === 'Нет') REV[EN[ru]] = ru;
});
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
let LANG = 'en';

// Ключ может нести пометку «|контекст», если одно русское слово переводится по-разному.
function tr(text, vars) {
  let s = LANG === 'en' && has(EN, text) ? EN[text] : text.split('|')[0];
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (has(vars, k) ? String(vars[k]) : m));
  return s;
}

const deepTr = v => {
  if (typeof v === 'string') return tr(v);
  if (Array.isArray(v)) return v.map(deepTr);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepTr(x)]));
  return v;
};
const canonQ = q => (has(REV, q) ? REV[q] : q);
const sameQ = (a, b) => canonQ(a || '') === canonQ(b || '');

// «Авто» и всё неизвестное следуют языку Obsidian, а он по умолчанию английский.
function languageFor(setting, obsidianLang) {
  if (setting === 'en' || setting === 'ru') return setting;
  return /^ru\b/i.test(obsidianLang || '') ? 'ru' : 'en';
}

// Таблицы ниже хранятся по-русски (*_RU), а setLanguage собирает их копии на выбранном языке.
let QUESTIONS, QUESTION_WORDS, CRITERIA, POSITIONS;
let TRAIN_MOTIONS, TRAIN_FOLDER, TRAIN_TABS, TRAIN_FIELDS, ARG_FIELDS;
let TIP_START, TIP_SELECT, HELP_LINES;


const VIEW_TYPE = 'logic-tree-view';
const EXTENSION = 'tree';
// Быстрые вопросы: одни и те же в каждом дереве и всегда в этом порядке.
const QUESTIONS_RU = [
  'Почему это правда?',
  'К чему это приведёт?',
  'Почему это важно?',
  'Почему нельзя решить это другим способом?',
  'Почему это важнее, чем аргументы соперников?',
  'Какой пример?',
  'Что ответит соперник?',
];
// Слова на кнопках, в том же порядке. На стрелке и в подсказке кнопки остаётся полный вопрос.
const QUESTION_WORDS_RU = ['Правда|кнопка', 'Приведёт|кнопка', 'Важно|кнопка', 'Иначе|кнопка', 'Важнее|кнопка', 'Пример|кнопка', 'Соперник|кнопка'];

const NODE_W = 160;
const WIDE_TEXT = 60;
const SHORT_TEXT = 14;
const FONT_SIZES = [16, 13, 11];
const DUMMY_W = 12;
const GAP_X = 14;
const CHANNEL = 10;
const MARGIN = 28;
const STUB_TOP = 16;
const STUB_TOP_LABEL = 44;
const STUB_BOTTOM = 22;
const STUB_BOTTOM_LABEL = 48;
// Стрелка без вопроса нажимается, поэтому над верхним плюсом выбранного блока для неё остаётся место.
const STUB_BOTTOM_BARE = 40;

// questions: свои вопросы этого дерева. В другие деревья они не попадают.
const emptyDoc = () => ({ version: 2, nextId: 1, nodes: [], edges: [], questions: [] });
const hasEdge = (doc, a, b) => doc.edges.some(e => e[0] === a && e[1] === b);
const parentsOf = (doc, id) => doc.edges.filter(e => e[1] === id).map(e => e[0]);
const childrenOf = (doc, id) => doc.edges.filter(e => e[0] === id).map(e => e[1]);
const blockOf = (doc, id) => doc.nodes.find(n => n.id === id);

function walk(doc, start, next) {
  const seen = new Set();
  const stack = [...start];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    next(doc, id).forEach(n => stack.push(n));
  }
  return seen;
}

const reaches = (doc, from, to) => walk(doc, [from], childrenOf).has(to);

// Блок виден, если к нему можно прийти от тезиса, не проходя через свёрнутый блок.
function visibleIds(doc) {
  const collapsed = new Set(doc.nodes.filter(n => n.collapsed).map(n => n.id));
  const withParent = new Set(doc.edges.map(e => e[1]));
  const roots = doc.nodes.filter(n => !withParent.has(n.id)).map(n => n.id);
  return walk(doc, roots, (d, id) => (collapsed.has(id) ? [] : childrenOf(d, id)));
}

const hiddenCount = (doc, id, visible) => [...walk(doc, [id], childrenOf)].filter(x => !visible.has(x)).length;

const focusIds = (doc, ids) => new Set([...walk(doc, ids, parentsOf), ...walk(doc, ids, childrenOf)]);

function addBlock(doc, { parents, text, q, side, after, before, over, overQ }) {
  const id = `n${doc.nextId++}`;
  const block = { id, text, q: parents.length ? q || '' : '' };
  if (side === 'o') block.side = 'o';
  placeBlock(doc.nodes, doc.edges, block, { parents, after, before, over });
  if (over) blockOf(doc, over).q = overQ || '';
  return id;
}

// Куда встаёт новый блок: под parents, справа от after, слева от before или на стрелку над блоком over.
// Порядок стрелок задаёт порядок веток слева направо.
function placeBlock(nodes, edges, block, { parents, after, before, over }) {
  const near = over || before || after;
  const shift = near && near === after ? 1 : 0;
  const at = near && (over || !parents.length) ? nodes.findIndex(n => n.id === near) : -1;
  if (at >= 0) nodes.splice(at + shift, 0, block);
  else nodes.push(block);
  if (over) {
    edges.forEach(e => { if (e[1] === over) e[1] = block.id; });
    edges.push([block.id, over]);
    return;
  }
  parents.forEach(p => {
    const i = near ? edges.findIndex(e => e[0] === p && e[1] === near) : -1;
    if (i >= 0) edges.splice(i + shift, 0, [p, block.id]);
    else edges.push([p, block.id]);
  });
}

// Вопросы двух стрелок, когда блок вставляют над блоком n: прежний остаётся на верхней, новая стрелка к n пустая.
// Исключение — жёлтый блок на вопрос «Что ответит соперник?»: только этот вопрос и говорит, что слова в нём чужие.
function splitQuestion(n, hasParents) {
  if (!hasParents) return ['', ''];
  return [n.q, sameQ(n.q, THEIR_Q) && n.side !== 'o' ? n.q : ''];
}

function removeBlock(doc, id) {
  const ups = parentsOf(doc, id);
  const downs = childrenOf(doc, id);
  const edges = [];
  doc.edges.forEach(e => {
    if (e[0] === id) return;
    if (e[1] !== id) {
      edges.push(e);
      return;
    }
    downs.forEach(d => {
      if (!hasEdge(doc, e[0], d) && !edges.some(x => x[0] === e[0] && x[1] === d)) edges.push([e[0], d]);
    });
  });
  doc.nodes = doc.nodes.filter(n => n.id !== id);
  doc.edges = edges;
  return ups[0] || downs[0] || null;
}

function removeBranch(doc, id) {
  const next = parentsOf(doc, id)[0] || null;
  const under = [...walk(doc, [id], childrenOf)];
  const gone = new Set([id]);
  for (let changed = true; changed;) {
    changed = false;
    for (const x of under) {
      if (!gone.has(x) && parentsOf(doc, x).every(p => gone.has(p))) {
        gone.add(x);
        changed = true;
      }
    }
  }
  doc.nodes = doc.nodes.filter(n => !gone.has(n.id));
  doc.edges = doc.edges.filter(e => !gone.has(e[0]) && !gone.has(e[1]));
  return { next, removed: gone.size };
}

function canMove(doc, id, target, zone) {
  if (id === target || !blockOf(doc, target)) return false;
  const newParents = zone === 'child' ? [target] : parentsOf(doc, target);
  return newParents.every(p => !reaches(doc, id, p));
}

function moveBlock(doc, id, target, zone) {
  if (!canMove(doc, id, target, zone)) return false;
  doc.edges = doc.edges.filter(e => e[1] !== id);
  if (zone === 'child') {
    doc.edges.push([target, id]);
    return true;
  }
  const block = blockOf(doc, id);
  const parents = parentsOf(doc, target);
  const shift = zone === 'after' ? 1 : 0;
  block.q = parents.length ? blockOf(doc, target).q : '';
  if (!parents.length) {
    doc.nodes = doc.nodes.filter(n => n !== block);
    doc.nodes.splice(doc.nodes.findIndex(n => n.id === target) + shift, 0, block);
    return true;
  }
  parents.forEach(p => {
    doc.edges.splice(doc.edges.findIndex(e => e[0] === p && e[1] === target) + shift, 0, [p, id]);
  });
  return true;
}

function setSide(doc, id, side) {
  const branch = walk(doc, [id], childrenOf);
  doc.nodes.forEach(n => {
    if (!branch.has(n.id)) return;
    if (side === 'o') n.side = 'o';
    else delete n.side;
  });
}

const REPLY_Q = 'Чем ответить?';

// Вопрос, который знает сам плагин, на любом из двух языков: такой не считается своим.
const isBuiltIn = q => has(EN, q) || has(REV, q);
const isQuick = q => QUESTIONS.some(x => sameQ(x, q));

const questionList = doc => [...QUESTIONS, ...doc.questions];

// Добавляет свой вопрос в дерево и возвращает его. Повтор и быстрый вопрос второй раз не появляются.
function addQuestion(doc, text) {
  const q = text.trim();
  const same = questionList(doc).find(x => sameQ(x, q) || x.toLowerCase() === q.toLowerCase());
  if (same) return same;
  if (q) doc.questions.push(q);
  return q;
}

// Свои вопросы из файла. В файлах до версии 4 списка нет: он собирается по стрелкам.
function parseQuestions(raw, doc) {
  const own = Array.isArray(raw) ? raw : doc.nodes.filter(n => !n.h).map(n => n.q).filter(q => !isBuiltIn(q));
  return [...new Set(own.filter(q => typeof q === 'string').map(q => q.trim()))].filter(q => q && !isQuick(q));
}

// ---------- Несколько деревьев в одном файле ----------

const BOARD_NAME_MAX = 40;

// Путь без расширения. У файла с несколькими деревьями к нему добавляется имя дерева.
function boardPath(path, board) {
  const base = path.replace(/\.[^./]+$/, '');
  return board ? `${base} — ${board.replace(/[\\/:*?"<>|#^[\]]+/g, ' ').trim() || '_'}` : base;
}

// Два дерева с одним именем спорили бы за один файл плана речи, поэтому повтор получает номер.
function boardName(boards, wanted, self) {
  const base = wanted.replace(/\s+/g, ' ').trim().slice(0, BOARD_NAME_MAX).trim();
  const taken = name => boards.some(b => b !== self && b.name.toLowerCase() === name.toLowerCase());
  let name = base;
  for (let n = 2; name && taken(name); n++) name = `${base} ${n}`;
  return name;
}

// Первая пара называется «За» и «Против», дальше по номеру. Свои вопросы у деревьев файла общие.
function addBoard(boards) {
  const pair = [tr('За'), tr('Против')];
  if (boards.length === 1 && !boards[0].name) [boards[0].name] = pair;
  const free = pair.find(name => boardName(boards, name) === name);
  const doc = emptyDoc();
  doc.questions = boards[0].doc.questions;
  boards.push({ name: free || boardName(boards, tr('Дерево {n}', { n: boards.length + 1 })), doc });
}

// ---------- План речи ----------

const planPathFor = (path, board) => `${boardPath(path, board)} — ${tr('план речи')}.md`;

const allPlansPathFor = path => `${boardPath(path)} — ${tr('план речи всех вкладок')}.md`;

const ALT_Q = 'Почему нельзя решить это другим способом?';
const WEIGH_Q = 'Почему это важнее, чем аргументы соперников?';
const THEIR_Q = 'Что ответит соперник?';
// К какой части речи относится вопрос. Вопросы прежних версий стоят рядом с нынешними.
const PLAN_PART = {
  'Почему это правда?': 'why',
  'Почему правда?': 'why',
  'Какой пример?': 'example',
  'Например?': 'example',
  'К чему это приведёт?': 'lead',
  'К чему это приводит?': 'lead',
  'К чему ведёт?': 'lead',
  'Почему это важно?': 'matter',
  [ALT_Q]: 'alt',
  [WEIGH_Q]: 'weigh',
  'Почему важнее?': 'weigh',
};
const planPart = q => (has(PLAN_PART, canonQ(q)) ? PLAN_PART[canonQ(q)] : '');
const WORDS_PER_MINUTE = 130;

// Чьи это слова. Кроме цвета решает вопрос: на «Что ответит соперник?» отвечает соперник, даже если блок жёлтый,
// а «Чем ответить?» всегда передаёт слово другой стороне.
function isTheirs(n, parent, parentTheirs) {
  if (sameQ(n.q, THEIR_Q)) return true;
  if (parent && sameQ(n.q, REPLY_Q)) return !parentTheirs;
  if (parent && (n.side || '') === (parent.side || '') && !sameQ(parent.q, THEIR_Q)) return parentTheirs;
  return n.side === 'o';
}

// Речь по порядку: тезис, его аргументы, сравнение с другими способами и с доводами соперников, в конце отбивка.
// Аргумент — ветка от тезиса. Новый начинается с «Почему это правда?» или с блока без вопроса,
// остальные ветки от тезиса относятся к аргументу слева. Каждый блок попадает в план один раз.
function speechBody(doc) {
  const lines = [];
  const seen = new Set();
  const attacks = [];
  const bullet = (label, text, depth) => lines.push(`${'\t'.repeat(depth)}- ${label ? `**${label}** ` : ''}${text}`);

  // Раскладывает ветку по частям речи. Блок со своим вопросом или без вопроса остаётся под своим родителем.
  const collect = (id, parent, parts, above) => {
    if (seen.has(id)) return;
    const n = blockOf(doc, id);
    if (isTheirs(n, parent, false)) {
      attacks.push([id, parent]);
      return;
    }
    seen.add(id);
    const entry = { id, q: n.q, text: n.text, under: [] };
    const part = parts[planPart(n.q)];
    if (part) part.push(entry);
    else if (above) above.under.push(entry);
    else (n.q ? parts.other : parts.claim).push(entry);
    childrenOf(doc, id).forEach(c => collect(c, n, parts, entry));
  };
  const write = (entry, label, depth) => {
    bullet(label, entry.text, depth);
    entry.under.forEach(e => write(e, e.q, depth + 1));
  };
  const writePart = part => {
    if (part.length < 2) {
      part.forEach(e => write(e, e.q, 0));
      return;
    }
    lines.push(`- **${part[0].q}**`);
    part.forEach(e => write(e, '', 1));
  };

  const speak = root => {
    const args = [];
    const whole = { alt: [], weigh: [] };
    childrenOf(doc, root.id).forEach(c => {
      const n = blockOf(doc, c);
      const part = planPart(n.q);
      if (part === 'alt' || part === 'weigh' || isTheirs(n, root, false)) {
        collect(c, root, whole, null);
        return;
      }
      if (seen.has(c)) return;
      const last = args[args.length - 1];
      if (!last || !n.q || (part === 'why' && last.parts.why.length)) {
        args.push({ from: [], parts: { claim: [], why: [], example: [], lead: [], matter: [], other: [], alt: [], weigh: [] } });
      }
      const arg = args[args.length - 1];
      arg.from.push(c);
      collect(c, root, arg.parts, null);
    });

    lines.push(`## ${root.text}`, '');
    args.forEach(({ parts }, i) => {
      const own = [parts.why, parts.example, parts.lead, parts.matter];
      if (args.length > 1) lines.push(`### ${tr('Аргумент {n}', { n: i + 1 })}`, '');
      parts.claim.forEach(e => write(e, '', 0));
      own.forEach(writePart);
      parts.other.forEach(e => write(e, e.q, 0));
      lines.push('');
    });
    const reach = args.map(a => walk(doc, a.from, childrenOf));
    [['alt', ALT_Q], ['weigh', WEIGH_Q]].forEach(([key, q]) => {
      const found = args.flatMap((a, i) => a.parts[key].map(e => {
        // Блок, к которому сходятся несколько аргументов, говорит обо всех сразу.
        const shared = reach.filter(ids => ids.has(e.id)).length > 1;
        return [e, args.length > 1 && !shared ? tr('Аргумент {n}:', { n: i + 1 }) : ''];
      })).concat(whole[key].map(e => [e, '']));
      if (!found.length) return;
      lines.push(`### ${tr(q)}`, '');
      found.forEach(([e, label]) => write(e, label, 0));
      lines.push('');
    });
  };

  const rebut = (id, parent, parentTheirs, depth) => {
    if (seen.has(id)) return;
    seen.add(id);
    const n = blockOf(doc, id);
    const theirs = isTheirs(n, parent, parentTheirs);
    const q = sameQ(n.q, THEIR_Q) || sameQ(n.q, REPLY_Q) ? '' : n.q;
    let label = q;
    if (theirs !== parentTheirs) {
      const who = theirs ? tr('Соперник') : tr('Ответ');
      label = q ? `${who}. ${q}` : `${who}:`;
    }
    bullet(label, n.text, depth);
    childrenOf(doc, id).forEach(c => rebut(c, n, theirs, depth + 1));
  };

  const roots = doc.nodes.filter(n => !parentsOf(doc, n.id).length);
  roots.forEach(n => {
    if (isTheirs(n, null, false)) {
      attacks.push([n.id, null]);
      return;
    }
    seen.add(n.id);
    speak(n);
  });
  if (attacks.length) {
    lines.push(`## ${tr('Отбивка')}`, '');
    attacks.forEach(([id, parent]) => rebut(id, parent, false, 0));
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const countWords = text => (text.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;

// Сколько займёт речь, если прочитать план целиком вместе с вопросами.
function speechTime(body) {
  const words = countWords(body);
  const sec = Math.round(words * 60 / WORDS_PER_MINUTE);
  const limit = SPEECH_MS / 1000;
  const time = tr('≈ {time} из {limit}', { time: clock(sec), limit: clock(limit) });
  const note = tr('слов: {words}, темп {pace} в минуту', { words, pace: WORDS_PER_MINUTE });
  return sec > limit
    ? `⚠️ **${time}, ${tr('не укладывается: лишние {extra}', { extra: clock(sec - limit) })}** (${note})`
    : `**${time}** (${note})`;
}

const planHead = title => ['---', 'cssclasses: lt-speech', '---', tr('> Собрано из дерева «{title}». Меняй дерево: правки здесь пропадут при следующей сборке.', { title }), ''];

function speechPlan(doc, title) {
  const body = speechBody(doc);
  return [...planHead(title), speechTime(body), '', body, ''].join('\n');
}

// Планы всех деревьев файла подряд, в порядке вкладок. У каждого своё время.
function allSpeechPlans(boards, title) {
  const parts = boards.map(({ name, doc }) => {
    const body = speechBody(doc);
    return [`# ${name || title}`, '', ...(body ? [speechTime(body), '', body] : [tr('_Здесь пока пусто_')]), ''].join('\n');
  });
  return [...planHead(title), parts.join('\n')].join('\n');
}

// ---------- Тренажёр ----------

const CRITERIA_RU = ['Вероятность', 'Масштаб', 'Критичность', 'Меньшинства', 'Необратимость'];
// Позиции британского формата: два стола за Правительство и два за Оппозицию.
const POSITIONS_RU = [
  ['og', 'ОП', 'Открывающее Правительство', 'Первый стол за'],
  ['oo', 'ОО', 'Открывающая Оппозиция', 'Первый стол против'],
  ['cg', 'ЗП', 'Закрывающее Правительство', 'Второй стол за'],
  ['co', 'ЗО', 'Закрывающая Оппозиция', 'Второй стол против'],
];
const validPos = pos => (POSITIONS.some(p => p[0] === pos) ? pos : '');
const isClosing = pos => pos === 'cg' || pos === 'co';
const posInfo = pos => POSITIONS.find(p => p[0] === pos);
const MINUTE = 60000;
const PREP_MS = 15 * MINUTE;
// ---------- Тренажёр ----------

// Резолюции для тренировки: разные типы и темы, понятные без подготовки.
const TRAIN_MOTIONS_RU = [
  'ЭП запретила бы автомобили в центре крупных городов',
  'ЭП ввела бы обязательное голосование на выборах',
  'ЭП запретила бы смартфоны в школах',
  'ЭП ввела бы налог на сладкие напитки',
  'ЭП сделала бы высшее образование бесплатным',
  'ЭП ввела бы безусловный базовый доход',
  'ЭП запретила бы рекламу, нацеленную на детей',
  'ЭП ввела бы четырёхдневную рабочую неделю',
  'ЭП разрешила бы голосовать с 16 лет',
  'ЭП запретила бы продажу энергетиков несовершеннолетним',
  'ЭП обязала бы соцсети проверять возраст пользователей',
  'ЭП ввела бы квоты для женщин в парламенте',
  'ЭП отменила бы домашние задания в начальной школе',
  'ЭП платила бы школьникам за хорошие оценки',
  'ЭП ввела бы обязательную военную или гражданскую службу для молодёжи',
  'ЭП сожалеет о росте популярности коротких видео',
  'ЭП сожалеет о культуре работы без выходных',
  'ЭП сожалеет о том, что успех измеряют деньгами',
  'ЭП сожалеет о популярности фитнес-блогеров',
  'ЭП сожалеет о переходе школ на электронные дневники',
  'ЭП сожалеет о романтизации переработок у врачей',
  'ЭП поддерживает переезд молодёжи из сёл в столицу',
  'ЭП поддерживает рост удалённой работы',
  'ЭП поддерживает использование ИИ в школах',
  'ЭП поддерживает движение за отказ от мяса',
  'ЭП поддерживает культуру открытых зарплат',
  'ЭП предпочла бы мир, в котором у людей нет соцсетей',
  'ЭП предпочла бы мир, в котором все знают дату своей смерти',
  'ЭП предпочла бы мир, в котором профессию выбирают по тесту способностей',
  'ЭП предпочла бы мир, где дети учатся дома, а не в школе',
  'ЭП предпочла бы мир без наследства',
  'ЭП, будучи родителем, не разрешила бы ребёнку вести блог',
  'ЭП, будучи студентом-медиком, выбрала бы работу в селе, а не в столице',
  'ЭП, будучи выпускником, взяла бы год паузы перед университетом',
  'ЭП, будучи врачом, всегда говорила бы пациенту полный диагноз',
  'ЭП разрешила бы продажу органов под контролем государства',
  'ЭП ввела бы платный въезд в центр города',
  'ЭП запретила бы частные школы',
  'ЭП сделала бы донорство органов после смерти обязательным по умолчанию',
  'ЭП запретила бы политическую рекламу в интернете',
];
const TRAIN_MOTIONS_EN = [
  'This House would ban cars from city centres',
  'This House would make voting compulsory',
  'This House would ban smartphones in schools',
  'This House would tax sugary drinks',
  'This House would make university education free',
  'This House would introduce a universal basic income',
  'This House would ban advertising aimed at children',
  'This House would adopt a four-day working week',
  'This House would lower the voting age to 16',
  'This House would ban the sale of energy drinks to minors',
  'This House would require social media platforms to verify users\' ages',
  'This House would abolish homework in primary schools',
  'This House would pay students for good grades',
  'This House would introduce mandatory national service for young people',
  'This House regrets the rise of short-form video',
  'This House regrets hustle culture',
  'This House regrets measuring success by wealth',
  'This House regrets the popularity of fitness influencers',
  'This House regrets the glorification of overwork in medicine',
  'This House supports the rise of remote work',
  'This House supports the use of AI in schools',
  'This House supports pay transparency',
  'This House supports young people moving from rural areas to big cities',
  'This House prefers a world without social media',
  'This House prefers a world where everyone knows the date of their death',
  'This House prefers a world without inheritance',
  'This House, as a parent, would not let their child become an influencer',
  'This House, as a medical graduate, would choose to work in a rural area',
  'This House, as a school leaver, would take a gap year before university',
  'This House believes that doctors should always tell patients their full diagnosis',
  'This House would make organ donation opt-out',
  'This House would ban political advertising online',
];

const SPEECH_MS = 7 * MINUTE;
// Вкладки подготовки и минута, к которой этап должен закончиться, как на бумажном шаблоне.
const TRAIN_TABS_RU = [
  { key: 'think', title: 'О чём спор', span: '0–3', end: 3, next: 'Пора выписывать идеи' },
  { key: 'ideas', title: 'Все идеи', span: '3–9', end: 9, next: 'Пора писать лист речи' },
  { key: 'sheet', title: 'Лист речи', span: '9–15', end: 15, next: '' },
];
const TRAIN_FIELDS_RU = {
  think: [
    ['words', 'Слова: что значат', 'Ключевые слова резолюции и что ты под ними понимаешь'],
    ['prove', 'Что нам надо доказать', 'Одной фразой'],
    ['win', 'Кто выигрывает', 'Кого это касается и что они получат'],
    ['lose', 'Кто теряет', 'Кого задевает сильнее всего'],
  ],
  ideas: [
    ['ours', 'За нашу сторону', 'Одна идея — одна строка, 2–4 слова. Без отбора: лучшие станут аргументами.'],
    ['theirs', 'Что скажут против → чем ответим', 'Одна строка — один их довод и твой ответ'],
  ],
};
const ARG_FIELDS_RU = [
  ['thesis', 'Тезис', 'Одна фраза целиком'],
  ['why', 'Почему правда', 'Шаг → шаг → вывод'],
  ['example', 'Пример', '2–3 слова'],
  ['impact', 'К чему ведёт', 'Для кого и что изменится'],
  ['weigh', 'Почему важнее', 'Чем это весомее, чем у соперника'],
];
const REQUIRED_ARG = ['thesis', 'why', 'impact', 'weigh'];

const clock = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const LIST_MARK = /^\s*(?:[-*+]|\d+[.)])\s+/;

// Резолюции из своей заметки: по одной в строке, маркеры списка и заголовки не считаются.
function motionBank(text) {
  let lines = String(text || '').split('\n');
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) lines = lines.slice(end + 1);
  }
  return lines
    .filter(l => !/^\s*#/.test(l))
    .map(l => l.replace(LIST_MARK, '').trim())
    .filter(l => l.length >= 12);
}

function pickMotion(list, recent, rand = Math.random) {
  if (!list.length) return '';
  const fresh = list.filter(m => !recent.includes(m));
  const from = fresh.length ? fresh : list;
  return from[Math.min(from.length - 1, Math.floor(rand() * from.length))];
}

// ---------- Таймер на схеме ----------

const TIMER_PRESETS = [450, 420, 390, 300];
const TIMER_MAX = 99 * 60 + 59;
const validTimer = sec => (Number.isInteger(sec) && sec > 0 && sec <= TIMER_MAX ? sec : TIMER_PRESETS[0]);

// «7:30», «7,5», «7.5» или «7» в секунды. Непонятное время даёт null.
function parseTimer(text) {
  const m = /^(\d{1,2})(?::([0-5]\d)|[.,](\d{1,2}))?$/.exec(text.trim());
  if (!m) return null;
  const sec = Number(m[1]) * 60 + (m[2] ? Number(m[2]) : m[3] ? Math.round(Number(`0.${m[3]}`) * 60) : 0);
  return sec > 0 ? sec : null;
}

// После нуля время идёт дальше со знаком «плюс»: видно, на сколько затянулась речь.
function timerText(ms) {
  const sec = Math.ceil(ms / 1000);
  return ms > 0 ? clock(sec) : `+${clock(-sec)}`;
}

// Обратный отсчёт по часам, а не по тикам: погасший экран его не сбивает.
class Countdown {
  constructor(total) { this.set(total); }

  set(total) {
    this.total = total;
    this.reset();
  }

  reset() {
    this.left = this.total * 1000;
    this.endAt = null;
    this.rang = false;
  }

  get running() { return this.endAt !== null; }

  get fresh() { return !this.running && this.left === this.total * 1000; }

  leftMs(now = Date.now()) { return this.running ? this.endAt - now : this.left; }

  toggle(now = Date.now()) {
    if (this.running) {
      this.left = this.leftMs(now);
      this.endAt = null;
    } else this.endAt = now + this.left;
  }

  // Правда ровно один раз: в первую проверку после нуля.
  ring(now = Date.now()) {
    if (this.rang || !this.running || this.leftMs(now) > 0) return false;
    this.rang = true;
    return true;
  }
}

// Сколько осталось из 15 минут и не отстаёт ли открытая вкладка от времени.
function trainPace(tab, elapsed) {
  if (!(elapsed >= 0)) return null;
  const over = elapsed >= PREP_MS;
  const due = over ? TRAIN_TABS.length - 1 : TRAIN_TABS.findIndex(t => elapsed < t.end * MINUTE);
  const late = !over && tab < due;
  let text = '';
  if (over) text = tr('Время подготовки вышло: переходи к речи.');
  else if (late) text = tr('{next}: прошло {min} мин.', { next: TRAIN_TABS[due - 1].next, min: TRAIN_TABS[due - 1].end });
  return { left: Math.max(0, Math.ceil((PREP_MS - elapsed) / 1000)), over, late, due, text };
}

function sheetParts(pos) {
  const closing = isClosing(pos);
  return [
    { key: 'intro', title: tr('Вступление'), at: 0, hint: tr('Одна фраза целиком: о чём твоя речь') },
    pos === 'og'
      ? { key: 'answer', title: tr('Определения'), at: 30, hint: tr('Что значат слова резолюции и что именно вы предлагаете') }
      : { key: 'answer', title: tr('Ответ соперникам'), at: 30, hint: tr('2–3 главных: что они сказали → чем ответишь. Можно дописать во время раунда.') },
    { key: 'a1', title: tr('Аргумент 1'), at: 90, arg: true, hint: closing ? tr('Расширение: то, чего точно не скажет первый стол') : tr('Самый сильный') },
    { key: 'a2', title: tr('Аргумент 2'), at: 240, arg: true, hint: closing ? tr('Ещё одна сторона расширения или его углубление') : tr('Второй по силе') },
    { key: 'end', title: tr('Вывод'), at: 390, hint: tr('Одна фраза целиком: почему вы выиграли') },
  ];
}

// Какую часть листа речи пора говорить: по отметкам времени, как на бумаге.
function speakPart(elapsed) {
  let i = 0;
  sheetParts('').forEach((p, n) => { if (elapsed >= p.at * 1000) i = n; });
  return i;
}

function ideaLines(text) {
  const seen = new Set();
  return String(text || '').split('\n')
    .map(l => l.replace(LIST_MARK, '').trim())
    .filter(l => l && !seen.has(l) && seen.add(l));
}

function missingFields(t) {
  const f = t.f || {};
  const empty = k => !String(f[k] || '').trim();
  const out = [];
  sheetParts(t.pos).forEach(p => {
    if (p.arg) {
      REQUIRED_ARG.forEach(k => {
        if (empty(`${p.key}.${k}`)) out.push(`${p.title}: ${ARG_FIELDS.find(a => a[0] === k)[1].toLowerCase()}`);
      });
    } else if (p.key !== 'answer' && empty(p.key)) out.push(p.title);
  });
  return out;
}

const spentText = (from, to, limit) => tr('{spent} из {limit}', { spent: clock(Math.round((to - from) / 1000)), limit: clock(limit / 1000) });

function trainingNote(t) {
  const f = t.f || {};
  const val = k => String(f[k] || '').trim();
  const bullets = k => ideaLines(val(k)).map(l => `- ${l}`);
  const pos = posInfo(t.pos);
  const lines = ['---', 'cssclasses: lt-speech', '---', tr('**Резолюция:** {motion}', { motion: t.motion }), ''];
  if (pos) lines.push(tr('**Позиция:** {short}, {name}', { short: pos[1], name: pos[2] }), '');
  const time = [t.p1 ? tr('подготовка {time}', { time: spentText(t.t0, t.p1, PREP_MS) }) : tr('подготовка идёт')];
  if (t.s0 && t.s1) time.push(tr('речь {time}', { time: spentText(t.s0, t.s1, SPEECH_MS) }));
  lines.push(tr('**Время:** {list}', { list: time.join(', ') }), '', tr('## Лист речи'), '');
  sheetParts(t.pos).forEach(p => {
    const mark = clock(p.at);
    if (p.arg) {
      lines.push(`### ${mark} ${p.title}: ${val(`${p.key}.thesis`) || tr('_не заполнено_')}`);
      ARG_FIELDS.slice(1).forEach(([k, label]) => {
        const v = ideaLines(val(`${p.key}.${k}`)).join('; ');
        if (v) lines.push(`- **${label}:** ${v}`);
        else if (REQUIRED_ARG.includes(k)) lines.push(`- **${label}:** ${tr('_не заполнено_')}`);
      });
      lines.push('');
    } else if (p.key === 'answer') {
      const items = bullets('answer');
      if (items.length) lines.push(`**${mark} ${p.title}**`, ...items, '');
    } else {
      lines.push(`**${mark} ${p.title}.** ${val(p.key) || tr('_не заполнено_')}`, '');
    }
  });
  const prep = [];
  [...TRAIN_FIELDS.think, ...TRAIN_FIELDS.ideas].forEach(([k, label]) => {
    const items = bullets(k);
    if (items.length) prep.push(`**${label}**`, ...items, '');
  });
  if (prep.length) lines.push(tr('## Подготовка'), '', ...prep);
  return lines.join('\n');
}

// Тренировка из data.json: всё, что не похоже на своё поле, отбрасывается.
function parseTraining(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const motion = typeof raw.motion === 'string' ? raw.motion.trim() : '';
  if (!motion || !Number.isFinite(raw.t0)) return null;
  const time = v => (Number.isFinite(v) ? v : null);
  const f = {};
  if (raw.f && typeof raw.f === 'object') {
    Object.keys(raw.f).forEach(k => { if (typeof raw.f[k] === 'string') f[k] = raw.f[k]; });
  }
  return {
    motion,
    pos: validPos(raw.pos),
    t0: raw.t0,
    p1: time(raw.p1),
    s0: time(raw.s0),
    s1: time(raw.s1),
    f,
    path: typeof raw.path === 'string' && raw.path ? raw.path : null,
  };
}

function trainingPath(date, exists) {
  const two = n => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}-${two(date.getMinutes())}`;
  const name = tr('Тренировка {stamp}', { stamp });
  let path = `${TRAIN_FOLDER}/${name}.md`;
  for (let n = 2; exists(path); n++) path = `${TRAIN_FOLDER}/${name} (${n}).md`;
  return path;
}

const parseDoc = text => (text.trim() ? readDoc(JSON.parse(text)) : emptyDoc());

function readDoc(raw) {
  if (!raw || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) throw new Error('not a tree');
  const doc = emptyDoc();
  const ids = new Set();
  raw.nodes.forEach(n => {
    if (!n || typeof n.id !== 'string' || ids.has(n.id)) return;
    ids.add(n.id);
    const block = { id: n.id, text: String(n.text || ''), q: String(n.q || '') };
    if (n.side === 'o') block.side = 'o';
    if (n.collapsed === true) block.collapsed = true;
    if (n.h === true) block.h = true;
    doc.nodes.push(block);
  });
  raw.edges.forEach(e => {
    if (!Array.isArray(e) || !ids.has(e[0]) || !ids.has(e[1]) || e[0] === e[1]) return;
    if (!hasEdge(doc, e[0], e[1]) && !reaches(doc, e[1], e[0])) doc.edges.push([e[0], e[1]]);
  });
  const used = doc.nodes.map(n => Number(n.id.slice(1)) || 0);
  doc.nextId = Math.max(Number(raw.nextId) || 1, ...used.map(n => n + 1), 1);
  doc.questions = parseQuestions(raw.questions, doc);
  // Данные «Разбора» из версий 2 и 3 больше не нужны, но из файла не пропадают.
  if (raw.analysis) doc.analysis = raw.analysis;
  return doc;
}

// Файл с одним деревом остаётся прежним. У файла с несколькими нет общего списка блоков:
// версии до 4.1 считают его нечитаемым и не перезаписывают, поэтому второе дерево не пропадёт.
function parseFile(text) {
  const raw = text.trim() ? JSON.parse(text) : null;
  if (!raw || !Array.isArray(raw.boards)) return [{ name: '', doc: parseDoc(text) }];
  if (!raw.boards.length) throw new Error('not a tree');
  const boards = [];
  raw.boards.forEach((b, i) => {
    const doc = readDoc(b && { ...b, questions: raw.questions });
    if (i) doc.questions = boards[0].doc.questions;
    const name = typeof b.name === 'string' ? b.name : '';
    boards.push({ name: boardName(boards, name) || boardName(boards, tr('Дерево {n}', { n: i + 1 })), doc });
  });
  if (boards.length === 1) boards[0].name = '';
  return boards;
}

function fileText(boards) {
  if (boards.length === 1) return JSON.stringify(boards[0].doc, null, 1);
  return JSON.stringify({
    version: 3,
    questions: boards[0].doc.questions,
    boards: boards.map(({ name, doc }) => ({ name, nextId: doc.nextId, nodes: doc.nodes, edges: doc.edges, ...(doc.analysis ? { analysis: doc.analysis } : {}) })),
  }, null, 1);
}

// Раскладка: слои сверху вниз, длинные стрелки идут через невидимые узлы,
// линии только под прямым углом, сходящиеся ветки делят одну общую шину.
function layout(nodes, edges, heights, widths = {}) {
  if (!nodes.length) return { pos: {}, paths: [], arrows: [], labels: [], bare: [], width: 0, height: 0 };

  const parents = new Map(nodes.map(n => [n.id, []]));
  const children = new Map(nodes.map(n => [n.id, []]));
  edges.forEach(([a, b]) => { children.get(a).push(b); parents.get(b).push(a); });

  const rank = new Map(nodes.map(n => [n.id, 0]));
  const waiting = new Map(nodes.map(n => [n.id, parents.get(n.id).length]));
  const queue = nodes.filter(n => !waiting.get(n.id)).map(n => n.id);
  for (let i = 0; i < queue.length; i++) {
    for (const c of children.get(queue[i])) {
      rank.set(c, Math.max(rank.get(c), rank.get(queue[i]) + 1));
      waiting.set(c, waiting.get(c) - 1);
      if (!waiting.get(c)) queue.push(c);
    }
  }

  const V = new Map();
  nodes.forEach(n => V.set(n.id, {
    id: n.id, node: n, rank: rank.get(n.id), w: widths[n.id] || NODE_W, h: heights[n.id] || 40, dummy: false, up: [], down: [], x: 0, edges: new Map(),
  }));
  const link = (a, b, edge) => {
    a.down.push(b);
    b.up.push(a);
    a.edges.set(b, edge);
  };
  edges.forEach(([from, to], i) => {
    const edge = { from, to };
    let prev = V.get(from);
    const end = V.get(to);
    for (let r = prev.rank + 1; r < end.rank; r++) {
      const d = { id: `d${i}_${r}`, rank: r, w: DUMMY_W, h: 0, dummy: true, up: [], down: [], x: 0, edges: new Map() };
      V.set(d.id, d);
      link(prev, d, edge);
      prev = d;
    }
    link(prev, end, edge);
  });

  const depth = Math.max(...[...V.values()].map(v => v.rank)) + 1;
  let layers = Array.from({ length: depth }, () => []);
  const seen = new Set();
  const visit = v => {
    if (seen.has(v)) return;
    seen.add(v);
    layers[v.rank].push(v);
    v.down.forEach(visit);
  };
  nodes.forEach(n => { if (!parents.get(n.id).length) visit(V.get(n.id)); });

  const crossings = ls => {
    let total = 0;
    for (let r = 0; r < ls.length - 1; r++) {
      const pos = new Map(ls[r + 1].map((v, i) => [v, i]));
      const segs = [];
      ls[r].forEach((v, i) => v.down.forEach(d => segs.push([i, pos.get(d)])));
      for (let a = 0; a < segs.length; a++) {
        for (let b = a + 1; b < segs.length; b++) {
          if ((segs[a][0] - segs[b][0]) * (segs[a][1] - segs[b][1]) < 0) total++;
        }
      }
    }
    return total;
  };
  let best = layers.map(l => l.slice());
  let bestCount = crossings(layers);
  for (let it = 0; it < 8 && bestCount; it++) {
    const down = it % 2 === 0;
    for (let i = 0; i < depth; i++) {
      const r = down ? i : depth - 1 - i;
      const other = layers[down ? r - 1 : r + 1];
      if (!other) continue;
      const pos = new Map(other.map((v, j) => [v, j]));
      const score = new Map(layers[r].map((v, j) => {
        const near = down ? v.up : v.down;
        return [v, near.length ? near.reduce((s, n) => s + pos.get(n), 0) / near.length : j];
      }));
      layers[r] = layers[r].slice().sort((a, b) => score.get(a) - score.get(b));
    }
    const count = crossings(layers);
    if (count < bestCount) { best = layers.map(l => l.slice()); bestCount = count; }
  }
  layers = best;

  const sep = (a, b) => (a.w + b.w) / 2 + GAP_X + (a.up.some(p => b.up.includes(p)) ? 0 : 12);
  layers.forEach(l => {
    let x = 0;
    l.forEach((v, i) => { if (i) x += sep(l[i - 1], v); v.x = x; });
  });
  const settle = (layer, want) => {
    const left = want.slice();
    const right = want.slice();
    for (let i = 1; i < layer.length; i++) left[i] = Math.max(left[i], left[i - 1] + sep(layer[i - 1], layer[i]));
    for (let i = layer.length - 2; i >= 0; i--) right[i] = Math.min(right[i], right[i + 1] - sep(layer[i], layer[i + 1]));
    layer.forEach((v, i) => { v.x = (left[i] + right[i]) / 2; });
  };
  const mean = list => list.reduce((s, v) => s + v.x, 0) / list.length;
  const sweepUp = () => {
    for (let r = depth - 2; r >= 0; r--) settle(layers[r], layers[r].map(v => (v.down.length ? mean(v.down) : v.x)));
  };
  const sweepDown = () => {
    for (let r = 1; r < depth; r++) settle(layers[r], layers[r].map(v => (v.up.length ? mean(v.up) : v.x)));
  };
  for (let it = 0; it < 12; it++) { sweepUp(); sweepDown(); }
  sweepUp();

  const all = [...V.values()];
  const minX = Math.min(...all.map(v => v.x - v.w / 2));
  all.forEach(v => { v.x = Math.round(v.x - minX + MARGIN); });

  const layerH = layers.map(l => Math.max(0, ...l.map(v => v.h)));
  const y = [MARGIN];
  const paths = [];
  const arrows = [];
  const labels = [];
  const bare = [];

  for (let r = 0; r < depth - 1; r++) {
    // Связные группы стрелок в промежутке: у каждой своя шина.
    const groups = [];
    const used = new Set();
    for (const start of layers[r]) {
      if (used.has(start) || !start.down.length) continue;
      const g = { tops: [], bottoms: [] };
      const stack = [start];
      used.add(start);
      while (stack.length) {
        const v = stack.pop();
        const top = v.rank === r;
        (top ? g.tops : g.bottoms).push(v);
        for (const n of top ? v.down : v.up) if (!used.has(n)) { used.add(n); stack.push(n); }
      }
      const xs = [...g.tops, ...g.bottoms].map(v => v.x);
      g.min = Math.min(...xs);
      g.max = Math.max(...xs);
      g.straight = g.max - g.min < 1.5;
      g.real = g.bottoms.filter(v => !v.dummy);
      const qs = [...new Set(g.real.map(v => v.node.q))];
      if (qs.length === 1 && qs[0]) {
        g.text = qs[0];
        g.place = g.straight ? 'mid' : g.tops.length === 1 ? 'top' : g.bottoms.length === 1 ? 'bottom' : 'bus';
      } else if (qs.some(Boolean)) {
        g.place = 'child';
      }
      groups.push(g);
    }

    const ends = [];
    groups.slice().sort((a, b) => a.min - b.min).forEach(g => {
      if (g.straight) { g.channel = 0; return; }
      let c = ends.findIndex(e => e + 10 < g.min);
      if (c < 0) { c = ends.length; ends.push(0); }
      ends[c] = g.max;
      g.channel = c;
    });
    const topH = groups.some(g => g.place === 'top' || g.place === 'mid') ? STUB_TOP_LABEL : STUB_TOP;
    const botH = groups.some(g => g.place === 'bottom' || g.place === 'child') ? STUB_BOTTOM_LABEL
      : groups.some(g => g.real.some(v => !v.node.q)) ? STUB_BOTTOM_BARE : STUB_BOTTOM;
    const gapH = topH + Math.max(ends.length - 1, 0) * CHANNEL + botH;
    const layerBottom = y[r] + layerH[r];
    y[r + 1] = layerBottom + gapH;

    for (const g of groups) {
      const bus = layerBottom + topH + g.channel * CHANNEL;
      for (const t of g.tops) {
        for (const b of t.down) {
          const startY = t.dummy ? y[r] : y[r] + t.h;
          const endY = y[r + 1] - (b.dummy ? 0 : 8);
          const pts = g.straight
            ? [[g.tops[0].x, startY], [g.tops[0].x, endY]]
            : [[t.x, startY], [t.x, bus], [b.x, bus], [b.x, endY]];
          paths.push({ pts, from: t.edges.get(b).from, to: t.edges.get(b).to });
        }
      }
      g.real.forEach(b => {
        const x = g.straight ? g.tops[0].x : b.x;
        arrows.push({ x, y: y[r + 1], to: b.id });
        if (!b.node.q) bare.push({ x, y: layerBottom, h: gapH, id: b.id });
      });
      const ids = g.real.map(v => v.id);
      const { place } = g;
      if (place === 'mid') labels.push({ x: g.tops[0].x, y: layerBottom + gapH / 2 - 4, text: g.text, ids, place });
      if (place === 'top') labels.push({ x: g.tops[0].x, y: layerBottom + topH / 2, text: g.text, ids, place });
      if (place === 'bottom') labels.push({ x: g.bottoms[0].x, y: y[r + 1] - botH / 2 - 3, text: g.text, ids, place });
      if (place === 'bus') labels.push({ x: (g.min + g.max) / 2, y: bus, text: g.text, ids, place });
      if (place === 'child') {
        g.real.filter(v => v.node.q).forEach(v => labels.push({ x: v.x, y: y[r + 1] - botH / 2 - 3, text: v.node.q, ids: [v.id], place }));
      }
    }
  }

  const pos = {};
  nodes.forEach(n => {
    const v = V.get(n.id);
    pos[n.id] = { x: v.x - v.w / 2, y: y[v.rank], h: v.h, w: v.w };
  });
  return {
    pos,
    paths,
    arrows,
    labels,
    bare,
    width: Math.max(...all.map(v => v.x + v.w / 2)) + MARGIN,
    height: y[depth - 1] + layerH[depth - 1] + MARGIN,
  };
}

// ---------- Текст в блоке ----------

// Длинная резолюция в обычном блоке превращается в высокий столб, поэтому верхний блок с длинным текстом шире.
const blockWidth = (text, isRoot) => (isRoot && text.length > WIDE_TEXT ? NODE_W * 2 : NODE_W);

// Самый крупный шрифт, при котором ни одно слово не рвётся посреди. Крупный только у коротких текстов.
function pickSize(text, width, measure) {
  const words = text.split(/\s+/).filter(Boolean);
  const sizes = text.length <= SHORT_TEXT ? FONT_SIZES : FONT_SIZES.slice(1);
  return sizes.find(size => words.every(w => measure(w, size) <= width)) || FONT_SIZES[FONT_SIZES.length - 1];
}

// ---------- Экспорт в PDF ----------

// Перенос строк для рисования на холсте: по словам, а слишком длинное слово по буквам.
function wrapText(text, maxWidth, measure) {
  const lines = [];
  let line = '';
  text.split(/\s+/).filter(Boolean).forEach(word => {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined) <= maxWidth) {
      line = joined;
      return;
    }
    if (line) lines.push(line);
    let rest = word;
    while (rest.length > 1 && measure(rest) > maxWidth) {
      let n = rest.length - 1;
      while (n > 1 && measure(rest.slice(0, n)) > maxWidth) n--;
      lines.push(rest.slice(0, n));
      rest = rest.slice(n);
    }
    line = rest;
  });
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

// Чёткость до трёх точек на пиксель, но картинка должна уместиться в память телефона.
const exportScale = (w, h, maxPixels) => Math.min(3, Math.sqrt(maxPixels / (w * h)), 8000 / Math.max(w, h));

const pdfPathFor = (path, board) => `${boardPath(path, board)}.pdf`;

// Одна страница по размеру схемы, на ней одна картинка JPEG.
function buildPdf({ jpeg, imgW, imgH, pageW, pageH, title }) {
  const num = n => String(Math.round(n * 100) / 100);
  const bytes = s => Uint8Array.from(s, c => c.charCodeAt(0));
  const utf16 = s => `FEFF${Array.from(s, c => c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('')}`;
  const content = `q ${num(pageW)} 0 0 ${num(pageH)} 0 0 cm /Im0 Do Q`;
  const objects = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(pageW)} ${num(pageH)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`],
    [`<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream'],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
    [`<< /Title <${utf16(title)}> /Producer (Logic Tree) >>`],
  ];
  const parts = [bytes('%PDF-1.4\n%\xff\xff\xff\xff\n')];
  const offsets = [];
  let size = parts[0].length;
  const push = chunk => {
    const data = typeof chunk === 'string' ? bytes(chunk) : chunk;
    parts.push(data);
    size += data.length;
  };
  objects.forEach((chunks, i) => {
    offsets.push(size);
    push(`${i + 1} 0 obj\n`);
    chunks.forEach(push);
    push('\nendobj\n');
  });
  const xref = size;
  push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach(o => push(`${String(o).padStart(10, '0')} 00000 n \n`));
  push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let at = 0;
  parts.forEach(p => {
    out.set(p, at);
    at += p.length;
  });
  return out;
}

// В PDF схема всегда светлая, как на бумаге, какой бы ни была тема Obsidian.
const PAPER = {
  bg: '#ffffff',
  ink: '#1d1a0f',
  text: '#222222',
  yellow: '#ffdf4f',
  yellowLine: '#d9ac00',
  blue: '#a9d3ff',
  blueLine: '#2f78c4',
  blueEdge: '#1f5f9f',
};
const EXPORT_TOP = 46;
const BLOCK_PAD_X = 10.5;
const BLOCK_PAD_Y = 19;

// ---------- Экран ----------

const DRAFT = '__draft__';
const LONG_PRESS_MS = 420;
const TAP_SLOP = 8;
const MIN_BLOCK_H = 44;
const HANDLE_GAP = 24;
const HANDLE_SIDE_GAP = 8;
const HANDLE_LEFT_GAP = 14;
const HANDLE_TOP_GAP = 4;
const FOLD_SHIFT = 48;
const READABLE_ZOOM = 0.9;
const MIN_FIT_ZOOM = 0.3;
const SAVE_DELAY_MS = 250;

const TIP_START_RU = 'Напиши мысль и нажми кнопку справа внизу на клавиатуре: следующий блок начнётся сам. Между ними будет простая стрелка, вопрос на неё выбирается кнопкой под полем.';
const TIP_SELECT_RU = 'Плюс снизу начинает следующий блок, плюсы по бокам ставят блок слева или справа, плюс сверху вставляет блок между этим и верхним. Удержи блок, чтобы перенести его.';
const HELP_LINES_RU = [
  'Нажми на блок: плюсы появятся с четырёх сторон. Нижний начинает следующий блок, боковые ставят блок слева или справа. Верхний вставляет блок между этим и верхним, чтобы подробнее объяснить мысль: ветка ниже остаётся на месте. Значок возле нижнего плюса сворачивает ветку.',
  'Кнопка справа внизу на клавиатуре сохраняет блок и сразу начинает следующий. «Рядом» начинает соседний блок.',
  'Новая стрелка появляется без вопроса. Быстрых вопросов семь: выбери кнопку под полем или нажми на саму стрелку позже, и откроются все сразу. На кнопках стоят номер и короткое слово, полный вопрос виден на стрелке. Повторное нажатие на выбранный вопрос убирает его. На ПК выбери блок и нажми цифру от 1 до 7: под ним начнётся блок с этим вопросом. Во время ввода вопрос меняется клавишей Alt с цифрой.',
  'Свои вопросы добавляются кнопкой со списком и плюсом внизу. Они видны только в этом дереве, в новом дереве список чистый.',
  'Новое дерево добавляет кнопка с плюсом слева вверху: ещё одно в этот же файл, например «За» и «Против», или отдельным файлом. Деревья одного файла переключаются вкладками сверху. Нажми на открытую вкладку, чтобы переименовать или удалить её.',
  'План речи в меню с тремя точками собирает дерево в заметку в порядке речи: тезис, аргументы, сравнение и отбивка. Вверху видно, уложится ли она в 7 минут. Если вкладок несколько, там же есть план всех вкладок в одной заметке.',
  'Тренировка речи открывается из меню с тремя точками. Там случайная резолюция, 15 минут подготовки по шагам и 7 минут речи. Каждая тренировка сохраняется заметкой в папке «Тренировки».',
  'Таймер справа вверху: нажми на время, чтобы запустить или остановить его. Стрелка рядом выбирает минуты, у остановленного таймера на её месте кнопка «сначала». После нуля он показывает, на сколько ты говоришь дольше.',
  'Повторное нажатие на выбранный блок открывает правку текста.',
  'Удержи блок и перетащи: на середину другого блока, чтобы поставить под него, на его край, чтобы поставить рядом.',
  'Кнопка «Оппонент» перекрашивает блок вместе с веткой. «Ответить» у блока соперника начинает твой ответ на него. «Свести» соединяет несколько веток в один блок.',
  'Экспорт в PDF находится в меню с тремя точками в правом верхнем углу. Файл появится рядом со схемой, в нём всё дерево целиком на белом фоне.',
];


// Поля и рамка блока по горизонтали: столько ширины не достаётся тексту.
const TEXT_INSET = 22;

function el(parent, tag, cls, text) {
  const e = activeDocument.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

// Android подтягивает палец к ближайшему элементу, который слушает нажатия. Сами нажатия разбирает onTap,
// а без этой пометки касание по середине выбранного блока доставалось бы плюсу над ним.
function tappable(e) {
  e.addEventListener('click', () => {});
  return e;
}

function button(parent, cls, label, onClick, icon) {
  const b = el(parent, 'button', cls, icon ? undefined : label);
  if (icon) {
    setIcon(b, icon);
    b.classList.add('lt-icon');
    b.setAttribute('aria-label', label);
  }
  b.addEventListener('click', onClick);
  return b;
}

class LogicTreeView extends TextFileView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.boards = [{ name: '', doc: emptyDoc() }];
    this.board = 0;
    this.renaming = null;
    this.broken = null;
    this.sel = null;
    this.edit = null;
    this.editorH = MIN_BLOCK_H;
    this.editorW = NODE_W;
    this.sizes = new Map();
    this.fontFamily = '';
    this.mode = null;
    this.marked = new Set();
    this.questionIds = [];
    this.customOpen = false;
    this.panelOpen = false;
    this.panelList = [];
    this.stripList = [];
    this.drag = null;
    this.history = [];
    this.anchor = null;
    this.geom = null;
    this.boxes = new Map();
    this.view = { x: 0, y: 0, k: 1 };
    this.pendingRender = true;
    this.pendingFit = true;
    this.buildUi();
    this.bindKeys();
    // Слова измерены шрифтом, который мог ещё не загрузиться: после загрузки размеры считаются заново.
    if (activeDocument.fonts && activeDocument.fonts.ready) {
      activeDocument.fonts.ready.then(() => {
        this.sizes.clear();
        if (this.viewport.clientWidth) this.render();
      });
    }
  }

  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return this.file ? this.file.basename : 'Logic Tree'; }
  getIcon() { return 'network'; }

  // Имя для заметки и PDF: у файла с несколькими деревьями к нему добавлено имя вкладки.
  treeTitle() {
    const { name } = this.boards[this.board];
    return name ? `${this.file.basename} — ${name}` : this.file.basename;
  }

  getViewData() { return this.broken !== null ? this.broken : fileText(this.boards); }

  // Дерево, которое сейчас на экране.
  get doc() { return this.boards[this.board].doc; }

  clear() {
    this.boards = [{ name: '', doc: emptyDoc() }];
    this.board = 0;
    this.broken = null;
    this.sel = null;
    this.history = [];
  }

  // Номера блоков у разных деревьев совпадают, поэтому со сменой дерева экран собирается заново.
  resetCanvas() {
    this.sel = null;
    this.mode = null;
    this.panelOpen = false;
    this.marked.clear();
    this.closeEditor();
    this.geom = null;
    this.boxes.forEach(b => b.remove());
    this.boxes.clear();
  }

  setViewData(data, clear) {
    this.broken = null;
    try {
      this.boards = parseFile(data);
    } catch {
      this.broken = data;
      this.boards = [{ name: '', doc: emptyDoc() }];
    }
    const wanted = clear ? this.plugin.lastBoard.get(this.file && this.file.path) || 0 : this.board;
    const board = Math.min(wanted, this.boards.length - 1);
    if (clear || board !== this.board) {
      this.resetCanvas();
      this.board = board;
      this.renaming = null;
      this.pendingFit = true;
    }
    if (clear) this.history = [];
    if (this.sel && !this.node(this.sel)) this.sel = null;
    if (this.edit && this.edit.kind === 'node' && !this.node(this.edit.id)) this.closeEditor();
    this.render();
    if (this.pendingFit && this.viewport.clientWidth) {
      this.pendingFit = false;
      this.fit(false);
    }
    if (clear && !this.doc.nodes.length && this.broken === null) {
      this.beginDraft({ parents: [], q: '', side: '' });
      // Сразу после открытия файла Obsidian сам переводит фокус на вкладку.
      window.setTimeout(() => {
        if (this.edit) this.editor.focus({ preventScroll: true });
      }, 150);
    }
  }

  async onUnloadFile(file) {
    this.endRename(true);
    if (this.edit) this.finishEdit();
    window.clearTimeout(this.saveTimer);
    return super.onUnloadFile(file);
  }

  node(id) { return blockOf(this.doc, id); }

  buildUi() {
    const root = this.contentEl;
    root.classList.add('lt-root');

    // Клавиатура не должна закрываться от нажатий по кнопкам и блокам.
    const keepFocus = e => {
      if (!e.target.matches || !e.target.matches('input, textarea')) e.preventDefault();
    };

    this.viewport = el(root, 'div', 'lt-viewport');
    // Обе метки проверяет распознаватель свайпов Obsidian: боковые панели не откроются при перетаскивании.
    this.viewport.dataset.ignoreSwipe = 'true';
    this.viewport.addEventListener('mousedown', keepFocus);
    this.viewport.addEventListener('scroll', () => {
      this.viewport.scrollTop = 0;
      this.viewport.scrollLeft = 0;
    });

    this.stage = el(this.viewport, 'div', 'lt-stage');
    const NS = 'http://www.w3.org/2000/svg';
    this.svg = activeDocument.createElementNS(NS, 'svg');
    this.svg.setAttribute('class', 'lt-svg');
    this.paths = new Map();
    for (const dim of [true, false]) {
      for (const kind of ['line', 'head']) {
        for (const side of ['own', 'opp']) {
          const p = activeDocument.createElementNS(NS, 'path');
          p.setAttribute('class', `lt-${kind} lt-${side}${dim ? ' is-dim' : ''}`);
          this.svg.appendChild(p);
          this.paths.set(`${kind}-${side}-${dim}`, p);
        }
      }
    }
    this.stage.appendChild(this.svg);
    this.layer = el(this.stage, 'div', 'lt-layer');
    this.labels = el(this.layer, 'div', 'lt-labels');
    this.buildEditor();

    this.overlay = el(this.viewport, 'div', 'lt-overlay');
    this.handles = {
      below: this.buildHandle('below', tr('Добавить блок ниже'), 'plus', () => this.onHandleBelow()),
      above: this.buildHandle('above', tr('Вставить блок сверху'), 'plus', () => this.onHandleAbove()),
      before: this.buildHandle('before', tr('Добавить блок слева'), 'plus', () => this.onHandleBeside('before')),
      beside: this.buildHandle('beside', tr('Добавить блок справа'), 'plus', () => this.onHandleBeside('after')),
      fold: this.buildHandle('fold', tr('Свернуть или развернуть ветку'), 'chevron-up', () => this.toggleFold(this.sel)),
    };
    this.ghost = el(this.viewport, 'div', 'lt-ghost');
    // Верхний ряд: слева деревья файла, справа таймер.
    this.top = el(this.viewport, 'div', 'lt-top');
    this.tabs = el(this.top, 'div', 'lt-tabs');
    this.buildTimer();
    [this.tabs, this.timer].forEach(x => x.addEventListener('pointerdown', e => e.stopPropagation()));
    // Нажатие по схеме не забирает фокус у полей, поэтому имя дерева сохраняется здесь.
    this.viewport.addEventListener('pointerdown', () => this.endRename(true));
    this.hint = el(this.viewport, 'div', 'lt-hint');
    this.emptyEl = el(this.viewport, 'div', 'lt-empty', tr('Здесь пока пусто. Нажми «Тезис», чтобы начать схему.'));
    this.brokenEl = el(this.viewport, 'div', 'lt-empty lt-broken-note', tr('Этот файл не читается как дерево, поэтому плагин его не меняет. Открой его в другом приложении или верни прошлую версию через «Восстановление файлов» в настройках Obsidian.'));
    this.tip = el(this.viewport, 'div', 'lt-tip');
    this.tipText = el(this.tip, 'div', 'lt-tip-text');
    this.tipClose = button(this.tip, 'lt-tip-close', tr('Закрыть подсказку'), () => this.dismissTip(), 'x');
    this.tip.addEventListener('pointerdown', e => e.stopPropagation());
    this.buildHelp();
    this.bindGestures();

    this.pill = el(root, 'div', 'lt-pill');
    this.pill.addEventListener('mousedown', keepFocus);
    this.dock = el(root, 'div', 'lt-dock');
    this.dock.addEventListener('mousedown', keepFocus);
    this.strip = el(root, 'div', 'lt-strip');
    this.strip.addEventListener('mousedown', keepFocus);
    this.stripSide = el(this.strip, 'button', 'lt-strip-side');
    this.stripSide.addEventListener('click', () => this.toggleDraftSide());
    this.stripAll = button(this.strip, 'lt-btn lt-strip-all', tr('Все вопросы'), () => this.openPanel(), 'layout-grid');
    this.chips = el(this.strip, 'div', 'lt-strip-chips');
    this.custom = el(this.strip, 'input', 'lt-custom');
    this.custom.type = 'text';
    this.custom.placeholder = tr('Свой вопрос');
    this.custom.setAttribute('enterkeyhint', 'done');
    this.custom.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        this.applyCustom();
      }
    });
    this.custom.addEventListener('change', () => this.applyCustom());
    this.stripBeside = button(this.strip, 'lt-btn lt-strip-beside', tr('Рядом'), () => this.onBeside());
    this.buildPanel(root, keepFocus);

    const observer = new ResizeObserver(() => {
      if (!this.viewport.clientWidth) return;
      if (this.pendingRender) this.render();
      if (this.pendingFit) {
        this.pendingFit = false;
        this.fit(false);
      }
      if (this.edit) this.reveal(this.editTarget());
      else if (this.mode === 'question') this.reveal(this.sel);
      else this.placeHandles();
    });
    observer.observe(this.viewport);
    this.register(() => observer.disconnect());

    this.registerDomEvent(window, 'keyboardWillHide', () => {
      if (this.edit && !this.editor.value.trim()) {
        this.finishEdit();
        this.editor.blur();
      }
    });
    this.registerDomEvent(activeDocument, 'visibilitychange', () => {
      if (activeDocument.visibilityState !== 'hidden') return;
      this.endRename(true);
      if (this.edit && this.editor.value.trim()) this.finishEdit();
      this.flushSave();
    });
  }

  buildEditor() {
    const ed = el(this.layer, 'textarea', 'lt-editor');
    this.editor = ed;
    ed.rows = 1;
    ed.setAttribute('autocapitalize', 'sentences');
    ed.hide();
    ed.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.altKey && /^Digit[1-9]$/.test(e.code)) {
        e.preventDefault();
        const q = this.stripList[Number(e.code.slice(5)) - 1];
        if (q && this.editHasParents()) this.setQuestion(q);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        this.onEnter();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        this.onBeside();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.cancelEdit();
      }
    });
    ed.addEventListener('beforeinput', e => {
      if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') {
        e.preventDefault();
        this.onEnter();
      }
    });
    // Запасной путь: некоторые клавиатуры Android присылают перевод строки только как текст.
    ed.addEventListener('input', e => {
      if (ed.value.includes('\n')) {
        // Перевод строки из вставленного текста не считается нажатием Enter.
        const typedEnter = e.inputType !== 'insertFromPaste' && /\n\s*$/.test(ed.value);
        ed.value = ed.value.replace(/\s*\n\s*/g, ' ').trim();
        if (typedEnter) {
          this.onEnter();
          return;
        }
      }
      this.editorChanged();
    });
  }

  // Маленький таймер выступления. Время общее для всех деревьев, поэтому переход между ними его не сбивает.
  buildTimer() {
    this.timer = el(this.top, 'div', 'lt-timer');
    this.timerGo = el(this.timer, 'button', 'lt-timer-go');
    this.timerIcon = el(this.timerGo, 'span', 'lt-timer-icon');
    this.timerTime = el(this.timerGo, 'span', 'lt-timer-time');
    this.timerGo.addEventListener('click', () => this.plugin.toggleTimer());
    this.timerMore = el(this.timer, 'button', 'lt-timer-more');
    this.timerMore.addEventListener('click', e => {
      if (this.plugin.countdown.fresh) this.showTimerMenu(e);
      else this.plugin.resetTimer();
    });
    this.paintTimer();
  }

  paintTimer() {
    const { countdown } = this.plugin;
    const { running, fresh } = countdown;
    const ms = countdown.leftMs();
    const text = timerText(ms);
    if (this.timerTime.textContent !== text) this.timerTime.textContent = text;
    this.timer.classList.toggle('is-late', ms <= 0);
    const look = running ? 'run' : fresh ? 'fresh' : 'pause';
    if (this.timer.dataset.look === look) return;
    this.timer.dataset.look = look;
    setIcon(this.timerIcon, running ? 'pause' : 'play');
    this.timerGo.setAttribute('aria-label', running ? tr('Остановить таймер') : tr('Запустить таймер'));
    // Пока таймер идёт, второй кнопки нет: случайное нажатие сбросило бы время посреди речи.
    this.timerMore.setCssProps({ 'display': running ? 'none' : '' });
    setIcon(this.timerMore, fresh ? 'chevron-down' : 'rotate-ccw');
    this.timerMore.setAttribute('aria-label', fresh ? tr('Сколько минут') : tr('Таймер сначала'));
  }

  showTimerMenu(e) {
    const menu = new Menu();
    const { total } = this.plugin.countdown;
    const list = TIMER_PRESETS.includes(total) ? TIMER_PRESETS : [total, ...TIMER_PRESETS];
    list.forEach(sec => menu.addItem(item => item.setTitle(clock(sec)).setIcon('timer').setChecked(sec === total).onClick(() => this.plugin.setTimer(sec))));
    menu.addItem(item => item.setTitle(tr('Своё время…')).setIcon('pencil').onClick(() => new TimerModal(this.app, sec => this.plugin.setTimer(sec)).open()));
    menu.showAtMouseEvent(e);
  }

  buildHandle(action, label, icon, onClick) {
    const b = button(this.overlay, 'lt-handle', label, onClick, icon);
    b.dataset.action = action;
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('mousedown', e => e.preventDefault());
    return b;
  }

  buildHelp() {
    this.help = el(this.viewport, 'div', 'lt-help');
    this.help.hide();
    this.help.addEventListener('pointerdown', e => e.stopPropagation());
    // Закрытие наверху: список длинный, и кнопка внизу уходила за край экрана.
    const head = el(this.help, 'div', 'lt-help-head');
    el(head, 'div', 'lt-help-title', tr('Как пользоваться'));
    button(head, 'lt-btn lt-help-close', tr('Закрыть справку'), () => { this.help.hide(); }, 'x');
    const list = el(this.help, 'ul', 'lt-help-list');
    HELP_LINES.forEach(line => el(list, 'li', '', line));
  }

  // Панель со всеми вопросами сразу: без прокрутки, на ПК с выбором цифрой.
  buildPanel(root, keepFocus) {
    this.qpanel = el(root, 'div', 'lt-qpanel');
    this.qpanel.hide();
    this.qpanel.addEventListener('mousedown', keepFocus);
    const head = el(this.qpanel, 'div', 'lt-qhead');
    this.qtitle = el(head, 'div', 'lt-qtitle');
    button(head, 'lt-btn lt-qclose', tr('Закрыть'), () => this.closePanel(), 'x');
    this.qgrid = el(this.qpanel, 'div', 'lt-qgrid');
    const form = el(this.qpanel, 'form', 'lt-qfoot');
    this.qcustom = el(form, 'input', 'lt-qcustom');
    this.qcustom.type = 'text';
    this.qcustom.placeholder = tr('Свой вопрос для этого дерева');
    this.qcustom.setAttribute('enterkeyhint', 'done');
    this.qcustom.setAttribute('autocapitalize', 'sentences');
    this.qcustom.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      this.closePanel();
    });
    const add = button(form, 'lt-btn lt-qadd', tr('Добавить вопрос'), () => {}, 'plus');
    add.type = 'submit';
    this.qnone = button(form, 'lt-btn lt-qnone', tr('Без вопроса'), () => this.pickQuestion(''));
    this.qnone.type = 'button';
    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = this.qcustom.value.trim();
      if (!text) return;
      const q = this.ownQuestion(text);
      if (!this.listingQuestions()) {
        this.pickQuestion(q);
        return;
      }
      this.qcustom.value = '';
      this.paint();
      // Новый вопрос встаёт в конец списка, который может не помещаться целиком.
      this.qgrid.scrollTop = this.qgrid.scrollHeight;
      this.qcustom.focus({ preventScroll: true });
    });
  }

  bindKeys() {
    const typing = () => {
      const a = activeDocument.activeElement;
      return Boolean(a && a.matches && a.matches('input, textarea'));
    };
    this.scope = new Scope(this.app.scope);
    this.scope.register(['Mod'], 'z', () => {
      if (typing()) return true;
      this.undo();
      return false;
    });
    this.scope.register([], 'Delete', () => {
      if (typing() || this.mode || !this.sel) return true;
      this.removeSelected();
      return false;
    });
    this.scope.register([], 'Enter', () => {
      if (typing() || this.mode || !this.sel) return true;
      this.onHandleBelow();
      return false;
    });
    this.scope.register([], 'Escape', () => {
      if (typing() || !this.mode) return true;
      if (this.mode === 'question' || this.mode === 'questions') this.closePanel();
      else this.setMode(null);
      return false;
    });
    for (let n = 1; n <= 9; n++) {
      this.scope.register([], String(n), () => {
        if (typing() || this.edit) return true;
        // Выбран блок: цифра сразу начинает под ним ответ на быстрый вопрос с этим номером.
        if (!this.mode && this.sel && QUESTIONS[n - 1]) {
          this.onHandleBelow(QUESTIONS[n - 1]);
          return false;
        }
        if (this.mode !== 'question') return true;
        const q = this.panelList[n - 1];
        if (q !== undefined) this.pickQuestion(q);
        return false;
      });
    }
  }

  bindGestures() {
    const vp = this.viewport;
    const points = new Map();
    let moved = 0;
    let downTarget = null;
    let tapped = false;
    let pressTimer = null;
    const clearPress = () => {
      window.clearTimeout(pressTimer);
      pressTimer = null;
    };

    vp.addEventListener('pointerdown', e => {
      if (e.target === this.editor || e.button > 0) return;
      if (points.size) {
        moved = 99;
        downTarget = null;
        clearPress();
      } else {
        moved = 0;
        downTarget = e.target;
      }
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      vp.setPointerCapture(e.pointerId);
      this.stage.setCssProps({ 'transition': '' });
      const box = downTarget && downTarget.closest ? downTarget.closest('.lt-node') : null;
      if (box && !this.mode && !this.edit) {
        pressTimer = window.setTimeout(() => {
          pressTimer = null;
          const p = points.get(e.pointerId);
          if (p) this.startDrag(box.dataset.id, p.x, p.y);
        }, LONG_PRESS_MS);
      }
    });

    vp.addEventListener('pointermove', e => {
      const p = points.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (this.drag) {
        this.moveDrag(e.clientX, e.clientY);
      } else if (points.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > TAP_SLOP) {
          clearPress();
          this.view.x += dx;
          this.view.y += dy;
          this.apply();
        }
      } else if (points.size === 2) {
        const other = [...points.entries()].find(([id]) => id !== e.pointerId)[1];
        const before = Math.hypot(p.x - other.x, p.y - other.y);
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        const rect = vp.getBoundingClientRect();
        this.view.x += dx / 2;
        this.view.y += dy / 2;
        if (before > 0) this.zoomAt((e.clientX + other.x) / 2 - rect.left, (e.clientY + other.y) / 2 - rect.top, after / before);
      }
      p.x = e.clientX;
      p.y = e.clientY;
    });

    const release = e => {
      if (!points.delete(e.pointerId)) return;
      clearPress();
      if (this.drag) {
        if (!points.size) this.endDrag(e.type === 'pointerup');
        return;
      }
      if (e.type === 'pointerup' && !points.size && moved <= TAP_SLOP && downTarget) {
        this.onTap(downTarget);
        tapped = true;
      }
    };
    // Касание уже разобрано, а следом браузер шлёт ещё и click. К этому времени под пальцем может стоять
    // только что появившийся плюс или кнопка панели, и он нажался бы сам собой.
    this.contentEl.addEventListener('pointerdown', () => { tapped = false; }, true);
    this.contentEl.addEventListener('click', e => {
      if (!tapped || !e.detail) return;
      tapped = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    vp.addEventListener('pointerup', release);
    vp.addEventListener('pointercancel', release);
    vp.addEventListener('lostpointercapture', release);

    vp.addEventListener('wheel', e => {
      e.preventDefault();
      this.stage.setCssProps({ 'transition': '' });
      if (e.ctrlKey) {
        const rect = vp.getBoundingClientRect();
        this.zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-e.deltaY * 0.01));
      } else {
        this.view.x -= e.deltaX;
        this.view.y -= e.deltaY;
        this.apply();
      }
    }, { passive: false });

    // На телефоне Obsidian превращает долгое нажатие в контекстное меню: здесь оно занято переносом.
    vp.addEventListener('contextmenu', e => {
      // В поле ввода это меню «Вырезать, Копировать, Вставить»: без него на телефоне текст не скопировать.
      if (e.target.matches && e.target.matches('input, textarea')) return;
      e.preventDefault();
      if (Platform.isMobile) return;
      const box = e.target.closest ? e.target.closest('.lt-node') : null;
      if (!box || this.edit || this.mode) return;
      this.select(box.dataset.id);
      this.showMenu(e);
    });
  }

  // ---------- Камера ----------

  zoomAt(x, y, factor) {
    const k = Math.min(2.5, Math.max(0.2, this.view.k * factor));
    const ratio = k / this.view.k;
    this.view.x = x - (x - this.view.x) * ratio;
    this.view.y = y - (y - this.view.y) * ratio;
    this.view.k = k;
    this.apply();
  }

  apply(smooth) {
    this.stage.setCssProps({ 'transition': smooth ? 'transform .2s cubic-bezier(.16, 1, .3, 1)' : '' });
    this.stage.setCssProps({ 'transform': `translate(${this.view.x}px, ${this.view.y}px) scale(${this.view.k})` });
    this.overlay.classList.toggle('lt-smooth', Boolean(smooth));
    this.placeHandles();
  }

  // Сколько снизу занимают панели поверх схемы.
  bottomReserve() {
    const box = this.viewport.getBoundingClientRect();
    let top = box.bottom;
    [this.strip, this.dock, this.pill, this.qpanel, activeDocument.querySelector('.mobile-navbar')].forEach(x => {
      if (!x) return;
      const style = getComputedStyle(x);
      if (style.display === 'none' || style.opacity === '0') return;
      const r = x.getBoundingClientRect();
      if (r.height && r.top < top && r.top > box.top) top = r.top;
    });
    return box.bottom - top;
  }

  // Сколько сверху занимают подсказки поверх схемы.
  topReserve() {
    const box = this.viewport.getBoundingClientRect();
    let bottom = box.top;
    [this.top, this.tip, this.hint].forEach(x => {
      if (x.style.display === 'none') return;
      bottom = Math.max(bottom, x.getBoundingClientRect().bottom);
    });
    return bottom - box.top;
  }

  fit(smooth) {
    const g = this.geom;
    if (!g || !g.width) return;
    const vw = this.viewport.clientWidth;
    const top = this.topReserve();
    const vh = this.viewport.clientHeight - this.bottomReserve() - top;
    const k = Math.max(MIN_FIT_ZOOM, Math.min(vw / g.width, vh / g.height, 1));
    this.view.k = k;
    this.view.x = (vw - g.width * k) / 2;
    this.view.y = top + (g.height * k < vh ? (vh - g.height * k) / 2 : 0);
    this.apply(smooth);
  }

  editTarget() {
    if (!this.edit) return this.sel;
    return this.edit.kind === 'draft' ? DRAFT : this.edit.id;
  }

  // При вводе текст должен быть читаем, а блок виден над полоской.
  follow() {
    const id = this.editTarget();
    const p = id && this.geom && this.geom.pos[id];
    if (!p) return;
    if (this.edit && !this.doc.nodes.length) this.view.x = this.viewport.clientWidth / 2 - (p.x + p.w / 2) * this.view.k;
    if (this.edit) this.readable(p);
    this.reveal(id);
  }

  readable(p) {
    if (this.view.k >= READABLE_ZOOM) return;
    this.view.k = 1;
    this.view.x = this.viewport.clientWidth / 2 - (p.x + p.w / 2);
    this.view.y = (this.viewport.clientHeight - this.bottomReserve()) * 0.45 - (p.y + p.h / 2);
  }

  // Показывает блок крупно: для выбора вопроса.
  focusOn(id) {
    const p = id && this.geom && this.geom.pos[id];
    if (!p) return;
    this.readable(p);
    this.reveal(id);
  }

  reveal(id) {
    const p = id && this.geom && this.geom.pos[id];
    if (!p) return;
    const { k } = this.view;
    const vw = this.viewport.clientWidth;
    const vh = this.viewport.clientHeight - this.bottomReserve();
    const w = p.w * k;
    const h = p.h * k;
    const left = p.x * k + this.view.x;
    const top = p.y * k + this.view.y;
    const side = Math.max(0, Math.min(36, (vw - w) / 2));
    // Над выбранным блоком нужно место для верхнего плюса.
    const topLimit = this.edit ? Math.max(28, this.topReserve() + 12) : Math.max(48, this.topReserve() + 32);
    const bottomLimit = vh - (this.edit ? 24 : 64);
    let dx = 0;
    let dy = 0;
    if (left < side) dx = side - left;
    else if (left + w > vw - side) dx = vw - side - (left + w);
    if (top < topLimit) dy = topLimit - top;
    else if (top + h > bottomLimit) dy = Math.max(bottomLimit - (top + h), topLimit - top);
    this.view.x += dx;
    this.view.y += dy;
    this.apply(true);
  }

  placeHandles() {
    const p = this.sel && this.geom && this.geom.pos[this.sel];
    const show = Boolean(p) && !this.edit && !this.mode && !this.drag;
    this.overlay.classList.toggle('is-hidden', !show);
    if (!show) return;
    const { k, x, y } = this.view;
    const left = p.x * k + x;
    const top = p.y * k + y;
    const w = p.w * k;
    const h = p.h * k;
    const put = (b, px, py) => {
      b.setCssProps({ 'left': `${px}px` });
      b.setCssProps({ 'top': `${py}px` });
    };
    // На крупном масштабе значки не закрывают соседа, на мелком не закрывают сам блок.
    const large = k >= READABLE_ZOOM * 0.8;
    const side = large ? HANDLE_SIDE_GAP : HANDLE_GAP;
    const node = this.node(this.sel);
    // У свёрнутого блока под нижним краем висит счётчик: плюс не должен его перекрывать.
    const under = top + h + HANDLE_GAP + (node && node.collapsed ? 12 : 0);
    put(this.handles.below, left + w / 2, under);
    put(this.handles.fold, left + w / 2 - FOLD_SHIFT, under);
    put(this.handles.beside, left + w + side, top + h / 2);
    // Текст прижат к левому краю, поэтому левый плюс стоит чуть дальше от блока.
    put(this.handles.before, left - (large ? HANDLE_LEFT_GAP : HANDLE_GAP), top + h / 2);
    // Верхний плюс меньше и сидит на краю блока: подпись стрелки над ним должна оставаться нажимаемой.
    put(this.handles.above, left + w / 2, top - (large ? HANDLE_TOP_GAP : HANDLE_GAP));
    const hasKids = childrenOf(this.doc, this.sel).length > 0;
    this.handles.fold.setCssProps({ 'display': hasKids ? '' : 'none' });
    setIcon(this.handles.fold, node && node.collapsed ? 'chevron-down' : 'chevron-up');
  }

  // ---------- Рисование ----------

  render() {
    if (!this.viewport.clientWidth) {
      this.pendingRender = true;
      this.paint();
      return;
    }
    this.pendingRender = false;
    const visible = visibleIds(this.doc);
    if (this.sel && !visible.has(this.sel)) this.sel = null;
    const { edit } = this;
    const draft = edit && edit.kind === 'draft' ? edit : null;
    const nodes = this.doc.nodes
      .filter(n => visible.has(n.id))
      .map(n => {
        if (edit && edit.kind === 'node' && edit.id === n.id) return { ...n, q: edit.q };
        return draft && draft.over === n.id ? { ...n, q: draft.overQ } : n;
      });
    const edges = this.doc.edges.filter(e => visible.has(e[0]) && visible.has(e[1])).map(e => e.slice());
    if (draft) {
      const virtual = { id: DRAFT, text: '', q: draft.q };
      placeBlock(nodes, edges, virtual, draft);
    }

    const alive = new Set();
    const heights = {};
    const widths = {};
    const hasParent = new Set(edges.map(e => e[1]));
    const family = getComputedStyle(this.contentEl).fontFamily || 'sans-serif';
    if (family !== this.fontFamily) {
      this.fontFamily = family;
      this.sizes.clear();
    }
    nodes.forEach(n => {
      if (n.id === DRAFT) {
        heights[DRAFT] = this.editorH;
        widths[DRAFT] = this.editorW;
        return;
      }
      const editing = Boolean(edit) && edit.kind === 'node' && edit.id === n.id;
      const width = editing ? this.editorW : blockWidth(n.text, !hasParent.has(n.id));
      const size = this.sizeOf(n.text, width);
      widths[n.id] = width;
      alive.add(n.id);
      let b = this.boxes.get(n.id);
      if (!b) {
        b = tappable(el(this.layer, 'div', 'lt-node'));
        b.dataset.id = n.id;
        el(b, 'span', 'lt-text');
        setIcon(el(b, 'span', 'lt-check'), 'check');
        this.boxes.set(n.id, b);
      }
      const text = b.querySelector('.lt-text');
      if (text.textContent !== n.text) text.textContent = n.text;
      b.classList.toggle('lt-short', size === FONT_SIZES[0]);
      b.classList.toggle('lt-small', size === FONT_SIZES[2]);
      b.classList.toggle('lt-wide', width > NODE_W);
      b.classList.toggle('lt-opp', n.side === 'o');
      b.classList.toggle('lt-head', n.h === true);
      this.syncCount(b, n.collapsed ? hiddenCount(this.doc, n.id, visible) : 0);
      heights[n.id] = editing ? this.editorH : b.offsetHeight;
    });
    this.boxes.forEach((b, id) => {
      if (alive.has(id)) return;
      b.remove();
      this.boxes.delete(id);
    });

    const g = layout(nodes, edges, heights, widths);
    const before = this.anchor && this.geom && this.geom.pos[this.anchor];
    const after = this.anchor && g.pos[this.anchor];
    if (before && after) {
      this.view.x += (before.x - after.x) * this.view.k;
      this.view.y += (before.y - after.y) * this.view.k;
    }
    this.anchor = null;
    this.geom = g;

    this.boxes.forEach((b, id) => {
      b.setCssProps({ 'left': `${g.pos[id].x}px` });
      b.setCssProps({ 'top': `${g.pos[id].y}px` });
    });
    this.svg.setAttribute('width', g.width);
    this.svg.setAttribute('height', g.height);
    this.labels.textContent = '';
    g.labels.forEach(l => {
      const t = tappable(el(this.labels, 'div', `lt-label${l.place === 'child' ? ' lt-label-narrow' : ''}`, l.text));
      t.setCssProps({ 'left': `${l.x}px` });
      t.setCssProps({ 'top': `${l.y}px` });
      t.dataset.ids = l.ids.join(',');
    });
    // Стрелка без вопроса выглядит просто стрелкой, но нажимается: так вопрос выбирают позже.
    g.bare.forEach(b => {
      if (b.id === DRAFT) return;
      const t = tappable(el(this.labels, 'div', 'lt-bare'));
      t.setCssProps({ 'left': `${b.x}px`, 'top': `${b.y}px`, 'height': `${b.h}px` });
      t.dataset.ids = b.id;
    });
    this.placeEditor();
    this.apply();
    this.paint();
  }

  // Размер шрифта блока: измеряем слова тем же шрифтом, что на экране. Результат запоминается.
  sizeOf(text, width) {
    const key = `${width}|${text}`;
    let size = this.sizes.get(key);
    if (size) return size;
    if (!this.probe) this.probe = activeDocument.createElement('canvas').getContext('2d');
    size = pickSize(text, width - TEXT_INSET, (word, px) => {
      this.probe.font = `700 ${px}px ${this.fontFamily}`;
      return this.probe.measureText(word.toUpperCase()).width;
    });
    if (this.sizes.size > 2000) this.sizes.clear();
    this.sizes.set(key, size);
    return size;
  }

  syncCount(box, hidden) {
    let count = box.querySelector('.lt-count');
    if (!hidden) {
      if (count) count.remove();
      return;
    }
    if (!count) {
      count = el(box, 'button', 'lt-count');
      count.setAttribute('aria-label', tr('Развернуть ветку'));
    }
    count.textContent = `+${hidden}`;
  }

  placeEditor() {
    const id = this.edit ? this.editTarget() : null;
    const p = id && this.geom && this.geom.pos[id];
    if (!p) return;
    this.editor.setCssProps({ 'left': `${p.x}px` });
    this.editor.setCssProps({ 'top': `${p.y}px` });
    this.editor.classList.toggle('lt-opp', this.editSide() === 'o');
  }

  editSide() {
    if (!this.edit) return '';
    if (this.edit.kind === 'draft') return this.edit.side;
    const n = this.node(this.edit.id);
    return n && n.side === 'o' ? 'o' : '';
  }

  focusSet() {
    if (!this.plugin.data.focus || this.mode) return null;
    if (this.edit && this.edit.kind === 'draft') {
      const set = focusIds(this.doc, this.edit.over ? [this.edit.over] : this.edit.parents);
      set.add(DRAFT);
      return set;
    }
    const id = this.edit ? this.edit.id : this.sel;
    return id ? focusIds(this.doc, [id]) : null;
  }

  drawLines(focus) {
    const d = new Map();
    const push = (key, s) => d.set(key, (d.get(key) || '') + s);
    const sideOf = id => {
      if (id === DRAFT) return this.edit && this.edit.side === 'o' ? 'opp' : 'own';
      const n = this.node(id);
      return n && n.side === 'o' ? 'opp' : 'own';
    };
    if (this.geom) {
      this.geom.paths.forEach(p => {
        const dim = Boolean(focus) && !(focus.has(p.from) && focus.has(p.to));
        push(`line-${sideOf(p.to)}-${dim}`, `M${p.pts.map(c => c.join(' ')).join('L')}`);
      });
      this.geom.arrows.forEach(a => {
        const dim = Boolean(focus) && !focus.has(a.to);
        push(`head-${sideOf(a.to)}-${dim}`, `M${a.x - 7} ${a.y - 10}L${a.x + 7} ${a.y - 10}L${a.x} ${a.y}Z`);
      });
    }
    this.paths.forEach((p, key) => p.setAttribute('d', d.get(key) || ''));
  }

  paint() {
    const { sel, edit, mode } = this;
    const root = this.contentEl;
    root.classList.toggle('lt-is-broken', this.broken !== null);
    root.classList.toggle('lt-hide-nav', Boolean(sel || edit || mode));
    this.plugin.syncNav();
    const focus = this.focusSet();
    this.boxes.forEach((b, id) => {
      b.classList.toggle('is-selected', id === sel && !edit && mode !== 'merge');
      b.classList.toggle('is-marked', mode === 'merge' && this.marked.has(id));
      b.classList.toggle('is-dim', Boolean(focus) && !focus.has(id));
      b.classList.toggle('is-editing', Boolean(edit) && edit.kind === 'node' && edit.id === id);
    });
    this.labels.querySelectorAll('.lt-label').forEach(l => {
      l.classList.toggle('is-dim', Boolean(focus) && !l.dataset.ids.split(',').some(id => focus.has(id)));
    });
    this.drawLines(focus);
    this.paintControls();
    this.paintMessages();
    this.placeHandles();
  }

  paintControls() {
    const broken = this.broken !== null;
    const asking = this.mode === 'question';
    const listing = this.mode === 'questions';
    const showPanel = !broken && (asking || listing || (this.panelOpen && Boolean(this.edit)));
    const showStrip = !broken && Boolean(this.edit);
    const showDock = !broken && !showStrip && !asking && !listing && Boolean(this.sel || this.mode);
    const showPill = !broken && !showStrip && !showDock && !asking && !listing;
    this.strip.setCssProps({ 'display': showStrip ? '' : 'none' });
    this.dock.setCssProps({ 'display': showDock ? '' : 'none' });
    this.pill.setCssProps({ 'display': showPill ? '' : 'none' });
    this.qpanel.setCssProps({ 'display': showPanel ? '' : 'none' });
    if (showStrip) this.renderStrip();
    if (showDock) this.renderDock();
    if (showPill) this.renderPill();
    if (showPanel) this.renderPanel();
  }

  // ---------- Деревья файла ----------

  paintTabs() {
    const several = this.boards.length > 1;
    this.top.setCssProps({ 'display': this.broken === null ? '' : 'none' });
    const key = JSON.stringify([this.board, this.boards.map(b => b.name)]);
    if (this.renaming || key === this.tabsKey) return;
    this.tabsKey = key;
    this.tabs.textContent = '';
    this.tabOn = null;
    if (several) {
      this.boards.forEach((b, i) => {
        const on = i === this.board;
        const tab = button(this.tabs, `lt-tab${on ? ' is-on' : ''}`, b.name, e => (on ? this.showTabMenu(e) : this.openBoard(i)));
        tab.setAttribute('aria-pressed', String(on));
        if (!on) return;
        setIcon(el(tab, 'span', 'lt-tab-more'), 'chevron-down');
        this.tabOn = tab;
      });
    }
    // Пока дерево одно, у плюса есть слово: иначе непонятно, что он добавляет.
    const add = el(this.tabs, 'button', `lt-tab lt-tab-add${several ? '' : ' is-only'}`);
    setIcon(el(add, 'span', 'lt-tab-plus'), 'plus');
    if (!several) el(add, 'span', '', tr('Дерево|кнопка'));
    add.setAttribute('aria-label', tr('Добавить дерево'));
    add.addEventListener('click', e => this.showAddMenu(e));
    if (this.tabOn) this.tabOn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  showAddMenu(e) {
    const menu = new Menu();
    menu.addItem(item => item.setTitle(tr('Ещё дерево в этом файле')).setIcon('copy-plus').onClick(() => this.newBoard()));
    menu.addItem(item => item.setTitle(tr('Новый файл с деревом')).setIcon('file-plus').onClick(() => this.newFile()));
    menu.showAtMouseEvent(e);
  }

  newFile() {
    this.endRename(true);
    if (this.edit) this.finishEdit();
    this.plugin.createTree();
  }

  showTabMenu(e) {
    const menu = new Menu();
    menu.addItem(item => item.setTitle(tr('Переименовать')).setIcon('pencil').onClick(() => this.startRename()));
    menu.addItem(item => {
      item.setTitle(tr('Удалить это дерево')).setIcon('trash-2').onClick(() => this.removeBoard());
      if (item.setWarning) item.setWarning(true);
    });
    menu.showAtMouseEvent(e);
  }

  // Показывает дерево с этим номером там, где его оставили.
  showBoard(i) {
    this.resetCanvas();
    this.board = i;
    this.plugin.lastBoard.set(this.file.path, i);
    this.render();
    const { place } = this.boards[i];
    if (place && place.w === this.viewport.clientWidth && this.doc.nodes.length) {
      this.view = { ...place.view };
      this.apply(false);
    } else this.fit(false);
  }

  openBoard(i) {
    this.endRename(true);
    if (this.edit) this.finishEdit();
    this.boards[this.board].place = { w: this.viewport.clientWidth, view: { ...this.view } };
    this.showBoard(i);
    if (!this.doc.nodes.length) this.beginDraft({ parents: [], q: '', side: '' });
  }

  newBoard() {
    if (this.broken !== null || !this.file) return;
    this.endRename(true);
    if (this.edit) this.finishEdit();
    this.remember();
    addBoard(this.boards);
    this.scheduleSave();
    this.openBoard(this.boards.length - 1);
  }

  removeBoard() {
    if (this.edit) this.finishEdit();
    this.remember();
    const [gone] = this.boards.splice(this.board, 1);
    if (this.boards.length === 1) this.boards[0].name = '';
    this.scheduleSave();
    this.showBoard(Math.max(0, this.board - 1));
    new Notice(tr('Дерево «{name}» удалено. Кнопка «Назад» вернёт его.', { name: gone.name }));
  }

  startRename() {
    if (this.edit) this.finishEdit();
    const input = el(null, 'input', 'lt-tab-name');
    input.type = 'text';
    input.value = this.boards[this.board].name;
    input.maxLength = BOARD_NAME_MAX;
    input.setAttribute('aria-label', tr('Имя дерева'));
    input.setAttribute('enterkeyhint', 'done');
    input.addEventListener('keydown', e => {
      if (e.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return;
      e.preventDefault();
      e.stopPropagation();
      this.endRename(e.key === 'Enter');
    });
    input.addEventListener('blur', () => this.endRename(true));
    this.renaming = input;
    this.tabOn.replaceWith(input);
    input.focus({ preventScroll: true });
    input.select();
  }

  endRename(keep) {
    const input = this.renaming;
    if (!input) return;
    this.renaming = null;
    this.tabsKey = '';
    const board = this.boards[this.board];
    const name = boardName(this.boards, input.value, board);
    if (keep && name && name !== board.name) {
      this.remember();
      board.name = name;
      this.scheduleSave();
    }
    this.paint();
  }

  paintMessages() {
    this.paintTabs();
    const count = this.doc.nodes.length;
    const hints = {
      merge: tr('Отметь блоки, которые сходятся в один'),
      link: tr('Нажми блок, куда провести стрелку. Если стрелка уже есть, она уберётся'),
    };
    const hint = hints[this.mode] || '';
    this.hint.textContent = hint;
    this.hint.setCssProps({ 'display': hint ? '' : 'none' });
    this.emptyEl.setCssProps({ 'display': !count && !this.edit && !this.mode && this.broken === null ? '' : 'none' });
    this.brokenEl.setCssProps({ 'display': this.broken !== null ? '' : 'none' });
    const tip = hint ? null : this.currentTip();
    this.tip.setCssProps({ 'display': tip ? '' : 'none' });
    if (tip) {
      this.tip.dataset.key = tip[0];
      this.tipText.textContent = tip[1];
    }
  }

  currentTip() {
    const seen = this.plugin.data.tips;
    if (!this.doc.nodes.length && this.edit && !seen.start) return ['start', TIP_START];
    if (this.sel && !this.edit && !this.mode && !seen.select) return ['select', TIP_SELECT];
    return null;
  }

  dismissTip() {
    this.markTip(this.tip.dataset.key);
    this.paintMessages();
  }

  markTip(key) {
    if (!key || this.plugin.data.tips[key]) return;
    this.plugin.data.tips[key] = true;
    this.plugin.savePrefs();
  }

  renderPill() {
    this.pill.textContent = '';
    const undo = button(this.pill, 'lt-btn', tr('Назад'), () => this.undo(), 'undo-2');
    undo.disabled = !this.history.length;
    const focus = button(this.pill, 'lt-btn', tr('Фокус на ветке'), () => this.toggleFocus(), 'focus');
    focus.classList.toggle('is-on', Boolean(this.plugin.data.focus));
    focus.setAttribute('aria-pressed', String(Boolean(this.plugin.data.focus)));
    const fit = button(this.pill, 'lt-btn', tr('Вся схема'), () => this.fit(true), 'maximize');
    fit.disabled = !this.doc.nodes.length;
    button(this.pill, 'lt-btn lt-pill-questions', tr('Вопросы этого дерева'), () => this.openQuestions(), 'list-plus');
    const add = el(this.pill, 'button', 'lt-btn lt-primary lt-add');
    setIcon(el(add, 'span', 'lt-add-icon'), 'plus');
    el(add, 'span', '', tr('Тезис|кнопка'));
    add.setAttribute('aria-label', tr('Новый тезис'));
    add.addEventListener('click', () => this.beginDraft({ parents: [], q: '', side: '' }));
  }

  renderDock() {
    this.dock.textContent = '';
    if (this.mode === 'merge') {
      button(this.dock, 'lt-btn', tr('Отмена'), () => this.setMode(null));
      const go = button(this.dock, 'lt-btn lt-primary', tr('Свести ({n})', { n: this.marked.size }), () => this.finishMerge());
      go.disabled = this.marked.size < 2;
      return;
    }
    if (this.mode === 'link') {
      button(this.dock, 'lt-btn', tr('Отмена'), () => this.setMode(null));
      return;
    }
    const n = this.node(this.sel);
    const undo = button(this.dock, 'lt-btn', tr('Назад'), () => this.undo(), 'undo-2');
    undo.disabled = !this.history.length;
    const opp = n && n.side === 'o';
    const side = button(this.dock, 'lt-btn', opp ? tr('Моя сторона') : tr('Оппонент'), () => this.toggleSide());
    side.prepend(el(null, 'span', `lt-swatch${opp ? ' is-own' : ''}`));
    // У блока соперника главное действие — ответить. «Связать» тогда остаётся в меню «Ещё».
    if (opp && !n.h) button(this.dock, 'lt-btn lt-primary', tr('Ответить'), () => this.reply());
    button(this.dock, 'lt-btn', tr('Свести'), () => this.startMerge());
    if (!opp || n.h) button(this.dock, 'lt-btn', tr('Связать'), () => this.startLink());
    button(this.dock, 'lt-btn', tr('Ещё'), e => this.showMenu(e), 'more-horizontal');
  }

  renderStrip() {
    const isDraft = Boolean(this.edit) && this.edit.kind === 'draft';
    const canAsk = this.editHasParents();
    const firstBlock = isDraft && !canAsk && !this.doc.nodes.length;
    // Сторона выбирается только у нового тезиса: остальные блоки наследуют её от ветки.
    const opp = this.editSide() === 'o';
    this.stripSide.setCssProps({ 'display': isDraft && !canAsk ? '' : 'none' });
    this.stripSide.className = `lt-strip-side${opp ? ' is-opp' : ''}`;
    this.stripSide.textContent = opp ? tr('Оппонент') : tr('Моя сторона');
    this.stripSide.setAttribute('aria-label', opp ? tr('Сейчас блок оппонента, сделать своим') : tr('Сейчас мой блок, сделать блоком оппонента'));
    this.stripBeside.setCssProps({ 'display': isDraft && !this.edit.over && !this.customOpen && !firstBlock ? '' : 'none' });
    this.stripAll.setCssProps({ 'display': this.customOpen ? 'none' : '' });
    this.custom.setCssProps({ 'display': this.customOpen ? '' : 'none' });
    this.chips.setCssProps({ 'display': canAsk && !this.customOpen ? '' : 'none' });
    this.stripList = [];
    if (!canAsk) return;
    const current = this.currentQuestion();
    const list = this.choices();
    this.stripList = list;
    const key = list.join('\n');
    if (key !== this.chipKey) {
      this.chipKey = key;
      this.chips.textContent = '';
      list.forEach((q, i) => {
        // Быстрые вопросы стоят в списке первыми, и у каждого есть короткое слово. Свои показаны своим текстом.
        const word = QUESTION_WORDS[i];
        const c = button(this.chips, `lt-chip${word ? '' : ' is-own'}`, '', () => this.setQuestion(sameQ(this.currentQuestion(), q) ? '' : q));
        el(c, 'span', 'lt-chip-word', word || q);
        c.dataset.q = q;
        if (i < 9) c.dataset.n = String(i + 1);
        c.setAttribute('aria-label', i < 9 && !Platform.isMobile ? `${q} (Alt+${i + 1})` : q);
      });
      button(this.chips, 'lt-chip lt-chip-custom', tr('Свой…'), () => this.openCustom());
    }
    this.chips.querySelectorAll('.lt-chip').forEach(c => {
      const on = Boolean(c.dataset.q && current) && sameQ(c.dataset.q, current);
      const picked = on && !c.classList.contains('is-on');
      c.classList.toggle('is-on', on);
      // Своих вопросов может быть много, тогда на телефоне их строки прокручиваются вниз.
      if (picked) c.scrollIntoView({ block: 'nearest' });
    });
  }

  // Быстрые вопросы, за ними свои. Старый вопрос со стрелки виден последним, пока он на ней стоит.
  choices() {
    const list = questionList(this.doc);
    const current = this.currentQuestion();
    return current && !list.some(q => sameQ(q, current)) ? [...list, current] : list;
  }

  // Стрелки ещё нет: панель не выбирает вопрос, а только показывает и пополняет список дерева.
  listingQuestions() {
    return this.mode === 'questions' || (Boolean(this.edit) && !this.editHasParents());
  }

  renderPanel() {
    const listing = this.listingQuestions();
    const current = listing ? '' : this.currentQuestion();
    this.panelList = listing ? questionList(this.doc) : this.choices();
    this.qtitle.textContent = listing ? tr('Вопросы этого дерева') : tr('Вопрос на стрелке');
    this.qgrid.textContent = '';
    this.panelList.forEach((q, i) => {
      const mine = this.doc.questions.includes(q);
      const row = el(this.qgrid, 'div', `lt-qrow${mine ? ' is-mine' : ''}`);
      const b = listing ? el(row, 'div', 'lt-qbtn lt-qfixed', q) : button(row, 'lt-qbtn', q, () => this.pickQuestion(q));
      b.dataset.q = q;
      if (i < 9) b.dataset.n = String(i + 1);
      b.classList.toggle('is-on', Boolean(current) && sameQ(q, current));
      if (mine) button(row, 'lt-btn lt-qdel', tr('Убрать вопрос «{q}»', { q }), () => this.dropQuestion(q), 'x');
    });
    this.qnone.setCssProps({ 'display': current ? '' : 'none' });
  }

  editHasParents() {
    if (!this.edit) return false;
    return this.edit.kind === 'draft' ? this.edit.parents.length > 0 : parentsOf(this.doc, this.edit.id).length > 0;
  }

  currentQuestion() {
    if (this.mode === 'question') {
      const n = this.node(this.questionIds[0]);
      return n ? n.q : '';
    }
    return this.edit ? this.edit.q : '';
  }

  previousQuestion() {
    let parent = null;
    if (this.mode === 'question') [parent] = parentsOf(this.doc, this.questionIds[0]);
    else if (this.edit && this.edit.kind === 'draft') [parent] = this.edit.parents;
    else if (this.edit) [parent] = parentsOf(this.doc, this.edit.id);
    const n = parent ? this.node(parent) : null;
    return n ? n.q : '';
  }

  // ---------- Сохранение и отмена ----------

  remember() {
    this.history.push({ boards: JSON.stringify(this.boards), board: this.board, sel: this.sel });
    if (this.history.length > 80) this.history.shift();
    this.anchor = this.sel;
  }

  scheduleSave() {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.flushSave(), SAVE_DELAY_MS);
  }

  flushSave() {
    window.clearTimeout(this.saveTimer);
    if (this.file && this.broken === null) this.save();
  }

  changed() {
    this.render();
    this.scheduleSave();
    if (this.sel) this.reveal(this.sel);
  }

  undo() {
    const last = this.history.pop();
    if (!last) return;
    // Список своих вопросов отмена не трогает: она возвращает только блоки.
    const { questions } = this.doc;
    const count = this.boards.length;
    this.boards = JSON.parse(last.boards);
    this.boards.forEach(b => { b.doc.questions = questions; });
    // Отмена показывает то дерево, в котором было изменение.
    if (last.board !== this.board || count !== this.boards.length) this.showBoard(last.board);
    this.sel = last.sel;
    this.mode = null;
    this.panelOpen = false;
    this.marked.clear();
    this.anchor = this.sel;
    this.changed();
  }

  // ---------- Ввод ----------

  beginDraft({ parents, q, side, after, before, over, overQ }) {
    this.mode = null;
    this.marked.clear();
    this.customOpen = false;
    this.edit = { kind: 'draft', parents, q: q || '', side: side || '', after, before, over, overQ };
    const place = parents.length ? tr('Следующий блок') : tr('Главный тезис');
    this.showEditor('', over ? tr('Дополнительный блок') : place, over ? 'done' : 'next');
  }

  startEditNode(id) {
    const n = this.node(id);
    if (!n) return;
    this.sel = id;
    this.mode = null;
    this.customOpen = false;
    this.edit = { kind: 'node', id, q: n.q };
    this.showEditor(n.text, tr('Текст блока'), 'done');
  }

  showEditor(text, placeholder, enterKey) {
    const ed = this.editor;
    ed.value = text;
    ed.placeholder = placeholder;
    ed.setAttribute('enterkeyhint', enterKey);
    ed.show();
    // То же нажатие, что открыло поле, не должно попасть в него: браузер выделил бы слово.
    ed.addClass('lt-guard');
    window.clearTimeout(this.editorGuard);
    this.editorGuard = window.setTimeout(() => { ed.removeClass('lt-guard'); }, 400);
    this.measureEditor();
    this.render();
    ed.focus({ preventScroll: true });
    ed.setSelectionRange(text.length, text.length);
    this.follow();
  }

  measureEditor() {
    const ed = this.editor;
    const { edit } = this;
    const isRoot = Boolean(edit) && (edit.kind === 'draft' ? !edit.parents.length : !parentsOf(this.doc, edit.id).length);
    this.editorW = blockWidth(ed.value, isRoot);
    ed.setCssProps({ 'width': `${this.editorW}px` });
    ed.setCssProps({ 'height': '' });
    this.editorH = Math.max(MIN_BLOCK_H, ed.scrollHeight);
    ed.setCssProps({ 'height': `${this.editorH}px` });
  }

  editorChanged() {
    const { editorH, editorW } = this;
    this.measureEditor();
    if (this.editorH === editorH && this.editorW === editorW) return;
    this.render();
    this.reveal(this.editTarget());
  }

  closeEditor() {
    this.edit = null;
    this.customOpen = false;
    this.editor.value = '';
    this.editor.hide();
  }

  commitDraft() {
    const text = this.editor.value.trim();
    this.remember();
    const id = addBlock(this.doc, { ...this.edit, text });
    this.markTip('start');
    this.sel = id;
    this.scheduleSave();
    return id;
  }

  // Сохраняет написанное и закрывает блок. Текст никогда не теряется.
  finishEdit() {
    const { edit } = this;
    if (!edit) return;
    const text = this.editor.value.trim();
    if (edit.kind === 'draft') {
      if (text) this.commitDraft();
      else if (!this.sel) this.sel = edit.parents[0] || null;
    } else {
      const n = this.node(edit.id);
      const q = this.editHasParents() ? edit.q : '';
      if (n && text && (text !== n.text || q !== n.q)) {
        this.remember();
        n.text = text;
        n.q = q;
        this.scheduleSave();
      }
    }
    this.closeEditor();
    this.render();
  }

  cancelEdit() {
    this.closeEditor();
    this.editor.blur();
    this.render();
  }

  onEnter() {
    if (!this.edit) return;
    // Под вставленным блоком ветка уже есть, поэтому следующий сам не начинается.
    if (this.edit.kind === 'node' || this.edit.over || !this.editor.value.trim()) {
      this.finishEdit();
      this.editor.blur();
      return;
    }
    const { side } = this.edit;
    const id = this.commitDraft();
    this.beginDraft({ parents: [id], q: '', side });
  }

  onBeside() {
    const { edit } = this;
    if (!edit || edit.kind !== 'draft' || edit.over) return;
    if (this.editor.value.trim()) {
      const { parents, side } = edit;
      const id = this.commitDraft();
      this.beginDraft({ parents, q: '', side, after: id });
      return;
    }
    const base = this.node(edit.parents[0]);
    if (!base) return;
    this.beginDraft({ parents: parentsOf(this.doc, base.id), q: '', side: base.side || '', after: base.id });
  }

  // Новая стрелка без вопроса. Он приходит сюда, только если его уже выбрали цифрой.
  onHandleBelow(q) {
    const n = this.node(this.sel);
    if (!n) return;
    this.markTip('select');
    if (n.collapsed) delete n.collapsed;
    this.beginDraft({ parents: [n.id], q: q || '', side: n.side || '' });
  }

  // Ответ на блок: новый блок под ним цветом другой стороны.
  reply() {
    const n = this.node(this.sel);
    if (!n || n.h) return;
    if (n.collapsed) delete n.collapsed;
    this.beginDraft({ parents: [n.id], q: tr(REPLY_Q), side: n.side === 'o' ? '' : 'o' });
  }

  // Блок рядом: where равно 'after' для правой стороны и 'before' для левой.
  onHandleBeside(where) {
    const n = this.node(this.sel);
    if (!n) return;
    this.markTip('select');
    this.beginDraft({ parents: parentsOf(this.doc, n.id), q: '', side: n.side || '', [where]: n.id });
  }

  // Новый блок встаёт на стрелку между выбранным блоком и тем, что над ним.
  onHandleAbove() {
    const n = this.node(this.sel);
    if (!n) return;
    this.markTip('select');
    const parents = parentsOf(this.doc, n.id);
    const [q, overQ] = splitQuestion(n, parents.length > 0);
    this.beginDraft({ parents, q, side: n.side || '', over: n.id, overQ });
  }

  toggleDraftSide() {
    if (!this.edit || this.edit.kind !== 'draft') return;
    this.edit.side = this.edit.side === 'o' ? '' : 'o';
    this.placeEditor();
    this.paint();
  }

  // ---------- Вопрос на стрелке ----------

  startQuestion(ids) {
    this.questionIds = ids;
    this.customOpen = false;
    this.qcustom.value = '';
    this.sel = ids[0];
    this.mode = 'question';
    this.paint();
    this.reveal(ids[0]);
  }

  // Список вопросов дерева без привязки к стрелке: можно заранее записать свои.
  openQuestions() {
    if (this.edit) {
      this.openPanel();
      return;
    }
    this.qcustom.value = '';
    this.sel = null;
    this.mode = 'questions';
    this.paint();
    this.qcustom.focus({ preventScroll: true });
  }

  // Свой вопрос остаётся в этом дереве, даже если его потом снимут со стрелки.
  ownQuestion(text) {
    const q = addQuestion(this.doc, text);
    this.scheduleSave();
    return q;
  }

  // Убирает вопрос из списка. На стрелках, где он уже стоит, он остаётся.
  dropQuestion(q) {
    // Список общий у всех деревьев файла, поэтому меняется он сам, а не его копия.
    const { questions } = this.doc;
    questions.splice(questions.indexOf(q), 1);
    if (this.edit && this.edit.kind === 'draft' && this.edit.q === q) this.edit.q = '';
    this.scheduleSave();
    this.render();
  }

  // Панель во время ввода: клавиатура остаётся открытой.
  openPanel() {
    this.panelOpen = true;
    this.qcustom.value = '';
    this.paint();
    this.reveal(this.editTarget());
  }

  closePanel() {
    this.panelOpen = false;
    this.questionIds = [];
    if (this.mode === 'question' || this.mode === 'questions') this.mode = null;
    this.qcustom.blur();
    this.paint();
    if (this.edit) this.editor.focus({ preventScroll: true });
  }

  pickQuestion(q) {
    this.panelOpen = false;
    this.qcustom.value = '';
    if (this.mode === 'question' && q === this.currentQuestion()) {
      this.closePanel();
      return;
    }
    this.setQuestion(q);
    if (this.edit) this.editor.focus({ preventScroll: true });
  }

  setQuestion(q) {
    if (this.mode === 'question') {
      this.remember();
      this.questionIds.forEach(id => {
        const n = this.node(id);
        if (n && parentsOf(this.doc, id).length) n.q = q;
      });
      this.mode = null;
      this.questionIds = [];
      this.changed();
      return;
    }
    if (!this.edit) return;
    this.edit.q = q;
    this.render();
  }

  // Заметка с планом речи рядом с деревом: открытой вкладки или всех сразу. Собирается заново при каждом вызове.
  async openSpeechPlan(all) {
    if (this.edit) this.finishEdit();
    if (this.broken !== null || !this.file) return;
    if (!(all ? this.boards.some(b => b.doc.nodes.length) : this.doc.nodes.length)) {
      new Notice(tr('План речи собирается из дерева. Сначала напиши тезис.'));
      return;
    }
    try {
      const path = all ? allPlansPathFor(this.file.path) : planPathFor(this.file.path, this.boards[this.board].name);
      const text = all ? allSpeechPlans(this.boards, this.file.basename) : speechPlan(this.doc, this.treeTitle());
      const { vault } = this.app;
      let file = vault.getAbstractFileByPath(path);
      if (file) await vault.process(file, () => text);
      else file = await vault.create(path, text);
      await this.app.workspace.getLeaf(true).openFile(file, { state: { mode: 'preview' } });
    } catch (e) {
      console.error(tr('Logic Tree: план речи'), e);
      new Notice(tr('Не получилось собрать план речи.'));
    }
  }

  openCustom() {
    this.customOpen = true;
    this.custom.value = '';
    this.paint();
    this.custom.focus({ preventScroll: true });
  }

  applyCustom() {
    if (!this.customOpen) return;
    const q = this.custom.value.trim();
    this.customOpen = false;
    this.custom.value = '';
    if (q) this.setQuestion(this.ownQuestion(q));
    else this.paint();
    if (this.edit) this.editor.focus({ preventScroll: true });
  }

  // ---------- Действия с блоками ----------

  select(id) {
    this.sel = id;
    this.paint();
    if (id) this.reveal(id);
  }

  setMode(mode) {
    this.mode = mode;
    if (!mode) this.marked.clear();
    this.paint();
  }

  // Для сведения и связи нужно видеть все блоки сразу.
  startMerge() {
    this.marked = new Set([this.sel]);
    this.setMode('merge');
    this.fit(true);
  }

  startLink() {
    this.setMode('link');
    this.fit(true);
  }

  finishMerge() {
    if (this.marked.size < 2) return;
    const parents = [...this.marked];
    const first = this.node(parents[0]);
    this.beginDraft({ parents, q: '', side: first && first.side === 'o' ? 'o' : '' });
  }

  toggleSide() {
    const n = this.node(this.sel);
    if (!n) return;
    this.remember();
    setSide(this.doc, n.id, n.side === 'o' ? '' : 'o');
    this.changed();
  }

  toggleFold(id) {
    const n = this.node(id);
    if (!n) return;
    this.remember();
    if (n.collapsed) delete n.collapsed;
    else n.collapsed = true;
    this.changed();
  }

  toggleFocus() {
    this.plugin.data.focus = !this.plugin.data.focus;
    this.plugin.savePrefs();
    this.paint();
  }

  showHelp() {
    this.help.setCssProps({ 'display': '' });
  }

  showMenu(e) {
    const id = this.sel;
    if (!this.node(id)) return;
    const menu = new Menu();
    const add = (title, icon, fn, warning) => menu.addItem(item => {
      item.setTitle(title).setIcon(icon).onClick(fn);
      if (warning && item.setWarning) item.setWarning(true);
    });
    add(tr('Изменить текст'), 'pencil', () => this.startEditNode(id));
    if (parentsOf(this.doc, id).length) add(tr('Вопрос на стрелке'), 'help-circle', () => this.startQuestion([id]));
    // Меню на телефоне выезжает снизу и не должно прятать удаление за край экрана,
    // поэтому сюда попадает только то действие, которому не хватило места в нижней панели.
    const n = this.node(id);
    if (!n.h && n.side === 'o') add(tr('Связать стрелкой'), 'link', () => this.startLink());
    else if (!n.h) add(tr('Ответить на блок'), 'reply', () => this.reply());
    add(tr('Вся схема'), 'maximize', () => this.fit(true));
    add(tr('Фокус на ветке'), 'focus', () => this.toggleFocus());
    add(tr('Вопросы этого дерева'), 'list-plus', () => this.openQuestions());
    add(tr('Экспорт в PDF'), 'file-down', () => this.exportPdf());
    menu.addSeparator();
    add(tr('Удалить блок'), 'trash', () => this.removeSelected(), true);
    if (childrenOf(this.doc, id).length) add(tr('Удалить ветку'), 'trash-2', () => this.removeSelectedBranch(), true);
    menu.showAtMouseEvent(e);
  }

  removeSelected() {
    const id = this.sel;
    if (!id) return;
    this.remember();
    this.sel = removeBlock(this.doc, id);
    this.anchor = this.sel;
    this.changed();
  }

  removeSelectedBranch() {
    const id = this.sel;
    if (!id) return;
    this.remember();
    const { next, removed } = removeBranch(this.doc, id);
    this.sel = next;
    this.anchor = next;
    this.changed();
    new Notice(tr('Удалено блоков: {n}. Кнопка «Назад» вернёт их.', { n: removed }));
  }

  toggleLink(target) {
    const from = this.sel;
    this.mode = null;
    if (target === from) {
      this.paint();
      return;
    }
    if (hasEdge(this.doc, from, target)) {
      this.remember();
      this.doc.edges = this.doc.edges.filter(e => !(e[0] === from && e[1] === target));
    } else if (reaches(this.doc, target, from)) {
      new Notice(tr('Такая стрелка замкнёт схему в круг, поэтому её нельзя провести'));
      this.paint();
      return;
    } else {
      this.remember();
      this.doc.edges.push([from, target]);
    }
    this.changed();
  }

  // ---------- Перенос блока ----------

  startDrag(id, x, y) {
    const box = this.boxes.get(id);
    const n = this.node(id);
    if (!box || !n) return;
    this.drag = { id, target: null, zone: null };
    this.sel = id;
    box.classList.add('is-dragging');
    this.ghost.textContent = n.text;
    this.ghost.classList.toggle('lt-opp', n.side === 'o');
    this.ghost.addClass('is-shown');
    this.paint();
    if (navigator.vibrate) navigator.vibrate(12);
    this.moveDrag(x, y);
  }

  clearDropMarks() {
    this.boxes.forEach(b => b.classList.remove('is-drop-child', 'is-drop-before', 'is-drop-after'));
  }

  moveDrag(x, y) {
    const rect = this.viewport.getBoundingClientRect();
    this.ghost.setCssProps({ 'left': `${x - rect.left}px` });
    this.ghost.setCssProps({ 'top': `${y - rect.top - 36}px` });
    this.clearDropMarks();
    this.drag.target = null;
    const under = activeDocument.elementFromPoint(x, y);
    const hit = under && under.closest ? under.closest('.lt-node') : null;
    if (!hit || hit.dataset.id === this.drag.id) return;
    const r = hit.getBoundingClientRect();
    const rel = (x - r.left) / r.width;
    const zone = rel < 0.28 ? 'before' : rel > 0.72 ? 'after' : 'child';
    if (!canMove(this.doc, this.drag.id, hit.dataset.id, zone)) return;
    this.drag.target = hit.dataset.id;
    this.drag.zone = zone;
    hit.classList.add(`is-drop-${zone}`);
  }

  endDrag(commit) {
    const { id, target, zone } = this.drag;
    this.drag = null;
    this.clearDropMarks();
    this.ghost.removeClass('is-shown');
    const box = this.boxes.get(id);
    if (box) box.classList.remove('is-dragging');
    if (commit && target) {
      this.remember();
      moveBlock(this.doc, id, target, zone);
      this.markTip('select');
      this.changed();
      return;
    }
    this.paint();
  }

  // ---------- Экспорт в PDF ----------

  onPaneMenu(menu, source) {
    super.onPaneMenu(menu, source);
    if (this.broken !== null) return;
    // Раздел «action» стоит в начале меню: на телефоне оно длинное, и пункты внизу не видны без прокрутки.
    const add = (title, icon, fn) => menu.addItem(item => item.setTitle(title).setIcon(icon).setSection('action').onClick(fn));
    // В Obsidian 1.16 на телефоне больше нет меню со значками плагинов, поэтому новое дерево и тренировка открываются и отсюда.
    add(tr('Новое дерево'), 'network', () => this.newFile());
    add(tr('План речи'), 'scroll-text', () => this.openSpeechPlan());
    if (this.boards.length > 1) add(tr('План речи всех вкладок'), 'scroll', () => this.openSpeechPlan(true));
    add(tr('Экспорт в PDF'), 'file-down', () => this.exportPdf());
    add(tr('Как пользоваться'), 'info', () => this.showHelp());
    add(tr('Тренировка речи'), 'timer', () => this.plugin.openTrainer());
    add(tr('Вопросы этого дерева'), 'list-plus', () => this.openQuestions());
  }

  // Рисует всё дерево целиком, вместе со свёрнутыми ветками, своей раскладкой: от экрана она не зависит.
  drawExport() {
    const family = getComputedStyle(this.contentEl).fontFamily || 'sans-serif';
    const font = size => `700 ${size}px ${family}`;
    const probe = activeDocument.createElement('canvas').getContext('2d');
    const wrap = (text, size, width) => {
      probe.font = font(size);
      return wrapText(text.toUpperCase(), width, s => probe.measureText(s).width);
    };
    const measure = (word, size) => {
      probe.font = font(size);
      return probe.measureText(word.toUpperCase()).width;
    };
    const blocks = new Map();
    const heights = {};
    const widths = {};
    const hasParent = new Set(this.doc.edges.map(e => e[1]));
    this.doc.nodes.forEach(n => {
      const width = blockWidth(n.text, !hasParent.has(n.id));
      const size = pickSize(n.text, width - TEXT_INSET, measure);
      const lines = wrap(n.text, size, width - BLOCK_PAD_X * 2);
      blocks.set(n.id, { lines, size });
      widths[n.id] = width;
      heights[n.id] = Math.max(MIN_BLOCK_H, Math.ceil(lines.length * size * 1.25 + BLOCK_PAD_Y));
    });
    const g = layout(this.doc.nodes, this.doc.edges, heights, widths);
    const width = Math.max(g.width, 260);
    const height = g.height + EXPORT_TOP;
    const scale = exportScale(width, height, Platform.isMobile ? 8e6 : 2e7);
    const canvas = activeDocument.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.fillStyle = PAPER.bg;
    ctx.fillRect(0, 0, width, height);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAPER.text;
    ctx.font = font(17);
    ctx.fillText(wrapText(this.treeTitle(), width - MARGIN * 2, s => ctx.measureText(s).width)[0], MARGIN, EXPORT_TOP / 2 + 6);
    ctx.translate((width - g.width) / 2, EXPORT_TOP);

    const opp = id => this.node(id).side === 'o';
    ctx.lineWidth = 3;
    ctx.lineCap = 'square';
    g.paths.forEach(p => {
      ctx.strokeStyle = opp(p.to) ? PAPER.blueLine : PAPER.yellowLine;
      ctx.beginPath();
      p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    });
    g.arrows.forEach(a => {
      ctx.fillStyle = opp(a.to) ? PAPER.blueLine : PAPER.yellowLine;
      ctx.beginPath();
      ctx.moveTo(a.x - 7, a.y - 10);
      ctx.lineTo(a.x + 7, a.y - 10);
      ctx.lineTo(a.x, a.y);
      ctx.fill();
    });

    ctx.textAlign = 'center';
    g.labels.forEach(l => {
      const lines = wrap(l.text, 11.5, (l.place === 'child' ? 158 : 190) - 12);
      ctx.font = font(11.5);
      const w = Math.max(...lines.map(s => ctx.measureText(s).width)) + 12;
      const h = lines.length * 13.8 + 4;
      ctx.fillStyle = PAPER.bg;
      ctx.fillRect(l.x - w / 2, l.y - h / 2, w, h);
      ctx.fillStyle = PAPER.text;
      lines.forEach((s, i) => ctx.fillText(s, l.x, l.y - h / 2 + 2 + 13.8 * (i + 0.5)));
    });

    ctx.textAlign = 'left';
    ctx.lineWidth = 1.5;
    this.doc.nodes.forEach(n => {
      const { x, y, h, w } = g.pos[n.id];
      const { lines, size } = blocks.get(n.id);
      const side = n.side === 'o';
      ctx.fillStyle = n.h ? PAPER.ink : side ? PAPER.blue : PAPER.yellow;
      ctx.fillRect(x, y, w, h);
      if (n.h || side) {
        ctx.strokeStyle = n.h ? (side ? PAPER.blueLine : PAPER.yellowLine) : PAPER.blueEdge;
        ctx.setLineDash(side ? [4, 3] : []);
        ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
        ctx.setLineDash([]);
      }
      ctx.fillStyle = n.h ? (side ? PAPER.blue : PAPER.yellow) : PAPER.ink;
      ctx.font = font(size);
      const lineH = size * 1.25;
      const top = y + (h - lines.length * lineH) / 2;
      lines.forEach((s, i) => ctx.fillText(s, x + BLOCK_PAD_X, top + lineH * (i + 0.5)));
    });
    return { canvas, width, height };
  }

  async exportPdf() {
    if (this.edit) this.finishEdit();
    if (this.broken !== null || !this.file) return;
    if (!this.doc.nodes.length) {
      new Notice(tr('В схеме пока нет блоков, сохранять нечего'));
      return;
    }
    try {
      const { canvas, width, height } = this.drawExport();
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
      if (!blob) throw new Error('canvas');
      const pdf = buildPdf({
        jpeg: new Uint8Array(await blob.arrayBuffer()),
        imgW: canvas.width,
        imgH: canvas.height,
        pageW: width * 0.75,
        pageH: height * 0.75,
        title: this.treeTitle(),
      });
      const path = pdfPathFor(this.file.path, this.boards[this.board].name);
      const { vault } = this.app;
      let file = vault.getAbstractFileByPath(path);
      if (file) await vault.modifyBinary(file, pdf.buffer);
      else file = await vault.createBinary(path, pdf.buffer);
      new Notice(tr('PDF сохранён рядом со схемой: {name}', { name: file.name }));
      await this.app.workspace.getLeaf(true).openFile(file);
    } catch (e) {
      console.error(tr('Logic Tree: экспорт в PDF'), e);
      new Notice(tr('Не получилось сохранить PDF. Если схема очень большая, попробуй экспорт на компьютере.'));
    }
  }

  // ---------- Нажатия ----------

  onTap(target) {
    if (!target.closest) return;
    const count = target.closest('.lt-count');
    const label = target.closest('.lt-label, .lt-bare');
    const box = target.closest('.lt-node');
    const id = box ? box.dataset.id : null;

    if (this.mode === 'merge') {
      if (!id) return;
      if (this.marked.has(id)) this.marked.delete(id);
      else this.marked.add(id);
      this.paint();
      return;
    }
    if (this.mode === 'link') {
      if (id) this.toggleLink(id);
      else this.setMode(null);
      return;
    }
    if (this.mode === 'question' || this.mode === 'questions') {
      this.closePanel();
      return;
    }
    // Нажатие мимо во время ввода сохраняет написанное и ничего не разрывает.
    if (this.edit) {
      this.panelOpen = false;
      this.finishEdit();
      this.editor.blur();
      if (id) this.select(id);
      return;
    }
    if (count) {
      this.sel = id;
      this.toggleFold(id);
      return;
    }
    if (label) {
      const ids = label.dataset.ids.split(',').filter(x => x !== DRAFT);
      if (ids.length) this.startQuestion(ids);
      return;
    }
    if (id && id === this.sel) {
      this.startEditNode(id);
      return;
    }
    this.select(id);
  }
}

// ---------- Вкладка тренажёра ----------

const TRAIN_VIEW = 'logic-tree-trainer';
const NOTE_DELAY_MS = 1200;

class TrainerView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.tab = 0;
    this.draft = null;
    this.noteTimer = null;
    this.part = -1;
    this.refs = {};
  }

  getViewType() { return TRAIN_VIEW; }
  getDisplayText() { return tr('Тренировка'); }
  getIcon() { return 'timer'; }

  get t() { return this.plugin.data.training; }

  // Где сейчас тренировка: выбор резолюции, подготовка, речь или итог.
  stage() {
    const t = this.t;
    if (!t) return 'start';
    if (!t.p1) return 'prep';
    if (!t.s1) return 'speak';
    return 'done';
  }

  async onOpen() {
    this.root = this.contentEl;
    this.root.classList.add('lt-root', 'lt-train');
    this.registerInterval(window.setInterval(() => this.tick(), 1000));
    if (this.t && !this.t.p1) this.tab = trainPace(0, Date.now() - this.t.t0).due;
    if (!this.t) await this.newDraft();
    this.render();
  }

  async onClose() {
    await this.flushNote();
  }

  onPaneMenu(menu, source) {
    super.onPaneMenu(menu, source);
    const add = (title, icon, fn) => menu.addItem(item => item.setTitle(title).setIcon(icon).setSection('action').onClick(fn));
    if (this.t && this.t.path) add(tr('Открыть заметку'), 'file-text', () => this.openNote());
    if (this.t) add(tr('Новая тренировка'), 'rotate-ccw', () => this.restart());
  }

  // Свои резолюции из заметки «Резолюции» и встроенный список.
  async motions() {
    const own = [];
    for (const name of new Set([tr('Резолюции'), tr('Резолюции'), 'Motions'])) {
      const file = this.app.metadataCache.getFirstLinkpathDest(name, '');
      if (!file) continue;
      try {
        own.push(...motionBank(await this.app.vault.cachedRead(file)));
      } catch { /* заметку не прочитать: хватит встроенных */ }
    }
    return [...new Set([...own, ...TRAIN_MOTIONS])];
  }

  async newDraft() {
    const recent = this.plugin.data.recentMotions || [];
    const list = await this.motions();
    this.draft = {
      motion: pickMotion(list, recent),
      pos: POSITIONS[Math.floor(Math.random() * POSITIONS.length)][0],
      list,
    };
  }

  async restart() {
    await this.flushNote();
    this.plugin.data.training = null;
    this.plugin.savePrefs();
    this.tab = 0;
    await this.newDraft();
    this.render();
  }

  begin() {
    const motion = this.draft.motion.trim();
    if (!motion) {
      new Notice(tr('Напиши резолюцию или нажми «Другая».'));
      return;
    }
    const data = this.plugin.data;
    data.recentMotions = [motion, ...(data.recentMotions || []).filter(m => m !== motion)].slice(0, 15);
    data.training = { motion, pos: this.draft.pos, t0: Date.now(), p1: null, s0: null, s1: null, f: {}, path: null };
    this.tab = 0;
    this.changed(true);
    this.render();
  }

  // Любая правка: запомнить тренировку в настройках плагина и обновить заметку.
  changed(now) {
    this.plugin.data.training = this.t;
    this.plugin.savePrefs();
    window.clearTimeout(this.noteTimer);
    if (now) this.writeNote();
    else this.noteTimer = window.setTimeout(() => this.writeNote(), NOTE_DELAY_MS);
  }

  async flushNote() {
    if (!this.noteTimer) return;
    window.clearTimeout(this.noteTimer);
    await this.writeNote();
  }

  // Записи идут по очереди: иначе две подряд могут обе попытаться создать файл.
  writeNote() {
    this.noteTimer = null;
    this.writing = (this.writing || Promise.resolve()).then(() => this.saveNote());
    return this.writing;
  }

  async saveNote() {
    const t = this.t;
    if (!t) return;
    const vault = this.app.vault;
    try {
      if (!t.path) {
        t.path = trainingPath(new Date(t.t0), p => Boolean(vault.getAbstractFileByPath(p)));
        this.plugin.savePrefs();
      }
      const text = trainingNote(t);
      const file = vault.getAbstractFileByPath(t.path);
      if (file) {
        await vault.process(file, () => text);
        return;
      }
      if (!vault.getAbstractFileByPath(TRAIN_FOLDER)) await vault.createFolder(TRAIN_FOLDER);
      await vault.create(t.path, text);
    } catch (e) {
      console.error(tr('Logic Tree: заметка тренировки'), e);
      if (!this.noteFailed) new Notice(tr('Не получилось сохранить заметку тренировки. Записи остаются в тренажёре.'));
      this.noteFailed = true;
    }
  }

  async openNote() {
    await this.flushNote();
    const file = this.t && this.t.path && this.app.vault.getAbstractFileByPath(this.t.path);
    if (!file) {
      new Notice(tr('Заметка тренировки ещё не создана.'));
      return;
    }
    await this.app.workspace.getLeaf(true).openFile(file, { state: { mode: 'preview' } });
  }

  // ---------- Отрисовка ----------

  render() {
    this.root.textContent = '';
    this.refs = {};
    this.part = -1;
    const stage = this.stage();
    this.root.dataset.stage = stage;
    if (stage === 'start') this.renderStart();
    else if (stage === 'prep') this.renderPrep();
    else if (stage === 'speak') this.renderSpeak();
    else this.renderDone();
    this.tick();
  }

  renderStart() {
    const d = this.draft;
    const scroll = el(this.root, 'div', 'lt-tr-scroll');
    el(scroll, 'div', 'lt-tr-title', tr('Тренировка'));
    el(scroll, 'div', 'lt-tr-lead', tr('15 минут подготовки и 7 минут речи, как на турнире. Всё сохранится заметкой в папке «Тренировки».'));

    el(scroll, 'div', 'lt-tr-label', tr('Резолюция'));
    const motion = el(scroll, 'textarea', 'lt-tr-field lt-tr-motion');
    motion.value = d.motion;
    motion.rows = 2;
    motion.setAttribute('aria-label', tr('Резолюция'));
    motion.addEventListener('input', () => {
      d.motion = motion.value;
      this.grow(motion);
    });
    const again = button(scroll, 'lt-btn lt-tr-again', tr('Другая резолюция'), () => {
      d.motion = pickMotion(d.list.filter(m => m !== d.motion), this.plugin.data.recentMotions || []) || d.motion;
      motion.value = d.motion;
      this.grow(motion);
    });
    again.prepend(this.iconSpan('dices'));
    el(scroll, 'div', 'lt-tr-note', tr('Свои резолюции: создай заметку «Резолюции» и пиши по одной в строке.'));

    el(scroll, 'div', 'lt-tr-label', tr('Позиция'));
    const grid = el(scroll, 'div', 'lt-tr-pos');
    POSITIONS.forEach(([key, short, name]) => {
      const b = button(grid, 'lt-tr-posbtn', '', () => {
        d.pos = key;
        grid.querySelectorAll('.lt-tr-posbtn').forEach(x => x.classList.toggle('is-on', x === b));
      });
      b.dataset.pos = key;
      b.classList.toggle('is-on', d.pos === key);
      el(b, 'span', 'lt-tr-posshort', short);
      el(b, 'span', 'lt-tr-posname', name);
    });

    const foot = el(this.root, 'div', 'lt-tr-foot');
    button(foot, 'lt-btn lt-primary lt-tr-go', tr('Начать: 15 минут подготовки'), () => this.begin());
    window.requestAnimationFrame(() => this.grow(motion));
  }

  renderHead(withTabs) {
    const t = this.t;
    const head = el(this.root, 'div', 'lt-tr-head');
    const top = el(head, 'div', 'lt-tr-top');
    this.refs.clock = el(top, 'div', 'lt-tr-clock');
    this.refs.clock.setAttribute('role', 'timer');
    const info = el(top, 'div', 'lt-tr-info');
    el(info, 'div', 'lt-tr-motion-line', t.motion);
    const pos = posInfo(t.pos);
    el(info, 'div', 'lt-tr-sub', pos ? `${pos[1]}, ${pos[2]}` : '');
    if (!withTabs) return head;
    const tabs = el(head, 'div', 'lt-tr-tabs');
    tabs.setAttribute('role', 'tablist');
    this.refs.tabs = TRAIN_TABS.map((tab, i) => {
      const b = button(tabs, 'lt-tr-tab', '', () => this.goTab(i));
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(i === this.tab));
      b.classList.toggle('is-on', i === this.tab);
      el(b, 'span', 'lt-tr-tabspan', tab.span);
      el(b, 'span', 'lt-tr-tabname', tab.title);
      return b;
    });
    this.refs.pace = el(head, 'button', 'lt-tr-pace');
    this.refs.pace.addEventListener('click', () => {
      const pace = trainPace(this.tab, Date.now() - this.t.t0);
      if (pace && pace.over) this.toSpeak();
      else if (pace) this.goTab(pace.due);
    });
    return head;
  }

  goTab(i) {
    this.tab = i;
    this.render();
    if (this.refs.scroll) this.refs.scroll.scrollTop = 0;
  }

  renderPrep() {
    this.renderHead(true);
    const scroll = el(this.root, 'div', 'lt-tr-scroll');
    this.refs.scroll = scroll;
    const tab = TRAIN_TABS[this.tab];
    if (tab.key === 'sheet') this.renderSheet(scroll);
    else TRAIN_FIELDS[tab.key].forEach(([key, label, hint]) => this.field(scroll, key, label, hint));
    const next = this.tab < TRAIN_TABS.length - 1
      ? button(scroll, 'lt-btn lt-primary lt-tr-next', tr('Дальше: {title}', { title: TRAIN_TABS[this.tab + 1].title }), () => this.goTab(this.tab + 1))
      : button(scroll, 'lt-btn lt-primary lt-tr-next', tr('Перейти к речи'), () => this.toSpeak());
    next.dataset.tab = String(this.tab);
  }

  renderSheet(scroll) {
    const ideas = ideaLines(this.t.f.ours);
    sheetParts(this.t.pos).forEach(p => {
      const card = el(scroll, 'section', 'lt-tr-part');
      card.dataset.part = p.key;
      const head = el(card, 'div', 'lt-tr-parthead');
      el(head, 'span', 'lt-tr-mark', clock(p.at));
      el(head, 'span', 'lt-tr-parttitle', p.title);
      el(card, 'div', 'lt-tr-hint', p.hint);
      if (!p.arg) {
        this.field(card, p.key, '', '', p.title);
        return;
      }
      ARG_FIELDS.forEach(([k, label, hint]) => {
        const key = `${p.key}.${k}`;
        const area = this.field(card, key, label, hint);
        if (k === 'thesis' && ideas.length) this.chips(card, ideas, idea => this.setField(key, area, idea), tr('Взять из идей'), key);
        if (k === 'weigh') this.chips(card, CRITERIA, c => this.setField(key, area, this.withCriterion(area.value, c)), tr('Критерий'), key);
      });
    });
  }

  // Поле ввода: растёт по тексту, каждая правка сразу запоминается.
  field(parent, key, label, hint, aria) {
    const wrap = el(parent, 'label', 'lt-tr-fieldwrap');
    if (label) el(wrap, 'span', 'lt-tr-label', label);
    const area = el(wrap, 'textarea', 'lt-tr-field');
    area.dataset.key = key;
    area.rows = 1;
    area.value = this.t.f[key] || '';
    if (hint) area.placeholder = hint;
    if (aria) area.setAttribute('aria-label', aria);
    area.addEventListener('input', () => {
      this.t.f[key] = area.value;
      this.grow(area);
      this.changed();
    });
    window.requestAnimationFrame(() => this.grow(area));
    return area;
  }

  chips(parent, items, onPick, label, key) {
    const row = el(parent, 'div', 'lt-tr-chips');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', label);
    row.dataset.for = key;
    items.forEach(text => {
      const b = button(row, 'lt-tr-chip', text, () => onPick(text));
      b.title = text;
    });
  }

  withCriterion(value, chip) {
    const prev = CRITERIA.find(c => value.startsWith(`${c}:`));
    const rest = prev ? value.slice(prev.length + 1).trimStart() : value;
    return `${chip}: ${rest}`;
  }

  setField(key, area, value) {
    area.value = value;
    this.t.f[key] = value;
    this.grow(area);
    this.changed();
    area.focus({ preventScroll: true });
    area.setSelectionRange(value.length, value.length);
  }

  grow(area) {
    area.setCssProps({ 'height': '' });
    area.setCssProps({ 'height': `${area.scrollHeight + 2}px` });
  }

  toSpeak() {
    this.t.p1 = Date.now();
    this.changed(true);
    this.render();
  }

  renderSpeak() {
    const t = this.t;
    const head = this.renderHead(false);
    const bar = el(head, 'div', 'lt-tr-speakbar');
    this.refs.now = el(bar, 'div', 'lt-tr-now');
    if (t.s0) {
      button(bar, 'lt-btn lt-primary lt-tr-stop', tr('Закончить речь'), () => this.stopSpeech());
    } else {
      button(bar, 'lt-btn lt-primary lt-tr-start', tr('Начать речь: 7 минут'), () => {
        t.s0 = Date.now();
        this.changed(true);
        this.render();
      });
    }
    const scroll = el(this.root, 'div', 'lt-tr-scroll lt-tr-say');
    this.refs.scroll = scroll;
    const val = k => String(t.f[k] || '').trim();
    this.refs.parts = sheetParts(t.pos).map(p => {
      const card = el(scroll, 'section', 'lt-tr-saypart');
      card.dataset.part = p.key;
      const top = el(card, 'div', 'lt-tr-parthead');
      el(top, 'span', 'lt-tr-mark', clock(p.at));
      el(top, 'span', 'lt-tr-parttitle', p.title);
      if (p.arg) {
        el(card, 'div', 'lt-tr-thesis', val(`${p.key}.thesis`) || tr('Тезис не записан'));
        ARG_FIELDS.slice(1).forEach(([k, label]) => {
          const v = val(`${p.key}.${k}`);
          if (!v) return;
          const row = el(card, 'div', 'lt-tr-row');
          el(row, 'span', 'lt-tr-rowlabel', label);
          el(row, 'span', 'lt-tr-rowtext', ideaLines(v).join(' · '));
        });
      } else if (p.key === 'answer') {
        const items = ideaLines(val('answer'));
        if (!items.length) el(card, 'div', 'lt-tr-empty', tr('Пусто'));
        items.forEach(line => el(card, 'div', 'lt-tr-line', line));
      } else {
        el(card, 'div', val(p.key) ? 'lt-tr-line' : 'lt-tr-empty', val(p.key) || tr('Пусто'));
      }
      return card;
    });
    if (!t.s0) {
      button(scroll, 'lt-btn lt-tr-back', tr('Назад к подготовке'), () => {
        t.p1 = null;
        this.tab = TRAIN_TABS.length - 1;
        this.changed(true);
        this.render();
      });
    }
  }

  stopSpeech() {
    this.t.s1 = Date.now();
    this.changed(true);
    this.render();
  }

  renderDone() {
    const t = this.t;
    const scroll = el(this.root, 'div', 'lt-tr-scroll');
    el(scroll, 'div', 'lt-tr-title', tr('Тренировка закончена'));
    el(scroll, 'div', 'lt-tr-lead', t.motion);
    const stats = el(scroll, 'div', 'lt-tr-stats');
    const stat = (label, from, to, limit) => {
      const row = el(stats, 'div', 'lt-tr-stat');
      el(row, 'span', 'lt-tr-statlabel', label);
      const v = el(row, 'span', 'lt-tr-statvalue', spentText(from, to, limit));
      if (to - from > limit) {
        v.classList.add('is-late');
        el(row, 'span', 'lt-tr-statnote', tr('дольше на {time}', { time: clock(Math.round((to - from - limit) / 1000)) }));
      }
    };
    stat(tr('Подготовка'), t.t0, t.p1, PREP_MS);
    stat(tr('Речь'), t.s0, t.s1, SPEECH_MS);
    const missing = missingFields(t);
    el(scroll, 'div', 'lt-tr-label', missing.length ? tr('Осталось пустым') : tr('Лист речи'));
    if (missing.length) {
      const list = el(scroll, 'ul', 'lt-tr-missing');
      missing.forEach(m => el(list, 'li', '', m));
    } else {
      el(scroll, 'div', 'lt-tr-note', tr('Все главные звенья заполнены.'));
    }
    const foot = el(this.root, 'div', 'lt-tr-foot');
    button(foot, 'lt-btn lt-tr-open', tr('Открыть заметку'), () => this.openNote());
    button(foot, 'lt-btn lt-primary lt-tr-new', tr('Новая тренировка'), () => this.restart());
  }

  iconSpan(name) {
    const span = el(null, 'span', 'lt-tr-icon');
    setIcon(span, name);
    return span;
  }

  // Раз в секунду: часы, подсказка о темпе и текущая часть речи. Поля не перерисовываются.
  tick() {
    const t = this.t;
    const r = this.refs;
    if (!t || !r.clock) return;
    const stage = this.stage();
    if (stage === 'prep') {
      const pace = trainPace(this.tab, Date.now() - t.t0);
      if (!pace) return;
      this.paint(r.clock, clock(pace.left), pace.late || pace.over);
      r.clock.setAttribute('aria-label', tr('Осталось {time} из 15 минут', { time: clock(pace.left) }));
      this.paint(r.pace, pace.text, false);
      r.pace.setCssProps({ 'display': pace.text ? '' : 'none' });
      r.tabs.forEach((b, i) => b.classList.toggle('is-due', i === pace.due && i !== this.tab));
      return;
    }
    if (stage !== 'speak') return;
    const elapsed = t.s0 ? Date.now() - t.s0 : 0;
    const over = elapsed > SPEECH_MS;
    this.paint(r.clock, t.s0 ? clock(Math.floor(elapsed / 1000)) : clock(SPEECH_MS / 1000), over);
    const part = speakPart(elapsed);
    const parts = sheetParts(t.pos);
    const now = !t.s0 ? tr('Лист речи. Встань и нажми, когда начнёшь говорить.') : over ? tr('Время вышло: заканчивай фразу.') : tr('Сейчас: {part}', { part: parts[part].title });
    this.paint(r.now, now, over);
    if (part === this.part || !t.s0) return;
    this.part = part;
    r.parts.forEach((card, i) => card.classList.toggle('is-now', i === part));
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.parts[part].scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }

  paint(node, text, late) {
    if (node.textContent !== text) node.textContent = text;
    node.classList.toggle('is-late', late);
  }
}

class TimerModal extends Modal {
  constructor(app, onPick) {
    super(app);
    this.onPick = onPick;
  }

  onOpen() {
    this.titleEl.textContent = tr('Своё время');
    let text = '';
    const save = () => {
      const sec = parseTimer(text);
      if (!sec) {
        new Notice(tr('Напиши минуты так: 7:30 или 7,5'));
        return;
      }
      this.close();
      this.onPick(sec);
    };
    new Setting(this.contentEl)
      .setName(tr('Минуты'))
      .setDesc(tr('Например, 7:30 или 7,5'))
      .addText(field => {
        field.setPlaceholder('7:30').onChange(value => { text = value; });
        field.inputEl.setAttribute('enterkeyhint', 'done');
        field.inputEl.addEventListener('keydown', e => {
          if (e.key !== 'Enter' || e.isComposing) return;
          e.preventDefault();
          save();
        });
      });
    new Setting(this.contentEl).addButton(b => b.setButtonText(tr('Поставить')).setCta().onClick(save));
  }

  onClose() { this.contentEl.empty(); }
}

class LogicTreeSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName(tr('Язык'))
      .setDesc(tr('Язык интерфейса плагина. Действует на вкладки, открытые после смены.'))
      .addDropdown(d => d
        .addOption('auto', tr('Как в Obsidian'))
        .addOption('en', 'English')
        .addOption('ru', 'Русский')
        .setValue(this.plugin.data.language || 'auto')
        .onChange(value => {
          this.plugin.data.language = value;
          this.plugin.savePrefs();
          this.plugin.applyLanguage();
          this.display();
        }));
  }
}

class LogicTreePlugin extends obsidian.Plugin {
  async onload() {
    this.data = { focus: true, tips: {}, ...(await this.loadData()) };
    // Какая вкладка была открыта в файле: помнится, пока Obsidian запущен.
    this.lastBoard = new Map();
    this.applyLanguage();
    this.addSettingTab(new LogicTreeSettingTab(this.app, this));
    this.data.training = parseTraining(this.data.training);
    this.countdown = new Countdown(validTimer(this.data.timer));
    this.awake = null;
    // Система сама снимает запрет гасить экран, когда приложение уходит в фон.
    this.registerDomEvent(activeDocument, 'visibilitychange', () => {
      if (activeDocument.visibilityState === 'visible') this.keepAwake();
    });
    this.data.recentMotions = Array.isArray(this.data.recentMotions) ? this.data.recentMotions.filter(m => typeof m === 'string') : [];
    this.registerView(VIEW_TYPE, leaf => new LogicTreeView(leaf, this));
    this.registerView(TRAIN_VIEW, leaf => new TrainerView(leaf, this));
    this.registerExtensions([EXTENSION], VIEW_TYPE);
    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.syncNav()));
    // Obsidian возвращает свою панель вместе с уходом клавиатуры, даже если блок ещё выбран.
    this.registerDomEvent(window, 'keyboardWillHide', () => this.syncNav());
    // Новое дерево прямо в нужной папке: удержать папку в списке файлов, на ПК правая кнопка мыши.
    this.registerEvent(this.app.workspace.on('file-menu', (menu, folder) => {
      if (!(folder instanceof TFolder)) return;
      menu.addItem(item => item.setTitle(tr('Новое дерево')).setIcon('network').setSection('action-primary').onClick(() => this.createTree(folder)));
    }));
    this.addRibbonIcon('network', tr('Новое дерево'), () => this.createTree());
    this.addRibbonIcon('timer', tr('Тренировка речи'), () => this.openTrainer());
    // Значок виден, когда команду ставят кнопкой на панель Obsidian: без него там знак вопроса.
    this.addCommand({ id: 'new-tree', name: tr('Новое дерево'), icon: 'network', callback: () => this.createTree() });
    this.addCommand({
      id: 'export-pdf',
      name: tr('Экспорт в PDF'),
      icon: 'file-down',
      checkCallback: checking => {
        const view = this.app.workspace.getActiveViewOfType(LogicTreeView);
        if (view && !checking) view.exportPdf();
        return Boolean(view);
      },
    });
    this.addCommand({
      id: 'speech-plan',
      name: tr('План речи'),
      icon: 'scroll-text',
      checkCallback: checking => {
        const view = this.app.workspace.getActiveViewOfType(LogicTreeView);
        if (view && !checking) view.openSpeechPlan();
        return Boolean(view);
      },
    });
    this.addCommand({
      id: 'speech-plan-all',
      name: tr('План речи всех вкладок'),
      icon: 'scroll-text',
      checkCallback: checking => {
        const view = this.app.workspace.getActiveViewOfType(LogicTreeView);
        if (view && !checking) view.openSpeechPlan(true);
        return Boolean(view);
      },
    });
    this.addCommand({ id: 'trainer', name: tr('Тренировка речи'), icon: 'timer', callback: () => this.openTrainer() });
  }

  async openTrainer() {
    const ws = this.app.workspace;
    let leaf = ws.getLeavesOfType(TRAIN_VIEW)[0];
    if (!leaf) {
      leaf = ws.getLeaf(true);
      await leaf.setViewState({ type: TRAIN_VIEW, active: true });
    }
    await ws.revealLeaf(leaf);
    // На телефоне показ вкладки не делает её активной: без этого ввод и меню ушли бы в прежнюю.
    ws.setActiveLeaf(leaf, { focus: true });
  }

  applyLanguage() {
    const obsidianLang = typeof obsidian.getLanguage === 'function' ? obsidian.getLanguage() : '';
    setLanguage(languageFor(this.data.language, obsidianLang));
  }

  onunload() {
    activeDocument.body.classList.remove('lt-nav-hidden');
    this.syncNativeNav(false);
    window.clearInterval(this.ticker);
    this.countdown.reset();
    this.keepAwake();
    if (!this.prefsTimer) return;
    window.clearTimeout(this.prefsTimer);
    this.saveData(this.data);
  }

  // На телефоне панель Obsidian прячется, пока в активном дереве что-то выбрано
  syncNav() {
    const view = this.app.workspace.getActiveViewOfType(LogicTreeView);
    const hide = Boolean(view && view.contentEl.classList.contains('lt-hide-nav'));
    activeDocument.body.classList.toggle('lt-nav-hidden', hide);
    this.syncNativeNav(hide);
  }

  // В новом интерфейсе Obsidian 1.16 панель рисует сама система, и стили её не прячут: она закрыла бы кнопки блока.
  // Поэтому её прячет тот же метод, которым Obsidian убирает панель на время ввода.
  syncNativeNav(hide) {
    const bar = this.app.mobileNavbar;
    if (!bar || !bar.hide || !bar.show || !activeDocument.body.classList.contains('has-native-chrome')) return;
    if (hide) bar.hide();
    else if (this.navAway) bar.show();
    this.navAway = hide;
  }

  savePrefs() {
    window.clearTimeout(this.prefsTimer);
    this.prefsTimer = window.setTimeout(() => {
      this.prefsTimer = null;
      this.saveData(this.data);
    }, 500);
  }

  // ---------- Таймер ----------

  toggleTimer() {
    this.countdown.toggle();
    window.clearInterval(this.ticker);
    if (this.countdown.running) this.ticker = window.setInterval(() => this.showTimer(), 250);
    this.showTimer();
    this.keepAwake();
  }

  resetTimer() {
    this.countdown.reset();
    this.showTimer();
  }

  setTimer(sec) {
    this.countdown.set(sec);
    this.data.timer = sec;
    this.savePrefs();
    this.showTimer();
  }

  showTimer() {
    if (this.countdown.ring() && navigator.vibrate) navigator.vibrate([250, 120, 250]);
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach(leaf => {
      if (leaf.view instanceof LogicTreeView) leaf.view.paintTimer();
    });
  }

  // Пока таймер идёт, экран телефона не гаснет. Где система этого не умеет, таймер просто считает дальше.
  async keepAwake() {
    try {
      if (!this.countdown.running) {
        const lock = this.awake;
        this.awake = null;
        if (lock) await lock.release();
        return;
      }
      if (this.awake && !this.awake.released) return;
      const lock = await navigator.wakeLock.request('screen');
      // Пока система отвечала, таймер могли остановить или запустить снова.
      if (this.countdown.running && !(this.awake && !this.awake.released)) this.awake = lock;
      else await lock.release();
    } catch { /* экран погаснет как обычно */ }
  }

  async createTree(where) {
    const active = this.app.workspace.getActiveFile();
    const folder = where || this.app.fileManager.getNewFileParent(active ? active.path : '');
    const base = folder.path === '/' ? '' : `${folder.path}/`;
    let n = 1;
    let path = normalizePath(`${base}${tr('Дерево {n}', { n: 1 })}.${EXTENSION}`);
    while (this.app.vault.getAbstractFileByPath(path)) {
      n += 1;
      path = normalizePath(`${base}${tr('Дерево {n}', { n })}.${EXTENSION}`);
    }
    const file = await this.app.vault.create(path, '');
    const leaf = this.app.workspace.getLeaf(true);
    await leaf.openFile(file);
    return leaf.view instanceof LogicTreeView ? leaf.view : null;
  }
}

function setLanguage(lang) {
  LANG = lang === 'ru' ? 'ru' : 'en';
  QUESTIONS = deepTr(QUESTIONS_RU);
  QUESTION_WORDS = deepTr(QUESTION_WORDS_RU);
  CRITERIA = deepTr(CRITERIA_RU);
  POSITIONS = deepTr(POSITIONS_RU);
  TRAIN_MOTIONS = LANG === 'ru' ? TRAIN_MOTIONS_RU : TRAIN_MOTIONS_EN;
  TRAIN_FOLDER = tr('Тренировки');
  TRAIN_TABS = deepTr(TRAIN_TABS_RU);
  TRAIN_FIELDS = deepTr(TRAIN_FIELDS_RU);
  ARG_FIELDS = deepTr(ARG_FIELDS_RU);
  TIP_START = tr(TIP_START_RU);
  TIP_SELECT = tr(TIP_SELECT_RU);
  HELP_LINES = deepTr(HELP_LINES_RU);
  return LANG;
}

const localizedTables = () => ({
  QUESTIONS, QUESTION_WORDS, CRITERIA, POSITIONS,
  TRAIN_MOTIONS, TRAIN_FOLDER, TRAIN_TABS, TRAIN_FIELDS, ARG_FIELDS,
  TIP_START, TIP_SELECT, HELP_LINES,
});

setLanguage('en');

module.exports = LogicTreePlugin;
Object.assign(module.exports, {
  NODE_W,
  QUESTIONS,
  questionList,
  addQuestion,
  layout,
  parseDoc,
  parseFile,
  fileText,
  addBoard,
  boardName,
  visibleIds,
  hiddenCount,
  focusIds,
  addBlock,
  splitQuestion,
  removeBlock,
  removeBranch,
  canMove,
  moveBlock,
  setSide,
  pickSize,
  blockWidth,
  wrapText,
  exportScale,
  pdfPathFor,
  buildPdf,
  speechPlan,
  allSpeechPlans,
  speechTime,
  planPathFor,
  allPlansPathFor,
  TRAIN_MOTIONS,
  motionBank,
  pickMotion,
  clock,
  parseTimer,
  timerText,
  Countdown,
  trainPace,
  speakPart,
  sheetParts,
  ideaLines,
  trainingNote,
  missingFields,
  parseTraining,
  trainingPath,
  setLanguage,
  tr,
  sameQ,
  canonQ,
  languageFor,
  localizedTables,
  EN,
});
// Таблицы меняются вместе с языком, поэтому снаружи они читаются через геттеры.
['QUESTIONS', 'QUESTION_WORDS', 'TRAIN_MOTIONS'].forEach(name => {
  Object.defineProperty(module.exports, name, { get: () => localizedTables()[name], enumerable: true, configurable: true });
});
