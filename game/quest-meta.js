// Rich 2026 text-quest metadata for "Тайна картины":
// - Speaker portrait mapping (using existing files in Изображения/)
// - Item artwork mapping
// - 16 mystery clues across 5 investigation threads
// - 6 combinable Deduction recipes (Evidence Board synthesis)
// - Interactive point-and-click scene hotspot coordinates (including hidden Lumina secrets)
// - Castle & Undercroft SVG map nodes and edges
// - Transparent 2d6 skill check configs

export const SPEAKERS = {
  'Бабушка Агата': 'av_agata.jpg',
  'Агата': 'av_agata.jpg',
  'Мира': 'av_mira.jpg',
  'Мира Ольхова': 'av_mira.jpg',
  'Тео': 'av_theo.jpg',
  'Тео Бриггс': 'av_theo.jpg',
  'Марек': 'av_marek.jpg',
  'Марек Колл': 'av_marek.jpg',
  'Орвин': 'av_orvin_front.jpg',
  'Кай': 'av_kai.jpeg',
  'Вайолет': 'av_violet.jpg',
  '{R}': '__RIVAL__',
  'Сосед': 'av_unk.jpg',
  'Соседка': 'av_unk.jpg',
  'Профессор Вейл': 'av_vale.jpg',
  'Библиотекарь': 'av_librarian.jpg',
  'Сова': 'av_unk.jpg',
};

export const ITEM_ART = {
  'яблочная пастила': 'sweets_trolley.jpg',
  'лиловая шишка': 'pinecone.jpg',
  'бумажка с золотой печатью': 'kartochka.png',
  'склянка озёрной воды': 'lake.jpg',
  'щепотка серебряной соли': 'kamen.jpeg',
  'медальон с вырезанной лисой': 'lisenok.jpeg',
  'латунная шестерёнка': 'gears.jpg',
  'компас времени': 'kulon.jpeg',
  'совиное перо': 'av_unk.jpg',
  'ржавый ключ с вензелем «О»': 'klyuch.jpg',
  'схема лестниц': 'shemanot.jpg',
  'серебряная пуговица с совой': 'bulavka.jpg',
};

export const CLUE_THREADS = {
  whisper: { title: 'Шёпот и иней', desc: 'Откуда берётся мороз и чей голос зовёт по имени' },
  seventh: { title: 'Седьмой этаж', desc: 'Скрытая география лестниц и вырванные страницы' },
  elm: { title: 'Эльм и Орвин', desc: 'Судьба забытого ученика и тайна портрета' },
  renn: { title: 'Семья Ренн', desc: 'Старая обида, сны и семейный кулон' },
  time: { title: 'Печать времени', desc: 'Остановившиеся часы и способ вернуть их ход' },
};

