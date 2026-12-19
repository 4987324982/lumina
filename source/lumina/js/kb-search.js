// LUMINA — гибридный поиск: синонимы, транслит, исправление опечаток, кэш
(function () {
  'use strict';
  var K = window.LuminaKnowledge;
  if (!K || !K.articles) return;
  var baseMatchAll = K.matchAll, baseSuggest = K.suggest;

  // словарь синонимов и сокращений (запрос -> каноническое слово)
  var SYN = {
    'комп': 'компьютер', 'компьютер': 'компьютер', 'пк': 'компьютер', 'ноут': 'ноутбук', 'ноутбук': 'ноутбук',
    'тел': 'телефон', 'смартфон': 'смартфон', 'мобильник': 'телефон', 'айфон': 'iphone', 'андроид': 'android',
    'инет': 'интернет', 'сеть': 'интернет', 'вайфай': 'wi fi', 'вифи': 'wi fi', 'вай фай': 'wi fi',
    'прог': 'программа', 'прога': 'программа', 'программирование': 'программирование', 'кодинг': 'программирование', 'кодить': 'программирование',
    'питон': 'python', 'пайтон': 'python', 'джава': 'java', 'джаваскрипт': 'javascript', 'жабаскрипт': 'javascript',
    'сишарп': 'csharp', 'си плюс плюс': 'c++', 'плюсы': 'c++','пхп': 'php', 'голанг': 'go', 'го': 'go', 'раст': 'rust',
    'бд': 'база данных', 'бдшка': 'база данных', 'база': 'база данных', 'скул': 'sql', 'скл': 'sql', 'mysql': 'mysql', 'постгрес': 'postgresql', 'постгре': 'postgresql',
    'гит': 'git', 'гитхаб': 'github', 'ос': 'операционная система', 'виндовс': 'windows', 'винда': 'windows', 'линукс': 'linux', 'убунту': 'linux',
    'ии': 'искусственный интеллект', 'нейронка': 'нейросеть', 'нейросети': 'нейросеть', 'нейросетка': 'нейросеть', 'чатжпт': 'chatgpt', 'чат гпт': 'chatgpt', 'жпт': 'gpt', 'жипити': 'gpt',
    'клод': 'claude', 'джемини': 'gemini', 'дипсик': 'deepseek', 'алиса': 'алиса', 'гигачат': 'gigachat',
    'авто': 'автомобиль', 'машина': 'автомобиль', 'тачка': 'автомобиль', 'электрокар': 'электромобиль', 'электромашина': 'электромобиль',
    'велик': 'велосипед', 'мотик': 'мотоцикл', 'метро': 'метрополитен', 'самолёт': 'самолёт', 'самолет': 'самолёт', 'поезд': 'поезд',
    'кот': 'кошка', 'котик': 'кошка', 'кошка': 'кошка', 'пёс': 'собака', 'пес': 'собака', 'собака': 'собака', 'собачка': 'собака',
    'доктор': 'врач', 'врач': 'врач', 'медик': 'врач', 'лекарство': 'лекарство', 'таблетки': 'лекарство', 'темп': 'температура',
    'простуда': 'простуда', 'орви': 'простуда', 'грипп': 'грипп', 'ковид': 'коронавирус', 'корона': 'коронавирус',
    'давление': 'давление', 'гипертония': 'гипертония', 'аллергия': 'аллергия', 'голова': 'головная боль', 'болит голова': 'головная боль',
    'живот': 'живот', 'болит живот': 'болит живот', 'зуб': 'зубы', 'зубы': 'зубы', 'стоматолог': 'стоматолог', 'окулист': 'зрение',
    'зрение': 'зрение', 'глаза': 'зрение', 'уши': 'слух', 'слух': 'слух', 'кожа': 'кожа', 'прыщи': 'акне', 'акне': 'акне',
    'алкоголь': 'алкоголь', 'спирт': 'алкоголь', 'сигареты': 'курение', 'курить': 'курение', 'вейп': 'вейп', 'наркотики': 'зависимость',
    'деньги': 'деньги', 'бабки': 'деньги', 'бабло': 'деньги', 'кэш': 'наличные', 'наличка': 'наличные', 'зарплата': 'зарплата', 'зп': 'зарплата',
    'налог': 'налоги', 'налоги': 'налоги', 'ндфл': 'ндфл', 'ндс': 'ндс', 'вычет': 'налоговый вычет', 'декларация': 'налоговая декларация',
    'кредит': 'кредит', 'займ': 'микрозайм', 'ипотека': 'ипотека', 'вклад': 'вклад', 'депозит': 'вклад', 'акции': 'акции', 'облигации': 'облигации',
    'крипта': 'криптовалюта', 'биток': 'биткоин', 'биткоин': 'биткоин', 'блокчейн': 'блокчейн', 'инвест': 'инвестиции', 'инвестиции': 'инвестиции',
    'работа': 'работа', 'резюме': 'резюме', 'собесед': 'собеседование', 'собеседование': 'собеседование', 'вакансия': 'вакансия', 'уволиться': 'увольнение',
    'учёба': 'учёба', 'учеба': 'учёба', 'экзамен': 'экзамен', 'егэ': 'егэ', 'огэ': 'огэ', 'вуз': 'вуз', 'универ': 'вуз', 'институт': 'вуз',
    'школа': 'школа', 'урок': 'урок', 'домашка': 'домашнее задание', 'дз': 'домашнее задание',
    'сон': 'сон', 'спать': 'сон', 'бессонница': 'бессонница', 'устал': 'усталость', 'усталость': 'усталость', 'стресс': 'стресс', 'тревога': 'тревога',
    'депрессия': 'депрессия', 'паника': 'паническая атака', 'выгорание': 'эмоциональное выгорание',
    'еда': 'питание', 'питание': 'питание', 'диета': 'питание', 'похудеть': 'как похудеть', 'похудение': 'как похудеть', 'набор массы': 'как накачать мышцы',
    'качалка': 'спортзал', 'зал': 'спортзал', 'тренировка': 'тренировка', 'фитнес': 'фитнес', 'бег': 'бег', 'йога': 'йога', 'плавание': 'плавание',
    'рецепт': 'рецепт', 'готовить': 'готовка', 'кухня': 'готовка', 'ужин': 'что приготовить', 'обед': 'что приготовить', 'завтрак': 'завтрак',
    'уборка': 'уборка', 'стирка': 'стирка', 'пятно': 'пятно', 'пятна': 'пятно', 'ремонт': 'ремонт', 'квартира': 'квартира',
    'сад': 'сад', 'огород': 'огород', 'растение': 'растения', 'цветы': 'растения', 'рассада': 'рассада',
    'путешествие': 'путешествие', 'отпуск': 'отпуск', 'поездка': 'поездка', 'виза': 'виза', 'загран': 'загранпаспорт', 'загранпаспорт': 'загранпаспорт',
    'билет': 'билеты', 'билеты': 'билеты', 'отель': 'отель', 'гостиница': 'отель',
    'суд': 'суд', 'иск': 'иск', 'права': 'права', 'закон': 'закон', 'договор': 'договор', 'штраф': 'штраф', 'гибдд': 'гибдд', 'дтп': 'дтп',
    'наследство': 'наследство', 'завещание': 'завещание', 'доверенность': 'доверенность', 'нотариус': 'нотариус',
    'госуслуги': 'госуслуги', 'мфц': 'мфц', 'паспорт': 'паспорт', 'снилс': 'снилс', 'инн': 'инн', 'огрн': 'огрн', 'омс': 'омс',
    'погода': 'погода', 'дождь': 'дождь', 'снег': 'снег', 'ветер': 'ветер', 'гроза': 'гроза', 'молния': 'молния', 'радуга': 'радуга',
    'космос': 'космос', 'планета': 'планеты', 'планеты': 'планеты', 'звезды': 'звёзды', 'звёзды': 'звёзды', 'луна': 'луна', 'солнце': 'солнце', 'марс': 'марс',
    'земля': 'земля', 'вселенная': 'вселенная', 'галактика': 'галактика', 'черная дыра': 'чёрная дыра', 'чёрная дыра': 'чёрная дыра',
    'физика': 'физика', 'химия': 'химия', 'биология': 'биология', 'математика': 'математика', 'география': 'география', 'история': 'история',
    'литература': 'литература', 'русский': 'русский язык', 'английский': 'английский язык', 'англ': 'английский язык',
    'искусство': 'искусство', 'музыка': 'музыка', 'кино': 'кино', 'фильм': 'кино', 'книга': 'книги', 'книги': 'книги',
    'спорт': 'спорт', 'футбол': 'футбол', 'хоккей': 'хоккей', 'баскетбол': 'баскетбол', 'шахматы': 'шахматы', 'олимпиада': 'олимпиада',
    'свадьба': 'свадьба', 'праздник': 'праздник', 'подарок': 'подарок', 'отношения': 'отношения', 'свидание': 'свидание', 'любовь': 'любовь',
    'дети': 'дети', 'ребенок': 'ребёнок', 'ребёнок': 'ребёнок', 'родители': 'родители', 'беременность': 'беременность',
    'тревожность': 'тревога', 'прокрастинация': 'прокрастинация', 'мотивация': 'мотивация', 'привычка': 'привычки', 'привычки': 'привычки',
    'самооценка': 'самооценка', 'уверенность': 'уверенность', 'лень': 'лень',
    'стиралка': 'стиральная машина', 'посудомойка': 'посудомоечная машина', 'холодос': 'холодильник', 'телек': 'телевизор', 'телик': 'телевизор',
    'шмотки': 'одежда', 'шмот': 'одежда', 'прикид': 'одежда', 'кроссы': 'кроссовки', 'малой': 'ребёнок', 'малыш': 'ребёнок', 'детсад': 'детский сад', 'садик': 'детский сад',
    'мама': 'родители', 'папа': 'родители', 'мать': 'родители', 'отец': 'родители', 'собес': 'собеседование', 'уволили': 'увольнение', 'сократили': 'увольнение',
    'программист': 'программирование', 'разработчик': 'программирование', 'айтишник': 'it', 'айти': 'it', 'фотка': 'фотография', 'фото': 'фотография', 'фотограф': 'фотография',
    'видос': 'видеомонтаж', 'ролик': 'видеомонтаж', 'клип': 'короткие видео', 'песня': 'музыка', 'игра': 'видеоигры', 'игры': 'видеоигры', 'настолка': 'настольные игры', 'настолки': 'настольные игры',
    'матч': 'спорт', 'тренажерка': 'спортзал', 'жир': 'как похудеть', 'вес': 'как похудеть', 'простыл': 'орви', 'простыла': 'орви', 'жар': 'температура', 'озноб': 'температура',
    'таблетка': 'лекарство', 'антибиотик': 'антибиотики', 'витамин': 'витамины', 'обезболивающее': 'обезболивающие', 'страх': 'тревога', 'грусть': 'депрессия', 'плохое настроение': 'депрессия',
    'выгорел': 'эмоциональное выгорание', 'конфликт': 'переговоры', 'конфликты': 'переговоры', 'обида': 'отношения', 'ревность': 'отношения', 'измена': 'отношения',
    'бросил': 'расставание', 'бросила': 'расставание', 'разбитое сердце': 'расставание', 'день рождения': 'праздник', 'новый год': 'праздники', 'море': 'отдых на море', 'пляж': 'отдых на море',
    'самолет': 'самолёт', 'вокзал': 'поезд', 'поездка': 'поездка', 'комната': 'ремонт', 'обои': 'ремонт', 'мебель': 'ремонт', 'грязь': 'уборка', 'пыль': 'уборка',
    'счетчики': 'жкх', 'квитанция': 'жкх', 'коммуналка': 'жкх', 'жэк': 'жкх', 'провайдер': 'интернет', 'симка': 'сим карта', 'сим': 'сим карта', 'пароль': 'безопасность',
    'взломали': 'безопасность', 'вирус': 'антивирус', 'хакер': 'безопасность', 'мошенник': 'мошенники', 'скам': 'мошенники', 'обман': 'мошенники', 'финансы': 'личные финансы',
    'эконом': 'накопления', 'накопить': 'накопления', 'подушка': 'финансовая подушка', 'долг': 'банкротство', 'долги': 'банкротство', 'коллекторы': 'банкротство',
    'банк': 'банковская карта', 'карта': 'банковская карта', 'перевод': 'перевод денег', 'сбп': 'сбп', 'бизнес': 'свой бизнес', 'ип': 'открыть ип', 'самозанятый': 'самозанятость',
    'маркетплейс': 'маркетплейсы', 'вайлдберриз': 'маркетплейсы', 'вб': 'маркетплейсы', 'озон': 'маркетплейсы', 'блюдо': 'что приготовить', 'пицца': 'рецепт пиццы',
    'плов': 'рецепт плова', 'шашлык': 'рецепт шашлыка', 'гриб': 'грибы', 'щенок': 'породы собак', 'котенок': 'породы кошек', 'нарушение': 'штрафы', 'камера': 'штрафы', 'эвакуатор': 'парковка',
    'weather': 'погода', 'love': 'любовь', 'money': 'деньги', 'food': 'еда', 'health': 'здоровье', 'car': 'автомобиль', 'job': 'работа', 'work': 'работа', 'book': 'книги', 'books': 'книги',
    'movie': 'кино', 'movies': 'кино', 'music': 'музыка', 'travel': 'путешествие', 'study': 'учёба', 'sport': 'спорт', 'sleep': 'сон', 'dog': 'собака', 'cat': 'кошка', 'house': 'дом', 'home': 'дом',
    'recipe': 'рецепт', 'bank': 'банк', 'credit': 'кредит', 'tax': 'налоги', 'law': 'закон', 'doctor': 'врач', 'medicine': 'медицина', 'baby': 'ребёнок', 'child': 'ребёнок', 'stress': 'стресс',
    'anxiety': 'тревога', 'diet': 'питание', 'fitness': 'фитнес', 'game': 'видеоигры', 'computer': 'компьютер', 'phone': 'телефон', 'internet': 'интернет', 'wifi': 'wi fi', 'printer': 'принтер',
    'password': 'пароль', 'security': 'безопасность', 'history': 'история', 'russia': 'россия', 'moscow': 'москва', 'space': 'космос', 'planet': 'планеты', 'planets': 'планеты', 'ocean': 'океаны',
    'mountain': 'горы', 'animal': 'животные', 'animals': 'животные', 'bird': 'птицы', 'fish': 'рыбы', 'tree': 'деревья', 'math': 'математика', 'physics': 'физика', 'chemistry': 'химия', 'biology': 'биология',
    'english': 'английский язык', 'programming': 'программирование', 'code': 'программирование', 'ai': 'искусственный интеллект', 'chatgpt': 'chatgpt', 'vpn': 'vpn', 'how': 'как', 'what': 'что', 'why': 'почему',
    'when': 'когда', 'where': 'где', 'who': 'кто',
    'днс': 'dns', 'впн': 'vpn', 'апи': 'api', 'гит': 'git', 'докер': 'docker', 'хтмл': 'html', 'цсс': 'css', 'нпм': 'npm', 'пхп': 'php', 'тайпскрипт': 'typescript', 'джанго': 'django', 'флаттер': 'flutter', 'фигма': 'figma', 'реакт нэйтив': 'react native'
  };

  // транслит латиница -> кириллица (для запросов, набранных латиницей)
  var TR2 = { shch: 'щ', sch: 'щ', zh: 'ж', kh: 'х', ts: 'ц', ch: 'ч', sh: 'ш', yu: 'ю', ya: 'я', yo: 'ё', ye: 'е', je: 'е', jo: 'ё', ju: 'ю', ja: 'я' };
  var TR = { a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', e: 'е', z: 'з', i: 'и', j: 'й', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', u: 'у', f: 'ф', h: 'х', c: 'ц', y: 'й', w: 'в', x: 'кс', q: 'к' };

  function translit(word) {
    if (!/^[a-z]+$/.test(word)) return word;
    var out = '', i = 0;
    while (i < word.length) {
      var two = word.substr(i, 2), three = word.substr(i, 3);
      if (TR2[three]) { out += TR2[three]; i += 3; continue; }
      if (TR2[two]) { out += TR2[two]; i += 2; continue; }
      out += TR[word[i]] || word[i];
      i++;
    }
    // типичные окончания латинской записи русских слов
    out = out.replace(/иа$/, 'ия').replace(/иы$/i, 'ия').replace(/йа$/, 'я');
    return out;
  }
  function collapse(s) { return s.replace(/(.)\1+/g, '$1'); }
  function lev(a, b) {
    var m = a.length, n = b.length;
    if (Math.abs(m - n) > 2) return 99;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      prev = cur.slice();
    }
    return prev[n];
  }

  var vocab = null, indexVersion = 0;
  function buildVocab() {
    if (vocab) return;
    vocab = {};
    K.articles.forEach(function (a) {
      var parts = (a.keys || []).concat([a.title || '']);
      parts.forEach(function (p) {
        K.tokenize(p).forEach(function (w) { if (w.length >= 4) { var s = K.stem(w); vocab[s] = (vocab[s] || 0) + 1; if (!vocab['#' + s]) vocab['#' + s] = w; } });
      });
    });
  }

  function expand(query) {
    var norm = K.normalize(query);
    var toks = norm ? norm.split(' ') : [];
    var extra = [];
    var outToks = [];
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i];
      outToks.push(w);
      // фраза из двух слов
      if (i + 1 < toks.length) {
        var bi = w + ' ' + toks[i + 1];
        if (SYN[bi]) outToks.push(SYN[bi]);
      }
      if (SYN[w]) outToks.push(SYN[w]);
      if (/^[a-z]+$/.test(w)) {
        buildVocab();
        if (!vocab[K.stem(w)] && !vocab[w]) {
          var tr = translit(w);
          if (tr !== w) outToks.push(tr);
        }
      }
    }
    return outToks.join(' ').replace(/\s+/g, ' ').trim();
  }

  var TYPO_SKIP = {};
  ('пожалуйста расскажи расскажите объясни объясните покажи покажите помоги помогите подскажи подскажите скажи напиши напишите сделай сделайте придумай переведи переведите посоветуй хочу нужно можно почему зачем когда какой какая какие сколько где куда откуда что кто как это такое такой такая такие этот эта эти также просто вообще сейчас теперь давай дайте спасибо здравствуйте привет').split(' ').forEach(function (w) { if (w) TYPO_SKIP[w] = 1; });

  function fixTypos(query) {
    buildVocab();
    var norm = K.normalize(query);
    if (!norm) return query;
    var toks = norm.split(' ');
    var changed = false;
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i];
      if (w.length < 5 || /^\d+$/.test(w) || TYPO_SKIP[w]) continue;
      var st = K.stem(w);
      if (vocab[st]) continue;
      // ищем лучшее близкое слово в словаре (двойные согласные не считаем ошибкой)
      var best = null, bestD = 4, cst = collapse(st);
      for (var v in vocab) {
        if (v.charAt(0) === '#') continue;
        if (v.slice(0, 2) !== st.slice(0, 2)) continue;
        var cv = collapse(v);
        if (Math.abs(cv.length - cst.length) > 2) continue;
        var d = lev(cst, cv);
        if (d < bestD) { bestD = d; best = v; }
        if (bestD === 1) break;
      }
      if (best && bestD <= (st.length >= 10 ? 3 : st.length >= 7 ? 2 : 1)) {
        toks[i] = (vocab['#' + best] || best); changed = true;
      }
    }
    return changed ? toks.join(' ') : query;
  }

  // ---------- полнотекстовый поиск по телам статей ----------
  var BODYSTOP = {};
  ('что такое этот эта эти этого тому того тебе тебя себя свой своя свои своих может могут нужно надо очень только также если когда чтобы потому поэтому который которая которые которых такой такая такие таких быть был была было были есть нет для при про без над под перед через между после среди около более менее много мало всегда часто иногда можно нельзя нужен нужна нужны нужен какой какая какие какого какую сколько почему зачем когда где куда откуда кто чем чего ещё уже даже ведь вот там тут тогда сейчас теперь будет будут является являются называется называют например также статья статьи база знаний ответ вопрос сайте сайте также вообще просто также как кто что где куда зачем почему когда сколько такое это тот та эти тех тем кому кого сделай сделать делать делай расскажи объясни покажи помоги посоветуй подскажи хочу хочется может быть будут мой моя мои мою моё твой твоя твои наша наш ваши ваш ' +
    'the and for with that this from what how why when where who is are was were be been being have has had can could should would will about into your you they them their its of in on to a an or by as at not no yes do does did').split(' ').forEach(function (w) { if (w) BODYSTOP[w] = 1; });
  var bodyIdx = null, bodyIdxCount = 0;
  function ensureBodyIndex() {
    if (bodyIdx && bodyIdxCount === K.articles.length) return bodyIdx;
    var post = {}, df = {}, docs = [];
    for (var i = 0; i < K.articles.length; i++) {
      var a = K.articles[i];
      var toks = K.tokenize((a.title || '') + ' ' + (a.body || '')).filter(function (w) { return w.length >= 3 && !BODYSTOP[w] && !/^\d+$/.test(w); });
      var tf = {}, titleSet = {};
      K.tokenize(a.title || '').forEach(function (w) { titleSet[K.stem(w)] = 1; });
      var len = 0;
      for (var t = 0; t < toks.length; t++) {
        var st = K.stem(toks[t]);
        if (!st || st.length < 3) continue;
        tf[st] = (tf[st] || 0) + 1; len++;
      }
      docs.push({ tf: tf, len: Math.max(1, len), title: titleSet });
      for (var s in tf) {
        var arr = post[s] || (post[s] = []);
        arr.push([i, tf[s]]);
        df[s] = arr.length;
      }
    }
    bodyIdx = { post: post, df: df, docs: docs, N: docs.length };
    bodyIdxCount = K.articles.length;
    return bodyIdx;
  }
  function bodyQueryStems(query, doFix) {
    var base = doFix ? fixTypos(query) : query;
    var expanded = expand(base);
    if (doFix) { var fx = fixTypos(expanded); if (fx !== expanded) expanded = fx; }
    var raw = K.tokenize(expanded).filter(function (w) { return w.length >= 3 && !BODYSTOP[w] && !/^\d+$/.test(w); });
    var seen = {}, out = [];
    raw.forEach(function (w) { var s = K.stem(w); if (s.length >= 3 && !seen[s]) { seen[s] = 1; out.push(s); } });
    return out;
  }
  function extractSnippet(article, stems) {
    var body = String(article.body || '').replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
    var sents = body.match(/[^.!?…]+[.!?…]+(?=\s|$)|[^.!?…]+$/g) || [body];
    var set = {}; stems.forEach(function (s) { set[s] = 1; });
    var best = -1, bestN = 0;
    for (var i = 0; i < sents.length; i++) {
      var ws = K.tokenize(sents[i]).map(function (w) { return K.stem(w); });
      var n = 0, seen = {};
      ws.forEach(function (w) { if (set[w] && !seen[w]) { seen[w] = 1; n++; } });
      if (n > bestN) { bestN = n; best = i; }
    }
    var idx = best >= 0 ? best : 0;
    var out = String(sents[idx] || '').replace(/^[\s\-–•*]+/, '').trim();
    if (out.length < 130 && idx + 1 < sents.length) out += ' ' + String(sents[idx + 1] || '').trim();
    if (out.length > 440) out = out.slice(0, 437).replace(/\s+\S*$/, '') + '…';
    return out;
  }
  function bodySearch(query, limit) {
    var idx = ensureBodyIndex();
    function run(stems) {
      if (!stems.length) return [];
      var scores = {}, matched = {}, rare = {};
      for (var si = 0; si < stems.length; si++) {
        var st = stems[si];
        var arr = idx.post[st];
        if (!arr) continue;
        var idf = Math.log(1 + idx.N / (arr.length + 1));
        var isRare = arr.length <= 14 && st.length >= 5;
        for (var j = 0; j < arr.length; j++) {
          var di = arr[j][0], tf = arr[j][1];
          var bonus = idx.docs[di].title[st] ? 1.6 : 1;
          scores[di] = (scores[di] || 0) + (1 + Math.log(tf)) * idf * bonus;
          if (!matched[di]) matched[di] = [];
          matched[di].push(st);
          if (isRare) rare[di] = (rare[di] || 0) + 1;
        }
      }
      var list = [];
      for (var id in scores) {
        var d = parseInt(id, 10);
        var mlist = matched[d] || [];
        if (mlist.length < 2 && !(mlist.length === 1 && rare[d])) continue;
        var doc = idx.docs[d];
        var sc = scores[d] / Math.sqrt(doc.len) * 10;
        list.push({
          article: K.articles[d],
          score: Math.round(sc * 100) / 100,
          raw: Math.round(scores[d] * 100) / 100,
          matched: mlist.length,
          coverage: Math.round(mlist.length / stems.length * 100) / 100,
          snippet: extractSnippet(K.articles[d], mlist)
        });
      }
      list.sort(function (a, b) { return b.raw - a.raw; });
      return list.slice(0, limit || 5);
    }
    var res = run(bodyQueryStems(query, false));
    if (!res.length) {
      var s2 = bodyQueryStems(query, true);
      var s1 = bodyQueryStems(query, false);
      if (s2.join(' ') !== s1.join(' ')) res = run(s2);
    }
    return res;
  }

  var cache = {};
  function cacheGet(k) { return cache[k]; }
  function cacheSet(k, v) { if (Object.keys(cache).length > 200) cache = {}; cache[k] = v; }

  function mergeHits(dest, hits, weight) {
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      var id = h.article.id;
      var sc = Math.round(h.score * (weight || 1) * 100) / 100;
      if (!dest[id] || dest[id].score < sc) dest[id] = { article: h.article, score: sc, coverage: h.coverage || 0 };
    }
  }

  function topScoreOf(map) {
    var t = 0;
    for (var id in map) if (map[id].score > t) t = map[id].score;
    return t;
  }

  function searchAll(query, limit) {
    var key = K.normalize(query) + '|' + (limit || 5);
    var cached = cacheGet(key);
    if (cached) return cached.slice();
    var qNorm = K.normalize(query);
    var map = {};
    mergeHits(map, baseMatchAll(query, 12), 1);
    var primary = expand(query);
    var pNorm = K.normalize(primary);
    if (pNorm !== qNorm) mergeHits(map, baseMatchAll(primary, 12), 0.9);
    var cyrP = primary.split(' ').filter(function (w) { return /[а-яё]/.test(w); }).join(' ');
    if (cyrP && cyrP !== qNorm && cyrP !== pNorm) mergeHits(map, baseMatchAll(cyrP, 12), 0.95);

    // исправление опечаток и смешанного транслита — только если обычный поиск дал слабый результат
    if (topScoreOf(map) < 3) {
      var fixed = fixTypos(query);
      if (fixed !== query) {
        mergeHits(map, baseMatchAll(fixed, 12), 1.05);
        var ex = expand(fixed);
        var exf = fixTypos(ex);
        if (exf !== ex) ex = exf;
        if (K.normalize(ex) !== qNorm) mergeHits(map, baseMatchAll(ex, 12), 0.9);
        var cyrF = ex.split(' ').filter(function (w) { return /[а-яё]/.test(w); }).join(' ');
        if (cyrF && cyrF !== K.normalize(fixed) && cyrF !== qNorm) mergeHits(map, baseMatchAll(cyrF, 12), 0.95);
      }
      var exFix = fixTypos(primary);
      if (exFix !== primary) {
        mergeHits(map, baseMatchAll(exFix, 12), 1.02);
        var cyrX = exFix.split(' ').filter(function (w) { return /[а-яё]/.test(w); }).join(' ');
        if (cyrX && cyrX !== qNorm) mergeHits(map, baseMatchAll(cyrX, 12), 0.95);
      }
    }
    // ищем также по отдельным значимым словам (если фраза не дала результата)
    var toks = K.normalize(primary).split(' ').filter(function (w) { return w.length >= 4; });
    if (topScoreOf(map) < 3 && toks.length) {
      toks.forEach(function (w) { mergeHits(map, baseMatchAll(w, 6), 0.65); });
    }
    var out = Object.keys(map).map(function (id) { return map[id]; });
    out.sort(function (a, b) { return b.score - a.score; });
    out = out.slice(0, limit || 5);
    cacheSet(key, out);
    return out.slice();
  }

  K.matchAll = searchAll;
  K.match = function (query) {
    var all = searchAll(query, 4);
    if (!all.length || all[0].score < 3) return null;
    return { article: all[0].article, score: all[0].score, others: all.slice(1).filter(function (x) { return x.score >= 3; }) };
  };
  K.suggest = function (query, limit) {
    var all = searchAll(query, 8);
    var res = all.filter(function (x) { return x.score >= 1.2; }).slice(0, limit || 4).map(function (x) {
      return { id: x.article.id, title: x.article.title, score: x.score };
    });
    if (res.length < (limit || 4)) {
      var seen = {}; res.forEach(function (r) { seen[r.id] = 1; });
      var bh = bodySearch(query, 6);
      for (var i = 0; i < bh.length && res.length < (limit || 4); i++) {
        if (!seen[bh[i].article.id]) { seen[bh[i].article.id] = 1; res.push({ id: bh[i].article.id, title: bh[i].article.title, score: Math.max(1.3, Math.min(2.9, bh[i].score)) }); }
      }
    }
    return res;
  };
  K.fixTypos = fixTypos;
  K.expand = expand;
  K.bodySearch = bodySearch;
  K.extractSnippet = extractSnippet;
})();
