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
  'лавандовый шарф': 'lavender_scarf.jpg',
  'лиловая шишка': 'pinecone.jpg',
  'бумажка с золотой печатью': 'golden_seal_paper.jpg',
  'склянка озёрной воды': 'water_vial.jpg',
  'щепотка серебряной соли': 'silver_salt.jpg',
  'медальон с вырезанной лисой': 'fox_medallion.jpg',
  'латунная шестерёнка': 'gears.jpg',
  'компас времени': 'time_compass.jpg',
  'тренировочная перчатка': 'training_glove_mannequin.jpg',
  'совиное перо': 'owl_feather.jpg',
  'ржавый ключ с вензелем «О»': 'klyuch.jpg',
  'схема лестниц': 'stairs_diagram.jpg',
  'серебряная пуговица с совой': 'owl_button.jpg',
};

export const CLUE_THREADS = {
  whisper: { title: 'Шёпот и иней', desc: 'Откуда берётся мороз и чей голос зовёт по имени' },
  seventh: { title: 'Седьмой этаж', desc: 'Закрытый верхний пролёт и вырванные страницы' },
  elm: { title: 'Эльм и Орвин', desc: 'Судьба забытого ученика и тайна портрета' },
  renn: { title: 'Семья Ренн', desc: 'Старая обида, сны и семейный кулон' },
  time: { title: 'Печать времени', desc: 'Остановившиеся часы и способ вернуть их ход' },
};