export const CLUES = {
  clue_whisper_train: {
    id: 'clue_whisper_train',
    thread: 'whisper',
    title: 'Шёпот в замёрзшем вагоне',
    summary: 'Иней на полу сложил слово «Скоро», а холод тянул из пустого последнего купе.',
    image: 'train.jpg',
  },
  clue_cold_frost: {
    id: 'clue_cold_frost',
    thread: 'whisper',
    title: 'Неживой холод рамы',
    summary: 'Факелы на седьмом этаже горят холодным светом, а за портретом тянет тем же инеем, что в поезде.',
    image: 'fakel.jpg',
  },
  clue_three_claws: {
    id: 'clue_three_claws',
    thread: 'whisper',
    title: 'След с тремя когтями',
    summary: 'На инее видны маленькие лисьи следы — но ровно с тремя коготками.',
    image: 'lisenok.jpeg',
  },
  clue_door_early: {
    id: 'clue_door_early',
    thread: 'whisper',
    title: 'Предупреждение на листке',
    summary: 'Записка написана вашим почерком чернилами из серебряной соли: «Он лжёт про дверь».',
    image: 'zapiska.jpeg',
  },
  clue_stairs_rule: {
    id: 'clue_stairs_rule',
    thread: 'seventh',
    title: 'Седьмая лестница',
    summary: 'Лестницы замка меняют маршрут, но седьмая всегда возвращается в одну точку.',
    image: 'stairs.jpg',
  },
  clue_seventh_missing: {
    id: 'clue_seventh_missing',
    thread: 'seventh',
    title: 'Пустота в хрониках',
    summary: 'В 400-страничной «Истории замка» нет ни одного абзаца о седьмом этаже.',
    image: 'dnevnik.jpg',
  },
  clue_orvin_button: {
    id: 'clue_orvin_button',
    thread: 'seventh',
    title: 'Реликвия ночного коридора',
    summary: 'За гобеленом кто-то оставил знак с вензелем «О» или гербом совы.',
    image: 'bulavka.jpg',
  },
  clue_letter_e: {
    id: 'clue_letter_e',
    thread: 'elm',
    title: 'Буква «Э» подо льдом',
    summary: 'На табличке лучшего ученика стёрли имя, осталась только первая буква «Э».',
    image: 'gallery.jpg',
  },
  clue_falling_frame: {
    id: 'clue_falling_frame',
    thread: 'elm',
    title: 'Портрет падения',
    summary: 'На последней картине галереи башня, падающий мальчик и Орвин с поднятой палочкой.',
    image: 'rama7.jpg',
  },
  clue_wooden_fox: {
    id: 'clue_wooden_fox',
    thread: 'elm',
    title: 'Деревянная лисичка',
    summary: 'Среди игрушек ученика лежит резная лисичка с тремя коготками на лапе.',
    image: 'lisenok.jpeg',
  },
  clue_memory_echo: {
    id: 'clue_memory_echo',
    thread: 'elm',
    title: 'Застывшее воспоминание',
    summary: 'Орвин пытался остановить падение Эльма, но страх расколол память о том дне надвое.',
    image: 'cave.jpg',
  },
  clue_dream_tower: {
    id: 'clue_dream_tower',
    thread: 'renn',
    title: 'Тетрадь снов Ренн',
    summary: 'На смятых листках башня с падающей точкой и фраза «лёд помнит имя».',
    image: 'listok.png',
  },
  clue_elsa_chronicle: {
    id: 'clue_elsa_chronicle',
    thread: 'renn',
    title: 'Вырванная страница Эльзы',
    summary: 'Эльза Ренн не была жертвой — она пропала в ночь на башне, а финал хроники вырван.',
    image: 'reestr.jpeg',
  },
  clue_pendant_chill: {
    id: 'clue_pendant_chill',
    thread: 'renn',
    title: 'Ледяной кулон-часы',
    summary: 'Подарок Ренн заметно холодит кожу и пульсирует сильнее рядом с седьмым этажом.',
    image: 'kulon.jpeg',
  },
  clue_hourglass_seal: {
    id: 'clue_hourglass_seal',
    thread: 'time',
    title: 'Знак песочных часов',
    summary: 'Золотая печать из сундука совпадает с нишей в зале застывших часов.',
    image: 'clock.jpg',
  },
  clue_frozen_sand: {
    id: 'clue_frozen_sand',
    thread: 'time',
    title: 'Закон заморозки',
    summary: 'Надпись у шестерён: «Время нельзя остановить, его можно лишь заморозить».',
    image: 'gears.jpg',
  },
  clue_reverse_notes: {
    id: 'clue_reverse_notes',
    thread: 'time',
    title: 'Обратная мелодия',
    summary: 'Узор на раме портрета — это нотная строка; её нужно проиграть задом наперёд.',
    image: 'shemanot.jpg',
  },
};

export const DEDUCTIONS = [
  {
    id: 'ded_train_frost',
    title: 'Холод родом из памяти',
    pair: ['clue_whisper_train', 'clue_cold_frost'],
    summary: 'Иней в поезде и лёд за рамой Орвина — одно и то же заклинание, тянущееся из прошлого.',
    bonus: { wit: 1 },
    bonusLabel: '+1 к проверкам Ума',
  },
  {
    id: 'ded_seventh_secret',
    title: 'Скрытая история этажа',
    pair: ['clue_stairs_rule', 'clue_seventh_missing'],
    summary: 'Седьмой этаж вырезан из хроник намеренно — ищите подсказку в потайной секции библиотеки.',
    bonus: { cunning: 1 },
    bonusLabel: '+1 к проверкам Хитрости',
  },
  {
    id: 'ded_elm_name',
    title: 'Светлая память Эльма',
    pair: ['clue_letter_e', 'clue_wooden_fox'],
    summary: 'Туманный лисёнок с тремя когтями — осколок живой памяти ученика Эльма.',
    bonus: { kind: 1 },
    bonusLabel: '+1 к проверкам Доброты',
  },
  {
    id: 'ded_orvin_guilt',
    title: 'Не убийство, а ужас',
    pair: ['clue_falling_frame', 'clue_memory_echo'],
    summary: 'Орвин не погубил ученика — он в отчаянии запер сам миг падения вместе со своим страхом.',
    bonus: { brave: 1 },
    bonusLabel: '+1 к проверкам Храбрости',
  },
  {
    id: 'ded_elsa_twist',
    title: 'Страх потери Ренн',
    pair: ['clue_dream_tower', 'clue_elsa_chronicle'],
    summary: 'Записка Эльзы говорит о прощании, а не о мести. Ренн боится потерять близких.',
    bonus: { kind: 1 },
    bonusLabel: '+1 к пониманию Ренн',
  },
  {
    id: 'ded_time_key',
    title: 'Ключ от времени',
    pair: ['clue_hourglass_seal', 'clue_frozen_sand'],
    summary: 'Песок часов тронется, если вернуть застывшее мгновение в ход через знак часов.',
    bonus: { wit: 1 },
    bonusLabel: '+1 к загадкам времени',
  },
];