export const CLUES = {
  clue_whisper_train: {
    id: 'clue_whisper_train',
    thread: 'whisper',
    title: 'Шёпот в замёрзшем вагоне',
    summary: 'В поезде стёкла затянуло инеем, лампы погасли, а в коридоре прозвучал шёпот, произнёсший имя героя. Тео испугался, и герой помог ему успокоиться.',
    image: 'train_friends.jpg',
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
    image: 'frost_tracks.jpg',
  },
  clue_door_early: {
    id: 'clue_door_early',
    thread: 'whisper',
    title: 'Предупреждение на листке',
    summary: 'Сложенный вдвое листок из учебника: «Не верь портрету на седьмом этаже».',
    image: 'library_note.jpg',
  },
  clue_stairs_rule: {
    id: 'clue_stairs_rule',
    thread: 'seventh',
    title: 'Седьмая лестница',
    summary: 'Все лестницы замка обычные и неподвижные, но седьмой пролёт ведёт к давно запертой двери, которую вычеркнули из планов.',
    image: 'seventh_stairs_note.jpg',
  },
  clue_seventh_missing: {
    id: 'clue_seventh_missing',
    thread: 'seventh',
    title: 'Пустота в хрониках',
    summary: 'В 400-страничной «Истории замка» нет ни одного абзаца о седьмом этаже.',
    image: 'elsa_chronicle.jpg',
  },
  clue_orvin_button: {
    id: 'clue_orvin_button',
    thread: 'seventh',
    title: 'Реликвия ночного коридора',
    summary: 'За гобеленом кто-то оставил знак с вензелем «О» или гербом совы.',
    image: 'owl_button.jpg',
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
    image: 'falling_frame_gallery.jpg',
  },
  clue_wooden_fox: {
    id: 'clue_wooden_fox',
    thread: 'elm',
    title: 'Деревянная лисичка',
    summary: 'Среди игрушек ученика лежит резная лисичка с тремя коготками на лапе.',
    image: 'wooden_fox_toy.jpg',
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
    image: 'dream_sketch.jpg',
  },
  clue_elsa_chronicle: {
    id: 'clue_elsa_chronicle',
    thread: 'renn',
    title: 'Вырванная страница Эльзы',
    summary: 'Эльза Ренн не была жертвой — она пропала в ночь на башне, а финал хроники вырван.',
    image: 'elsa_chronicle.jpg',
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
    image: 'golden_seal_paper.jpg',
  },
  clue_frozen_sand: {
    id: 'clue_frozen_sand',
    thread: 'time',
    title: 'Закон заморозки',
    summary: 'Надпись у шестерён: «Время нельзя остановить, его можно лишь заморозить».',
    image: 'ice_plaque.jpg',
  },
  clue_reverse_notes: {
    id: 'clue_reverse_notes',
    thread: 'time',
    title: 'Обратная мелодия',
    summary: 'Узор на раме портрета — это нотная строка; её нужно проиграть задом наперёд.',
    image: 'frame_runes.jpg',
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
    { x: 50, y: 45, label: 'Сургучная печать', text: 'На плотном конверте темнеет восковая печать с гербом четырёх зверей. Письмо явно не из обычной почты.', stat: 'wit', stageImage: 'eidemor_letter.jpg', stageCaption: 'Письмо с сургучной печатью' },
  ],
  pr1b: [
    { x: 36, y: 68, label: 'Чашка бабушки', text: 'Бабушка Агата греет ладони о фарфор: «Не верь тому, кто обещает остановить время. Я видела, чем это кончается».', speaker: 'Бабушка Агата', stageImage: 'kitchen_teacup.jpg', stageCaption: 'Фарфоровая чашка на кухне' },
    { x: 26, y: 81, label: 'Запечатанный конверт', text: 'Письмо из школы лежит на краю стола. Тёмная восковая печать с гербом четырёх зверей ещё хранит тепло дороги.', stageImage: 'eidemor_letter.jpg', stageCaption: 'Письмо с сургучной печатью' },
  ],
  pr2: [
    { x: 68, y: 52, label: 'Пыльные футляры', text: 'Старые коробки тихо шуршат. Одна сама сдвигается на край полки, словно выбирает вас.', stat: 'brave' },
    { x: 45, y: 78, label: 'Стеклянные весы', text: 'Чаша весов на секунду замирает в воздухе, хотя в лавке нет ветра.', stageImage: 'shop_scales.jpg', stageCaption: 'Застывшее равновесие весов' },
  ],
  p0: [
    { x: 24, y: 74, label: 'Чужая тележка', xIdx: 1 },
  ],
  p1: [
    { x: 62, y: 44, label: 'Платформа и пар', xIdx: 0 },
  ],
  p2: [
    { x: 69, y: 64, label: 'Тележка сладостей', xIdx: 0, guaranteed: true, stageImage: 'sweets_trolley.jpg', stageCaption: 'Тележка со сладостями' },
    { x: 84, y: 74, label: 'Беспокойная сова', xIdx: 1, stageImage: 'platform_owl_cage.jpg', stageCaption: 'Белая сова в клетке' },
    { x: 82, y: 54, label: 'Часы и табло', text: 'Обычные рейсы идут по расписанию, а путь до Эйдемора на секунду вспыхивает тёплым золотом на чёрном табло и тут же гаснет — словно только для своих.', stat: 'wit' },
  ],
  comp: [
    { x: 13, y: 12, label: 'Багажная сетка', xIdx: 0, guaranteed: true, stageImage: 'lavender_scarf.jpg', stageCaption: 'Забытый лавандовый шарф' },
    { x: 35, y: 72, label: 'Мира с книгой', xIdx: 2, clue: 'clue_seventh_missing', stageImage: 'av_mira.jpg', stageCaption: 'Мира Ольхова' },
    { x: 84, y: 67, label: 'Тео и Крошка', xIdx: 3, stageImage: 'av_theo.jpg', stageCaption: 'Тео Бриггс и Крошка' },
  ],
  train: [
    { x: 34, y: 34, label: 'Замёрзшее окно', xIdx: 1, clue: 'clue_whisper_train' },
    { x: 84, y: 67, label: 'Тео и Крошка', xIdx: 0, stageImage: 'av_theo.jpg', stageCaption: 'Тео Бриггс' },
  ],
  castle: [
    { x: 35, y: 72, label: 'Чёрная вода', xIdx: 0, stageImage: 'lake.jpg', stageCaption: 'Воды озера' },
  ],
  gate: [
    { x: 40.5, y: 60, label: 'Каменный кабан', xIdx: 0 },
  ],
  hat: [
    { x: 50, y: 16, label: 'Свод созвездий', xIdx: 0 },
    { x: 50, y: 54, label: 'Зеркало Былого', xIdx: 1, clue: 'clue_stairs_rule', stageImage: 'mirror_hall.jpg', stageCaption: 'Зеркало Былого' },
  ],
  hall: [
    { x: 22, y: 81, label: 'Стол и пудинг', xIdx: 0 },
    { x: 13, y: 46, label: 'Живые гобелены', xIdx: 1 },
  ],
  dorm: [
    { x: 28, y: 62, label: 'Ваш сундук', xIdx: 0, guaranteed: true, clue: 'clue_hourglass_seal', stageImage: 'golden_seal_paper.jpg', stageCaption: 'Золотая печать песочных часов' },
    { x: 52, y: 36, label: 'Узкое окно', xIdx: 1 },
  ],
  class0: [
    { x: 17.5, y: 24, label: 'Клетка с совой', xIdx: 0 },
    { x: 94, y: 44, label: 'Слово на доске', xIdx: 1, labelSide: 'left' },
    { x: 22.3, y: 42.5, label: 'Лиловая шишка', xIdx: 2, guaranteed: true, stageImage: 'pinecone.jpg', stageCaption: 'Лиловая шишка на подоконнике' },
    { x: 73.5, y: 26.5, label: 'Сова на шкафу', xIdx: 3, labelSide: 'left' },
    { x: 56, y: 63, label: 'Палочка на парте', xIdx: 4 },
  ],
  lib0: [
    { x: 18, y: 50, label: 'Ближний шкаф', xIdx: 0 },
    { x: 87, y: 57, label: 'Потайной корешок', lumina: true, text: 'При свете Люмины на торце дальнего шкафа золотится знак песочных часов — шкаф явно открывается!' },
  ],
  library: [
    { x: 59, y: 76, label: 'Записка на столе', clue: 'clue_door_early', text: 'Сложенный вдвое листок лежит на столе рядом с раскрытым учебником: «Не верь портрету на седьмом этаже».', stageImage: 'library_note.jpg', stageCaption: 'Сложенная записка' },
    { x: 87, y: 57, label: 'Светящийся корешок', lumina: true, text: 'Корешок книги «О часах без стрелок» пульсирует тёплым светом. За шкафом скрыта круглая комната!' },
  ],
  fl7: [
    { x: 50, y: 78, label: 'Пыль на полу', xIdx: 0, guaranteed: true, clue: 'clue_cold_frost', stageImage: 'silver_salt.jpg', stageCaption: 'Щепотка серебряной соли' },
    { x: 28, y: 56, label: 'Холодный факел', xIdx: 1, clue: 'clue_cold_frost', stageImage: 'fakel.jpg', stageCaption: 'Факел с холодным пламенем' },
    { x: 78, y: 48, label: 'Скрытая метка', lumina: true, clue: 'clue_reverse_notes', text: 'В тепле света на камне проступают четыре ноты — их зеркальное отражение совпадает с узором рамы.', stageImage: 'frame_runes.jpg', stageCaption: 'Четыре руны на раме' },
  ],
  portrait: [
    { x: 50, y: 86, label: 'Узор на раме', clue: 'clue_reverse_notes', text: 'Резьба на нижней планке рамы вовсе не случайная: четыре знака выстроены, как нотная строка.', stageImage: 'frame_runes.jpg', stageCaption: 'Четыре руны на раме' },
    { x: 22, y: 66, label: 'Замороженный край', clue: 'clue_cold_frost', text: 'Из щели за холстом тянет тем же сухим инеем, что затянул окна поезда.', stageImage: 'rama7.jpg', stageCaption: 'Рама на седьмом этаже' },
    { x: 60, y: 44, label: 'Водяной знак', lumina: true, clue: 'clue_orvin_button', text: 'На полях рамы выжжена маленькая сова с песочными часами — та самая эмблема, что на старой пуговице.', stageImage: 'owl_button.jpg', stageCaption: 'Пуговица с эмблемой совы' },
  ],
  r1: [
    { x: 33, y: 86, label: 'Смятый листок', xIdx: 0, clue: 'clue_dream_tower', stageImage: 'dream_sketch.jpg', stageCaption: 'Рисунок башни в тетради' },
  ],
  r2: [
    { x: 33, y: 84, label: 'Тетрадь Ренн', clue: 'clue_dream_tower', text: 'Сквозь неровные строки проступает фраза: «Лёд помнит имя. Башня не кончается».', stageImage: 'dream_sketch.jpg', stageCaption: 'Записи из тетради снов' },
  ],
  r4: [
    { x: 83.5, y: 56.5, label: 'Перчатка в манекене', xIdx: 1, labelSide: 'left', guaranteed: true, stageImage: 'training_glove_mannequin.jpg', stageCaption: 'Тренировочная перчатка в манекене' },
  ],
  r6: [
    { x: 74, y: 52, label: 'Совы на перилах', xIdx: 2, guaranteed: true, stageImage: 'owl_feather.jpg', stageCaption: 'Светящееся совиное перо' },
  ],
  v1: [
    { x: 6, y: 62, label: 'Одинокий огонёк', text: 'На другом берегу тёмного озера светится одинокий голубой огонёк.' },
  ],
  v1a: [
    { x: 26, y: 81, label: 'Хроника Эльзы', xIdx: 0, clue: 'clue_elsa_chronicle', stageImage: 'elsa_chronicle.jpg', stageCaption: 'Вырванная страница хроники' },
  ],
  c2a: [
    { x: 48, y: 76, label: 'Следы на инее', clue: 'clue_three_claws', text: 'Тонкие отпечатки лапы с тремя коготками тянутся прямо в галерею.', stageImage: 'frost_tracks.jpg', stageCaption: 'Трёхпалый след на инее' },
    { x: 72, y: 32, label: 'Сосульки', xIdx: 1 },
  ],
  c2g: [
    { x: 28, y: 64, label: 'Табличка под рамой', xIdx: 0, clue: 'clue_letter_e', stageImage: 'gallery.jpg', stageCaption: 'Стёртое имя ученика' },
    { x: 52, y: 52, label: 'Последняя рама', xIdx: 1, guaranteed: true, clue: 'clue_falling_frame', stageImage: 'falling_frame_gallery.jpg', stageCaption: 'Картина в раме и медальон под ней' },
  ],
  c2l: [
    { x: 48, y: 66, label: 'Ледяные ступени', xIdx: 0 },
  ],
  c2b: [
    { x: 50, y: 46, label: 'Застывшие часы', xIdx: 0, stageImage: 'clock.jpg', stageCaption: 'Застывшие песочные часы' },
    { x: 76, y: 68, label: 'Круглая ниша', lumina: true, text: 'Свет Люмины подсвечивает внутри ниши точную грань золотых песочных часов.', stageImage: 'clock.jpg', stageCaption: 'Ниша песочных часов' },
  ],
  c2m: [
    { x: 38, y: 60, label: 'Шестерёнки', xIdx: 0, guaranteed: true, stageImage: 'gears.jpg', stageCaption: 'Латунные шестерёнки' },
    { x: 72, y: 44, label: 'Табличка', xIdx: 1, clue: 'clue_frozen_sand', stageImage: 'ice_plaque.jpg', stageCaption: 'Морозная табличка зала часов' },
  ],
  c2n: [
    { x: 54, y: 76, label: 'Старые игрушки', clue: 'clue_wooden_fox', text: 'Крохотная резная лисичка с тремя коготками и деревянный меч с буквой «Э».', stageImage: 'wooden_fox_toy.jpg', stageCaption: 'Деревянная лисичка Эльма' },
  ],
  c2c: [
    { x: 21, y: 56, label: 'Голубой огонёк', text: 'Он пульсирует в такт вашему дыханию — это не ловушка, а запертый страх.' },
    { x: 66, y: 62, label: 'Лисёнок', clue: 'clue_three_claws', text: 'Он дрожит, прижимая три коготка к холодному камню, и не сводит с вас глаз.', stageImage: 'fox_cavern.jpg', stageCaption: 'Лисёнок из инея и тумана' },
  ],
  c2d: [
    { x: 50, y: 50, label: 'Ниша памяти', clue: 'clue_memory_echo', text: 'Записка «Прости, Эльм» рассыпается пылью, но образ остаётся навсегда.' },
  ],
  c3a: [
    { x: 52, y: 44, label: 'Башня над туманом', xIdx: 0 },
  ],
  sr0: [
    { x: 72, y: 72, label: 'Компас на столе', xIdx: 0, stageImage: 'time_compass.jpg', stageCaption: 'Компас времени' },
    { x: 26, y: 40, label: 'Серебряные буквы', xIdx: 1, lumina: true, text: 'Буквы складываются в подсказку: «Помни о часах — ответы короче, чем кажутся».' },
  ],
};