// Coordinates are percentage (x, y) over the scene stage artwork.
// `lumina: true` pins stay dim/hidden until the player toggles the Lumina lantern mode!
export const HOTSPOTS = {
  pr0: [
    { x: 46, y: 56, label: 'Окно и сова', text: 'На стекле застыло крошечное пятнышко инея — в середине августа. Снаружи сидит сова с плотным конвертом.', stat: 'wit', stageImage: 'window_owl_frost.jpg', stageCaption: 'Иней и сова за окном' },
    { x: 18, y: 52, label: 'Тёплая лампа', text: 'Лампа на полке мягко освещает мансарду. Снизу из кухни тянет корицей и яблочным пирогом бабушки Агаты.', stat: 'kind' },
  ],
  pr1: [
    { x: 50, y: 45, label: 'Сургучная печать', clue: 'clue_hourglass_seal', text: 'На плотном конверте блестит сургучная печать с гербом совы и тонким узором песочных часов. Письмо явно не из обычной почты.', stat: 'wit', stageImage: 'kartochka.png', stageCaption: 'Письмо с сургучной печатью' },
  ],
  pr1b: [
    { x: 25, y: 67, label: 'Чашка бабушки', text: 'Бабушка Агата греет ладони о фарфор: «Не верь тому, кто обещает остановить время. Я видела, чем это кончается».', speaker: 'Бабушка Агата', stageImage: 'kitchen_teacup.jpg', stageCaption: 'Фарфоровая чашка на кухне' },
    { x: 25, y: 81, label: 'Запечатанный конверт', text: 'Письмо из школы лежит на краю стола. Восковая печать ещё хранит тепло дороги.', clue: 'clue_hourglass_seal', stageImage: 'kartochka.png', stageCaption: 'Письмо с печатью совы' },
  ],
  pr2: [
    { x: 68, y: 52, label: 'Пыльные футляры', text: 'Старые коробки тихо шуршат. Одна сама сдвигается на край полки, словно выбирает вас.', stat: 'brave', stageImage: 'palochka.jpg', stageCaption: 'Первая волшебная палочка' },
    { x: 45, y: 78, label: 'Стеклянные весы', text: 'Чаша весов на секунду замирает в воздухе, хотя в лавке нет ветра.', clue: 'clue_frozen_sand', stageImage: 'shop_scales.jpg', stageCaption: 'Застывшее равновесие весов' },
  ],
  p0: [
    { x: 48, y: 46, label: 'Кирпичная колонна', xIdx: 0 },
    { x: 24, y: 74, label: 'Чужая тележка', xIdx: 1 },
  ],
  p1: [
    { x: 62, y: 44, label: 'Платформа и пар', xIdx: 0 },
  ],
  p2: [
    { x: 69, y: 64, label: 'Тележка сладостей', xIdx: 0, guaranteed: true, stageImage: 'sweets_trolley.jpg', stageCaption: 'Тележка со сладостями' },
    { x: 84, y: 74, label: 'Беспокойная сова', xIdx: 1, stageImage: 'platform_owl_cage.jpg', stageCaption: 'Белая сова в клетке' },
    { x: 62, y: 28, label: 'Часы и табло', text: 'Обычные рейсы идут по расписанию, а путь до Эйдемора на секунду вспыхивает тёплым золотом на чёрном табло и тут же гаснет — словно только для своих.', stat: 'wit', stageImage: 'station_board.jpg', stageCaption: 'Вокзальные часы и табло' },
  ],
  comp: [
    { x: 52, y: 22, label: 'Багажная сетка', xIdx: 0, guaranteed: true, stageImage: 'sunduk.png', stageCaption: 'Багаж первокурсника' },
    { x: 28, y: 66, label: 'Книга Миры', xIdx: 2, clue: 'clue_seventh_missing', stageImage: 'dnevnik.jpg', stageCaption: 'Страницы школьной хроники' },
    { x: 74, y: 58, label: 'Поговорить с друзьями', xIdx: 3 },
  ],
  train: [
    { x: 50, y: 42, label: 'Замёрзшее окно', xIdx: 1, clue: 'clue_whisper_train', stageImage: 'train.jpg', stageCaption: 'Иней на стекле купе' },
    { x: 22, y: 70, label: 'Поговорить с Тео', xIdx: 0, stageImage: 'av_theo.jpg', stageCaption: 'Тео Бриггс' },
  ],
  castle: [
    { x: 62, y: 32, label: 'Окна башен', xIdx: 1 },
    { x: 35, y: 72, label: 'Чёрная вода', xIdx: 0, clue: 'clue_whisper_train', stageImage: 'lake.jpg', stageCaption: 'Воды у пристани' },
  ],
  gate: [
    { x: 30, y: 48, label: 'Каменный кабан', xIdx: 0 },
    { x: 70, y: 78, label: 'Озёрная вода', xIdx: 2, guaranteed: true, stageImage: 'lake.jpg', stageCaption: 'Озёрная вода' },
  ],
  hat: [
    { x: 50, y: 22, label: 'Свод созвездий', xIdx: 0 },
    { x: 52, y: 58, label: 'Рама зеркала', xIdx: 1, clue: 'clue_stairs_rule' },
  ],
  hall: [
    { x: 46, y: 74, label: 'Стол и пудинг', xIdx: 0 },
    { x: 74, y: 42, label: 'Живые гобелены', xIdx: 1 },
  ],
  dorm: [
    { x: 28, y: 74, label: 'Ваш сундук', xIdx: 0, guaranteed: true, clue: 'clue_hourglass_seal', stageImage: 'sunduk.png', stageCaption: 'Дно сундука первокурсника' },
    { x: 52, y: 36, label: 'Узкое окно', xIdx: 1 },
  ],
  class0: [
    { x: 18, y: 30, label: 'Клетка с совой', xIdx: 0 },
    { x: 91, y: 46, label: 'Доска', xIdx: 1 },
    { x: 32, y: 62, label: 'Лиловая шишка', xIdx: 2, guaranteed: true, stageImage: 'pinecone.jpg', stageCaption: 'Лиловая шишка у окна' },
  ],
  lib0: [
    { x: 28, y: 46, label: 'Ближний шкаф', xIdx: 0 },
    { x: 68, y: 66, label: 'Каталог карточек', xIdx: 2, clue: 'clue_seventh_missing', stageImage: 'reestr.jpeg', stageCaption: 'Архивный реестр' },
    { x: 84, y: 38, label: 'Потайной корешок', lumina: true, text: 'При свете Люмины на торце дальнего шкафа золотится знак песочных часов — шкаф явно открывается!' },
  ],
  library: [
    { x: 50, y: 58, label: 'Записка на столе', clue: 'clue_door_early', text: 'Чернила серебряной соли едва блестят. Почерк подозрительно похож на ваш собственный.', stageImage: 'zapiska.jpeg', stageCaption: 'Записка серебряной солью' },
    { x: 82, y: 38, label: 'Светящийся корешок', lumina: true, text: 'Корешок книги «О часах без стрелок» пульсирует тёплым светом. За шкафом скрыта круглая комната!' },
  ],
  fl7: [
    { x: 50, y: 78, label: 'Пыль на полу', xIdx: 0, guaranteed: true, clue: 'clue_cold_frost' },
    { x: 24, y: 44, label: 'Холодный факел', xIdx: 1, clue: 'clue_cold_frost', stageImage: 'fakel.jpg', stageCaption: 'Факел с холодным пламенем' },
    { x: 78, y: 48, label: 'Скрытая метка', lumina: true, clue: 'clue_reverse_notes', text: 'В тепле света на камне проступают четыре ноты — их зеркальное отражение совпадает с узором рамы.', stageImage: 'noty.png', stageCaption: 'Нотная метка на камне' },
  ],
  portrait: [
    { x: 42, y: 46, label: 'Узор на раме', clue: 'clue_reverse_notes', text: 'Резьба на раме вовсе не случайная: четыре знака выстроены, как нотная строка.', stageImage: 'shemanot.jpg', stageCaption: 'Схема обратной мелодии' },
    { x: 24, y: 66, label: 'Замороженный край', clue: 'clue_cold_frost', text: 'Из щели за холстом тянет тем же сухим инеем, что затянул окна поезда.', stageImage: 'rama7.jpg', stageCaption: 'Рама на седьмом этаже' },
    { x: 76, y: 54, label: 'Водяной знак', lumina: true, clue: 'clue_orvin_button', text: 'На полях рамы выжжена маленькая сова с песочными часами — та самая эмблема, что на старой пуговице.', stageImage: 'bulavka.jpg', stageCaption: 'Эмблема совы на раме' },
  ],
  r1: [
    { x: 42, y: 72, label: 'Смятый листок', xIdx: 0, clue: 'clue_dream_tower', stageImage: 'listok.png', stageCaption: 'Вырванный листок' },
    { x: 72, y: 46, label: 'Нашивка Марека', xIdx: 1, stageImage: 'av_marek.jpg', stageCaption: 'Марек Колл' },
  ],
  r2: [
    { x: 54, y: 54, label: 'Тетрадь Ренн', clue: 'clue_dream_tower', text: 'Сквозь неровные строки проступает фраза: «Лёд помнит имя. Башня не кончается».', stageImage: 'listok.png', stageCaption: 'Записи из тетради снов' },
  ],
  r4: [
    { x: 64, y: 56, label: 'Манекены', xIdx: 1, guaranteed: true },
  ],
  r6: [
    { x: 70, y: 34, label: 'Совы на перилах', xIdx: 1, guaranteed: true, stageImage: '__RIVAL__', stageCaption: 'Разговор у совятни' },
  ],
  v1: [
    { x: 50, y: 58, label: 'Одинокий огонёк', clue: 'clue_pendant_chill', text: 'Серебряный кулон в форме часов будто резонирует с огоньком на другом берегу.', stageImage: 'kulon.jpeg', stageCaption: 'Кулон-песочные часы' },
  ],
  v1a: [
    { x: 48, y: 62, label: 'Хроника Эльзы', xIdx: 0, clue: 'clue_elsa_chronicle', stageImage: 'reestr.jpeg', stageCaption: 'Страница о пропаже' },
  ],
  c2a: [
    { x: 46, y: 74, label: 'Следы на инее', clue: 'clue_three_claws', text: 'Тонкие отпечатки лапы с тремя коготками тянутся прямо в галерею.', stageImage: 'lisenok.jpeg', stageCaption: 'Трёхпалый след на инее' },
    { x: 72, y: 32, label: 'Сосульки', xIdx: 1 },
  ],
  c2g: [
    { x: 28, y: 64, label: 'Табличка под рамой', xIdx: 0, clue: 'clue_letter_e', stageImage: 'gallery.jpg', stageCaption: 'Стёртое имя ученика' },
    { x: 56, y: 48, label: 'Последняя рама', xIdx: 1, guaranteed: true, clue: 'clue_falling_frame', stageImage: 'rama7.jpg', stageCaption: 'Картина падения' },
  ],
  c2l: [
    { x: 48, y: 66, label: 'Ледяные ступени', xIdx: 0 },
  ],
  c2b: [
    { x: 50, y: 46, label: 'Застывшие часы', xIdx: 0, clue: 'clue_frozen_sand', stageImage: 'clock.jpg', stageCaption: 'Застывшие песочные часы' },
    { x: 76, y: 68, label: 'Круглая ниша', lumina: true, clue: 'clue_hourglass_seal', text: 'Свет Люмины подсвечивает внутри ниши точную грань золотых песочных часов.', stageImage: 'clock.jpg', stageCaption: 'Ниша песочных часов' },
  ],
  c2m: [
    { x: 38, y: 60, label: 'Шестерёнки', xIdx: 0, guaranteed: true, stageImage: 'gears.jpg', stageCaption: 'Латунные шестерёнки' },
    { x: 72, y: 44, label: 'Табличка', xIdx: 1, clue: 'clue_frozen_sand', stageImage: 'kamen.jpeg', stageCaption: 'Каменная табличка' },
  ],
  c2n: [
    { x: 64, y: 68, label: 'Старые игрушки', clue: 'clue_wooden_fox', text: 'Крохотная резная лисичка с тремя коготками и деревянный меч с буквой «Э».', stageImage: 'lisenok.jpeg', stageCaption: 'Деревянная лисичка Эльма' },
  ],
  c2c: [
    { x: 64, y: 52, label: 'Голубой огонёк', clue: 'clue_memory_echo', text: 'Он пульсирует в такт вашему дыханию — это не ловушка, а запертый страх.' },
    { x: 76, y: 73, label: 'Лисёнок', clue: 'clue_three_claws', text: 'Он дрожит, прижимая три коготка к холодному камню, и не сводит с вас глаз.', stageImage: 'fox_cavern.jpg', stageCaption: 'Лисёнок из инея и тумана' },
  ],
  c2d: [
    { x: 50, y: 50, label: 'Ниша памяти', clue: 'clue_memory_echo', text: 'Записка «Прости, Эльм» рассыпается пылью, но образ остаётся навсегда.' },
  ],
  c3a: [
    { x: 52, y: 44, label: 'Башня над туманом', xIdx: 0 },
  ],
  c3b: [
    { x: 54, y: 48, label: 'Пустая рама рядом', xIdx: 1, stageImage: 'rama7.jpg', stageCaption: 'Пустая рама' },
  ],
  sr0: [
    { x: 72, y: 72, label: 'Компас на столе', xIdx: 0, stageImage: 'kulon.jpeg', stageCaption: 'Компас времени' },
    { x: 26, y: 40, label: 'Серебряные буквы', xIdx: 1, lumina: true, text: 'Буквы складываются в подсказку: «Помни о часах — ответы короче, чем кажутся».' },
  ],
};

// Transparent 2d6 skill checks attached to specific choice labels (prefix/substring match).
export const SKILL_CHECKS = {
  'По узору инея вычислить': { stat: 'wit', dc: 7, bonusDeductions: ['ded_train_frost'] },
  'Заметить, что змей тянется': { stat: 'wit', dc: 7 },
  'Хлопнуть чёрную петлю': { stat: 'brave', dc: 7 },
  'Подкинуть за борт чужую': { stat: 'cunning', dc: 7 },
  'Повторить медленно, разбирая': { stat: 'wit', dc: 7 },
  'Рискнуть и добавить свой взмах': { stat: 'brave', dc: 8 },
  'Незаметно взять готовую иглу': { stat: 'cunning', dc: 8 },
  'Изучить чернила и почерк': { stat: 'wit', dc: 8, bonusDeductions: ['ded_seventh_secret'] },
  'Принять сделку и поторговаться': { stat: 'cunning', dc: 9 },
  'Вызвать Орвина на дуэль': { stat: 'brave', dc: 9, bonusDeductions: ['ded_orvin_guilt'] },
  'Громко сообщить, что идёт профессор': { stat: 'wit', dc: 7 },
  'Выхватить листки и встать': { stat: 'brave', dc: 7 },
  'Рассказать, что вы знаете об Эльме': { stat: 'wit', dc: 8, bonusDeductions: ['ded_elm_name', 'ded_orvin_guilt'] },
  'Выбить палочку из руки': { stat: 'brave', dc: 8 },
  'Просчитать, как колёса': { stat: 'wit', dc: 8, bonusDeductions: ['ded_time_key'] },
  'Налечь на рычаг': { stat: 'brave', dc: 8 },
  'Рассказать всё как было': { stat: 'wit', dc: 8, bonusDeductions: ['ded_orvin_guilt'] },
  'Предложить сделку: вы берёте': { stat: 'cunning', dc: 9, bonusDeductions: ['ded_elsa_twist'] },
};