// Interactive door/transition hotspots rendered on TR interlude illustrations.
export const TR_HOTSPOTS = {
  'pr1b>pr2': [
    {
      x: 42.5,
      y: 66.0,
      label: 'Войти в лавку',
      action: 'enter',
      revealLabel: true,
      ariaLabel: 'Войти в лавку волшебных палочек',
      hint: 'Нажмите на дверь лавки, чтобы войти внутрь',
    },
  ],
  'corridor>vale_meet': [
    {
      x: 13.8,
      y: 50.0,
      label: 'Планка расписания',
      action: 'inspect',
      revealLabel: true,
      ariaLabel: 'Осмотреть планку расписания у двери класса',
      text: 'Старинная латунная планка с кольцом и узкими делениями часов. Лестницы в замке неподвижны, зато сама эта дверь меняет класс за порогом строго по школьному расписанию — стоит пробить новому часу, как створки отворяются уже в другой кабинет.',
      hint: 'Осмотрите планку расписания у двери или нажмите «Продолжить»',
    },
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
  'Осмотреть записку внимательно': { stat: 'wit', dc: 8, bonusDeductions: ['ded_seventh_secret'] },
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
    scenes: ['pr1'],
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
    scenes: ['vale_meet'],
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
  'Распечатать конверт': { file: 'eidemor_letter.jpg', caption: 'Письмо с гербом четырёх зверей' },
  'Рябина: горячая': { file: 'palochka.jpg', caption: 'Выбрана палочка из рябины' },
  'Ясень: тонкая': { file: 'palochka.jpg', caption: 'Выбрана палочка из ясеня' },
  'Тис: тёмная': { file: 'palochka.jpg', caption: 'Выбрана палочка из тиса' },
  'Яблоня: тёплая': { file: 'palochka.jpg', caption: 'Выбрана палочка из яблони' },
  'Осмотреть записку внимательно': { file: 'library_note.jpg', caption: 'Сложенная записка' },
  'Подойти к портрету': { file: 'rama7.jpg', caption: 'Портрет на седьмом этаже' },
  'Разгадать узор на раме': { file: 'frame_runes.jpg', caption: 'Обратная мелодия печати' },
  'Подобрать один листок': { file: 'dream_sketch.jpg', caption: 'Листок из тетради снов' },
  'Выхватить листки': { file: 'dream_sketch.jpg', caption: 'Листки Ренн' },
  'Сотворить тёплый свет': { file: 'fox_cavern.jpg', caption: 'Тёплый свет для лисёнка' },
  'Прислушаться к лисёнку': { file: 'fox_cavern.jpg', caption: 'Голос туманного лисёнка' },
  'Принять кулон': { file: 'kulon.jpeg', caption: 'Кулон-песочные часы' },
};

// Warm reunion photo overrides for final chapter endings.
export const ENDING_STAGE_IMAGES = {
  v4a: { file: 'av_grp.jpeg', caption: 'Вместе после шторма' },
  v4m: { file: 'av_grp.jpeg', caption: 'Секрет, раскрытый друзьями' },
  v4t: { file: 'av_grp.jpeg', caption: 'Маленький союзник спас день' },
};

// Shared layer configuration for Professor Vale behind the lectern (reused verbatim by class0 and lesson).
const VALE_CLASS_LAYER = {
  id: 'vale_class0',
  bgFile: 'classroom_transfig_fixed.jpg',
  sprite: 'char_vale.png',
  aspect: '347 / 764',
  animation: 'vale',
  hideShadow: true,
  xPct: 35.79,
  bottomPct: 39.45,
  heightPct: 28.0,
  anchorXPct: 50.14,
  clipPath: 'inset(0 0 51.1% 0)',
  originY: 48.9,
  filter: 'contrast(0.8) brightness(0.69) saturate(0.46) sepia(0.2)',
};

// Layered animated characters rendered inside .stage-layer strictly over clean empty backgrounds.
// Marek Kol in the duel hall (r4 player training and boss duels stay empty) + Professor Vale in class0 and lesson only.
export const SCENE_CHARACTERS = {
  r3: {
    id: 'marek_r3',
    bgFile: 'duel_hall.jpg',
    sprite: 'char_marek_r3.png',
    aspect: '308 / 767',
    animation: 'calm',
    xPct: 50,
    bottomPct: 7.5,
    heightPct: 62,
    anchorXPct: 50.8,
    shadowBottomPct: 3.2,
    shadowWidthPct: 72,
  },
  d0: {
    id: 'marek_duel',
    bgFile: 'duel_hall.jpg',
    sprite: 'char_marek_duel.png',
    aspect: '385 / 766',
    animation: 'duel',
    xPct: 50,
    bottomPct: 8.5,
    heightPct: 65,
    anchorXPct: 64.5,
    shadowBottomPct: 3.2,
    shadowWidthPct: 66,
    wandTip: { xPct: 6.49, yPct: 12.27 },
  },
  duel: {
    id: 'marek_duel',
    bgFile: 'duel_hall.jpg',
    sprite: 'char_marek_duel.png',
    aspect: '385 / 766',
    animation: 'duel',
    hideWhenBoss: true,
    xPct: 50,
    bottomPct: 8.5,
    heightPct: 65,
    anchorXPct: 64.5,
    shadowBottomPct: 3.2,
    shadowWidthPct: 66,
    wandTip: { xPct: 6.49, yPct: 12.27 },
  },
  dw: {
    id: 'marek_r3',
    bgFile: 'duel_hall.jpg',
    sprite: 'char_marek_r3.png',
    aspect: '308 / 767',
    animation: 'calm',
    xPct: 50,
    bottomPct: 7.5,
    heightPct: 62,
    anchorXPct: 50.8,
    shadowBottomPct: 3.2,
    shadowWidthPct: 72,
  },
  dl: {
    id: 'marek_duel',
    bgFile: 'duel_hall.jpg',
    sprite: 'char_marek_duel.png',
    aspect: '385 / 766',
    animation: 'duel',
    xPct: 50,
    bottomPct: 8.5,
    heightPct: 65,
    anchorXPct: 64.5,
    shadowBottomPct: 3.2,
    shadowWidthPct: 66,
    wandTip: { xPct: 6.49, yPct: 12.27 },
  },
  class0: VALE_CLASS_LAYER,
  lesson: VALE_CLASS_LAYER,
  lesson2: VALE_CLASS_LAYER,
};