// Interactive SVG Castle & Undercroft Map coordinates (viewBox 0 0 680 390)
export const MAP_NODES = [
  { id: 'pr0', label: 'Дом Агаты', x: 76, y: 80, zone: 'Пролог' },
  { id: 'pr2', label: 'Лавка палочек', x: 168, y: 80, zone: 'Пролог' },
  { id: 'p0', label: 'Кингс-Кросс', x: 266, y: 80, zone: 'Дорога' },
  { id: 'comp', label: 'Экспресс', x: 374, y: 80, zone: 'Дорога' },
  { id: 'gate', label: 'Ворота и озеро', x: 486, y: 80, zone: 'Замок' },
  { id: 'hall', label: 'Большой зал', x: 586, y: 120, zone: 'Замок' },

  { id: 'dorm', label: 'Спальня', x: 486, y: 186, zone: 'Замок' },
  { id: 'class0', label: 'Класс Вейл', x: 374, y: 186, zone: 'Замок' },
  { id: 'lib0', label: 'Библиотека', x: 266, y: 186, zone: 'Замок' },
  { id: 'sr0', label: 'Тайный зал', x: 146, y: 186, zone: 'Секрет', secret: true },
  { id: 'fl7', label: 'Седьмой этаж', x: 266, y: 262, zone: 'Тайна' },
  { id: 'portrait', label: 'Портрет Орвина', x: 374, y: 262, zone: 'Тайна' },

  { id: 'r1', label: 'Двор под аркой', x: 486, y: 262, zone: 'Глава 2' },
  { id: 'r3', label: 'Зал дуэлей', x: 586, y: 262, zone: 'Глава 2' },

  { id: 'c2a', label: 'Ледяной ход', x: 146, y: 334, zone: 'Подземелье' },
  { id: 'c2g', label: 'Галерея', x: 256, y: 334, zone: 'Подземелье' },
  { id: 'c2b', label: 'Зал часов', x: 374, y: 334, zone: 'Подземелье' },
  { id: 'c2m', label: 'Шестерёнки', x: 486, y: 334, zone: 'Подземелье' },
  { id: 'c2c', label: 'Пещера лисёнка', x: 586, y: 334, zone: 'Подземелье' },
];

export const MAP_EDGES = [
  ['pr0', 'pr2'], ['pr2', 'p0'], ['p0', 'comp'], ['comp', 'gate'], ['gate', 'hall'],
  ['hall', 'dorm'], ['dorm', 'class0'], ['class0', 'lib0'], ['lib0', 'sr0'],
  ['lib0', 'fl7'], ['fl7', 'portrait'], ['portrait', 'r1'], ['r1', 'r3'],
  ['portrait', 'c2a'], ['c2a', 'c2g'], ['c2g', 'c2b'], ['c2b', 'c2m'], ['c2m', 'c2c'],
];

// First-meeting character introduction cards shown briefly over the stage.
export const CHARACTER_INTROS = [
  {
    id: 'agata',
    name: 'Бабушка Агата',
    role: 'Хранительница старой тайны',
    avatar: 'av_agata.jpg',
    scenes: ['pr1', 'pr1b'],
  },
  {
    id: 'mira',
    name: 'Мира Ольхова',
    role: 'Начитанная соседка по купе',
    avatar: 'av_mira.jpg',
    scenes: ['comp'],
  },
  {
    id: 'theo',
    name: 'Тео Бриггс',
    role: 'Друг с белой мышью Крошкой',
    avatar: 'av_theo.jpg',
    scenes: ['comp'],
  },
  {
    id: 'vale',
    name: 'Профессор Вейл',
    role: 'Наставница трансфигурации',
    avatar: 'av_vale.jpg',
    scenes: ['class0'],
  },
  {
    id: 'librarian',
    name: 'Библиотекарь',
    role: 'Страж запретных полок',
    avatar: 'av_librarian.jpg',
    scenes: ['lib0'],
  },
  {
    id: 'orvin',
    name: 'Орвин',
    role: 'Узник портрета на седьмом',
    avatar: 'av_orvin_front.jpg',
    scenes: ['portrait', 'c2a'],
  },
  {
    id: 'rival',
    name: '{R} Ренн',
    role: 'Факультет «Тис» · скрывает сны',
    avatar: '__RIVAL__',
    scenes: ['r1', 'r2'],
  },
  {
    id: 'marek',
    name: 'Марек Колл',
    role: 'Дуэлянт из старших классов',
    avatar: 'av_marek.jpg',
    scenes: ['r3', 'r4', 'd0'],
  },
];

// Action-triggered stage photo swaps shown briefly or during scene interludes.
export const CHOICE_STAGE_CUES = {
  'Распечатать конверт': { file: 'kartochka.png', caption: 'Письмо с печатью совы' },
  'Рябина: горячая': { file: 'palochka.jpg', caption: 'Выбрана палочка из рябины' },
  'Ясень: тонкая': { file: 'palochka.jpg', caption: 'Выбрана палочка из ясеня' },
  'Тис: тёмная': { file: 'palochka.jpg', caption: 'Выбрана палочка из тиса' },
  'Яблоня: тёплая': { file: 'palochka.jpg', caption: 'Выбрана палочка из яблони' },
  'Изучить чернила и почерк': { file: 'zapiska.jpeg', caption: 'Чернила серебряной соли' },
  'Подойти к портрету': { file: 'rama7.jpg', caption: 'Портрет на седьмом этаже' },
  'Разгадать узор на раме': { file: 'noty.png', caption: 'Обратная мелодия печати' },
  'Подобрать один листок': { file: 'listok.png', caption: 'Листок из тетради снов' },
  'Выхватить листки': { file: 'listok.png', caption: 'Листки Ренн' },
  'Сотворить тёплый свет': { file: 'lisenok.jpeg', caption: 'Тёплый свет для лисёнка' },
  'Прислушаться к лисёнку': { file: 'lisenok.jpeg', caption: 'Голос туманного лисёнка' },
  'Принять кулон': { file: 'kulon.jpeg', caption: 'Кулон-песочные часы' },
};

// Warm reunion photo overrides for final chapter endings.
export const ENDING_STAGE_IMAGES = {
  v4a: { file: 'av_grp.jpeg', caption: 'Вместе после шторма' },
  v4m: { file: 'av_grp.jpeg', caption: 'Секрет, раскрытый друзьями' },
  v4t: { file: 'av_grp.jpeg', caption: 'Маленький союзник спас день' },
};

