(function () {
  'use strict';

  var MODELS = {
    claude: {
      id: 'claude', name: 'Claude', short: 'Claude', version: 'Pro',
      accent: '#F08A5D', accent2: '#FFC978', rgb: '240,138,93',
      tagline: 'Вдумчивый аналитик',
      desc: 'Спокойный структурный стиль: объясняет по шагам, добавляет контекст и аккуратно оформляет код.',
      tags: ['Объяснения', 'Архитектура', 'Код'],
      greeting: 'Здравствуйте. Опишите задачу — разберём её по шагам и найдём аккуратное решение.',
      heroSub: 'Вдумчивые объяснения, структура и аккуратный код. Всё работает локально — без сети и аккаунтов.'
    },
    astra: {
      id: 'astra', name: 'Astra', short: 'Astra', version: '6.3',
      accent: '#8B7CFF', accent2: '#4CD9FF', rgb: '139,124,255',
      tagline: 'Быстрый универсал',
      desc: 'Лаконичный и точный: минимум лишних слов, максимум результата. Сильные стороны — код, изображения и быстрые ответы.',
      tags: ['Скорость', 'Изображения', 'Код'],
      greeting: 'На связи. Ставьте задачу — отвечу коротко и по делу.',
      heroSub: 'Быстрые ответы, генерация изображений и код на 18 языках. Полностью локально.'
    },
    multitool: {
      id: 'multitool', name: 'MultiTool', short: 'MultiTool', version: 'Local',
      accent: '#2EE6C5', accent2: '#4AA8FF', rgb: '46,230,197',
      tagline: 'Мастер на все руки',
      desc: 'Режим инструментов: код, изображения, вычисления и знания в одном ответе. Показывает, какие локальные инструменты применил.',
      tags: ['Инструменты', 'Код', 'Аналитика'],
      greeting: 'Готов к работе. Пишите — подключу нужные локальные инструменты.',
      heroSub: 'Единый локальный инструмент: код, изображения, расчёты и объяснения в одном окне.'
    }
  };

  var MODEL_ORDER = ['claude', 'astra', 'multitool'];

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ---------------- syntax highlighting ----------------

  var KW = {
    python: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self print range len input int str float list dict set tuple open',
    js: 'async await break case catch class const continue debugger default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield console require interface type number string boolean',
    c: 'auto bool break case catch char class const constexpr continue default do double else enum explicit export extern false final finally float for friend func fn go if impl import int interface let long loop match mod mut namespace new nil nullptr null package private protected pub public return self short signed static struct super switch template this throw true try type typedef typeof unsigned use using var virtual void where while async await yield fun val when in of ref override sealed internal foreach string decimal boolean byte record trait crate isize usize String Vec Console System',
    sql: 'SELECT FROM WHERE CREATE TABLE INSERT INTO VALUES PRIMARY KEY NOT NULL UNIQUE DEFAULT TIMESTAMP INTEGER TEXT DECIMAL DATE REFERENCES JOIN LEFT RIGHT INNER OUTER ON GROUP BY ORDER DESC ASC COUNT SUM AVG COALESCE AS LIMIT AND OR LIKE WITH UNION ALL CASE WHEN THEN ELSE END VARCHAR UPDATE DELETE SET',
    bash: 'if then elif else fi for in do done while case esac function local echo exit return set export readonly shift source seq',
    ruby: 'def end class module if elsif else unless while do puts return true false nil require each times zero',
    lua: 'local function end if then elseif else for in do while return nil true false print table insert concat',
    r: 'function if else for in while return TRUE FALSE NULL library print cat data frame lm summary predict',
    '1c': 'Если Тогда ИначеЕсли Иначе КонецЕсли Для По Цикл КонецЦикла Функция Процедура КонецФункции КонецПроцедуры Возврат Сообщить Новый Истина Ложь Неопределено Пока Попытка Исключение КонецПопытки'
  };

  function hlHtml(esc) {
    return esc.replace(/(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?)([a-zA-Z][\w-]*)|([a-zA-Z-]+)(=)("[^"]*")|("[^"]*")/g, function (m, com, open, tag, attr, eq, val, lone) {
      if (com) return '<span class="tk-c">' + com + '</span>';
      if (tag) return '<span class="tk-k">' + open + '</span><span class="tk-f">' + tag + '</span>';
      if (attr) return '<span class="tk-v">' + attr + '</span>' + eq + '<span class="tk-s">' + val + '</span>';
      if (lone) return '<span class="tk-s">' + lone + '</span>';
      return m;
    });
  }

  function highlight(code, lang) {
    var esc = escapeHtml(code);
    var meta = window.LuminaCode ? window.LuminaCode.findLang(String(lang || '').toLowerCase()) : null;
    var family = meta ? meta.family : (KW[lang] ? lang : 'c');
    if (family === 'html') return hlHtml(esc);
    var words = (KW[family] || KW.c).split(' ').filter(Boolean);
    var commentPat;
    if (family === 'sql' || family === 'lua') commentPat = '--[^\\n]*';
    else if (family === 'python' || family === 'bash' || family === 'ruby' || family === 'r') commentPat = '#[^\\n]*';
    else commentPat = '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
    var wordAlt = family === '1c' ? '(?:' + words.join('|') + ')' : '\\b(?:' + words.join('|') + ')\\b';
    var re = new RegExp(
      '(' + commentPat + ')' +
      '|("(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`)' +
      '|(\\$[A-Za-z_][\\w]*|\\$\\{[^}]*\\})' +
      '|(\\b\\d+(?:\\.\\d+)?\\b)' +
      '|(' + wordAlt + ')', 'g');
    return esc.replace(re, function (m, com, str, variable, num, word) {
      if (com) return '<span class="tk-c">' + com + '</span>';
      if (str) return '<span class="tk-s">' + str + '</span>';
      if (variable) return '<span class="tk-v">' + variable + '</span>';
      if (num) return '<span class="tk-n">' + num + '</span>';
      return '<span class="tk-k">' + word + '</span>';
    });
  }

  // ---------------- markdown ----------------

  function inlineMd(escaped) {
    var codes = [];
    var s = escaped.replace(/`([^`]+)`/g, function (m, c) {
      codes.push(c);
      return '\u0002' + (codes.length - 1) + '\u0002';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/\u0002(\d+)\u0002/g, function (m, idx) { return '<code>' + codes[+idx] + '</code>'; });
    return s;
  }

  function renderCodeBlock(code, lang) {
    var meta = window.LuminaCode ? window.LuminaCode.findLang(lang) : null;
    var label = meta ? meta.name : (lang ? String(lang).toUpperCase() : 'КОД');
    var dataLang = meta ? meta.id : (lang || 'text');
    return '<div class="codeblock" data-lang="' + escapeHtml(dataLang) + '">' +
      '<div class="cb-head"><span class="cb-lang">' + escapeHtml(label) + '</span><div class="cb-actions">' +
      '<button type="button" class="cb-btn" data-copy-code aria-label="Копировать код"><svg class="ico" aria-hidden="true"><use href="#i-copy"></use></svg>Копировать</button>' +
      (meta ? '<button type="button" class="cb-btn" data-open-code aria-label="Открыть код в студии">В студию</button>' : '') +
      '</div></div><pre><code class="hl">' + highlight(code, dataLang) + '</code></pre></div>';
  }

  function renderMarkdown(src) {
    var text = String(src == null ? '' : src);
    var fences = (text.match(/```/g) || []).length;
    if (fences % 2 === 1) text += '\n```';
    var blocks = [];
    text = text.replace(/```([\w+#.-]*)[ \t]*\n?([\s\S]*?)```/g, function (m, lang, code) {
      var idx = blocks.length;
      blocks.push(renderCodeBlock(code.replace(/\n$/, ''), lang));
      return '\n\n\u0001BLOCK' + idx + '\u0001\n\n';
    });
    var lines = text.split('\n');
    var html = '';
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }
      var bm = line.match(/^\u0001BLOCK(\d+)\u0001$/);
      if (bm) { html += blocks[+bm[1]] || ''; i++; continue; }
      if (/^---+$/.test(line.trim())) { html += '<hr>'; i++; continue; }
      var hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) {
        var lv = Math.min(4, hm[1].length) + 2;
        html += '<h' + lv + '>' + inlineMd(escapeHtml(hm[2])) + '</h' + lv + '>';
        i++; continue;
      }
      // table
      if (/^\|.*\|$/.test(line.trim()) && i + 1 < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i + 1].trim()) && lines[i + 1].indexOf('-') !== -1) {
        function cells(row) {
          var inner = row.trim().replace(/^\|/, '').replace(/\|$/, '');
          return inner.split('|').map(function (c) { return c.trim(); });
        }
        var head = cells(line);
        var t = '<div class="table-wrap"><table><thead><tr>' + head.map(function (c) { return '<th>' + inlineMd(escapeHtml(c)) + '</th>'; }).join('') + '</tr></thead><tbody>';
        i += 2;
        while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
          var row = cells(lines[i]);
          t += '<tr>' + row.map(function (c) { return '<td>' + inlineMd(escapeHtml(c)) + '</td>'; }).join('') + '</tr>';
          i++;
        }
        html += t + '</tbody></table></div>';
        continue;
      }
      // blockquote
      if (/^>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
        html += '<blockquote>' + inlineMd(escapeHtml(q.join(' '))) + '</blockquote>';
        continue;
      }
      // unordered list
      if (/^\s*[-*•]\s+/.test(line)) {
        var ul = '<ul>';
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          ul += '<li>' + inlineMd(escapeHtml(lines[i].replace(/^\s*[-*•]\s+/, ''))) + '</li>';
          i++;
        }
        html += ul + '</ul>';
        continue;
      }
      // ordered list
      if (/^\s*\d+[.)]\s+/.test(line)) {
        var ol = '<ol>';
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          ol += '<li>' + inlineMd(escapeHtml(lines[i].replace(/^\s*\d+[.)]\s+/, ''))) + '</li>';
          i++;
        }
        html += ol + '</ol>';
        continue;
      }
      // paragraph
      var para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^\u0001BLOCK\d+\u0001$/.test(lines[i]) &&
        !/^(#{1,4})\s+/.test(lines[i]) && !/^---+$/.test(lines[i].trim()) && !/^>\s?/.test(lines[i]) &&
        !/^\s*[-*•]\s+/.test(lines[i]) && !/^\s*\d+[.)]\s+/.test(lines[i]) &&
        !(/^\|.*\|$/.test(lines[i].trim()) && i + 1 < lines.length && lines[i + 1].indexOf('---') !== -1)) {
        para.push(lines[i]);
        i++;
      }
      if (para.length) html += '<p>' + para.map(function (p) { return inlineMd(escapeHtml(p)); }).join('<br>') + '</p>';
    }
    return html;
  }

  // ---------------- math ----------------

  function evalMath(expr) {
    var s = String(expr).replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\*\*/g, '^');
    var pos = 0;
    function skip() { while (pos < s.length && /\s/.test(s[pos])) pos++; }
    function peek() { skip(); return s[pos]; }
    function parseExpr() {
      var v = parseTerm();
      while (true) {
        var c = peek();
        if (c === '+') { pos++; v += parseTerm(); }
        else if (c === '-') { pos++; v -= parseTerm(); }
        else break;
      }
      return v;
    }
    function parseTerm() {
      var v = parseUnary();
      while (true) {
        var c = peek();
        if (c === '*') { pos++; v *= parseUnary(); }
        else if (c === '/') { pos++; var d = parseUnary(); if (d === 0) throw new Error('деление на ноль'); v /= d; }
        else if (c === '%') { pos++; v %= parseUnary(); }
        else break;
      }
      return v;
    }
    function parseUnary() {
      var c = peek();
      if (c === '-') { pos++; return -parseUnary(); }
      if (c === '+') { pos++; return parseUnary(); }
      return parsePower();
    }
    function parsePower() {
      var v = parsePrimary();
      if (peek() === '^') { pos++; var e = parseUnary(); return Math.pow(v, e); }
      return v;
    }
    function parsePrimary() {
      skip();
      var c = s[pos];
      if (c === '(') { pos++; var v = parseExpr(); skip(); if (s[pos] !== ')') throw new Error('скобка'); pos++; return v; }
      if (c === undefined) throw new Error('пусто');
      var num = /^\d+(?:\.\d+)?/.exec(s.slice(pos));
      if (num) { pos += num[0].length; return parseFloat(num[0]); }
      var id = /^[a-zA-Zа-яА-Я]+/.exec(s.slice(pos));
      if (id) {
        var name = id[0].toLowerCase();
        pos += id[0].length;
        var consts = { pi: Math.PI, e: Math.E };
        if (consts[name] !== undefined) return consts[name];
        skip();
        if (s[pos] === '(') {
          pos++;
          var arg = parseExpr();
          skip();
          if (s[pos] !== ')') throw new Error('скобка');
          pos++;
          var fn = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, log: Math.log10, ln: Math.log, round: Math.round, floor: Math.floor, ceil: Math.ceil }[name];
          if (!fn) throw new Error('функция ' + name);
          return fn(arg);
        }
        throw new Error('неизвестное имя ' + name);
      }
      throw new Error('символ ' + c);
    }
    var result = parseExpr();
    skip();
    if (pos < s.length) throw new Error('лишние символы');
    if (!isFinite(result)) throw new Error('результат не число');
    return result;
  }

  function fmtNum(n) {
    if (Math.abs(n) < 1e15) {
      var rounded = Math.round(n * 1e10) / 1e10;
      return String(rounded).replace('.', ',');
    }
    return String(n);
  }

  function tryMath(raw) {
    var text = String(raw).toLowerCase().trim();
    if (text.length > 160) return null;
    var pct = text.match(/(\d+(?:[.,]\d+)?)\s*(?:%|процент(?:ов|а)?)\s*от\s*(\d+(?:[.,]\d+)?)/);
    if (pct) {
      var a = parseFloat(pct[1].replace(',', '.')), b = parseFloat(pct[2].replace(',', '.'));
      var res = a * b / 100;
      return { result: res, reply: '**' + fmtNum(a) + '% от ' + fmtNum(b) + ' = ' + fmtNum(res) + '**\n\nКак считал: ' + fmtNum(b) + ' × ' + fmtNum(a) + ' ÷ 100 = ' + fmtNum(res) + '.', tool: 'math' };
    }
    var powm = text.match(/(\d+(?:[.,]\d+)?)\s*(?:\^|\*\*)?\s*в\s+(?:(\d+)(?:-?й|-?ю|-?я)?\s+)?степен[иь]/);
    if (powm && !powm[2]) {
      var pm2 = text.match(/(\d+(?:[.,]\d+)?)\s+в\s+степен[иь]\s+(\d+)/);
      if (pm2) powm = [null, pm2[1], pm2[2]];
    }
    if (powm) {
      var baseNum = parseFloat(powm[1].replace(',', '.'));
      var expNum = powm[2] ? parseInt(powm[2], 10) : 2;
      var powVal = Math.pow(baseNum, expNum);
      return { result: powVal, reply: '**' + fmtNum(baseNum) + '^' + expNum + ' = ' + fmtNum(powVal) + '**\n\nВозведение в степень: ' + fmtNum(baseNum) + ' умножается само на себя ' + expNum + ' ' + pluralRu(expNum, 'раз', 'раза', 'раз') + '.', tool: 'math' };
    }
    var frac = text.match(/(\d+)\s*\/\s*(\d+)\s+от\s+(\d+(?:[.,]\d+)?)/);
    if (frac) {
      var fn1 = parseInt(frac[1], 10), fd1 = parseInt(frac[2], 10), fw1 = parseFloat(frac[3].replace(',', '.'));
      if (fd1 !== 0) {
        var fr1 = fw1 * fn1 / fd1;
        return { result: fr1, reply: '**' + fmtNum(fn1) + '/' + fmtNum(fd1) + ' от ' + fmtNum(fw1) + ' = ' + fmtNum(fr1) + '**\n\nСначала делим на знаменатель: ' + fmtNum(fw1) + ' ÷ ' + fmtNum(fd1) + ' = ' + fmtNum(fw1 / fd1) + ', затем умножаем на числитель: ' + fmtNum(fw1 / fd1) + ' × ' + fmtNum(fn1) + ' = ' + fmtNum(fr1) + '.', tool: 'math' };
      }
    }
    var rnd = text.match(/округли(?:те)?\s+(-?\d+(?:[.,]\d+)?)\s+до\s+(\d+)\s*(?:знак[а-яё]*|цифр[а-яё]*|разряд[а-яё]*)/);
    if (rnd) {
      var rv = parseFloat(rnd[1].replace(',', '.')), rd = parseInt(rnd[2], 10);
      if (rd >= 0 && rd <= 10) {
        var rounded = rv.toFixed(rd).replace('.', ',');
        var roundedNote = rd === 0 ? 'до целого' : 'до ' + rd + ' ' + (rd === 1 ? 'знака' : 'знаков') + ' после запятой';
        return { result: rounded, reply: '**' + rnd[1].replace('.', ',') + ' ≈ ' + rounded + '** (округлено ' + roundedNote + ').', tool: 'math' };
      }
    }
    var hasDigits = /\d/.test(text);
    if (!hasDigits) return null;
    var cleaned = text
      .replace(/сколько\s+(будет|равно)|посчитай|вычисли|реши|чему\s+равно|найди|калькулятор|пример|пожалуйста|ответь|скажи/gi, ' ')
      .replace(/корень\s+из/gi, 'sqrt ')
      .replace(/в\s+квадрате/gi, '^2')
      .replace(/в\s+кубе/gi, '^3')
      .replace(/умножить\s+на/gi, '*')
      .replace(/разделить\s+на/gi, '/')
      .replace(/плюс/gi, '+')
      .replace(/минус/gi, '-')
      .replace(/[?=]/g, ' ')
      .trim();
    if (!cleaned) return null;
    var allowed = /^[\d\s+\-*/^().,%a-zA-Z]+$/;
    if (!allowed.test(cleaned)) return null;
    var letters = cleaned.replace(/sqrt|sin|cos|tan|abs|log|ln|round|floor|ceil|pi/gi, '').replace(/[^a-zA-Zа-яА-Я]/g, '');
    if (letters.length > 0) return null;
    var hasOperator = /[+\-*/^%]|sqrt|sin|cos|tan|abs|log|ln|round|floor|ceil/i.test(cleaned);
    if (!hasOperator) return null;
    try {
      var value = evalMath(cleaned);
      var pretty = cleaned.replace(/\s+/g, ' ').replace(/sqrt/gi, '√').replace(/\*/g, '×').replace(/\//g, '÷').trim();
      return { result: value, reply: '**' + pretty + ' = ' + fmtNum(value) + '**\n\nТочный результат: `' + String(Math.round(value * 1e10) / 1e10) + '`.', tool: 'math' };
    } catch (e) {
      return null;
    }
  }

  function tryLinearEquation(raw) {
    var s = String(raw || '').toLowerCase().replace(/ё/g, 'е').replace(/[−–—]/g, '-').trim();
    if (s.length > 120 || s.indexOf('=') < 0) return null;
    var norm = s.replace(/\s+/g, '');
    norm = norm.replace(/^(пожалуйста,?)?(помоги(те)?)?(решить|реши(те)?|найти|найди(те)?|вычислить|вычисли(те)?)?(уравнение|пример)?[:]?/, '');
    var m = norm.match(/^([+-]?\d*)x([+-]\d+)?=([+-]?\d+)$/);
    if (!m) return null;
    var aRaw = m[1];
    var a = aRaw === '' || aRaw === '+' ? 1 : (aRaw === '-' ? -1 : parseInt(aRaw, 10));
    var b = m[2] ? parseInt(m[2], 10) : 0;
    var c = parseInt(m[3], 10);
    if (!a) return { reply: 'В уравнении коэффициент при x равен нулю, поэтому это не линейное уравнение с неизвестным x.' };
    var x = (c - b) / a;
    var xStr = String(Math.round(x * 1e6) / 1e6);
    var aStr = a === 1 ? '' : (a === -1 ? '−' : String(a));
    var eqStr = aStr + 'x' + (b > 0 ? ' + ' + b : b < 0 ? ' − ' + Math.abs(b) : '') + ' = ' + c;
    var steps = ['Исходное уравнение: `' + eqStr + '`.'];
    if (b) steps.push('Перенесём число вправо с противоположным знаком: `' + aStr + 'x = ' + c + (b > 0 ? ' − ' + b : ' + ' + Math.abs(b)) + ' = ' + (c - b) + '`.');
    if (a !== 1) steps.push('Разделим обе части на ' + a + ': `x = ' + (c - b) + ' ÷ ' + a + ' = ' + xStr + '`.');
    else steps.push('Получаем: `x = ' + xStr + '`.');
    var check = Math.round((a * x + b) * 1e6) / 1e6;
    var checkLhs = a === 1 ? xStr : (a === -1 ? '−' + xStr : aStr + '·' + xStr);
    return { result: x, reply: '**' + eqStr + ' → x = ' + xStr + '**\n\n' + steps.join('\n') + '\n\nПроверка: ' + checkLhs + (b > 0 ? ' + ' + b : b < 0 ? ' − ' + Math.abs(b) : '') + ' = ' + check + ' ✓', tool: 'math' };
  }

  // ---------------- intent helpers ----------------

  function detectLanguage(text) {
    var t = String(text || '').toLowerCase();
    var rules = [
      [/python|питон|пайтон/, 'python'],
      [/typescript|тайпскрипт/, 'typescript'],
      [/javascript|джаваскрипт|\bjs\b|node\.?js|нод[а-я]*/, 'javascript'],
      [/c\+\+|cpp|си\+\+|си\s*плюс/, 'cpp'],
      [/c#|csharp|си\s*шарп|си\s*шарп/, 'csharp'],
      [/\bjava\b|джава(?!скрипт)/, 'java'],
      [/golang|язык[е]?\s+go\b|\bgo\s+(?:напиши|код)|на\s+go\b/, 'go'],
      [/rust|раст(?:ом|е)?(?![а-я])/, 'rust'],
      [/php|пхп/, 'php'],
      [/ruby|руби(?![а-я])/, 'ruby'],
      [/swift|свифт/, 'swift'],
      [/kotlin|котлин/, 'kotlin'],
      [/\bsql\b|скул/, 'sql'],
      [/\bbash\b|баш(?![а-я])|шелл|shell-?скрипт/, 'bash'],
      [/\blua\b|луа(?![а-я])/, 'lua'],
      [/язык[е]?\s+r\b|\br\s+скрипт/, 'r'],
      [/1[сc](?![а-яa-z0-9])|bsl|бсл/, '1c'],
      [/html|верстк|вёрстк|веб-?страниц/, 'html']
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][0].test(t)) return rules[i][1];
    return null;
  }

  var CODE_VERBS = /(напиши|написать|создай|создать|сделай|сделать|реализуй|сгенерируй|покажи|выведи|набросай|нужен|нужна|нужно|хочу|дай|пример)/;
  var CODE_TASK_HINTS = /(калькулятор|fizzbuzz|fizz\s*buzz|сортир|фибоначч|факториал|сервер|класс|функци|скрипт|программ|код|алгоритм|парсер|бот|todo|список дел|заметк|страниц|сайт|лендинг|запрос|select|join|таблиц|резервн|backup|hello\s*world|привет,?\s*мир|тест|сортировк)/;

  function detectModelFromText(text) {
    var t = String(text || '').toLowerCase();
    if (/astra|астра/.test(t)) return 'astra';
    if (/multitool|мультитул/.test(t)) return 'multitool';
    if (/claude|клод/.test(t)) return 'claude';
    return null;
  }

  function voice(modelId, kind, core) {
    if (modelId === 'claude') {
      var intro = { code: 'Хорошо, разберём задачу по шагам.', image: 'Готово — вот что получилось.', math: 'Посчитаем аккуратно.', knowledge: 'Разберём по сути.' }[kind] || '';
      var outro = (kind === 'code' || kind === 'knowledge') ? '\n\nЕсли нужно, разберу решение подробнее или предложу альтернативу.' : '';
      return (intro ? intro + '\n\n' : '') + core + outro;
    }
    if (modelId === 'astra') return core;
    var mtIntro = { code: 'Готово. Ниже — результат генерации.', image: 'Изображение собрано локально.', math: 'Результат расчёта:', knowledge: 'Нашёл в локальной базе знаний.' }[kind] || '';
    return (mtIntro ? mtIntro + '\n\n' : '') + core;
  }

  function imagePromptClean(text) {
    var t = String(text).trim();
    var cleaned = t.replace(/^(пожалуйста,?\s*)?(нарисуй(?:те)?|сгенерируй(?:те)?|создай(?:те)?|сделай(?:те)?|покажи(?:те)?|изобрази(?:те)?|draw|generate|create)\s+/i, '');
    cleaned = cleaned.replace(/^(мне\s+)?(картинку|изображение|рисунок|арт|постер|обои|фон|фото|иллюстрацию|picture|image)\s*(с|со|на|по|про|в стиле)?\s*/i, '');
    cleaned = cleaned.replace(/^(на тему|по теме|про)\s+/i, '');
    cleaned = cleaned.replace(/^[:\-—]\s*/, '');
    return cleaned.trim() || t;
  }

  var LUCKY_PROMPTS = [
    'неоновый закат над океаном, розовые и бирюзовые оттенки',
    'северное сияние над снежными горами, изумруд и фиолет',
    'космическая туманность и планета с кольцами, звёзды',
    'абстрактные волны бирюзы и фиолетового, поток света',
    'минималистичный закат в золотых тонах, большая арка',
    'геометрический постер с красными и синими формами',
    'огненный вихрь на чёрном фоне, янтарь и красный',
    'ледяные волны и белое солнце, холодные голубые тона'
  ];

  // ---------------- офлайн-помощники для любых запросов ----------------

  function hashStr(s) {
    var h = 0, str = String(s || '');
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function extractCreativeTopic(raw, kind) {
    var s = String(raw || '').replace(/[?!.]+$/g, '').replace(/\s+/g, ' ').trim();
    s = s.replace(/^(пожалуйста[,\s]+)?(придумай|сочини|напиши|расскажи|сгенерируй|создай|дай|спой|спойте|исполни|сыграй)\s+(мне\s+)?/i, '');
    s = s.replace(/^(коротк[а-я]+|небольш[а-я]+|смешн[а-я]+|добр[а-я]+|новогодн[а-я]+|интересн[а-я]+)\s+/i, '');
    s = s.replace(/^(сказк[а-яё]*|рассказ[а-яё]*|истори[а-яё]*|стих[а-яё]*|стихотворени[а-яё]*|поэм[а-яё]*|анекдот[а-яё]*|шутк[а-яё]*|поздравлени[а-яё]*|песн[а-яё]*|сценар[а-яё]*|роман[а-яё]*|повест[а-яё]*|баллад[а-яё]*|миф[а-яё]*|басн[а-яё]*|комикс[а-яё]*|пьес[а-яё]*|сочинени[а-яё]*|эссе|письм[а-яё]*|пост[а-яё]*|текст[а-яё]*)\s*/i, '');
    s = s.replace(/^(фильм[а-яё]*|сериал[а-яё]*|книг[а-яё]*|мультфильм[а-яё]*|игр[а-яё]*)\s+(про|о|об)\s+/i, '');
    s = s.replace(/^для\s+(соцсетей|инстаграма|вконтакте|телеграма|блога|сайта|канала|сторис|твиттера|ленты)\s*(про\s+|о\s+|об\s+|на тему\s+)?/i, '');
    s = s.replace(/^(про|о|об|на тему|по теме|для|к сайту|в стихах)\s+/i, '');
    s = s.trim();
    return s.slice(0, 80);
  }

  function offlinePoem(topic, song) {
    var t = topic || 'добро и тепло';
    var seed = hashStr(t);
    var variants = [
      ['«' + t + '» — как свет впереди,', '«' + t + '» — как искра в груди.', 'Пусть будет ясным наш путь,', 'С «' + t + '» теплее вздохнуть.', '', 'Строчка за строчкой, шаг за шагом', 'Мы открываем новый день.', '«' + t + '» пусть станет добрым знаком', 'И унесёт печаль и тень.'],
      ['Сегодня о теме «' + t + '» скажу я два слова:', 'О том, что нам дорого, близко и ново.', 'Пусть «' + t + '» приносит удачу и свет,', 'Здоровье, улыбки и добрый совет.', '', 'Не бойся мечтать и шагать вперёд —', 'Пусть «' + t + '» к хорошему нас приведёт,', 'И в сердце останется тёплый след', 'На много счастливых и добрых лет.'],
      ['Есть в мире много разных тем,', 'Но тема «' + t + '» — всегда важна.', 'Она — как тихий тёплый свет,', 'Как в песне добрая струна.', '', 'Пусть будет мир, покой и смех,', 'Пусть всё хорошее сбывается,', 'А «' + t + '» пусть радует нас всех', 'И чаще в жизни возвращается.']
    ];
    var lines = variants[seed % variants.length];
    var title = song ? 'Песня на тему «' + t + '» (офлайн-вариант)' : 'Стих на тему «' + t + '» (офлайн-вариант)';
    if (song) lines = lines.concat(['', 'Припев:', '«' + t + '» — наш ориентир,', '«' + t + '» — наш общий мир!']);
    return '### ' + title + '\n\n' + lines.join('\n') + '\n\n_Стих собран офлайн-генератором по шаблону; для авторского текста подключите Ollama._';
  }

  function offlineGreeting(who, event, direct) {
    var w = String(who || '').trim();
    var ev = String(event || 'праздником').trim();
    var head = w ? (direct ? (w.charAt(0).toUpperCase() + w.slice(1) + ', поздравляю с ' + ev + '!') : ('Поздравляю ' + w + ' с ' + ev + '!')) : ('Поздравляю с ' + ev + '!');
    var wishes = 'счастья, крепкого здоровья, удачи, исполнения желаний и радости каждый день';
    if (/дн[её]м рожд|рожд|юбил/i.test(ev)) wishes = 'счастья, крепкого здоровья, удачи, исполнения заветных желаний и радости каждый день';
    else if (/свадьб|брак|венчан|семь/i.test(ev)) wishes = 'любви, согласия, взаимопонимания и семейного счастья';
    else if (/нов(ый|ым)\s*год/i.test(ev)) wishes = 'волшебного настроения, успехов, достатка и исполнения желаний в новом году';
    else if (/8\s*март|женск/i.test(ev)) wishes = 'весеннего настроения, красоты, нежности, тепла и улыбок';
    else if (/23\s*феврал|защитник/i.test(ev)) wishes = 'мужества, силы, надёжности, здоровья и мирного неба';
    var out = '### Поздравление\n\n' + head + '\n\nОт всего сердца желаю ' + wishes + '. Пусть этот день принесёт улыбки, тёплые слова и хорошее настроение, а впереди будет много поводов для радости.\n\nС теплом и самыми добрыми пожеланиями,\n[Ваше имя]\n\n_Офлайн-шаблон; для персонального текста подключите Ollama._';
    return out;
  }

  function offlineStory(topic) {
    var t = topic || 'необычное приключение';
    return '### Сказка про «' + t + '» (офлайн-вариант)\n\nВ одном тихом краю, где утро пахло свежим хлебом, появилась история про «' + t + '». Сначала никто не придал ей значения: она лежала на краю дороги, как маленькое семечко.\n\nНо однажды герой этой истории — любопытный и немного упрямый — решил узнать, что будет, если не пройти мимо. Он сделал первый шаг, и «' + t + '» отозвалась тихим светом. На пути встретились препятствия: сомнения, ошибки и день, когда всё пошло не по плану. Герой хотел сдаться, но вспомнил, зачем начал.\n\nНа помощь пришли друзья — не волшебники, а обычные люди, которые умели слушать и не бросали в беде. Вместе они нашли решение, и то, что казалось невозможным, стало простым и ясным. С тех пор «' + t + '» напоминала всем: большое чудо начинается с маленького шага и доброго поступка.\n\n_Офлайн-сказка по шаблону; для уникального сюжета подключите Ollama._';
  }

  function offlineJoke(topic) {
    var jokes = [
      'Почему программист путает Хэллоуин и Рождество? Потому что OCT 31 = DEC 25.',
      '— Доктор, у меня провалы в памяти. — И давно? — Что давно?',
      '— Как дела? — Как в сказке: чем дальше, тем интереснее. — Так не читай дальше!',
      '— Что общего между холодильником и компьютером? — Оба иногда виснут, и обоим нужна разморозка.',
      'Учитель спрашивает: «Дети, кто знает, почему вода в море солёная?» Вовочка: «Потому что рыбы плачут».'
    ];
    var seed = hashStr(topic || 'joke');
    var picked = [jokes[seed % jokes.length], jokes[(seed + 2) % jokes.length]];
    var out = '### Анекдот\n\n' + picked.join('\n\n');
    if (topic) out += '\n\nА ещё говорят, что «' + topic + '» — это как будильник: сначала его ждёшь, а потом не знаешь, как отключить.';
    out += '\n\n_Шутки из офлайн-сборника; для шутки на заказ лучше подойдёт LLM (Ollama)._';
    return out;
  }

  function offlineEssay(topic) {
    var t = topic || 'важная жизненная тема';
    return '### Сочинение на тему «' + t + '» (офлайн-каркас)\n\n**Вступление.** «' + t + '» — тема, которая заставляет задуматься и по-разному звучит для каждого человека. В ней есть личный и общечеловеческий смысл, и именно это делает её интересной для размышления.\n\n**Основная часть.** С одной стороны, «' + t + '» помогает понять, что по-настоящему важно, и побуждает делать осознанные шаги. С другой стороны, нельзя забывать о разнице взглядов и обстоятельств: то, что верно для одного, может быть сложнее для другого.\n\n**Пример.** В жизни и искусстве мы нередко видим, как «' + t + '» становится точкой опоры: герой преодолевает трудности, меняет взгляд на мир и находит поддержку. Этот пример показывает, что тема раскрывается через поступки, а не только через слова.\n\n**Заключение.** Таким образом, «' + t + '» остаётся важной и многогранной. Каждый выбирает своё отношение к ней, но размышление о ней помогает лучше понять себя и других.\n\n_Офлайн-каркас сочинения с готовой структурой; для полноценного текста подключите Ollama._';
  }

  function offlineOutline(kind, topic) {
    var t = topic || 'новая история';
    var k = kind || 'сценарий';
    return '### ' + k.charAt(0).toUpperCase() + k.slice(1) + ' «' + t + '» — план и начало\n\n**Завязка.** Знакомим читателя с миром и героем, который сталкивается с «' + t + '» и ещё не знает, что это изменит его жизнь.\n\n**Конфликт.** Герой хочет достичь цели, но обстоятельства и собственные сомнения мешают. Появляется противник или трудное испытание.\n\n**Поворот.** Герой находит неожиданную помощь или понимает главную ошибку и решает рискнуть.\n\n**Кульминация и развязка.** Решающее испытание, выбор, последствия и новая мудрость; финал показывает, как изменился герой и мир вокруг.\n\n**Начало (фрагмент):**\n\n> Всё началось с малого: с фразы «' + t + '», брошенной мимоходом. Тогда никто не думал, что она станет началом большой истории…\n\n_Офлайн-план сюжета; для полного текста подключите Ollama._';
  }

  function offlineLetter(topic, raw) {
    var t = String(topic || '');
    var all = String(raw || '') + ' ' + t;
    var buddy = /друг|подруг/i.test(all);
    var friendly = buddy || /мам|пап|бабушк|дедушк|сестр|брат/i.test(all);
    var recip = buddy ? 'Здравствуй, дорогой друг!' : (friendly ? 'Здравствуй(те), родной человек!' : 'Здравствуйте, [Имя]!');
    var subj = t && !/^(другу|подруге|маме|папе|бабушке|дедушке|сестре|брату|коллеге|учителю|соседу)$/i.test(t) ? ' Тема письма — «' + t + '».' : '';
    var body = friendly
      ? 'Пишу, чтобы поделиться главным и просто сказать тёплые слова.' + subj + ' В первом абзаце коротко расскажи, что нового, во втором добавь детали и примеры, а в конце — пожелание и вопрос собеседнику.\n\nЖду ответа. Обнимаю,\n[Ваше имя]'
      : 'Пишу, чтобы поделиться главным и просто сказать тёплые слова.' + subj + ' В первом абзаце коротко расскажите о причине письма, во втором добавьте детали и примеры, а в конце — пожелание и вопрос собеседнику.\n\nБуду рад(а) ответу.\nС уважением,\n[Ваше имя]';
    return '### Письмо (офлайн-шаблон)\n\n' + recip + '\n\n' + body + '\n\n_Офлайн-шаблон; для письма под конкретную ситуацию подключите Ollama или добавьте детали в запрос._';
  }

  function offlinePost(topic) {
    var t = topic || 'полезная тема';
    return '### Пост на тему «' + t + '» (офлайн-черновик)\n\nЕсть тема, о которой стоит поговорить: «' + t + '». Расскажу коротко, почему она важна.\n\n• Первое: с чего всё начинается и кому это нужно.\n• Второе: главный совет или вывод.\n• Третье: что можно сделать уже сегодня.\n\nА что вы думаете о «' + t + '»? Поделитесь в комментариях! Подписывайтесь, если было полезно.\n\n_Черновик по шаблону; для индивидуального стиля подключите Ollama._';
  }

  function offlinePlan(raw, t) {
    if (/недел/.test(t)) {
      return '### План на неделю (офлайн-шаблон)\n\n**Понедельник.** Главная задача недели и 2–3 дела поменьше; 30 минут на планирование и расстановку приоритетов.\n**Вторник.** Глубокая работа над главной задачей — 2 блока по 45–60 минут без отвлечений.\n**Среда.** Встречи, переписка, рутина и одна средняя задача; вечером — короткая проверка прогресса.\n**Четверг.** Ещё один блок глубокой работы и разбор того, что буксует.\n**Пятница.** Завершение дел, отчёт о сделанном, план на следующую неделю.\n**Суббота.** Отдых, семья, хобби или прогулка без телефона.\n**Воскресенье.** Восстановление, подготовка одежды и планов на понедельник.\n\n**Правила:** не больше трёх приоритетов в день; важное — в первые часы; оставляйте 20 % времени на непредвиденное.\n\n_Офлайн-шаблон; для персонального плана подключите Ollama или уточните задачи._';
    }
    if (/утр/.test(t)) {
      return '### План на утро (офлайн-шаблон)\n\n- [ ] Проснуться в одно и то же время и выпить стакан воды.\n- [ ] 5–10 минут лёгкой зарядки или растяжки.\n- [ ] Умыться, одеться, проветрить комнату.\n- [ ] Завтрак без телефона.\n- [ ] Выписать 3 главные задачи на день.\n- [ ] 25–45 минут на самую важную задачу до соцсетей и почты.\n\n_Офлайн-шаблон; для персонального плана подключите Ollama._';
    }
    if (/вечер/.test(t)) {
      return '### План на вечер (офлайн-шаблон)\n\n- [ ] Закончить рабочие дела и записать, что сделано.\n- [ ] Лёгкий ужин и прогулка 15–30 минут.\n- [ ] 20 минут на домашние дела или хобби.\n- [ ] Подготовить вещи и план на завтра.\n- [ ] За 1–2 часа до сна — без экранов, приглушить свет.\n- [ ] Чтение и сон в одно и то же время.\n\n_Офлайн-шаблон; для персонального плана подключите Ollama._';
    }
    return '### Список дел на день (офлайн-шаблон)\n\n**Утро**\n- [ ] Выпить воду, сделать короткую разминку.\n- [ ] Выписать дела и выбрать 3 главных.\n\n**Главное (3 приоритета)**\n- [ ] 1. [Самое важное дело дня]\n- [ ] 2. [Важное, но короче]\n- [ ] 3. [Быстрое дело на 15–20 минут]\n\n**Работа и рутина**\n- [ ] Ответить на сообщения и письма (один блок, а не весь день).\n- [ ] [Текущие задачи]\n\n**Дом и здоровье**\n- [ ] Обед без экрана, прогулка 15–20 минут.\n- [ ] [Домашнее дело]\n\n**Вечер**\n- [ ] Записать, что выполнено, и перенести остальное.\n- [ ] Отдых без работы; сон в привычное время.\n\n**Правило:** не больше 3 приоритетов и оставляйте запас времени на непредвиденное.\n\n_Офлайн-шаблон; для персонального плана подключите Ollama или уточните список дел._';
  }

  function extractJobRole(raw) {
    var m = String(raw || '').match(/(?:на\s+(?:позицию|должность)|для\s+позиции)\s+([^,.!?]+?)(?:\s+в\s+(?:компанию|компании|организацию|фирму)(?![а-яё])|[,!?]|$)/i);
    if (!m) return '';
    var r = m[1].trim().slice(0, 70);
    if (/^[а-яё]+[ая]$/i.test(r) && r.length > 3) r = r.slice(0, -1);
    return r;
  }
  function offlineResume(raw) {
    var role = extractJobRole(raw);
    return '### Резюме (офлайн-шаблон)\n\n**Имя Фамилия**\nГород · телефон · e-mail · Telegram / портфолио\n\n**Желаемая должность:** ' + (role || '[должность из вакансии]') + '\n\n**О себе (2–3 строки):** специализация, опыт работы и одно сильное достижение с цифрой. Например: «Специалист с 4 годами опыта в продажах; увеличил выручку отдела на 28 % за год».\n\n**Опыт работы**\n- **Компания, должность** (месяц.год — месяц.год)\n  - Что делали: 2–3 обязанности.\n  - Результат: «сократил… на 30 %», «увеличил… до…» — с числами.\n- **Предыдущая компания, должность** (период)\n  - Обязанности и измеримый результат.\n\n**Навыки:** профессиональные инструменты, языки, программы, софт-скиллы — 6–10 пунктов под конкретную вакансию.\n\n**Образование:** учебное заведение, специальность, год окончания; курсы и сертификаты.\n\n**Проекты и достижения:** 1–3 пункта с ссылками или цифрами.\n\n**Языки:** русский — свободно; английский — уровень (например, B2).\n\n_Правила: одна страница, без фото и лишних личных данных, конкретика и числа вместо общих слов, адаптация под каждую вакансию._\n\n_Офлайн-шаблон; для заполнения под вашу профессию подключите Ollama или пришлите детали._';
  }

  function offlineCoverLetter(raw) {
    var role = extractJobRole(raw);
    var cm = String(raw || '').match(/в\s+(?:компанию|компании)\s+([^,.!?]+)/i);
    var comp = cm ? cm[1].trim().slice(0, 60) : '';
    var post = role || '[должность]';
    return '### Сопроводительное письмо (офлайн-шаблон)\n\nЗдравствуйте!\n\nМеня заинтересовала вакансия «' + post + '»' + (comp ? ' в компании «' + comp + '»' : '') + '. Я внимательно изучил описание и вижу, что вам нужен человек, который умеет [ключевое требование 1] и [ключевое требование 2].\n\nВ моём опыте есть подходящий результат: [достижение с цифрой, например: «за полгода увеличил число клиентов на 25 %»]. На прошлом месте я отвечал за [2–3 обязанности], поэтому с первых недель смогу включиться в работу без долгого обучения.\n\nМне особенно важно [почему вам интересна именно эта компания или продукт]. Буду рад обсудить, как мой опыт поможет решить ваши задачи, и готов выполнить тестовое задание.\n\nСпасибо за время и внимание!\nС уважением,\n[Имя Фамилия]\n[Телефон, e-mail, Telegram]\n\n_Правила: не больше 200–250 слов, обращение по имени, если оно указано в вакансии, 2–3 факта о вас вместо пересказа резюме._\n\n_Офлайн-шаблон; для персонального письма подключите Ollama или добавьте детали опыта._';
  }

  function offlineToast(raw) {
    var s = String(raw || '').toLowerCase();
    var label = 'Тост', lines;
    if (/свадьб|брак|венчан|молод|жених|невест/.test(s)) {
      label = 'Тост на свадьбу';
      lines = [
        'Дорогие молодожёны! Желаю вам беречь друг друга в мелочах и не разменивать доверие на пустяки. Пусть в доме всегда будут смех, поддержка и общие планы, а семейное счастье только крепнет с каждым годом. За вашу семью!',
        'Сегодня два человека решили идти по жизни вместе. Желаю вам, чтобы любовь не заканчивалась там, где начинаются быт и заботы, а становилась крепче. Совет вам да любовь — поднимем бокалы за молодых!'
      ];
    } else if (/юбил/.test(s)) {
      label = 'Тост на юбилей';
      lines = [
        'Дорогой юбиляр! За плечами — годы труда, мудрости и добрых дел, а впереди — ещё много интересного. Желаю крепкого здоровья, энергии, верных людей рядом и радости от каждого дня. За ваши новые вершины!',
        'В этот прекрасный юбилей хочу сказать главное: вы — человек, с которым рядом теплее и надёжнее. Пусть здоровье не подводит, мечты сбываются, а близкие радуют. За вас!'
      ];
    } else if (/день рожд|рожден|рождён|именин/.test(s)) {
      label = 'Тост на день рождения';
      lines = [
        'Дорогой именинник! Желаю не просто счастья, а чтобы каждый день находились поводы для улыбки и люди, которые вас любят. Пусть дела спорятся, здоровье крепнет, а мечты сбываются. За вас!',
        'В день рождения хочу пожелать главного: здоровья, искренних друзей и смелости для новых начинаний. Пусть этот год будет добрее предыдущего и принесёт больше поводов для гордости. За именинника!'
      ];
    } else if (/новый год|новогодн|31 декабря/.test(s)) {
      label = 'Новогодний тост';
      lines = [
        'Пусть новый год принесёт здоровье и спокойствие, умножит то, что дорого, и научит радоваться простым вещам. Оставим в прошлом обиды и тревоги. С Новым годом!',
        'Под бой курантов загадаем самое главное и пожелаем друг другу сил и веры в хорошее. Пусть новый год будет добрее и щедрее на встречи с близкими. За новый год!'
      ];
    } else if (/коллег|работ|делов|партн|команд|успех/.test(s)) {
      label = 'Деловой тост';
      lines = [
        'Коллеги, спасибо за общее дело и надёжность. Желаю интересных задач, достойных результатов и людей, с которыми хочется работать. За нашу команду!',
        'Пусть проекты запускаются в срок, идеи находят поддержку, а успех будет общим. За сотрудничество и новые победы!'
      ];
    } else {
      label = 'Тост';
      lines = [
        'Хочу поднять бокал за то, что нас объединяет: за близких людей, поддержку и умение радоваться жизни. Пусть хорошие новости приходят чаще, а трудности обходят стороной. За нас!',
        'За встречу, за искренние разговоры и за то, чтобы каждый день находился повод сказать друг другу спасибо. Пусть всё задуманное сбудется!'
      ];
    }
    return '### ' + label + '\n\n' + lines.join('\n\n— — —\n\n') + '\n\n_Офлайн-шаблон; для персонального тоста подключите Ollama или добавьте детали повода._';
  }

  var RIDDLES = [
    { q: 'Без рук, без ног, а ворота отворяет.', a: 'Ветер', tag: 'природа' },
    { q: 'Течёт, течёт — не вытечет; бежит, бежит — не выбежит.', a: 'Река', tag: 'природа' },
    { q: 'Сидит дед, во сто шуб одет; кто его раздевает, тот слёзы проливает.', a: 'Лук', tag: 'природа' },
    { q: 'Зимой и летом одним цветом.', a: 'Ель или сосна', tag: 'природа' },
    { q: 'В воде купался, сухим остался.', a: 'Гусь', tag: 'животные' },
    { q: 'Не портной, а всю жизнь с иголками ходит.', a: 'Ёж', tag: 'животные' },
    { q: 'Мягкие лапки, а в лапках царапки.', a: 'Кошка', tag: 'животные' },
    { q: 'Кто зимой холодной ходит злой, голодный?', a: 'Волк', tag: 'животные' },
    { q: 'Два конца, два кольца, посередине гвоздик.', a: 'Ножницы', tag: 'дом' },
    { q: 'Висит груша — нельзя скушать.', a: 'Лампочка', tag: 'дом' },
    { q: 'Стоит поперёк входа, одна рука в комнате, другая на улице.', a: 'Дверь', tag: 'дом' },
    { q: 'Без окон, без дверей, полна горница людей.', a: 'Огурец', tag: 'дом' },
    { q: 'Что идёт, не двигаясь с места?', a: 'Время', tag: 'время' },
    { q: 'Кто говорит молча?', a: 'Книга', tag: 'книга' },
    { q: 'Маленький, удаленький, сквозь землю прошёл, красну шапочку нашёл.', a: 'Гриб', tag: 'природа' },
    { q: 'Сам алый, сахарный, кафтан зелёный, бархатный.', a: 'Арбуз', tag: 'природа' }
  ];
  function offlineRiddle(raw) {
    var s = String(raw || '').toLowerCase();
    var pool = null;
    if (/кот|кошк/.test(s)) pool = RIDDLES.filter(function (r) { return /кошк/i.test(r.a); });
    else if (/собак|щен|пёс|пес/.test(s)) pool = RIDDLES.filter(function (r) { return /собак|щен|пёс/i.test(r.a); });
    if (!pool || !pool.length) {
      var tag = '';
      if (/животн|звер|лес/.test(s)) tag = 'животные';
      else if (/природ|река|растен|гриб|ягод|погод/.test(s)) tag = 'природа';
      else if (/дом|вещ|быт|комнат|кухн/.test(s)) tag = 'дом';
      else if (/врем|час/.test(s)) tag = 'время';
      else if (/книг|школ|букв|учёб|учеб/.test(s)) tag = 'книга';
      pool = RIDDLES.filter(function (r) { return !tag || r.tag === tag; });
    }
    if (!pool.length) pool = RIDDLES;
    var seed = hashStr(s || 'riddle');
    var pick1 = pool[seed % pool.length];
    var pick2 = pool[(seed + 3) % pool.length];
    var list = (pick2 && pick2 !== pick1 && pool.length > 1) ? [pick1, pick2] : [pick1];
    return '### Загадка\n\n' + list.map(function (r, i) { return (list.length > 1 ? (i + 1) + '. ' : '') + r.q; }).join('\n') + '\n\n**Ответ:** ' + list.map(function (r) { return r.a; }).join('; ') + '.\n\n_Загадки из офлайн-сборника; попросите «ещё загадку», чтобы продолжить._';
  }

  var TWISTERS = [
    'Карл у Клары украл кораллы, а Клара у Карла украла кларнет.',
    'Шла Саша по шоссе и сосала сушку.',
    'От топота копыт пыль по полю летит.',
    'На дворе трава, на траве дрова.',
    'Корабли лавировали, лавировали, да не вылавировали.',
    'Ехал Грека через реку, видит Грека — в реке рак. Сунул Грека руку в реку, рак за руку Греку цап.',
    'Ткёт ткач ткани на платки Тане.',
    'Кукушка кукушонку купила капюшон. Надел кукушонок капюшон — как в капюшоне он смешон.',
    'Ужа ужалила ужица. Ужу с ужицей не ужиться.',
    'Вёз на гору Саня сани, ехал с горки Саня сам.'
  ];
  var twisterCursor = 0;
  function offlineTwister() {
    var a = TWISTERS[twisterCursor % TWISTERS.length];
    var b = TWISTERS[(twisterCursor + 4) % TWISTERS.length];
    twisterCursor++;
    return '### Скороговорка\n\n' + a + '\n\n' + b + '\n\n_Проговаривайте медленно и чётко, затем постепенно ускоряйте темп; попросите «ещё скороговорку», чтобы продолжить._';
  }

  var VOC_MAP = {
    'маму': 'Мама', 'мамулю': 'Мамочка', 'мамочку': 'Мамочка', 'мамулечку': 'Мамочка', 'маме': 'Мама', 'мамуле': 'Мамочка', 'мамочке': 'Мамочка',
    'папу': 'Папа', 'папочку': 'Папочка', 'папе': 'Папа', 'папочке': 'Папочка', 'бабушку': 'Бабушка', 'бабушке': 'Бабушка',
    'дедушку': 'Дедушка', 'дедушке': 'Дедушка', 'сестру': 'Сестра', 'сестре': 'Сестра', 'сестренку': 'Сестрёнка', 'сестренке': 'Сестрёнка',
    'брата': 'Брат', 'брату': 'Брат', 'подругу': 'Подруга', 'подруге': 'Подруга', 'подружку': 'Подружка', 'подружке': 'Подружка',
    'друга': 'Друг', 'другу': 'Друг', 'жену': 'Жена', 'жене': 'Жена', 'мужа': 'Муж', 'мужу': 'Муж', 'дочку': 'Дочка', 'дочке': 'Дочка',
    'дочь': 'Дочка', 'дочери': 'Дочка', 'сына': 'Сын', 'сыну': 'Сын', 'сыночка': 'Сыночек', 'сыночку': 'Сыночек', 'коллегу': 'Коллега', 'коллеге': 'Коллега',
    'учителя': 'Учитель', 'учителю': 'Учитель', 'учительницу': 'Учительница', 'учительнице': 'Учительница', 'маму и папу': 'Мама и папа',
    'родителей': 'Родители', 'родителям': 'Родители', 'мама': 'Мама', 'папа': 'Папа', 'бабушка': 'Бабушка', 'дедушка': 'Дедушка'
  };

  function creativeReply(raw, t, modelId) {
    if (/(код|скрипт|программ|функци[яюи]|класс|sql|бот|сервер|сайт|страниц|лендинг|запрос|таблиц|калькулятор)/.test(t) && /(напиши|создай|сгенерируй)/.test(t)) return null;
    var m;
    var planner = /(список дел|распорядок дня|режим дня|план на (день|неделю|утро|вечер)|утренний распорядок|вечерний распорядок)/.test(t) && /(составь|сделай|напиши|придумай|дай|нужен|нужна|помоги|список|план)/.test(t) && !/(как составить|как сделать|что такое|зачем|советы|правила)/.test(t);
    if (planner) {
      return { text: voice(modelId, 'knowledge', offlinePlan(raw, t)), tools: ['offline-creative', 'plan'] };
    }
    var cover = /(сопроводительн|мотивационн|cover letter)/.test(t) && /(напиши|составь|сделай|создай|помоги)/.test(t) && !/(как |что такое|совет|правил)/.test(t);
    if (cover) {
      return { text: voice(modelId, 'knowledge', offlineCoverLetter(raw)), tools: ['offline-creative', 'cover-letter'] };
    }
    var resume = /(напиши|составь|сделай|создай|помоги)[а-яё]*\s+.*резюме|^резюме$/.test(t) && !/(как |что такое|совет|правил)/.test(t);
    if (resume) {
      return { text: voice(modelId, 'knowledge', offlineResume(raw)), tools: ['offline-creative', 'resume'] };
    }
    var toast = /(придумай|сочини|напиши|предложи|скажи|дай|нужен)[а-яё]*\s+.*тост|^тост\s+на\s+(свадьб|юбил|день рожд|новый год|праздник)/.test(t);
    if (toast) {
      return { text: voice(modelId, 'knowledge', offlineToast(raw)), tools: ['offline-creative', 'toast'] };
    }
    var riddle = /(придумай|загадай|расскажи|дай|ещё|еще)[а-яё]*\s+.*загадк/.test(t);
    if (riddle) {
      return { text: voice(modelId, 'knowledge', offlineRiddle(raw)), tools: ['offline-creative', 'riddle'] };
    }
    var twister = /(расскажи|придумай|скажи|дай|напомни|ещё|еще)[а-яё]*\s+.*скороговорк/.test(t);
    if (twister) {
      return { text: voice(modelId, 'knowledge', offlineTwister()), tools: ['offline-creative', 'tongue-twister'] };
    }
    var greeting = /(поздравь|поздравьте|поздравлен|пожелани)/.test(t) && !/правил/.test(t) && /(поздрав|пожела)/.test(t);
    if (greeting) {
      var pm = raw.match(/поздрав[а-яё]*\s+(?:мне\s+)?(.+?)\s+с\s+([^,.!?]+)/i);
      var who = '', ev = '', direct = false;
      if (pm) { who = pm[1].trim(); ev = pm[2].trim(); }
      if (!ev) {
        var alt = raw.match(/(?:поздравлени[ея]|пожелани[ея]|поздравь|поздравьте|пожелай(?:те)?)\s+с\s+([^,.!?]+)/i);
        if (alt) {
          ev = alt[1].trim();
          var dm = ev.match(/^(.*?)\s+(?:для\s+)?([а-яё]+)$/i);
          if (dm && VOC_MAP && VOC_MAP[dm[2].toLowerCase()]) { ev = dm[1].trim(); who = dm[2].trim(); }
          else { var fm = raw.match(/для\s+([а-яё]+)/i); if (fm) who = fm[1].trim(); }
        }
      }
      if (!ev) ev = extractCreativeTopic(raw, 'greeting') || 'праздником';
      ev = ev.replace(/^с\s+/i, '').trim();
      if (who && VOC_MAP && VOC_MAP[who.toLowerCase()]) { who = VOC_MAP[who.toLowerCase()]; direct = true; }
      return { text: voice(modelId, 'knowledge', offlineGreeting(who, ev, direct)), tools: ['offline-creative', 'greeting'] };
    }
    var isQuestionLike = /^(как|что|почему|зачем|чем|где|когда|кто|какие|какой|какая|можно ли|нужно ли|расскажи\s+(?:о|об|про)\s+)/.test(t) || /(как (выучить|запомнить|написать|сочинить|читать|понимать|отличить)|что такое|правила|виды|анализ|разбор|определение|смысл)/.test(t);
    var joke = /(анекдот|шутк|пошути|рассмеши|смешн)/.test(t) && /(придумай|расскажи|напиши|сгенерируй|пошути|рассмеши|дай)/.test(t) && !isQuestionLike;
    if (joke) {
      var jt = extractCreativeTopic(raw, 'joke');
      return { text: voice(modelId, 'knowledge', offlineJoke(jt)), tools: ['offline-creative', 'joke'] };
    }
    var poem = /(стих|поэм|баллад|рифм|песн|песенк|спой)/.test(t) && /(придумай|сочини|напиши|прочитай|спой|исполни|сыграй|расскажи|создай|сгенерируй)/.test(t) && !isQuestionLike;
    if (poem) {
      var pt = extractCreativeTopic(raw, 'poem');
      var isSong = /(песн|песенк)/.test(t);
      return { text: voice(modelId, 'knowledge', offlinePoem(pt, isSong)), tools: ['offline-creative', isSong ? 'song' : 'poem'] };
    }
    var essay = /(сочинени|эссе)/.test(t) && /(напиши|придумай|составь|помоги|на тему)/.test(t);
    if (essay) {
      var et = extractCreativeTopic(raw, 'essay');
      return { text: voice(modelId, 'knowledge', offlineEssay(et)), tools: ['offline-creative', 'essay'] };
    }
    var letter = /(письмо|письма|обращение)/.test(t) && /(напиши|составь|придумай|создай)/.test(t);
    if (letter) {
      var lt = extractCreativeTopic(raw, 'letter');
      return { text: voice(modelId, 'knowledge', offlineLetter(lt, raw)), tools: ['offline-creative', 'letter'] };
    }
    var post = /(пост|публикац|пост для|текст для соцсет)/.test(t) && /(напиши|составь|придумай|создай)/.test(t);
    if (post) {
      var pt2 = extractCreativeTopic(raw, 'post');
      return { text: voice(modelId, 'knowledge', offlinePost(pt2)), tools: ['offline-creative', 'post'] };
    }
    var story = /(сказк|рассказ|истори|роман|повест|миф|басн|комикс|пьес|сценар)/.test(t) && /(придумай|сочини|напиши|расскажи|сгенерируй|создай|дай)/.test(t) && !isQuestionLike;
    if (story) {
      var st = extractCreativeTopic(raw, 'story');
      var rawm = t.match(/сказк|рассказ|роман|повест|миф|басн|комикс|пьес|сценар|истори/);
      var kmap = { 'сказк': 'сказка', 'рассказ': 'рассказ', 'роман': 'роман', 'повест': 'повесть', 'миф': 'миф', 'басн': 'басня', 'комикс': 'комикс', 'пьес': 'пьеса', 'сценар': 'сценарий', 'истори': 'история' };
      var kind = rawm ? (kmap[rawm[0]] || 'история') : 'история';
      var outline = /(роман|повесть|пьеса|сценарий|комикс)/.test(kind);
      return { text: voice(modelId, 'knowledge', outline ? offlineOutline(kind, st) : offlineStory(st)), tools: ['offline-creative', outline ? 'outline' : 'story'] };
    }
    return null;
  }

  function articleById(id) {
    if (!window.LuminaKnowledge || !id) return null;
    var arts = window.LuminaKnowledge.articles;
    for (var i = 0; i < arts.length; i++) if (arts[i].id === id) return arts[i];
    return null;
  }

  function prevArticleFromHistory(history) {
    if (!history || !history.length || !window.LuminaKnowledge) return null;
    for (var i = history.length - 1; i >= 0; i--) {
      var m = history[i];
      if (!m || m.role !== 'assistant' || !m.tools || !m.tools.length) continue;
      for (var j = 0; j < m.tools.length; j++) {
        var a = articleById(m.tools[j]);
        if (a) return { article: a, text: m.text || '' };
      }
    }
    return null;
  }

  function briefFromArticle(a) {
    var body = String(a.body || '').replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
    var sents = body.match(/[^.!?…]+[.!?…]+(?=\s|$)/g) || [body];
    var out = sents.slice(0, 2).join(' ').trim();
    var lines = String(a.body || '').split('\n').filter(function (l) { return /^\s*[-–•*]/.test(l); }).slice(0, 4).map(function (l) { return '• ' + l.replace(/^\s*[-–•*]\s*/, '').replace(/\*\*/g, '').replace(/`/g, '').trim(); });
    if (lines.length) out += '\n\n' + lines.join('\n');
    return out;
  }

  function examplesFromArticle(a) {
    var body = String(a.body || '').replace(/\*\*/g, '').replace(/`/g, '');
    var parts = body.split(/(?<=[.!?…])\s+|\n+/).map(function (x) { return x.replace(/^\s*[-–•*]\s*/, '').trim(); }).filter(function (x) { return x.length > 25; });
    var ex = parts.filter(function (x) { return /(например|например,|пример|это как|также|так,|в быту|в жизни|в России)/i.test(x); }).slice(0, 3);
    if (!ex.length) ex = parts.slice(1, 4);
    return ex;
  }

  var PHRASE_DICT = {
    'привет': 'hello', 'здравствуйте': 'hello', 'доброе утро': 'good morning', 'добрый день': 'good afternoon',
    'добрый вечер': 'good evening', 'спокойной ночи': 'good night', 'как дела': 'how are you',
    'спасибо': 'thank you', 'пожалуйста': 'please', 'извините': 'excuse me', 'до свидания': 'goodbye',
    'пока': 'bye', 'да': 'yes', 'нет': 'no', 'сколько стоит': 'how much is it',
    'где туалет': 'where is the toilet', 'где находится': 'where is', 'я не понимаю': 'I do not understand',
    'вы говорите по-английски': 'do you speak English', 'помогите': 'help', 'вода': 'water', 'еда': 'food',
    'кофе': 'coffee', 'чай': 'tea', 'деньги': 'money', 'друг': 'friend', 'любовь': 'love', 'мир': 'peace',
    'семья': 'family', 'работа': 'work', 'дом': 'home', 'время': 'time', 'солнце': 'sun', 'луна': 'moon',
    'небо': 'sky', 'море': 'sea', 'книга': 'book', 'музыка': 'music', 'кино': 'cinema', 'кошка': 'cat',
    'собака': 'dog', 'здоровье': 'health', 'счастье': 'happiness', 'хорошо': 'good', 'плохо': 'bad',
    'большой': 'big', 'маленький': 'small', 'сегодня': 'today', 'завтра': 'tomorrow', 'вчера': 'yesterday',
    'утро': 'morning', 'вечер': 'evening', 'ночь': 'night', 'день': 'day', 'один': 'one', 'два': 'two',
    'три': 'three', 'десять': 'ten', 'сто': 'hundred', 'где': 'where', 'когда': 'when', 'почему': 'why',
    'как': 'how', 'что': 'what', 'кто': 'who', 'и': 'and', 'или': 'or',
    'hello': 'привет', 'hi': 'привет', 'good morning': 'доброе утро', 'good afternoon': 'добрый день',
    'good evening': 'добрый вечер', 'good night': 'спокойной ночи', 'how are you': 'как дела',
    'thank you': 'спасибо', 'thanks': 'спасибо', 'please': 'пожалуйста', 'excuse me': 'извините',
    'goodbye': 'до свидания', 'bye': 'пока', 'yes': 'да', 'no': 'нет', 'how much is it': 'сколько стоит',
    'where is the toilet': 'где туалет', 'where is': 'где находится', 'i do not understand': 'я не понимаю',
    'do you speak english': 'вы говорите по-английски', 'help': 'помогите', 'water': 'вода', 'food': 'еда',
    'coffee': 'кофе', 'tea': 'чай', 'money': 'деньги', 'friend': 'друг', 'love': 'любовь', 'peace': 'мир',
    'family': 'семья', 'work': 'работа', 'home': 'дом', 'time': 'время', 'sun': 'солнце', 'moon': 'луна',
    'sky': 'небо', 'sea': 'море', 'book': 'книга', 'music': 'музыка', 'cinema': 'кино', 'cat': 'кошка',
    'dog': 'собака', 'health': 'здоровье', 'happiness': 'счастье', 'good': 'хорошо', 'bad': 'плохо',
    'big': 'большой', 'small': 'маленький', 'today': 'сегодня', 'tomorrow': 'завтра', 'yesterday': 'вчера',
    'morning': 'утро', 'evening': 'вечер', 'night': 'ночь', 'day': 'день', 'one': 'один', 'two': 'два',
    'three': 'три', 'ten': 'десять', 'hundred': 'сто', 'where': 'где', 'when': 'когда', 'why': 'почему',
    'how': 'как', 'what': 'что', 'who': 'кто', 'and': 'и', 'or': 'или',
    'большое спасибо': 'thank you very much', 'добро пожаловать': 'welcome', 'приятного аппетита': 'enjoy your meal',
    'с днём рождения': 'happy birthday', 'с новым годом': 'happy new year', 'удачи': 'good luck',
    'я тебя люблю': 'I love you', 'как тебя зовут': 'what is your name', 'меня зовут': 'my name is',
    'я': 'I', 'ты': 'you', 'вы': 'you', 'он': 'he', 'она': 'she', 'мы': 'we', 'они': 'they', 'это': 'this',
    'мой': 'my', 'твой': 'your', 'люблю': 'love', 'хочу': 'want', 'знаю': 'know', 'думаю': 'think',
    'понимаю': 'understand', 'говорю': 'speak', 'работаю': 'work', 'живу': 'live', 'учусь': 'study',
    'делаю': 'do', 'вижу': 'see', 'ем': 'eat', 'пью': 'drink', 'сплю': 'sleep', 'читаю': 'read',
    'пишу': 'write', 'иду': 'go', 'нравится': 'like',
    'thank you very much': 'большое спасибо', 'you are welcome': 'пожалуйста', 'welcome': 'добро пожаловать',
    'enjoy your meal': 'приятного аппетита', 'happy birthday': 'с днём рождения', 'happy new year': 'с новым годом',
    'good luck': 'удачи', 'i love you': 'я тебя люблю', 'what is your name': 'как тебя зовут', 'my name is': 'меня зовут',
    'i': 'я', 'you': 'ты', 'he': 'он', 'she': 'она', 'we': 'мы', 'they': 'они', 'this': 'это', 'my': 'мой',
    'your': 'твой', 'want': 'хочу', 'know': 'знаю', 'think': 'думаю', 'understand': 'понимаю', 'speak': 'говорю',
    'live': 'живу', 'study': 'учусь', 'do': 'делать', 'see': 'вижу', 'eat': 'ем', 'drink': 'пью', 'sleep': 'сплю',
    'read': 'читаю', 'write': 'пишу', 'go': 'иду', 'like': 'нравится',
    'доллар': 'dollar', 'доллары': 'dollars', 'евро': 'euro', 'рубль': 'ruble', 'рубли': 'rubles', 'юань': 'yuan',
    'dollar': 'доллар', 'dollars': 'доллары', 'euro': 'евро', 'ruble': 'рубль', 'rubles': 'рубли', 'yuan': 'юань',
    'где находится метро': 'where is the subway', 'метро': 'subway', 'находится': 'is located', 'автобус': 'bus',
    'поезд': 'train', 'аэропорт': 'airport', 'вокзал': 'train station', 'гостиница': 'hotel', 'ресторан': 'restaurant',
    'магазин': 'shop', 'аптека': 'pharmacy', 'больница': 'hospital', 'полиция': 'police', 'улица': 'street',
    'билет': 'ticket', 'паспорт': 'passport', 'меню': 'menu', 'счёт': 'bill', 'рынок': 'market', 'пляж': 'beach',
    'subway': 'метро', 'bus': 'автобус', 'train': 'поезд', 'airport': 'аэропорт', 'hotel': 'гостиница',
    'restaurant': 'ресторан', 'shop': 'магазин', 'pharmacy': 'аптека', 'hospital': 'больница', 'police': 'полиция',
    'street': 'улица', 'ticket': 'билет', 'passport': 'паспорт', 'menu': 'меню', 'beach': 'пляж'
  };

  var FR_PHRASES = {
    'привет': 'bonjour', 'здравствуйте': 'bonjour', 'доброе утро': 'bonjour', 'добрый день': 'bonjour', 'добрый вечер': 'bonsoir',
    'спокойной ночи': 'bonne nuit', 'как дела': 'comment ça va', 'спасибо': 'merci', 'большое спасибо': 'merci beaucoup',
    'пожалуйста': "s'il vous plaît", 'извините': 'excusez-moi', 'до свидания': 'au revoir', 'пока': 'à bientôt', 'да': 'oui', 'нет': 'non',
    'сколько стоит': 'combien ça coûte', 'где туалет': 'où sont les toilettes', 'я не понимаю': 'je ne comprends pas',
    'помогите': 'aidez-moi', 'вода': 'eau', 'кофе': 'café', 'чай': 'thé', 'еда': 'nourriture', 'деньги': 'argent', 'друг': 'ami',
    'любовь': 'amour', 'мир': 'paix', 'семья': 'famille', 'хорошо': 'bien', 'плохо': 'mal', 'сегодня': "aujourd'hui",
    'завтра': 'demain', 'вчера': 'hier', 'я тебя люблю': "je t'aime", 'как тебя зовут': "comment tu t'appelles",
    'меня зовут': "je m'appelle", 'приятного аппетита': 'bon appétit', 'с днём рождения': 'joyeux anniversaire',
    'с новым годом': 'bonne année', 'удачи': 'bonne chance', 'добро пожаловать': 'bienvenue',
    'и': 'et', 'или': 'ou', 'я': 'je', 'ты': 'tu', 'люблю': 'aime', 'хочу': 'veux'
  };
  var DE_PHRASES = {
    'привет': 'hallo', 'здравствуйте': 'guten Tag', 'доброе утро': 'guten Morgen', 'добрый день': 'guten Tag',
    'добрый вечер': 'guten Abend', 'спокойной ночи': 'gute Nacht', 'как дела': "wie geht's", 'спасибо': 'danke',
    'большое спасибо': 'vielen Dank', 'пожалуйста': 'bitte', 'извините': 'Entschuldigung', 'до свидания': 'auf Wiedersehen',
    'пока': 'tschüss', 'да': 'ja', 'нет': 'nein', 'сколько стоит': 'wie viel kostet das', 'где туалет': 'wo ist die Toilette',
    'я не понимаю': 'ich verstehe nicht', 'помогите': 'helfen Sie mir', 'вода': 'Wasser', 'кофе': 'Kaffee', 'чай': 'Tee',
    'еда': 'Essen', 'деньги': 'Geld', 'друг': 'Freund', 'любовь': 'Liebe', 'мир': 'Frieden', 'семья': 'Familie',
    'хорошо': 'gut', 'плохо': 'schlecht', 'сегодня': 'heute', 'завтра': 'morgen', 'вчера': 'gestern',
    'я тебя люблю': 'ich liebe dich', 'как тебя зовут': 'wie heißt du', 'меня зовут': 'ich heiße',
    'приятного аппетита': 'guten Appetit', 'с днём рождения': 'alles Gute zum Geburtstag', 'с новым годом': 'frohes neues Jahr',
    'удачи': 'viel Glück', 'добро пожаловать': 'willkommen',
    'и': 'und', 'или': 'oder', 'я': 'ich', 'ты': 'du', 'люблю': 'liebe', 'хочу': 'will'
  };
  var ES_PHRASES = {
    'привет': 'hola', 'здравствуйте': 'buenos días', 'доброе утро': 'buenos días', 'добрый день': 'buenas tardes',
    'добрый вечер': 'buenas noches', 'спокойной ночи': 'buenas noches', 'как дела': '¿cómo estás?', 'спасибо': 'gracias',
    'большое спасибо': 'muchas gracias', 'пожалуйста': 'por favor', 'извините': 'perdón', 'до свидания': 'adiós',
    'пока': 'hasta luego', 'да': 'sí', 'нет': 'no', 'сколько стоит': '¿cuánto cuesta?', 'где туалет': '¿dónde está el baño?',
    'я не понимаю': 'no entiendo', 'помогите': 'ayúdeme', 'вода': 'agua', 'кофе': 'café', 'чай': 'té', 'еда': 'comida',
    'деньги': 'dinero', 'друг': 'amigo', 'любовь': 'amor', 'мир': 'paz', 'семья': 'familia', 'хорошо': 'bien', 'плохо': 'mal',
    'сегодня': 'hoy', 'завтра': 'mañana', 'вчера': 'ayer', 'я тебя люблю': 'te quiero', 'как тебя зовут': '¿cómo te llamas?',
    'меня зовут': 'me llamo', 'приятного аппетита': '¡buen provecho!', 'с днём рождения': '¡feliz cumpleaños!',
    'с новым годом': '¡feliz año nuevo!', 'удачи': 'buena suerte', 'добро пожаловать': 'bienvenido',
    'и': 'y', 'или': 'o', 'я': 'yo', 'ты': 'tú', 'люблю': 'amo', 'хочу': 'quiero'
  };
  var IT_PHRASES = {
    'привет': 'ciao', 'здравствуйте': 'buongiorno', 'доброе утро': 'buongiorno', 'добрый день': 'buongiorno',
    'добрый вечер': 'buonasera', 'спокойной ночи': 'buonanotte', 'как дела': 'come stai', 'спасибо': 'grazie',
    'большое спасибо': 'grazie mille', 'пожалуйста': 'per favore', 'извините': 'mi scusi', 'до свидания': 'arrivederci',
    'пока': 'ciao', 'да': 'sì', 'нет': 'no', 'сколько стоит': 'quanto costa', 'где туалет': "dov'è il bagno",
    'я не понимаю': 'non capisco', 'помогите': 'aiuto', 'вода': 'acqua', 'кофе': 'caffè', 'чай': 'tè', 'еда': 'cibo',
    'деньги': 'soldi', 'друг': 'amico', 'любовь': 'amore', 'мир': 'pace', 'семья': 'famiglia', 'хорошо': 'bene',
    'плохо': 'male', 'сегодня': 'oggi', 'завтра': 'domani', 'вчера': 'ieri', 'я тебя люблю': 'ti amo',
    'как тебя зовут': 'come ti chiami', 'меня зовут': 'mi chiamo', 'приятного аппетита': 'buon appetito',
    'с днём рождения': 'buon compleanno', 'с новым годом': 'buon anno', 'удачи': 'buona fortuna', 'добро пожаловать': 'benvenuto',
    'и': 'e', 'или': 'o', 'я': 'io', 'ты': 'tu', 'люблю': 'amo', 'хочу': 'voglio'
  };
  var TR_PHRASES = {
    'привет': 'merhaba', 'здравствуйте': 'merhaba', 'доброе утро': 'günaydın', 'добрый день': 'iyi günler',
    'добрый вечер': 'iyi akşamlar', 'спокойной ночи': 'iyi geceler', 'как дела': 'nasılsın', 'спасибо': 'teşekkür ederim',
    'большое спасибо': 'çok teşekkür ederim', 'пожалуйста': 'lütfen', 'извините': 'affedersiniz', 'до свидания': 'hoşça kal',
    'пока': 'görüşürüz', 'да': 'evet', 'нет': 'hayır', 'сколько стоит': 'ne kadar', 'где туалет': 'tuvalet nerede',
    'я не понимаю': 'anlamıyorum', 'помогите': 'yardım edin', 'вода': 'su', 'кофе': 'kahve', 'чай': 'çay', 'еда': 'yemek',
    'деньги': 'para', 'друг': 'arkadaş', 'любовь': 'aşk', 'мир': 'barış', 'семья': 'aile', 'хорошо': 'iyi', 'плохо': 'kötü',
    'сегодня': 'bugün', 'завтра': 'yarın', 'вчера': 'dün', 'я тебя люблю': 'seni seviyorum', 'как тебя зовут': 'adın ne',
    'меня зовут': 'benim adım', 'приятного аппетита': 'afiyet olsun', 'с днём рождения': 'doğum günün kutlu olsun',
    'с новым годом': 'mutlu yıllar', 'удачи': 'iyi şanslar', 'добро пожаловать': 'hoş geldin',
    'и': 've', 'или': 'veya', 'я': 'ben', 'ты': 'sen', 'люблю': 'seviyorum', 'хочу': 'istiyorum'
  };
  var PT_PHRASES = {
    'привет': 'olá', 'здравствуйте': 'olá', 'доброе утро': 'bom dia', 'добрый день': 'boa tarde', 'добрый вечер': 'boa noite',
    'спокойной ночи': 'boa noite', 'как дела': 'tudo bem', 'спасибо': 'obrigado / obrigada', 'большое спасибо': 'muito obrigado',
    'пожалуйста': 'por favor', 'извините': 'desculpe', 'до свидания': 'até logo', 'пока': 'tchau', 'да': 'sim', 'нет': 'não',
    'сколько стоит': 'quanto custa', 'где туалет': 'onde fica o banheiro', 'я не понимаю': 'não entendo', 'помогите': 'socorro',
    'вода': 'água', 'кофе': 'café', 'чай': 'chá', 'еда': 'comida', 'деньги': 'dinheiro', 'друг': 'amigo', 'любовь': 'amor',
    'мир': 'paz', 'семья': 'família', 'хорошо': 'bem', 'плохо': 'mal', 'сегодня': 'hoje', 'завтра': 'amanhã', 'вчера': 'ontem',
    'я тебя люблю': 'eu te amo', 'как тебя зовут': 'como você se chama', 'меня зовут': 'meu nome é',
    'приятного аппетита': 'bom apetite', 'с днём рождения': 'feliz aniversário', 'с новым годом': 'feliz ano novo',
    'удачи': 'boa sorte', 'добро пожаловать': 'bem-vindo', 'и': 'e', 'или': 'ou', 'я': 'eu', 'ты': 'você', 'люблю': 'amo', 'хочу': 'quero'
  };
  var PL_PHRASES = {
    'привет': 'cześć', 'здравствуйте': 'dzień dobry', 'доброе утро': 'dzień dobry', 'добрый день': 'dzień dobry',
    'добрый вечер': 'dobry wieczór', 'спокойной ночи': 'dobranoc', 'как дела': 'jak się masz', 'спасибо': 'dziękuję',
    'большое спасибо': 'dziękuję bardzo', 'пожалуйста': 'proszę', 'извините': 'przepraszam', 'до свидания': 'do widzenia',
    'пока': 'pa', 'да': 'tak', 'нет': 'nie', 'сколько стоит': 'ile to kosztuje', 'где туалет': 'gdzie jest toaleta',
    'я не понимаю': 'nie rozumiem', 'помогите': 'pomocy', 'вода': 'woda', 'кофе': 'kawa', 'чай': 'herbata', 'еда': 'jedzenie',
    'деньги': 'pieniądze', 'друг': 'przyjaciel', 'любовь': 'miłość', 'мир': 'pokój', 'семья': 'rodzina', 'хорошо': 'dobrze',
    'плохо': 'źle', 'сегодня': 'dzisiaj', 'завтра': 'jutro', 'вчера': 'wczoraj', 'я тебя люблю': 'kocham cię',
    'как тебя зовут': 'jak się nazywasz', 'меня зовут': 'nazywam się', 'приятного аппетита': 'smacznego',
    'с днём рождения': 'wszystkiego najlepszego z okazji urodzin', 'с новым годом': 'szczęśliwego nowego roku',
    'удачи': 'powodzenia', 'добро пожаловать': 'witaj', 'и': 'i', 'или': 'lub', 'я': 'ja', 'ты': 'ty', 'люблю': 'kocham', 'хочу': 'chcę'
  };
  var ZH_PHRASES = {
    'привет': '你好 (nǐ hǎo)', 'здравствуйте': '您好 (nín hǎo)', 'доброе утро': '早上好 (zǎoshang hǎo)',
    'добрый день': '下午好 (xiàwǔ hǎo)', 'добрый вечер': '晚上好 (wǎnshang hǎo)', 'спокойной ночи': "晚安 (wǎn'ān)",
    'как дела': '你好吗 (nǐ hǎo ma)', 'спасибо': '谢谢 (xièxie)', 'большое спасибо': '非常感谢 (fēicháng gǎnxiè)',
    'пожалуйста': '不客气 (bú kèqi)', 'извините': '对不起 (duìbuqǐ)', 'до свидания': '再见 (zàijiàn)', 'пока': '拜拜 (báibái)',
    'да': '是 (shì)', 'нет': '不是 (bú shì)', 'сколько стоит': '多少钱 (duōshao qián)',
    'где туалет': '洗手间在哪里 (xǐshǒujiān zài nǎlǐ)', 'я не понимаю': '我不懂 (wǒ bù dǒng)', 'помогите': '救命 (jiùmìng)',
    'вода': '水 (shuǐ)', 'кофе': '咖啡 (kāfēi)', 'чай': '茶 (chá)', 'еда': '食物 (shíwù)', 'деньги': '钱 (qián)',
    'друг': '朋友 (péngyou)', 'любовь': '爱 (ài)', 'мир': '和平 (hépíng)', 'семья': '家 (jiā)', 'хорошо': '好 (hǎo)',
    'плохо': '不好 (bù hǎo)', 'сегодня': '今天 (jīntiān)', 'завтра': '明天 (míngtiān)', 'вчера': '昨天 (zuótiān)',
    'я тебя люблю': '我爱你 (wǒ ài nǐ)', 'как тебя зовут': '你叫什么名字 (nǐ jiào shénme míngzi)',
    'меня зовут': '我叫 (wǒ jiào)', 'приятного аппетита': '请慢用 (qǐng mànyòng)', 'с днём рождения': '生日快乐 (shēngrì kuàilè)',
    'с новым годом': '新年快乐 (xīnnián kuàilè)', 'удачи': '祝你好运 (zhù nǐ hǎoyùn)', 'добро пожаловать': '欢迎 (huānyíng)',
    'и': '和 (hé)', 'или': '或者 (huòzhě)', 'я': '我 (wǒ)', 'ты': '你 (nǐ)', 'люблю': '爱 (ài)', 'хочу': '想 (xiǎng)'
  };
  var JA_PHRASES = {
    'привет': 'こんにちは (konnichiwa)', 'здравствуйте': 'こんにちは (konnichiwa)', 'доброе утро': 'おはようございます (ohayō gozaimasu)',
    'добрый день': 'こんにちは (konnichiwa)', 'добрый вечер': 'こんばんは (konbanwa)', 'спокойной ночи': 'おやすみなさい (oyasumi nasai)',
    'как дела': 'お元気ですか (ogenki desu ka)', 'спасибо': 'ありがとう (arigatō)', 'большое спасибо': 'ありがとうございます (arigatō gozaimasu)',
    'пожалуйста': 'お願いします (onegaishimasu)', 'извините': 'すみません (sumimasen)', 'до свидания': 'さようなら (sayōnara)',
    'пока': 'またね (mata ne)', 'да': 'はい (hai)', 'нет': 'いいえ (iie)', 'сколько стоит': 'いくらですか (ikura desu ka)',
    'где туалет': 'トイレはどこですか (toire wa doko desu ka)', 'я не понимаю': 'わかりません (wakarimasen)',
    'помогите': '助けて (tasukete)', 'вода': '水 (mizu)', 'кофе': 'コーヒー (kōhī)', 'чай': 'お茶 (ocha)', 'еда': '食べ物 (tabemono)',
    'деньги': 'お金 (okane)', 'друг': '友達 (tomodachi)', 'любовь': '愛 (ai)', 'мир': '平和 (heiwa)', 'семья': '家族 (kazoku)',
    'хорошо': 'いい (ii)', 'плохо': '悪い (warui)', 'сегодня': '今日 (kyō)', 'завтра': '明日 (ashita)', 'вчера': '昨日 (kinō)',
    'я тебя люблю': '愛してる (aishiteru)', 'как тебя зовут': 'お名前は何ですか (onamae wa nan desu ka)',
    'меня зовут': '私は…です (watashi wa ... desu)', 'приятного аппетита': 'いただきます (itadakimasu)',
    'с днём рождения': 'お誕生日おめでとう (otanjōbi omedetō)', 'с новым годом': 'あけましておめでとう (akemashite omedetō)',
    'удачи': '頑張って (ganbatte)', 'добро пожаловать': 'ようこそ (yōkoso)', 'и': 'と (to)', 'или': 'または (matawa)',
    'я': '私 (watashi)', 'ты': 'あなた (anata)', 'люблю': '愛してる (aishiteru)', 'хочу': '欲しい (hoshii)'
  };
  var KO_PHRASES = {
    'привет': '안녕하세요 (annyeonghaseyo)', 'здравствуйте': '안녕하세요 (annyeonghaseyo)', 'доброе утро': '좋은 아침이에요 (joeun achimieyo)',
    'добрый день': '안녕하세요 (annyeonghaseyo)', 'добрый вечер': '안녕하세요 (annyeonghaseyo)', 'спокойной ночи': '안녕히 주무세요 (annyeonghi jumuseyo)',
    'как дела': '잘 지내세요? (jal jinaeseyo?)', 'спасибо': '감사합니다 (gamsahamnida)', 'большое спасибо': '정말 감사합니다 (jeongmal gamsahamnida)',
    'пожалуйста': '주세요 (juseyo)', 'извините': '죄송합니다 (joesonghamnida)', 'до свидания': '안녕히 가세요 (annyeonghi gaseyo)',
    'пока': '잘 가 (jal ga)', 'да': '네 (ne)', 'нет': '아니요 (aniyo)', 'сколько стоит': '얼마예요? (eolmayeyo?)',
    'где туалет': '화장실이 어디예요? (hwajangsiri eodiyeyo?)', 'я не понимаю': '모르겠어요 (moreugesseoyo)',
    'помогите': '도와주세요 (dowajuseyo)', 'вода': '물 (mul)', 'кофе': '커피 (keopi)', 'чай': '차 (cha)', 'еда': '음식 (eumsik)',
    'деньги': '돈 (don)', 'друг': '친구 (chingu)', 'любовь': '사랑 (sarang)', 'мир': '평화 (pyeonghwa)', 'семья': '가족 (gajok)',
    'хорошо': '좋아요 (johayo)', 'плохо': '나빠요 (nappayo)', 'сегодня': '오늘 (oneul)', 'завтра': '내일 (naeil)', 'вчера': '어제 (eoje)',
    'я тебя люблю': '사랑해요 (saranghaeyo)', 'как тебя зовут': '이름이 뭐예요? (ireumi mwoyeyo?)',
    'меня зовут': '제 이름은 …예요 (je ireumeun ...yeyo)', 'приятного аппетита': '맛있게 드세요 (masitge deuseyo)',
    'с днём рождения': '생일 축하해요 (saengil chukhahaeyo)', 'с новым годом': '새해 복 많이 받으세요 (saehae bok mani badeuseyo)',
    'удачи': '행운을 빌어요 (haenguneul bireoyo)', 'добро пожаловать': '환영합니다 (hwanyeonghamnida)', 'и': '그리고 (geurigo)',
    'или': '또는 (ttoneun)', 'я': '나 (na)', 'ты': '너 (neo)', 'люблю': '사랑해요 (saranghaeyo)', 'хочу': '원해요 (wonhaeyo)'
  };
  var AR_PHRASES = {
    'привет': 'مرحبا (marhaban)', 'здравствуйте': 'السلام عليكم (as-salamu alaykum)', 'доброе утро': 'صباح الخير (sabah al-khayr)',
    'добрый день': 'نهارك سعيد (naharuka sa\'id)', 'добрый вечер': 'مساء الخير (masa\' al-khayr)', 'спокойной ночи': 'تصبح على خير (tusbih ala khayr)',
    'как дела': 'كيف حالك (kayfa haluk)', 'спасибо': 'شكرا (shukran)', 'большое спасибо': 'شكرا جزيلا (shukran jazilan)',
    'пожалуйста': 'من فضلك (min fadlik)', 'извините': 'آسف (asif)', 'до свидания': 'مع السلامة (ma\'a as-salama)',
    'пока': 'إلى اللقاء (ila al-liqa)', 'да': 'نعم (na\'am)', 'нет': 'لا (la)', 'сколько стоит': 'كم السعر (kam as-si\'r)',
    'где туалет': 'أين الحمام (ayna al-hammam)', 'я не понимаю': 'لا أفهم (la afham)', 'помогите': 'النجدة (an-najda)',
    'вода': 'ماء (ma\')', 'кофе': 'قهوة (qahwa)', 'чай': 'شاي (shay)', 'еда': 'طعام (ta\'am)', 'деньги': 'نقود (nuqud)',
    'друг': 'صديق (sadiq)', 'любовь': 'حب (hubb)', 'мир': 'سلام (salam)', 'семья': 'عائلة (a\'ila)', 'хорошо': 'جيد (jayyid)',
    'плохо': 'سيء (sayyi\')', 'сегодня': 'اليوم (al-yawm)', 'завтра': 'غدا (ghadan)', 'вчера': 'أمس (ams)',
    'я тебя люблю': 'أحبك (uhibbuka)', 'как тебя зовут': 'ما اسمك (ma ismuk)', 'меня зовут': 'اسمي (ismi)',
    'приятного аппетита': 'بالهناء والشفاء (bil-hana\' wash-shifa\')', 'с днём рождения': 'عيد ميلاد سعيد (id milad sa\'id)',
    'с новым годом': 'سنة جديدة سعيدة (sana jadida sa\'ida)', 'удачи': 'حظا سعيدا (hazzan sa\'idan)',
    'добро пожаловать': 'أهلا وسهلا (ahlan wa sahlan)', 'и': 'و (wa)', 'или': 'أو (aw)', 'я': 'أنا (ana)', 'ты': 'أنت (anta)',
    'люблю': 'أحب (uhibb)', 'хочу': 'أريد (urid)'
  };

  var TRANSLATE_LANGS = {
    en: { name: 'английский', re: /(английск|англ|по-английски|по английски|english)/, dict: null },
    fr: { name: 'французский', re: /(французск|франц|по-французски|по французски|french)/, dict: FR_PHRASES },
    de: { name: 'немецкий', re: /(немецк|немец|по-немецки|по немецки|german)/, dict: DE_PHRASES },
    es: { name: 'испанский', re: /(испанск|испанец|по-испански|по испански|spanish)/, dict: ES_PHRASES },
    it: { name: 'итальянский', re: /(итальянск|италия|по-итальянски|по итальянски|italian)/, dict: IT_PHRASES },
    tr: { name: 'турецкий', re: /(турецк|турция|по-турецки|по турецки|turkish)/, dict: TR_PHRASES },
    pt: { name: 'португальский', re: /(португальск|португалец|по-португальски|по португальски|portuguese|português)/, dict: PT_PHRASES },
    pl: { name: 'польский', re: /(польск|поляк|по-польски|по польски|polish|polski)/, dict: PL_PHRASES },
    zh: { name: 'китайский', re: /(китайск|по-китайски|по китайски|chinese|中文)/, dict: ZH_PHRASES },
    ja: { name: 'японский', re: /(японск|по-японски|по японски|japanese|日本語)/, dict: JA_PHRASES },
    ko: { name: 'корейский', re: /(корейск|по-корейски|по корейски|korean|한국어)/, dict: KO_PHRASES },
    ar: { name: 'арабский', re: /(арабск|по-арабски|по арабски|arabic)/, dict: AR_PHRASES },
    ru: { name: 'русский', re: /(русск|по-русски|по русски|russian)/, dict: null }
  };
  var LANG_STRIP_RE = new RegExp([
    'на\\s+английск[а-яё]*(?:\\s+язык)?', 'по-?английск[а-яё]*', 'английск[а-яё]*(?:\\s+язык)?', 'на\\s+английском', 'english',
    'на\\s+французск[а-яё]*(?:\\s+язык)?', 'по-?французск[а-яё]*', 'французск[а-яё]*(?:\\s+язык)?', 'на\\s+французском', 'french',
    'на\\s+немецк[а-яё]*(?:\\s+язык)?', 'по-?немецк[а-яё]*', 'немецк[а-яё]*(?:\\s+язык)?', 'на\\s+немецком', 'german',
    'на\\s+испанск[а-яё]*(?:\\s+язык)?', 'по-?испанск[а-яё]*', 'испанск[а-яё]*(?:\\s+язык)?', 'на\\s+испанском', 'spanish',
    'на\\s+итальянск[а-яё]*(?:\\s+язык)?', 'по-?итальянск[а-яё]*', 'итальянск[а-яё]*(?:\\s+язык)?', 'на\\s+итальянском', 'italian',
    'на\\s+турецк[а-яё]*(?:\\s+язык)?', 'по-?турецк[а-яё]*', 'турецк[а-яё]*(?:\\s+язык)?', 'на\\s+турецком', 'turkish',
    'на\\s+русск[а-яё]*(?:\\s+язык)?', 'по-?русск[а-яё]*', 'русск[а-яё]*(?:\\s+язык)?', 'на\\s+русском', 'russian',
    'на\\s+португальск[а-яё]*(?:\\s+язык)?', 'по-?португальск[а-яё]*', 'португальск[а-яё]*(?:\\s+язык)?', 'на\\s+португальском', 'portuguese',
    'на\\s+польск[а-яё]*(?:\\s+язык)?', 'по-?польск[а-яё]*', 'польск[а-яё]*(?:\\s+язык)?', 'на\\s+польском', 'polish',
    'на\\s+китайск[а-яё]*(?:\\s+язык)?', 'по-?китайск[а-яё]*', 'китайск[а-яё]*(?:\\s+язык)?', 'на\\s+китайском', 'chinese', '中文',
    'на\\s+японск[а-яё]*(?:\\s+язык)?', 'по-?японск[а-яё]*', 'японск[а-яё]*(?:\\s+язык)?', 'на\\s+японском', 'japanese', '日本語',
    'на\\s+корейск[а-яё]*(?:\\s+язык)?', 'по-?корейск[а-яё]*', 'корейск[а-яё]*(?:\\s+язык)?', 'на\\s+корейском', 'korean', '한국어',
    'на\\s+арабск[а-яё]*(?:\\s+язык)?', 'по-?арабск[а-яё]*', 'арабск[а-яё]*(?:\\s+язык)?', 'на\\s+арабском', 'arabic',
    'на\\s+украинск[а-яё]*', 'по-?украинск[а-яё]*', 'украинск[а-яё]*', 'на\\s+нидерландск[а-яё]*', 'нидерландск[а-яё]*', 'голландск[а-яё]*', 'dutch',
    'на\\s+шведск[а-яё]*', 'шведск[а-яё]*', 'swedish', 'на\\s+норвежск[а-яё]*', 'норвежск[а-яё]*', 'на\\s+датск[а-яё]*', 'датск[а-яё]*',
    'на\\s+финск[а-яё]*', 'финск[а-яё]*', 'на\\s+чешск[а-яё]*', 'чешск[а-яё]*', 'на\\s+греческ[а-яё]*', 'греческ[а-яё]*', 'на\\s+иврит', 'иврит', 'хинди'
  ].join('|'), 'gi');
  var UNSUPPORTED_LANG_RE = /(украинск|белорусск|нидерландск|голландск|шведск|норвежск|датск|финск|чешск|словацк|венгерск|румынск|болгарск|сербск|хорватск|греческ|иврит|хинди|тайск|вьетнамск|индонезийск|казахск|узбекск|грузинск|армянск|литовск|латвийск|эстонск)/;

  var translateCache = null;
  function buildTranslateCache() {
    if (translateCache) return translateCache;
    var ru = {}, rev = {};
    var codes = ['en', 'fr', 'de', 'es', 'it', 'tr', 'pt', 'pl', 'zh', 'ja', 'ko', 'ar'];
    codes.forEach(function (code) {
      ru[code] = {}; rev[code] = {};
      if (code === 'en') {
        for (var k in PHRASE_DICT) {
          var v = PHRASE_DICT[k];
          if (/[а-яё]/i.test(k) && !/[а-яё]/i.test(v)) ru.en[k] = v;
          else if (!/[а-яё]/i.test(k) && /[а-яё]/i.test(v)) rev.en[k] = v;
        }
      } else {
        var d = TRANSLATE_LANGS[code].dict;
        for (var key in d) {
          ru[code][key] = d[key];
          var lk = d[key].toLowerCase();
          if (!rev[code][lk]) rev[code][lk] = key;
        }
      }
    });
    translateCache = { ru: ru, rev: rev, codes: codes };
    return translateCache;
  }

  function offlineTranslate(raw) {
    var s = String(raw || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    if (!/(переведи|переведите|перевести|translate|как сказать|как будет|как по-|скажи(те)? .*по-|^перевод\s+(слова|слово|фразы|фразу|выражения|выражение|на\s)|^перевод\s*$)/.test(s)) return null;
    var target = null;
    for (var code in TRANSLATE_LANGS) {
      if (TRANSLATE_LANGS[code].re.test(s)) { target = code; break; }
    }
    if (!target && UNSUPPORTED_LANG_RE.test(s)) {
      return { text: 'Встроенный офлайн-словарь пока поддерживает английский, французский, немецкий, испанский, итальянский, турецкий, португальский, польский, китайский, японский, корейский и арабский языки (плюс русский) — только базовые слова и фразы. Для остальных языков, например нидерландского, шведского или греческого, подключите локальную модель через Ollama в Настройках (она работает без интернета).', tools: ['translate', 'offline-dict'] };
    }
    var phrase = s.replace(LANG_STRIP_RE, ' ');
    var prefRe = /^(как\s+сказать|как\s+будет|переведи(те)?|перевести|перевод|translate|скажи(те)?|как|будет)\s*/i;
    var guard = 0;
    while (guard++ < 5 && prefRe.test(phrase)) {
      phrase = phrase.replace(prefRe, '');
      phrase = phrase.replace(/^(пожалуйста[,\s]+|слово|слова|фразу|фразы|выражение|выражения|,\s*)\s*/i, '');
    }
    phrase = phrase.replace(/[?!."'«»]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!phrase) {
      return { text: 'Напишите, какую фразу перевести, например: «переведи на английский доброе утро», «как сказать спасибо по-французски» или «переведи на русский good morning».', tools: ['translate', 'offline-dict'] };
    }
    var cache = buildTranslateCache();
    if (!target && /(доллар|евро|рубл|юан|фунт|валют|биткоин)/.test(s) && /(в\s+[а-яё]+|курс|обмен)/.test(s) && !/(англ|франц|немец|испан|итальян|турец|русск|english|french|german|spanish|italian|turkish|russian)/.test(s)) return null;
    if (!target) target = /[а-яё]/i.test(phrase) ? 'en' : 'ru';
    var langName = TRANSLATE_LANGS[target].name;
    var out = '', translated = '';
    if (target === 'ru') {
      for (var ci = 0; ci < cache.codes.length; ci++) {
        var c = cache.codes[ci];
        if (cache.rev[c][phrase]) { translated = cache.rev[c][phrase]; break; }
      }
      if (translated) out = '**' + phrase + '** → **' + translated + '**';
      else {
        var wordsRu = phrase.split(' '), partsRu = [], knownRu = 0, bestLang = null, bestParts = null, bestKnown = 0;
        cache.codes.forEach(function (c2) {
          var p2 = [], k2 = 0;
          wordsRu.forEach(function (w) { if (cache.rev[c2][w]) { p2.push(cache.rev[c2][w]); k2++; } else p2.push('[' + w + ']'); });
          if (k2 > bestKnown) { bestKnown = k2; bestParts = p2; bestLang = c2; }
        });
        if (bestKnown > 0 && wordsRu.length > 1) out = 'Пословный перевод (без грамматики, ' + TRANSLATE_LANGS[bestLang].name + ' язык): **' + bestParts.join(' ') + '**';
      }
    } else {
      var dict = target === 'en' ? cache.ru.en : cache.ru[target];
      if (dict[phrase]) translated = dict[phrase];
      else if (!/[а-яё]/i.test(phrase)) {
        for (var si = 0; si < cache.codes.length; si++) {
          var sc = cache.codes[si];
          if (sc === target) continue;
          if (cache.rev[sc][phrase]) {
            var inter = cache.rev[sc][phrase];
            if (dict[inter]) { translated = dict[inter]; break; }
          }
        }
      }
      if (translated) out = '**' + phrase + '** → **' + translated + '**';
      else {
        var ws = phrase.split(' '), parts = [], known = 0;
        for (var i = 0; i < ws.length; i++) {
          if (dict[ws[i]]) { parts.push(dict[ws[i]]); known++; }
          else parts.push('[' + ws[i] + ']');
        }
        if (known > 0 && ws.length > 1) out = 'Пословный перевод (без грамматики): **' + parts.join(' ') + '**';
      }
    }
    if (!out) {
      return { text: 'В офлайн-словаре нет фразы «' + phrase + '» для перевода на ' + langName + ' язык. Словарь содержит базовые слова и фразы: привет, доброе утро, спасибо, пожалуйста, как дела, сколько стоит, где туалет, я тебя люблю и др. Для перевода произвольного текста подключите локальную модель через Ollama в Настройках (она работает без интернета).', tools: ['translate', 'offline-dict'] };
    }
    return { text: out + '\n\n_Перевод по встроенному офлайн-словарю базовых слов и фраз (' + langName + ' язык); для произвольных текстов подключите Ollama._', tools: ['translate', 'offline-dict'] };
  }

  var FACTS = [
    'На Венере день длиннее года: вокруг своей оси планета вращается медленнее, чем обращается вокруг Солнца.',
    'У осьминога три сердца и голубая кровь — в ней переносит кислород медь, а не железо.',
    'Байкал — самое глубокое озеро мира: его глубина около 1642 метров.',
    'Свет от Солнца до Земли идёт примерно 8 минут 20 секунд.',
    'У медоносной пчелы пять глаз: два больших сложных и три простых.',
    'В теле взрослого человека около 206 костей, а у новорождённого их больше — часть срастается с возрастом.',
    'Книгопечатание появилось в Европе около 1440 года: Иоганн Гутенберг напечатал Библию наборным шрифтом.',
    'Самая длинная кость человека — бедренная, а самая маленькая — стремечко в среднем ухе.',
    'На Луне нет атмосферы, поэтому следы астронавтов могут сохраняться миллионы лет.',
    'Эйфелева башня летом становится выше примерно на 15 сантиметров из-за расширения металла.',
    'Первый искусственный спутник Земли был запущен Советским Союзом 4 октября 1957 года.',
    'Бамбук — самая быстрорастущая трава: некоторые виды прибавляют до метра в сутки.',
    'Китовая акула — крупнейшая рыба на планете: она достигает 18 метров и питается в основном планктоном.',
    'Вода закипает при 100 °C только при нормальном атмосферном давлении; высоко в горах температура кипения ниже.',
    'Архитектура нейросетей-трансформеров появилась в 2017 году и стала основой современных больших языковых моделей.',
    'Молния разогревает воздух вокруг себя до температуры в десятки тысяч градусов — жарче поверхности Солнца.'
  ];
  var factCursor = 0;
  function offlineFact() {
    var f = FACTS[factCursor % FACTS.length];
    factCursor++;
    return '### Интересный факт\n\n' + f + '\n\nХотите ещё? Напишите «ещё факт» или спросите о любой теме из базы знаний.';
  }

  var NAME_SETS = {
    cat: ['Барсик', 'Мурзик', 'Васька', 'Рыжик', 'Пушок', 'Снежок', 'Том', 'Лео', 'Макс', 'Луна', 'Мия', 'Соня', 'Муся', 'Клёпа', 'Оскар', 'Тайлер'],
    dog: ['Рекс', 'Шарик', 'Бим', 'Байрон', 'Тайсон', 'Найда', 'Лайка', 'Джек', 'Роки', 'Мира', 'Бублик', 'Тузик', 'Арчи', 'Джесси', 'Грей', 'Умка'],
    baby_m: ['Александр', 'Максим', 'Иван', 'Артём', 'Михаил', 'Даниил', 'Лев', 'Матвей', 'Егор', 'Тимофей', 'Кирилл', 'Роман'],
    baby_f: ['София', 'Анна', 'Мария', 'Ева', 'Милана', 'Алиса', 'Полина', 'Варвара', 'Дарья', 'Виктория', 'Ксения', 'Елизавета'],
    nick: ['Космос', 'Неон', 'Вихрь', 'Странник', 'Тень', 'Феникс', 'Зеро', 'Мираж', 'Пиксель', 'Нова', 'Тайфун', 'Квант'],
    project: ['Аврора', 'Вектор', 'Импульс', 'Орион', 'Полюс', 'Сфера', 'Факел', 'Маяк', 'Кристалл', 'Луч', 'Марс', 'Эфир']
  };
  function offlineNames(kind, subkind) {
    var title = 'Варианты имён';
    var list = NAME_SETS.nick;
    var tip = 'Выберите то, что нравится, и проверьте, как имя звучит вместе с фамилией или отчеством.';
    if (kind === 'cat') { title = 'Имена для кота или кошки'; list = NAME_SETS.cat; }
    else if (kind === 'dog') { title = 'Клички для собаки'; list = NAME_SETS.dog; tip = 'Короткая кличка хорошо запоминается и легко произносится на прогулке.'; }
    else if (kind === 'baby') {
      if (subkind === 'm') { title = 'Имена для мальчика'; list = NAME_SETS.baby_m; }
      else if (subkind === 'f') { title = 'Имена для девочки'; list = NAME_SETS.baby_f; }
      else { title = 'Имена для ребёнка'; list = NAME_SETS.baby_f.slice(0, 6).concat(NAME_SETS.baby_m.slice(0, 6)); }
      tip = 'Проверьте сочетание с отчеством и фамилией, а также наличие удобных уменьшительных форм.';
    }
    else if (kind === 'project') { title = 'Названия для проекта или бренда'; list = NAME_SETS.project; tip = 'Перед выбором проверьте, не занято ли название в соцсетях и среди товарных знаков.'; }
    else { title = 'Идеи для ника'; tip = 'Можно добавить к нику цифры, город или любимое слово — но не делитесь личными данными.'; }
    return '### ' + title + '\n\n' + list.map(function (n) { return '- ' + n; }).join('\n') + '\n\n' + tip + ' Если ни одно не подошло — попросите ещё варианты или уточните настроение и стиль.';
  }

  // ---------------- офлайн-инструменты: даты, величины, случайное, пароли, текст, здоровье ----------------

  function fmtRu(x, digits) {
    if (!isFinite(x)) return '—';
    var d = digits === undefined ? 4 : digits;
    var p = Math.pow(10, d);
    var v = Math.round(x * p) / p;
    var s = String(v);
    if (s.indexOf('e') >= 0) s = v.toFixed(Math.min(8, d)).replace(/\.?0+$/, '');
    if (s.indexOf('.') >= 0) s = s.replace(/\.?0+$/, '');
    var parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join(',');
  }

  function pluralRu(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  function rndInt(max) {
    if (max <= 0) return 0;
    if (window.crypto && window.crypto.getRandomValues) {
      try {
        var arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        return arr[0] % max;
      } catch (e) { /* fallback */ }
    }
    return Math.floor(Math.random() * max);
  }

  var MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var WEEKDAYS_RU = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var MONTH_WORD_RE = '(январ[а-яё]*|феврал[а-яё]*|март[а-яё]*|апрел[а-яё]*|ма[йяею]|июн[а-яё]*|июл[а-яё]*|август[а-яё]*|сентябр[а-яё]*|октябр[а-яё]*|ноябр[а-яё]*|декабр[а-яё]*)';

  function monthIdxFromWord(w) {
    var s = String(w || '').toLowerCase();
    if (s.indexOf('янв') === 0) return 0;
    if (s.indexOf('фев') === 0) return 1;
    if (s.indexOf('мар') === 0) return 2;
    if (s.indexOf('апр') === 0) return 3;
    if (s.indexOf('ма') === 0) return 4;
    if (s.indexOf('июн') === 0) return 5;
    if (s.indexOf('июл') === 0) return 6;
    if (s.indexOf('авг') === 0) return 7;
    if (s.indexOf('сен') === 0) return 8;
    if (s.indexOf('окт') === 0) return 9;
    if (s.indexOf('ноя') === 0) return 10;
    if (s.indexOf('дек') === 0) return 11;
    return -1;
  }

  function makeValidDate(y, m, d) {
    if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    var dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function parseDateAny(str, now) {
    var s = String(str || '').toLowerCase().replace(/ё/g, 'е');
    var baseYear = (now || new Date()).getFullYear();
    var m = s.match(/(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?/);
    if (m) {
      var y = m[3] ? parseInt(m[3], 10) : baseYear;
      if (m[3] && m[3].length === 2) y += 2000;
      var dt = makeValidDate(y, parseInt(m[2], 10), parseInt(m[1], 10));
      if (dt) return { date: dt, hasYear: !!m[3] };
    }
    m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) {
      var dt2 = makeValidDate(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10));
      if (dt2) return { date: dt2, hasYear: true };
    }
    m = s.match(new RegExp('(\\d{1,2})\\s+' + MONTH_WORD_RE + '(?:\\s+(\\d{4}))?'));
    if (m) {
      var mi = monthIdxFromWord(m[2]);
      var dt3 = mi >= 0 ? makeValidDate(m[3] ? parseInt(m[3], 10) : baseYear, mi + 1, parseInt(m[1], 10)) : null;
      if (dt3) return { date: dt3, hasYear: !!m[3] };
    }
    m = s.match(new RegExp(MONTH_WORD_RE + '\\s+(\\d{1,2})(?:\\s+(\\d{4}))?'));
    if (m) {
      var mi2 = monthIdxFromWord(m[1]);
      var dt4 = mi2 >= 0 ? makeValidDate(m[3] ? parseInt(m[3], 10) : baseYear, mi2 + 1, parseInt(m[2], 10)) : null;
      if (dt4) return { date: dt4, hasYear: !!m[3] };
    }
    return null;
  }

  function dayDiff(a, b) {
    var da = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    var db = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((db - da) / 86400000);
  }

  function fmtDateRu(d) {
    return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear() + ' года';
  }

  function fmtDateFullRu(d) {
    return fmtDateRu(d) + ', ' + WEEKDAYS_RU[d.getDay()];
  }

  function nextAnnualDate(monthIdx, day, today) {
    var d = new Date(today.getFullYear(), monthIdx, day);
    if (d < today) d = new Date(today.getFullYear() + 1, monthIdx, day);
    return d;
  }
  var WEEKDAY_WORD_RE = '(понедельник[а-яё]*|вторник[а-яё]*|сред(?:а|у|ы|е|ой)|четверг[а-яё]*|пятниц[а-яё]*|суббот[а-яё]*|воскресень[а-яё]*)';
  var WD_NOM = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var WD_GEN = ['воскресенья', 'понедельника', 'вторника', 'среды', 'четверга', 'пятницы', 'субботы'];
  function weekdayFromWord(w) {
    var x = String(w || '').toLowerCase();
    if (x.indexOf('понед') === 0) return 1;
    if (x.indexOf('вторн') === 0) return 2;
    if (x.indexOf('сред') === 0) return 3;
    if (x.indexOf('четвер') === 0) return 4;
    if (x.indexOf('пятниц') === 0) return 5;
    if (x.indexOf('суббот') === 0) return 6;
    if (x.indexOf('воскрес') === 0) return 0;
    return -1;
  }

  function tryDateTool(raw, t) {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var s = raw.toLowerCase().replace(/ё/g, 'е');

    var ageIntent = /(сколько\s+(мне\s+|человеку\s+|ему\s+|ей\s+)?лет|мой\s+возраст|какой\s+возраст)/.test(s);
    if (ageIntent && /(родил|родилась|рождени|дата рождения|года рождения|от роду)/.test(s)) {
      var birth = parseDateAny(s, now);
      if (birth) {
        var bd = birth.date;
        var years = today.getFullYear() - bd.getFullYear();
        var had = today.getMonth() > bd.getMonth() || (today.getMonth() === bd.getMonth() && today.getDate() >= bd.getDate());
        if (!had) years--;
        var totalDays = dayDiff(bd, today);
        var nextBd = new Date(today.getFullYear(), bd.getMonth(), bd.getDate());
        if (nextBd < today) nextBd = new Date(today.getFullYear() + 1, bd.getMonth(), bd.getDate());
        var toBd = dayDiff(today, nextBd);
        return '**Возраст: ' + years + ' ' + pluralRu(years, 'год', 'года', 'лет') + '**\n\nДата рождения: ' + fmtDateRu(bd) + '; всего прожито дней: ' + fmtRu(totalDays, 0) + '. До следующего дня рождения — ' + toBd + ' ' + pluralRu(toBd, 'день', 'дня', 'дней') + ' (' + fmtDateRu(nextBd) + ').';
      }
    }
    if (ageIntent && /сколько\s+(мне\s+)?лет/.test(s) && !/(родил|родилась|рождени|дата рождения|года рождения|прошло|прошёл|прошла|минуло)/.test(s)) {
      return 'Чтобы посчитать возраст, укажите дату рождения — например: «Сколько мне лет, если я родился 1 января 2000 года».';
    }

    var thru = s.match(/через\s+(?:(\d+)\s*)?(день|дня|дней|недел[юи]|недели|недель|месяц|месяца|месяцев|год|года|лет)(?!\s+назад)/);
    if (thru) {
      var tn = thru[1] ? parseInt(thru[1], 10) : 1;
      var tu = thru[2];
      var td = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      var unitWord = '';
      if (/^дн|^день|^дня/.test(tu)) { td.setDate(td.getDate() + tn); unitWord = pluralRu(tn, 'день', 'дня', 'дней'); }
      else if (/^недел/.test(tu)) { td.setDate(td.getDate() + tn * 7); unitWord = pluralRu(tn, 'неделю', 'недели', 'недель'); }
      else if (/^месяц/.test(tu)) { td.setMonth(td.getMonth() + tn); unitWord = pluralRu(tn, 'месяц', 'месяца', 'месяцев'); }
      else if (/^год|^лет/.test(tu)) { td.setFullYear(td.getFullYear() + tn); unitWord = pluralRu(tn, 'год', 'года', 'лет'); }
      return '**Через ' + tn + ' ' + unitWord + ' — ' + fmtDateFullRu(td) + '.**';
    }
    var back = s.match(/(\d+)\s*(день|дня|дней|недел[юи]|недели|недель|месяц|месяца|месяцев|год|года|лет)\s+назад/);
    if (back) {
      var bn = parseInt(back[1], 10);
      var bu = back[2];
      var bd = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      var bWord = '';
      if (/^дн|^день|^дня/.test(bu)) { bd.setDate(bd.getDate() - bn); bWord = pluralRu(bn, 'день', 'дня', 'дней'); }
      else if (/^недел/.test(bu)) { bd.setDate(bd.getDate() - bn * 7); bWord = pluralRu(bn, 'неделю', 'недели', 'недель'); }
      else if (/^месяц/.test(bu)) { bd.setMonth(bd.getMonth() - bn); bWord = pluralRu(bn, 'месяц', 'месяца', 'месяцев'); }
      else if (/^год|^лет/.test(bu)) { bd.setFullYear(bd.getFullYear() - bn); bWord = pluralRu(bn, 'год', 'года', 'лет'); }
      return '**' + bn + ' ' + bWord + ' назад — ' + fmtDateFullRu(bd) + '.**';
    }
    var wdM = s.match(new RegExp(WEEKDAY_WORD_RE));
    if (wdM) {
      var twd = weekdayFromWord(wdM[1]);
      if (twd >= 0) {
        var delta = (twd - today.getDay() + 7) % 7;
        if (/следующ|ближайш/.test(s)) {
          var dn = new Date(today.getFullYear(), today.getMonth(), today.getDate() + (delta === 0 ? 7 : delta));
          return '**Ближайший день недели: ' + WD_NOM[twd] + '** — ' + fmtDateFullRu(dn) + '.';
        }
        if (/(сколько|через|дней|дня|день|когда)/.test(s)) {
          if (delta === 0) {
            var d7 = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
            return '**Сегодня уже ' + WD_NOM[twd] + '** (' + fmtDateRu(today) + '). Следующий — через 7 дней, ' + fmtDateRu(d7) + '.';
          }
          var dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + delta);
          return 'До **' + WD_GEN[twd] + '** осталось **' + delta + ' ' + pluralRu(delta, 'день', 'дня', 'дней') + '** — ' + fmtDateFullRu(dt) + '.';
        }
      }
    }

    var dateRe = new RegExp('(\\d{1,2}[.\\/]\\d{1,2}(?:[.\\/]\\d{2,4})?|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\s+' + MONTH_WORD_RE + '(?:\\s+\\d{4})?|' + MONTH_WORD_RE + '\\s+\\d{1,2}(?:\\s+\\d{4})?)', 'gi');
    if (/между/.test(s) && /(дней|дня|день|недель|месяцев|лет)/.test(s)) {
      var found = [];
      var mm;
      dateRe.lastIndex = 0;
      while ((mm = dateRe.exec(s))) {
        var pd = parseDateAny(mm[0], now);
        if (pd) found.push(pd);
      }
      if (found.length >= 2) {
        var d1 = found[0], d2 = found[1];
        if (d1.hasYear && !d2.hasYear) d2.date = makeValidDate(d1.date.getFullYear(), d2.date.getMonth() + 1, d2.date.getDate()) || d2.date;
        else if (!d1.hasYear && d2.hasYear) d1.date = makeValidDate(d2.date.getFullYear(), d1.date.getMonth() + 1, d1.date.getDate()) || d1.date;
        var diffAbs = Math.abs(dayDiff(d1.date, d2.date));
        var extra = '';
        if (/недел/.test(s)) extra = ' Это примерно ' + fmtRu(diffAbs / 7, 2) + ' ' + pluralRu(Math.round(diffAbs / 7), 'неделя', 'недели', 'недель') + '.';
        return '**Между ' + fmtDateRu(d1.date) + ' и ' + fmtDateRu(d2.date) + ' — ' + diffAbs + ' ' + pluralRu(diffAbs, 'день', 'дня', 'дней') + '.**' + extra;
      }
    }

    if (/(день недели|какой день|какого числа|какое число|какая дата)/.test(s) && /(недели|числ|дата|день)/.test(s)) {
      var targetDate = null;
      if (/послезавтра/.test(s)) targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2);
      else if (/завтра/.test(s)) targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
      else if (/вчера/.test(s)) targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
      else if (/сегодня/.test(s)) targetDate = today;
      else {
        var pdt = parseDateAny(s, now);
        if (pdt) targetDate = pdt.date;
      }
      if (targetDate) {
        return '**' + fmtDateFullRu(targetDate) + '**\n\n' + (/(недели)/.test(s) ? 'День недели: **' + WEEKDAYS_RU[targetDate.getDay()] + '**.' : 'Дата: ' + fmtDateFullRu(targetDate) + '.');
      }
    }

    if (/(сколько)[а-яё\s]*(дней|дня|день|недель|недели|лет|года|месяцев|месяца)[а-яё\s]*(прошло|прошёл|прошла|минуло)[а-яё\s]*(с|со|после|от)/.test(s) || /сколько\s+(дней|лет|недель|месяцев)\s+(прошло|минуло)/.test(s)) {
      var pdPast = parseDateAny(s, now);
      if (pdPast) {
        var pdd = pdPast.date;
        var diffPast = dayDiff(pdd, today);
        if (diffPast >= 0) {
          var yrs = diffPast / 365.25;
          var mos = diffPast / 30.4375;
          return '**С ' + fmtDateRu(pdd) + ' прошло ' + diffPast + ' ' + pluralRu(diffPast, 'день', 'дня', 'дней') + '.**\n\nЭто примерно ' + fmtRu(yrs, 1) + ' ' + pluralRu(Math.round(yrs), 'год', 'года', 'лет') + ' или ' + fmtRu(mos, 0) + ' ' + pluralRu(Math.round(mos), 'месяц', 'месяца', 'месяцев') + '.';
        }
        var futureDays = Math.abs(diffPast);
        return 'Эта дата ещё не наступила: до ' + fmtDateRu(pdd) + ' осталось ' + futureDays + ' ' + pluralRu(futureDays, 'день', 'дня', 'дней') + '.';
      }
    }

    if (/(сколько|через сколько)[а-яё\s]*(дней|дня|день|недель|недели|месяцев|месяца)[а-яё\s]*(до|осталось)|сколько\s+осталось\s+до|через\s+сколько\s+(дней|дня|день)/.test(s)) {
      var ev = null, evName = '', evMonth = 0, evDay = 1;
      if (/конца недели/.test(s)) {
        var add = (7 - today.getDay()) % 7;
        ev = new Date(today.getFullYear(), today.getMonth(), today.getDate() + add);
        evName = 'конца недели';
      } else if (/конца месяца/.test(s)) {
        ev = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        evName = 'конца месяца';
      } else if (/конца года/.test(s)) {
        ev = new Date(today.getFullYear(), 11, 31);
        evName = 'конца года';
      } else if (/нов(ый|ого)\s+год|новым годом/.test(s)) {
        ev = nextAnnualDate(0, 1, today); evName = 'Нового года';
      } else if (/рождеств/.test(s)) {
        ev = nextAnnualDate(0, 7, today); evName = 'Рождества';
      } else if (/23\s*феврал|защитник/.test(s)) {
        ev = nextAnnualDate(1, 23, today); evName = '23 февраля';
      } else if (/8\s*март|женск/.test(s)) {
        ev = nextAnnualDate(2, 8, today); evName = '8 Марта';
      } else if (/1\s*мая|первомай|праздник.*труд/.test(s)) {
        ev = nextAnnualDate(4, 1, today); evName = 'Праздника Весны и Труда';
      } else if (/9\s*мая|день\s+победы/.test(s)) {
        ev = nextAnnualDate(4, 9, today); evName = 'Дня Победы';
      } else if (/1\s*июня|день\s+защиты\s+детей/.test(s)) {
        ev = nextAnnualDate(5, 1, today); evName = 'Дня защиты детей';
      } else if (/12\s*июня|день\s+россии/.test(s)) {
        ev = nextAnnualDate(5, 12, today); evName = 'Дня России';
      } else if (/1\s*сентябр|день\s+знаний/.test(s)) {
        ev = nextAnnualDate(8, 1, today); evName = 'Дня знаний';
      } else if (/4\s*ноябр|народного\s+единства/.test(s)) {
        ev = nextAnnualDate(10, 4, today); evName = 'Дня народного единства';
      } else if (/до\s+лета/.test(s)) {
        ev = nextAnnualDate(5, 1, today); evName = 'лета';
      } else if (/до\s+осени/.test(s)) {
        ev = nextAnnualDate(8, 1, today); evName = 'осени';
      } else if (/до\s+зимы/.test(s)) {
        ev = nextAnnualDate(11, 1, today); evName = 'зимы';
      } else if (/до\s+весны/.test(s)) {
        ev = nextAnnualDate(2, 1, today); evName = 'весны';
      } else {
        var pd2 = parseDateAny(s, now);
        if (pd2) {
          ev = pd2.date;
          if (!pd2.hasYear && ev < today) ev = makeValidDate(ev.getFullYear() + 1, ev.getMonth() + 1, ev.getDate()) || ev;
          evName = '';
        }
      }
      if (!ev) {
        if (/(отпуск|поездк|кандидат|экзамен|день рожд|свадьб|встреч|событ)/.test(s)) {
          return 'Чтобы посчитать, сколько дней осталось, укажите дату — например: «Сколько дней до 1 июня 2027 года» или «Сколько дней до 25.05.2027».';
        }
        return null;
      }
      var diff = dayDiff(today, ev);
      if (diff < 0) {
        var past = Math.abs(diff);
        return 'Дата ' + fmtDateFullRu(ev) + ' уже прошла: с тех пор прошло ' + past + ' ' + pluralRu(past, 'день', 'дня', 'дней') + '.';
      }
      var label = evName || fmtDateRu(ev);
      if (diff === 0) {
        return '**Сегодня — ' + label + '!** (' + fmtDateFullRu(ev) + ')';
      }
      return 'До **' + label + '** осталось **' + diff + ' ' + pluralRu(diff, 'день', 'дня', 'дней') + '** — ' + fmtDateFullRu(ev) + '.';
    }
    return null;
  }

  // ---- единицы измерения ----
  var UNIT_CATS = [
    { cat: 'length', base: 'м', units: [
      { id: 'mm', re: 'миллиметр[а-яё]*|мм', factor: 0.001, label: 'мм' },
      { id: 'cm', re: 'сантиметр[а-яё]*|см', factor: 0.01, label: 'см' },
      { id: 'dm', re: 'дециметр[а-яё]*|дм', factor: 0.1, label: 'дм' },
      { id: 'm', re: 'метр[а-яё]*|м', factor: 1, label: 'м' },
      { id: 'km', re: 'километр[а-яё]*|км', factor: 1000, label: 'км' },
      { id: 'in', re: 'дюйм[а-яё]*|inch(?:es)?', factor: 0.0254, label: 'дюйм' },
      { id: 'ft', re: 'фут[а-яё]*|foot|feet|ft', factor: 0.3048, label: 'фут' },
      { id: 'yd', re: 'ярд[а-яё]*|yard[s]?|yd', factor: 0.9144, label: 'ярд' },
      { id: 'mi', re: 'мил(?:я|е|ю|и|ей|ям|ями|ях|ь)|mile[s]?|mi', factor: 1609.344, label: 'миля' }
    ]},
    { cat: 'mass', base: 'кг', units: [
      { id: 'mg', re: 'миллиграмм[а-яё]*|мг', factor: 0.000001, label: 'мг' },
      { id: 'g', re: 'грамм[а-яё]*|г', factor: 0.001, label: 'г' },
      { id: 'kg', re: 'килограмм[а-яё]*|кг', factor: 1, label: 'кг' },
      { id: 'c', re: 'центнер[а-яё]*|ц', factor: 100, label: 'центнер' },
      { id: 't', re: 'тонн[а-яё]*', factor: 1000, label: 'тонна' },
      { id: 'oz', re: 'унци[яиюей]*|унци[а-яё]*|ounce[s]?|oz', factor: 0.028349523125, label: 'унция' },
      { id: 'lb', re: 'фунт[а-яё]*|pound[s]?|lb', factor: 0.45359237, label: 'фунт' }
    ]},
    { cat: 'volume', base: 'л', units: [
      { id: 'ml', re: 'миллилитр[а-яё]*|мл', factor: 0.001, label: 'мл' },
      { id: 'l', re: 'литр[а-яё]*|л', factor: 1, label: 'л' },
      { id: 'gal_uk', re: 'английск[а-яё]*\\s+галлон[а-яё]*|галлон[а-яё]*\\s+англ[а-яё]*', factor: 4.54609, label: 'галлон (англ.)' },
      { id: 'gal', re: 'галлон[а-яё]*', factor: 3.785411784, label: 'галлон (США)' },
      { id: 'pint', re: 'пинт[а-яё]*', factor: 0.473176473, label: 'пинта (США)' },
      { id: 'cup', re: 'стакан[а-яё]*', factor: 0.2, label: 'стакан (200 мл)' }
    ]},
    { cat: 'area', base: 'м²', units: [
      { id: 'cm2', re: 'см2|см²|квадратн[а-яё]*\\s+сантиметр[а-яё]*', factor: 0.0001, label: 'см²' },
      { id: 'm2', re: 'м2|м²|квадратн[а-яё]*\\s+метр[а-яё]*', factor: 1, label: 'м²' },
      { id: 'km2', re: 'км2|км²|квадратн[а-яё]*\\s+километр[а-яё]*', factor: 1000000, label: 'км²' },
      { id: 'sotka', re: 'сотк[а-яё]*|соток|сотки|ар[а-яё]+', factor: 100, label: 'сотка' },
      { id: 'ha', re: 'гектар[а-яё]*|га', factor: 10000, label: 'га' },
      { id: 'acre', re: 'акр[а-яё]*|acre[s]?', factor: 4046.8564224, label: 'акр' }
    ]},
    { cat: 'speed', base: 'м/с', units: [
      { id: 'kmh', re: 'км/ч|км\\s+в\\s+час|километр[а-яё]*\\s+в\\s+час', factor: 0.2777777778, label: 'км/ч' },
      { id: 'ms', re: 'м/с|м\\s+в\\s+секунду|метр[а-яё]*\\s+в\\s+секунду', factor: 1, label: 'м/с' },
      { id: 'mph', re: 'миль/ч|миль\\s+в\\s+час|mph', factor: 0.44704, label: 'миль/ч' },
      { id: 'knot', re: 'узел|узл[а-яё]*|узлы|узлов', factor: 0.5144444444, label: 'узел' }
    ]},
    { cat: 'data', base: 'байт', units: [
      { id: 'bit', re: 'бит[а-яё]*', factor: 0.125, label: 'бит' },
      { id: 'byte', re: 'байт[а-яё]*', factor: 1, label: 'байт' },
      { id: 'kb', re: 'килобайт[а-яё]*|кб', factor: 1024, label: 'КБ' },
      { id: 'mb', re: 'мегабайт[а-яё]*|мб', factor: 1048576, label: 'МБ' },
      { id: 'gb', re: 'гигабайт[а-яё]*|гб', factor: 1073741824, label: 'ГБ' },
      { id: 'tb', re: 'терабайт[а-яё]*|тб', factor: 1099511627776, label: 'ТБ' }
    ]},
    { cat: 'time', base: 'с', units: [
      { id: 'sec', re: 'секунд[а-яё]*|сек', factor: 1, label: 'с' },
      { id: 'min', re: 'минут[а-яё]*|мин', factor: 60, label: 'мин' },
      { id: 'hour', re: 'час[а-яё]*', factor: 3600, label: 'ч' },
      { id: 'day', re: 'сут[а-яё]*|день|дня|дней', factor: 86400, label: 'сутки' }
    ]}
  ];

  function scanUnits(str, cats) {
    var all = [];
    cats.forEach(function (c) {
      c.units.forEach(function (u) {
        var re = new RegExp('(^|[^а-яёa-z0-9])(' + u.re + ')(?![а-яёa-z0-9])', 'g');
        var m;
        while ((m = re.exec(str))) {
          var start = m.index + m[1].length;
          var end = start + m[2].length;
          all.push({ cat: c.cat, base: c.base, id: u.id, factor: u.factor, label: u.label, start: start, end: end, text: m[2] });
        }
      });
    });
    all.sort(function (a, b) { return (b.end - b.start) - (a.end - a.start) || a.start - b.start; });
    var chosen = [];
    all.forEach(function (u) {
      for (var i = 0; i < chosen.length; i++) {
        if (u.start < chosen[i].end && u.end > chosen[i].start) return;
      }
      chosen.push(u);
    });
    chosen.sort(function (a, b) { return a.start - b.start; });
    return chosen;
  }

  var TEMP_CATS = [{ cat: 'temp', base: '°C', units: [
    { id: 'C', re: 'градус[а-яё]*\\s+по\\s+цельси[а-яё]*|градус[а-яё]*\\s+цельси[а-яё]*|цельси[а-яё]*|°\\s*c|℃', factor: 1, label: '°C' },
    { id: 'F', re: 'градус[а-яё]*\\s+по\\s+фаренгейт[а-яё]*|градус[а-яё]*\\s+фаренгейт[а-яё]*|фаренгейт[а-яё]*|°\\s*f|℉', factor: 1, label: '°F' },
    { id: 'K', re: 'кельвин[а-яё]*|°\\s*k', factor: 1, label: 'K' }
  ]}];

  function tempToC(v, id) {
    if (id === 'F') return (v - 32) * 5 / 9;
    if (id === 'K') return v - 273.15;
    return v;
  }
  function cToTemp(c, id) {
    if (id === 'F') return c * 9 / 5 + 32;
    if (id === 'K') return c + 273.15;
    return c;
  }
  function tempFormula(from, to) {
    if (from === 'C' && to === 'F') return '°F = °C × 9/5 + 32';
    if (from === 'F' && to === 'C') return '°C = (°F − 32) × 5/9';
    if (from === 'C' && to === 'K') return 'K = °C + 273,15';
    if (from === 'K' && to === 'C') return '°C = K − 273,15';
    if (from === 'F' && to === 'K') return 'K = (°F − 32) × 5/9 + 273,15';
    if (from === 'K' && to === 'F') return '°F = (K − 273,15) × 9/5 + 32';
    return '';
  }

  function tryTemperature(s) {
    if (!/(фаренгейт|цельси|кельвин|°\s*[cfk]|℃|℉)/.test(s)) return null;
    var nm = s.match(/-?\d+(?:[.,]\d+)?/);
    if (!nm) return null;
    var val = parseFloat(nm[0].replace(',', '.'));
    var numStart = nm.index;
    var numEnd = numStart + nm[0].length;
    var units = scanUnits(s, TEMP_CATS);
    if (units.length < 2) return null;
    var after = units.filter(function (u) { return u.start >= numEnd; });
    var before = units.filter(function (u) { return u.end <= numStart; });
    var src, dst;
    if (after.length >= 2) { src = after[0]; dst = after[1]; }
    else if (after.length === 1 && before.length >= 1) { src = after[0]; dst = before[before.length - 1]; }
    else return null;
    if (src.id === dst.id) return null;
    var c = tempToC(val, src.id);
    var res = cToTemp(c, dst.id);
    var formula = tempFormula(src.id, dst.id);
    return '**' + fmtRu(val, 2) + ' ' + src.label + ' = ' + fmtRu(res, 2) + ' ' + dst.label + '**\n\nФормула: ' + formula + '.\nПодставляем: ' + fmtRu(val, 2) + ' ' + src.label + ' → ' + fmtRu(res, 2) + ' ' + dst.label + '.';
  }

  function tryUnitConvert(raw, t) {
    var s = raw.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    if (/(литр|литров|литра|литре)[а-яё]*/.test(s) && /воды/.test(s) && /(вес|весит|весят|кг|килограмм|масса)/.test(s)) {
      var wm = s.match(/(\d+(?:[.,]\d+)?)\s*(?:литр[а-яё]*)/);
      var liters = wm ? parseFloat(wm[1].replace(',', '.')) : 1;
      var kg = liters * 0.997;
      return '**' + fmtRu(liters, 2) + ' л воды весят примерно ' + fmtRu(kg, 3) + ' кг**\n\nПри 25 °C плотность воды около 0,997 г/см³; при 4 °C один литр весит почти ровно 1 кг. Для бытовых расчётов можно считать 1 л воды ≈ 1 кг.';
    }
    if (!/(сколько|переведи|переведите|перевести|конвертируй|вырази|посчитай|в\s+[а-яё]+\s+(сколько|это))/i.test(s) && !/[а-яё0-9]\s+в\s+[а-яё]+/i.test(s)) return null;
    var tempRes = tryTemperature(s);
    if (tempRes) return tempRes;
    var units = scanUnits(s, UNIT_CATS);
    if (units.length < 2) return null;
    var nm = s.match(/-?\d+(?:[.,]\d+)?/);
    var val = nm ? parseFloat(nm[0].replace(',', '.')) : 1;
    var src, dst;
    if (nm) {
      var numStart = nm.index, numEnd = nm.index + nm[0].length;
      var after = units.filter(function (u) { return u.start >= numEnd; });
      var before = units.filter(function (u) { return u.end <= numStart; });
      if (after.length >= 2) { src = after[0]; dst = after[1]; }
      else if (after.length === 1 && before.length >= 1) { src = after[0]; dst = before[before.length - 1]; }
      else return null;
    } else {
      src = units[1]; dst = units[0];
    }
    if (src.cat !== dst.cat) {
      return 'Эти величины нельзя перевести друг в друга напрямую: ' + src.label + ' и ' + dst.label + ' относятся к разным категориям. Укажите единицы одной величины, например длину в длину или массу в массу.';
    }
    var result = val * src.factor / dst.factor;
    var per = src.factor / dst.factor;
    var prettyIn = nm ? nm[0].replace('.', ',') : '1';
    var RU_FORMS = { 'миля': ['миля', 'мили', 'миль'], 'фут': ['фут', 'фута', 'футов'], 'ярд': ['ярд', 'ярда', 'ярдов'], 'дюйм': ['дюйм', 'дюйма', 'дюймов'], 'унция': ['унция', 'унции', 'унций'], 'фунт': ['фунт', 'фунта', 'фунтов'], 'тонна': ['тонна', 'тонны', 'тонн'], 'центнер': ['центнер', 'центнера', 'центнеров'], 'сотка': ['сотка', 'сотки', 'соток'], 'акр': ['акр', 'акра', 'акров'], 'узел': ['узел', 'узла', 'узлов'], 'галлон (США)': ['галлон (США)', 'галлона (США)', 'галлонов (США)'], 'галлон (англ.)': ['галлон (англ.)', 'галлона (англ.)', 'галлонов (англ.)'], 'пинта (США)': ['пинта (США)', 'пинты (США)', 'пинт (США)'], 'стакан (200 мл)': ['стакан', 'стакана', 'стаканов'], 'сутки': ['сутки', 'суток', 'суток'] };
    function unitRu(label, v) {
      var f = RU_FORMS[label];
      if (!f) return label;
      var n = Math.abs(v);
      var a = n % 100, b = n % 10;
      if (a > 10 && a < 20) return f[2];
      if (b > 1 && b < 5) return f[1];
      if (b === 1) return f[0];
      return f[2];
    }
    var srcRu = unitRu(src.label, val), dstRu = unitRu(dst.label, result);
    var out = '**' + prettyIn + ' ' + srcRu + ' = ' + fmtRu(result, 6) + ' ' + dstRu + '**\n\nРасчёт: 1 ' + unitRu(src.label, 1) + ' = ' + fmtRu(per, 6) + ' ' + unitRu(dst.label, per) + '; ' + prettyIn + ' × ' + fmtRu(per, 6) + ' = ' + fmtRu(result, 6) + ' ' + dstRu + '.';
    if (src.cat === 'data') out += ' (в расчёте используется 1 КБ = 1024 байта).';
    if (src.id === 'cup' || dst.id === 'cup') out += ' (стакан принят за 200 мл).';
    return out;
  }

  function tryBmiTool(raw, t) {
    if (!/(имт|индекс массы тела|bmi)/.test(t)) return null;
    var s = raw.toLowerCase().replace(/,/g, '.').replace(/\s+/g, ' ');
    var hm = s.match(/(?:рост\S*\s*[:\-]?\s*|при\s+росте\s+)(\d{3}(?:\.\d+)?|\d(?:\.\d{1,2})?)/) || s.match(/(\d{3}(?:\.\d+)?|\d\.\d{1,2})\s*см/);
    var wm = s.match(/(?:вес\S*\s*[:\-]?\s*|при\s+весе\s+)(\d{2,3}(?:\.\d+)?)/) || s.match(/(\d{2,3}(?:\.\d+)?)\s*кг/);
    if (!hm || !wm) {
      return 'Чтобы рассчитать индекс массы тела, укажите рост и вес — например: «Рассчитай ИМТ: рост 170 см, вес 65 кг».';
    }
    var hRaw = parseFloat(hm[1]);
    var height = hRaw < 3 ? hRaw : hRaw / 100;
    var weight = parseFloat(wm[1]);
    if (!(height >= 1 && height <= 2.5) || !(weight >= 25 && weight <= 350)) {
      return 'Проверьте цифры: рост укажите в сантиметрах (например, 170) или метрах (1,70), вес — в килограммах (например, 65).';
    }
    var bmi = weight / (height * height);
    var category = '';
    if (bmi < 16) category = 'выраженный дефицит массы тела';
    else if (bmi < 18.5) category = 'недостаточная масса тела';
    else if (bmi < 25) category = 'норма';
    else if (bmi < 30) category = 'избыточная масса тела (предожирение)';
    else if (bmi < 35) category = 'ожирение I степени';
    else if (bmi < 40) category = 'ожирение II степени';
    else category = 'ожирение III степени';
    var lowW = 18.5 * height * height, highW = 24.9 * height * height;
    return '**ИМТ = ' + fmtRu(bmi, 1) + ' — ' + category + '.**\n\nРасчёт: вес ' + fmtRu(weight, 1) + ' кг ÷ (рост ' + fmtRu(height, 2) + ' м)² = ' + fmtRu(bmi, 1) + '. Диапазон веса при ИМТ 18,5–24,9 для вашего роста: примерно ' + fmtRu(lowW, 1) + '–' + fmtRu(highW, 1) + ' кг.\n\nИМТ — ориентировочный скрининг. Он не учитывает мышечную массу, возраст, беременность и распределение жира, поэтому для оценки здоровья и плана питания обратитесь к врачу или диетологу.';
  }

  var CALORIE_FOODS = [
    { re: /банан/, name: 'Банан', kcal: 89, portion: '1 средний банан (~120 г) — около 107 ккал' },
    { re: /яблок/, name: 'Яблоко', kcal: 52, portion: '1 среднее яблоко (~180 г) — около 94 ккал' },
    { re: /апельсин/, name: 'Апельсин', kcal: 47, portion: '1 средний апельсин (~180 г) — около 85 ккал' },
    { re: /груш/, name: 'Груша', kcal: 57 },
    { re: /виноград/, name: 'Виноград', kcal: 67 },
    { re: /клубник/, name: 'Клубника', kcal: 32 },
    { re: /арбуз/, name: 'Арбуз', kcal: 30 },
    { re: /огурец|огурц/, name: 'Огурец', kcal: 15 },
    { re: /помидор|томат/, name: 'Помидор', kcal: 18 },
    { re: /картофел|картошк/, name: 'Картофель отварной', kcal: 87 },
    { re: /морков/, name: 'Морковь', kcal: 41 },
    { re: /капуст/, name: 'Капуста', kcal: 25 },
    { re: /брокколи/, name: 'Брокколи', kcal: 34 },
    { re: /греч/, name: 'Гречка отварная', kcal: 110 },
    { re: /рис(?:ом|а|у)?(?![а-яё])|рисова|рисов/, name: 'Рис отварной', kcal: 130 },
    { re: /овсянк|овсяная/, name: 'Овсянка на воде', kcal: 88 },
    { re: /макарон|паст[аыу]/, name: 'Макароны отварные', kcal: 131 },
    { re: /хлеб.*(бел|пшен)|бел.*хлеб/, name: 'Хлеб белый', kcal: 265 },
    { re: /хлеб/, name: 'Хлеб белый (в среднем)', kcal: 265 },
    { re: /курин|куриц|грудк/, name: 'Куриная грудка (готовая)', kcal: 165 },
    { re: /яйц|яйцо/, name: 'Яйцо куриное', kcal: 155, portion: '1 среднее яйцо (~55 г) — около 85 ккал' },
    { re: /говядин/, name: 'Говядина (готовая)', kcal: 217 },
    { re: /свинин/, name: 'Свинина (готовая)', kcal: 260 },
    { re: /лосос|сёмг|семг/, name: 'Лосось', kcal: 208 },
    { re: /тунец/, name: 'Тунец консервированный в воде', kcal: 96 },
    { re: /творог/, name: 'Творог 5%', kcal: 121 },
    { re: /молок/, name: 'Молоко 3,2%', kcal: 60 },
    { re: /кефир/, name: 'Кефир 2,5%', kcal: 51 },
    { re: /сыр(?![а-яё])|сыра|сыром|сыре/, name: 'Сыр (в среднем)', kcal: 350 },
    { re: /масл[оа].*слив|сливочн.*масл/, name: 'Масло сливочное', kcal: 717 },
    { re: /масл[оа].*растит|подсолнечн.*масл|оливков.*масл/, name: 'Масло растительное', kcal: 884 },
    { re: /сахар/, name: 'Сахар', kcal: 387 },
    { re: /мёд|мед(?![а-яё])/, name: 'Мёд', kcal: 304 },
    { re: /шоколад/, name: 'Шоколад', kcal: 546 },
    { re: /орех|миндал|грецк/, name: 'Орехи (в среднем)', kcal: 600 },
    { re: /авокадо/, name: 'Авокадо', kcal: 160 },
    { re: /пицц/, name: 'Пицца', kcal: 266 },
    { re: /сосиск|колбас/, name: 'Сосиски / колбаса', kcal: 257 },
    { re: /йогурт/, name: 'Йогурт натуральный', kcal: 60 },
    { re: /кофе/, name: 'Кофе без сахара', kcal: 2 },
    { re: /чай/, name: 'Чай без сахара', kcal: 1 }
  ];
  function tryCaloriesTool(raw, t) {
    if (!/(калори|ккал|калорийн)/.test(t)) return null;
    if (!/(сколько|калорийн|таблиц|список|содерж|много)/.test(t)) return null;
    if (/(сжечь|сжига|расход|потрат|тренировк)/.test(t)) return null;
    var s = raw.toLowerCase().replace(/ё/g, 'е');
    for (var i = 0; i < CALORIE_FOODS.length; i++) {
      if (CALORIE_FOODS[i].re.test(s)) {
        var f = CALORIE_FOODS[i];
        var txt = '**' + f.name + ': около ' + f.kcal + ' ккал на 100 г**';
        if (f.portion) txt += ' (' + f.portion + ')';
        txt += '.\n\nЗначения ориентировочные: калорийность зависит от сорта, способа приготовления и жирности. Точные цифры смотрите на упаковке или в справочниках.';
        return txt;
      }
    }
    if (/(таблиц|список|бжу|в день|дневн|рацион|норм|энергетическ|продукт[а-яё]*\s*$)/.test(t)) return null;
    if (/(сколько|калорийн)/.test(t)) {
      return 'В офлайн-таблице нет данных по этому продукту. Она содержит около 40 частых продуктов: банан, яблоко, яйцо, куриная грудка, гречка, рис, овсянка, хлеб, молоко, творог, сыр, лосось, орехи, авокадо, шоколад и другие. Спросите, например: «Сколько калорий в банане?»';
    }
    return null;
  }

  function tryPasswordTool(raw, t) {
    if (!/(придумай|сгенерируй|создай|дай|сделай|подбери)[а-яё]*\s+.*(пароль|пароли)|генератор паролей|нужен (надёжный |надежный )?пароль/.test(t)) return null;
    if (/(что такое|почему|зачем|совет|правил|хранен|запомнить|как придумать|как создать|как выбрать|взломать)/.test(t)) return null;
    var lm = t.match(/(\d{1,2})\s*(?:символ|знак|букв)/);
    var len = lm ? parseInt(lm[1], 10) : 16;
    if (/подлиннее|длинный|длиннее/.test(t) && !lm) len = 20;
    if (/коротк/.test(t) && !lm) len = 10;
    var note = '';
    if (len < 8) { len = 8; note = ' Длина увеличена до минимально рекомендуемых 8 символов.'; }
    if (len > 64) { len = 64; note = ' Длина ограничена 64 символами.'; }
    var lower = 'abcdefghijkmnopqrstuvwxyz', upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ', digits = '23456789', special = '!@#$%^&*-_=+?';
    var pools = [lower, upper, digits, special];
    if (/только цифр|пин-?код|pin/.test(t)) pools = [digits];
    else if (/без символ|без спец|только буквы и цифр/.test(t)) pools = [lower, upper, digits];
    else if (/только букв/.test(t)) pools = [lower, upper];
    var all = pools.join('');
    function gen() {
      var chars = [];
      pools.forEach(function (p) { chars.push(p.charAt(rndInt(p.length))); });
      while (chars.length < len) chars.push(all.charAt(rndInt(all.length)));
      for (var i = chars.length - 1; i > 0; i--) { var j = rndInt(i + 1); var tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp; }
      return chars.join('');
    }
    var list = [], used = {};
    var tries = 0;
    while (list.length < 3 && tries < 40) {
      var p = gen(); tries++;
      if (!used[p]) { used[p] = 1; list.push(p); }
    }
    var desc = pools.length === 1 ? 'только цифры' : (pools.length === 3 ? 'буквы верхнего и нижнего регистра и цифры' : 'буквы верхнего и нижнего регистра, цифры и спецсимволы');
    return '### Надёжный пароль\n\n' + list.map(function (x) { return '- `' + x + '`'; }).join('\n') + '\n\nДлина: ' + len + ' символов (' + desc + '); похожие символы вроде 0/O и 1/l/I исключены.' + note + '\n\nПароль сгенерирован локально в браузере и никуда не отправляется. Храните его в менеджере паролей и не пересылайте в мессенджерах.';
  }

  function tryRandomTool(raw, t) {
    if (/(под)?брос(ь|ить|ьте)?\s+.*монет|монетк|орёл или решк|орел или решк/.test(t)) {
      var side = rndInt(2) === 0 ? 'орёл' : 'решка';
      return '**Монетка подброшена: ' + side + '.**';
    }
    if (/(брось|кинь|бросить|кинуть|подбрось)[а-яё]*\s+.*(кубик|кости)|кубик[а-яё]*\s+(брось|кинь)|\bd\d+\b/.test(t)) {
      var n = 1, sides = 6;
      var dm = t.match(/(\d*)d(\d+)/);
      if (dm) { n = parseInt(dm[1] || '1', 10); sides = parseInt(dm[2], 10); }
      else {
        var sm = t.match(/кубик[а-яё]*\s+с\s+(\d+)\s+гран/);
        if (sm) sides = parseInt(sm[1], 10);
        var words = { 'один': 1, 'одна': 1, 'два': 2, 'две': 2, 'три': 3, 'четыре': 4, 'пять': 5, 'шесть': 6, 'семь': 7, 'восемь': 8, 'девять': 9, 'десять': 10 };
        var cm = t.match(/(\d+|один|одна|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять)\s*(?:кубик|кост)/);
        if (cm) n = words[cm[1]] || parseInt(cm[1], 10) || 1;
      }
      if (!(sides >= 2)) sides = 6;
      if (sides > 1000) sides = 1000;
      if (n < 1) n = 1;
      if (n > 10) n = 10;
      var rolls = [], sum = 0;
      for (var i = 0; i < n; i++) { var r = 1 + rndInt(sides); rolls.push(r); sum += r; }
      if (n === 1) return '**Кубик d' + sides + ': выпало ' + rolls[0] + '.**';
      return '**Брошено ' + n + ' ' + pluralRu(n, 'кубик', 'кубика', 'кубиков') + ' d' + sides + ': ' + rolls.join(', ') + '. Сумма: ' + sum + '.**';
    }
    if (/(случайное|рандомное|произвольное)\s+число|выбери\s+.*число|загадай\s+число|назови\s+случайное число/.test(t)) {
      var a = 1, b = 100;
      var rm = t.match(/(?:от|из)\s+(-?\d+)\s+(?:до|по)\s+(-?\d+)/) || t.match(/между\s+(-?\d+)\s+и\s+(-?\d+)/);
      if (rm) { a = parseInt(rm[1], 10); b = parseInt(rm[2], 10); if (a > b) { var tmp = a; a = b; b = tmp; } }
      if (b - a > 1000000) return 'Диапазон слишком большой — задайте границы не шире миллиона, например: «Выбери число от 1 до 100».';
      var val = a + rndInt(b - a + 1);
      return '**Случайное число от ' + a + ' до ' + b + ': ' + val + '.**';
    }
    if (/(выбери|выберите|подбери|предложи|сделай выбор)[а-яё]*\s+.*(из|между|вариант|:)/.test(t)) {
      var optsStr = '';
      var colonIdx = raw.indexOf(':');
      if (colonIdx >= 0 && colonIdx < raw.length - 1) optsStr = raw.slice(colonIdx + 1);
      else {
        var om = raw.match(/(?:из|между)\s+(.+)$/i);
        if (om) optsStr = om[1];
      }
      if (optsStr) {
        var parts = optsStr.replace(/[?!.]+$/g, '').split(/[,;]|\s+или\s+|\s+и\s+/).map(function (x) { return x.replace(/^[\s«»"']+|[\s«»"']+$/g, '').trim(); }).filter(function (x) { return x.length > 0 && x.length <= 60; }).map(function (x) { return /^[а-яё]+(ой|ей)$/i.test(x) ? x.slice(0, -2) + 'а' : x; });
        if (parts.length >= 2 && parts.length <= 25) {
          var pick = parts[rndInt(parts.length)];
          return '**Выбор: ' + pick + '.**\n\nРассматривались варианты: ' + parts.join('; ') + '.';
        }
      }
    }
    if (/(случайный|рандомный)\s+цвет/.test(t)) {
      var colors = [['красный', '#E53935'], ['оранжевый', '#FB8C00'], ['жёлтый', '#FDD835'], ['зелёный', '#43A047'], ['бирюзовый', '#00ACC1'], ['синий', '#1E88E5'], ['фиолетовый', '#8E24AA'], ['розовый', '#D81B60'], ['коричневый', '#6D4C41'], ['серый', '#757575']];
      var cc = colors[rndInt(colors.length)];
      return '**Случайный цвет: ' + cc[0] + ' (' + cc[1] + ').**';
    }
    return null;
  }

  function extractTextOperand(raw) {
    var q = raw.match(/[«"']([^»"']{1,300})[»"']/);
    if (q) return q[1].trim();
    var colon = raw.indexOf(':');
    if (colon >= 0 && colon < raw.length - 1) return raw.slice(colon + 1).trim();
    var m = raw.match(/(?:в|во)\s+(?:слове|тексте|фразе|предложении|строке|имени|названии)\s+([\s\S]+)$/i);
    if (m) return m[1].trim();
    m = raw.match(/(?:слово|слова|фразу|текст|предложение|строку|имя|название|палиндром)\s+([\s\S]+)$/i);
    if (m) return m[1].trim();
    return null;
  }
  function cleanOperand(s) {
    return String(s || '')
      .replace(/\s*(задом\s+напер[её]д|наоборот|в\s+обратном\s+порядке|заглавными\s+буквами|большими\s+буквами|прописными\s+буквами|строчными\s+буквами|маленькими\s+буквами|капсом|на\s+палиндром)\s*$/i, '')
      .replace(/[?!.]+$/g, '')
      .replace(/^[\s«»"']+|[\s«»"']+$/g, '')
      .trim();
  }
  function tryTextTool(raw, t) {
    var action = '';
    if (/палиндром/.test(t)) action = 'palindrome';
    else if (/(задом\s+напер[её]д|наоборот|в\s+обратном\s+порядке|переверн)/.test(t) && /(слово|фразу|текст|предложение|строку|имя|название|букв|записать|напиши|прочитай)/.test(t) && !/сколько/.test(t)) action = 'reverse';
    else if (/(заглавными|большими\s+буквами|капсом|прописными)/.test(t) && /(напиши|сделай|переведи|напечатай|слово|фразу|текст)/.test(t)) action = 'upper';
    else if (/(строчными|маленькими\s+буквами)/.test(t) && /(напиши|сделай|переведи|напечатай|слово|фразу|текст)/.test(t)) action = 'lower';
    else if (/(сколько|посчитай|подсчитай)/.test(t) && /(букв|символ|знаков|слов|предложений)/.test(t)) action = 'count';
    if (!action) return null;
    var operand = extractTextOperand(raw);
    if (operand) operand = cleanOperand(operand);
    if (action === 'palindrome') {
      if (!operand) operand = cleanOperand(raw.replace(/^.*?палиндром\s*/i, ''));
      if (!operand || operand.length > 300) return 'Напишите слово или фразу для проверки, например: «Проверь палиндром: арозаупаланалапуазора».';
      var norm = operand.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9]/g, '');
      if (norm.length < 2) return 'В строке «' + operand + '» слишком мало букв для проверки на палиндром.';
      var revNorm = norm.split('').reverse().join('');
      if (norm === revNorm) return '«' + operand + '» — **палиндром**: читается одинаково в обе стороны (без учёта пробелов и знаков).';
      return '«' + operand + '» — **не палиндром**: в обратном порядке получается «' + revNorm + '».';
    }
    if (action === 'reverse') {
      if (!operand || operand.length > 300) return 'Напишите, что перевернуть, например: «Напиши слово привет задом наперёд» или «Переверни фразу: мир труд май».';
      return '«' + operand + '» задом наперёд: **' + operand.split('').reverse().join('') + '**.';
    }
    if (action === 'upper') {
      if (!operand) return 'Напишите слово или фразу, например: «Напиши слово привет заглавными буквами».';
      return '**' + operand.toUpperCase() + '**';
    }
    if (action === 'lower') {
      if (!operand) return 'Напишите слово или фразу, например: «Напиши слово ПРИВЕТ строчными буквами».';
      return '**' + operand.toLowerCase() + '**';
    }
    if (action === 'count') {
      if (!operand || operand.length > 2000) return null;
      var low = operand.toLowerCase();
      var letters = (operand.match(/[а-яёa-z]/gi) || []).length;
      var vowels = (low.match(/[аеёиоуыэюяaeiouy]/g) || []).length;
      var consonants = letters - vowels;
      var words = (operand.trim().match(/\S+/g) || []).length;
      var chars = operand.length;
      var noSpace = operand.replace(/\s/g, '').length;
      var sentences = (operand.match(/[.!?…]+(?=\s|$)/g) || []).length;
      if (sentences === 0 && operand.trim()) sentences = 1;
      if (/слов/.test(t) && !/букв|символ|знаков/.test(t)) {
        return 'В тексте «' + operand.slice(0, 80) + (operand.length > 80 ? '…' : '') + '»: **' + words + ' ' + pluralRu(words, 'слово', 'слова', 'слов') + '**.\n\nСимволов: ' + chars + ' (без пробелов — ' + noSpace + ').';
      }
      if (/предложен/.test(t)) {
        return 'В тексте «' + operand.slice(0, 80) + (operand.length > 80 ? '…' : '') + '»: **' + sentences + ' ' + pluralRu(sentences, 'предложение', 'предложения', 'предложений') + '**, слов — ' + words + ', символов — ' + chars + '.';
      }
      if (/букв/.test(t)) {
        var labelT = words === 1 && !/\s/.test(operand) ? 'В слове' : 'В тексте';
        return labelT + ' «' + operand.slice(0, 80) + (operand.length > 80 ? '…' : '') + '»: **' + letters + ' ' + pluralRu(letters, 'буква', 'буквы', 'букв') + '** (гласных — ' + vowels + ', согласных — ' + consonants + '); слогов по гласным — ' + vowels + '. Символов всего: ' + chars + ', без пробелов: ' + noSpace + '.';
      }
      return 'В тексте «' + operand.slice(0, 80) + (operand.length > 80 ? '…' : '') + '»: **' + chars + ' ' + pluralRu(chars, 'символ', 'символа', 'символов') + '** (без пробелов — ' + noSpace + '); букв — ' + letters + ', слов — ' + words + '.';
    }
    return null;
  }

  function compactNum(n) {
    if (n === null || n === undefined || !isFinite(n)) return '';
    if (n >= 1e9) return fmtRu(n / 1e9, 2) + ' млрд';
    if (n >= 1e6) return fmtRu(n / 1e6, 1) + ' млн';
    if (n >= 1e3) return fmtRu(n / 1e3, 1) + ' тыс.';
    return fmtRu(n, 0);
  }

  var COUNTRY_QSTOP = {};
  ('самая самый самое самые сам сама сами само большая большой большое большие маленькая маленький крупнейшая крупнейший крупнейшее крупнейшие наименьшая наименьший наиболее наименее меньше больше страна страны страну стран странах государство государства государств площади площадь территория территорию население населения столица столицу валюту валюты язык языки материк континент части света какая какой какие каком какую сколько список перечисли назови все всех такие это или чем кто родился родилась старше младше раньше позже тяжелее легче сравни европе европы европу азии азию африке африку америке америку океании').split(' ').forEach(function (w) { if (w) COUNTRY_QSTOP[w] = 1; });

  function countryQueryStems(raw) {
    var K = window.LuminaKnowledge;
    if (!K) return [];
    return K.tokenize(raw).filter(function (w) { return !COUNTRY_QSTOP[w]; }).map(K.stem);
  }
  function countryMatchScore(c, qstems) {
    var K = window.LuminaKnowledge;
    var best = 0;
    (c.al || [c.n]).forEach(function (alias) {
      var toks = K.tokenize(alias);
      if (!toks.length) return;
      var stems = toks.map(K.stem);
      var ok = stems.every(function (s) {
        return qstems.some(function (q) {
          return q === s || (s.length >= 3 && q.length >= 3 && Math.abs(s.length - q.length) <= 2 && (q.indexOf(s) === 0 || s.indexOf(q) === 0));
        });
      });
      if (ok) {
        var sc = stems.join(' ').length;
        if (sc > best) best = sc;
      }
    });
    return best;
  }
  function findAllCountries(raw) {
    if (!window.LuminaData || !window.LuminaData.countries || !window.LuminaKnowledge) return [];
    var qstems = countryQueryStems(raw);
    if (!qstems.length) return [];
    var res = [];
    window.LuminaData.countries.forEach(function (c) {
      var sc = countryMatchScore(c, qstems);
      if (sc > 0) res.push({ c: c, sc: sc });
    });
    res.sort(function (a, b) { return b.sc - a.sc; });
    return res.map(function (x) { return x.c; });
  }
  function findCountryIn(raw) {
    var all = findAllCountries(raw);
    return all.length ? all[0] : null;
  }

  function tryCountryCompareTool(raw, t) {
    if (!/(больше|меньше|крупнее|сравни|против|или)/.test(t)) return null;
    if (!/(площад|территори|населен|жител|стран|государств)/.test(t)) return null;
    var cs = findAllCountries(raw);
    if (cs.length < 2) return null;
    var metric = /(населен|жител|люд)/.test(t) ? 'pop' : (/площад|территори/.test(t) ? 'area' : '');
    if (!metric) return null;
    var a = cs[0], b = cs[1];
    var va = a[metric], vb = b[metric];
    if (!va || !vb) return null;
    var big = va >= vb ? a : b, sm = va >= vb ? b : a;
    var vbig = Math.max(va, vb), vsm = Math.min(va, vb);
    var unit = metric === 'area' ? ' км²' : ' человек';
    var fmtV = metric === 'area'
      ? function (v) { return fmtRu(v, v < 100 ? 2 : 0) + unit; }
      : function (v) { return fmtRu(v, 0) + unit + ' (≈ ' + compactNum(v) + ')'; };
    var ratio = vsm > 0 ? fmtRu(vbig / vsm, 2) : '';
    var cmpWord = metric === 'area' ? 'больше по площади' : 'больше по населению';
    return '**' + big.n + '** и **' + sm.n + '**: ' + fmtV(vbig) + ' против ' + fmtV(vsm) + '.\n\n**' + big.n + '** ' + cmpWord + (ratio ? ' примерно в ' + ratio + ' раза' : '') + '.\n\n_Данные: Wikidata (CC0); население может быть оценочным._';
  }

  function tryCountrySuperlativeTool(raw, t) {
    if (!/(самая|самый|самое|самые|крупнейш|наибольш|наименьш|самую|самого)/.test(t)) return null;
    if (!/(стран|государств)/.test(t)) return null;
    if (/(населен|жител|люд)/.test(t)) {
      return 'Крупнейшие страны по населению — Индия и Китай (примерно по 1,4 млрд человек); их порядок зависит от оценки и года. В офлайн-справочнике можно сравнить две страны: например, «население Китая и Индии».';
    }
    if (!/(площад|территори|большая|крупнейшая|маленькая|наименьшая)/.test(t)) return null;
    var countries = ((window.LuminaData && window.LuminaData.countries) || []).filter(function (c) { return c.area && c.area > 0; });
    if (!countries.length) return null;
    var wantMin = /(маленьк|наименьш)/.test(t);
    countries.sort(function (a, b) { return wantMin ? a.area - b.area : b.area - a.area; });
    var c = countries[0];
    return '**' + c.n + '** — ' + (wantMin ? 'самая маленькая' : 'самая большая') + ' страна по площади: **' + fmtRu(c.area, c.area < 100 ? 2 : 0) + ' км²**.\n\n_По данным справочника (Wikidata, CC0). Микрогосударства и зависимые территории включены._';
  }

  function tryCountryListTool(raw, t) {
    if (!/(стран|государств)/.test(t)) return null;
    if (/(самая|самый|самое|самые|крупнейш|наибольш|наименьш|больше|меньше|сравни|или)/.test(t)) return null;
    var key = '', label = '';
    if (/европ/.test(t)) { key = 'Европ'; label = 'Европа'; }
    else if (/ази/.test(t) && !/евраз/.test(t)) { key = 'Ази'; label = 'Азия'; }
    else if (/африк/.test(t)) { key = 'Африк'; label = 'Африка'; }
    else if (/северн[а-яё]*\s+америк/.test(t)) { key = 'Северн'; label = 'Северная Америка'; }
    else if (/южн[а-яё]*\s+америк/.test(t)) { key = 'Южн'; label = 'Южная Америка'; }
    else if (/австрал|океани/.test(t)) { key = 'Австрал'; label = 'Австралия и Океания'; }
    else if (/америк/.test(t)) { key = 'Америк'; label = 'Америка'; }
    if (!key) return null;
    if (!/(какие|список|перечисли|назови|сколько|стран|государств)/.test(t)) return null;
    var countries = ((window.LuminaData && window.LuminaData.countries) || []).filter(function (c) {
      var j = (c.cont || []).join(' ');
      if (key === 'Америк') return /Америк/.test(j);
      if (key === 'Австрал') return /Австрал|Океани/.test(j);
      if (key === 'Северн') return /Северн/.test(j);
      if (key === 'Южн') return /Южн/.test(j);
      return j.indexOf(key) >= 0;
    });
    if (!countries.length) return null;
    var names;
    if (/(населен|жител)/.test(t)) names = countries.slice().sort(function (a, b) { return (b.pop || 0) - (a.pop || 0); }).map(function (c) { return c.n; });
    else if (/(площад|территори)/.test(t)) names = countries.slice().sort(function (a, b) { return (b.area || 0) - (a.area || 0); }).map(function (c) { return c.n; });
    else names = countries.map(function (c) { return c.n; }).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    return '### Страны и территории: ' + label + '\n\nВсего в справочнике: **' + names.length + '**.\n\n' + names.join(', ') + '.\n\n_Список по данным Wikidata (CC0); учтены страны и некоторые зависимые территории; состав региона может трактоваться по-разному._';
  }

  function tryCountryTool(raw, t) {
    if (!window.LuminaData || !window.LuminaData.countries) return null;
    var c = findCountryIn(raw);
    if (!c) return null;
    var wantCap = /столиц/.test(t);
    var wantPop = /(населен|численность|сколько (людей|человек|жителей)|живет|живёт|проживает)/.test(t);
    var wantArea = /(площад|территори)/.test(t);
    var wantCur = /(валют|денежная единиц)/.test(t);
    var wantLang = /(язык|говорят)/.test(t) && /(какой|какие|каком|какому|официальн|говорят|язык)/.test(t);
    var wantCont = /(материк|континент|часть света|части света)/.test(t);
    var wantCard = /(расскажи|что (ты )?знаешь|что известно|опиши|информация|справка|данные|что за)/.test(t) && /(страна|государств|о |про |происходит)/.test(t);
    if (!wantCap && !wantPop && !wantArea && !wantCur && !wantLang && !wantCont && !wantCard) return null;
    var lines = [];
    if (wantCap && c.cap) lines.push('- **Столица:** ' + c.cap);
    if (wantPop && c.pop) lines.push('- **Население:** около ' + fmtRu(c.pop, 0) + ' человек (≈ ' + compactNum(c.pop) + ')');
    if (wantArea && c.area) lines.push('- **Площадь:** ' + fmtRu(c.area, 1) + ' км²');
    if (wantCur) lines.push('- **Валюта:** ' + (c.cur && c.cur.length ? c.cur.join(', ') : 'нет данных'));
    if (wantLang) {
      var langs = c.lang || [];
      var langTxt = langs.length ? langs.slice(0, 4).join(', ') + (langs.length > 4 ? ' и ещё ' + (langs.length - 4) : '') : 'нет данных';
      lines.push('- **Языки:** ' + langTxt);
    }
    if (wantCont && c.cont && c.cont.length) lines.push('- **Часть света / континент:** ' + c.cont.join(', '));
    if (!lines.length) {
      if (wantCard) {
        if (c.cap) lines.push('- **Столица:** ' + c.cap);
        if (c.pop) lines.push('- **Население:** около ' + fmtRu(c.pop, 0) + ' человек (≈ ' + compactNum(c.pop) + ')');
        if (c.area) lines.push('- **Площадь:** ' + fmtRu(c.area, 1) + ' км²');
        if (c.cur && c.cur.length) lines.push('- **Валюта:** ' + c.cur.join(', '));
        if (c.lang && c.lang.length) lines.push('- **Языки:** ' + c.lang.slice(0, 4).join(', ') + (c.lang.length > 4 ? ' и ещё ' + (c.lang.length - 4) : ''));
        if (c.cont && c.cont.length) lines.push('- **Часть света:** ' + c.cont.join(', '));
      }
    }
    if (!lines.length) return null;
    if (lines.length === 1) {
      var one = lines[0].replace(/^- \*\*/, '').replace(/:\*\* /g, ': ');
      one = one.charAt(0).toLowerCase() + one.slice(1);
      return '**' + c.n + '** — ' + one + '.\n\n_Источник: Wikidata (CC0); значения округлены._';
    }
    return '### ' + c.n + ' — краткая справка\n\n' + lines.join('\n') + '\n\n_Источник: Wikidata (CC0); значения округлены, население может быть оценочным._';
  }

  function tryElementTool(raw, t) {
    if (!window.LuminaData || !window.LuminaData.elements) return null;
    var wantZ = /(атомн[а-яё]* номер|порядков[а-яё]* номер|номер элемента|элемент\S* с номером)/.test(t) || /элемент\S*\s+\d{1,3}/.test(t);
    var wantMass = /(атомн[а-яё]* масс|молярн[а-яё]* масс|атомный вес)/.test(t);
    var wantSym = /(символ|обозначени)/.test(t);
    var wantInfo = /(химическ[а-яё]* элемент|таблиц[а-яё]* менделеева|периодическ[а-яё]* систем|элемент\S* менделеева)/.test(t);
    if (!wantZ && !wantMass && !wantSym && !wantInfo) return null;
    var els = window.LuminaData.elements;
    var K = window.LuminaKnowledge;
    var target = null;
    var nm = raw.match(/номер(?:ом)?\s*[=:]?\s*(\d{1,3})/i) || raw.match(/элемент\S*\s+(\d{1,3})(?![0-9])/i);
    if (nm) {
      var z = parseInt(nm[1], 10);
      for (var i = 0; i < els.length; i++) if (els[i].z === z) { target = els[i]; break; }
    }
    if (!target) {
      var sm = raw.match(/(?:символ(?:ом)?|обозначени[ея]|элемент)\s*(?:с символом\s*)?[:\-]?\s*([A-Za-z]{1,2})(?![A-Za-z])/i);
      if (!sm) {
        var latinTokens = raw.match(/(?:^|[^A-Za-z])([A-Z][a-z]?)(?![A-Za-z])/g);
        if (latinTokens && latinTokens.length === 1) sm = [null, latinTokens[0].replace(/[^A-Za-z]/g, '')];
      }
      if (sm) {
        var sym = String(sm[1] || '').toLowerCase();
        for (var j = 0; j < els.length; j++) if (els[j].sym.toLowerCase() === sym) { target = els[j]; break; }
      }
    }
    if (!target && K) {
      var qstems = K.tokenize(raw).map(K.stem);
      var bestLen = 0;
      els.forEach(function (el) {
        var ns = K.stem(el.n);
        var hit = qstems.some(function (q) {
          if (q === ns) return true;
          if (q.length >= 4 && ns.length >= 4) {
            var n = Math.min(q.length, ns.length, 5);
            return q.slice(0, n) === ns.slice(0, n);
          }
          return false;
        });
        if (hit && ns.length > bestLen) { bestLen = ns.length; target = el; }
      });
    }
    if (!target) return null;
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    var massTxt = target.m ? fmtRu(target.m, 4) + ' а. е. м.' : 'нет данных';
    if (wantZ && !wantInfo && !wantMass && !wantSym) {
      return '**' + cap(target.n) + ' (' + target.sym + '): атомный номер ' + target.z + '**, атомная масса — ' + massTxt + '\n\n_Источник: Wikidata (CC0)._';
    }
    if (wantMass && !wantInfo) {
      return '**' + cap(target.n) + ' (' + target.sym + '): атомная масса ' + massTxt + '**\n\nАтомный номер: ' + target.z + '.\n\n_Источник: Wikidata (CC0)._';
    }
    if (wantSym && !wantInfo) {
      return '**' + cap(target.n) + ' (' + target.sym + '): химический символ — ' + target.sym + '** (атомный номер ' + target.z + ', атомная масса ' + massTxt + ').\n\n_Источник: Wikidata (CC0)._';
    }
    return '### ' + cap(target.n) + ' (' + target.sym + ')\n\n- **Атомный номер:** ' + target.z + '\n- **Атомная масса:** ' + massTxt + '\n- **Символ:** ' + target.sym + '\n\n_Источник: Wikidata (CC0)._\n\nЭлемент относится к периодической таблице Менделеева; свойства и реакции элемента можно уточнить в статье базы знаний, если она есть.';
  }

  function formatWikiDate(s) {
    if (!s) return '';
    var str = String(s);
    var m = str.match(/^(-?)(\d{1,4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return '';
    var year = parseInt(m[2], 10);
    if (!year || year < 1) return '';
    if (m[1] === '-') return 'около ' + year + ' г. до н. э.';
    var month = parseInt(m[3], 10), day = parseInt(m[4], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return day + ' ' + MONTHS_GEN[month - 1] + ' ' + year + ' года';
    return String(year) + ' года';
  }

  var PERSON_STOP = {};
  ('писатель писательница поэт поэтесса учёный ученый физик химик биолог математик президент актёр актер актриса режиссёр режиссер композитор художник политик спортсмен футболист император царь король королева философ изобретатель предприниматель певец певица человек личность биография известный известная знаменитый знаменитая такой такая это кто когда родился родилась умер умерла жил жила расскажи про о об что известно').split(' ').forEach(function (w) { if (w) PERSON_STOP[w] = 1; });

  function tryPeopleTool(raw, t) {
    if (!window.LuminaData || !window.LuminaData.people || !window.LuminaData.people.length || !window.LuminaKnowledge) return null;
    var m, namePart = null;
    if ((m = raw.match(/кто\s+(?:такой|такая|такое|это)\s+([^?!.]+)/i))) namePart = m[1];
    else if ((m = raw.match(/когда\s+(?:родил(?:ся|ась)|умер(?:ла)?|жил(?:а)?)\s+([^?!.]+)/i))) namePart = m[1];
    else if ((m = raw.match(/(?:биографи[яюи]|что известно о|расскажи\s+(?:о|об|про))\s+([^?!.]+)/i))) namePart = m[1];
    if (!namePart) return null;
    var K = window.LuminaKnowledge;
    var ntoks = K.tokenize(namePart).filter(function (w) { return w.length >= 3 && !PERSON_STOP[w]; });
    if (!ntoks.length) return null;
    var nstems = ntoks.map(K.stem);
    var matches = [];
    var people = window.LuminaData.people;
    for (var i = 0; i < people.length; i++) {
      var p = people[i];
      var lstems = K.tokenize(p.n).map(K.stem);
      var matched = 0;
      for (var j = 0; j < nstems.length; j++) {
        var qs = nstems[j];
        var hit = lstems.some(function (ls) { return ls === qs || (ls.length >= 3 && qs.length >= 3 && Math.abs(ls.length - qs.length) <= 2 && (ls.indexOf(qs) === 0 || qs.indexOf(ls) === 0)); });
        if (hit) matched++;
      }
      if (matched > 0) {
        var all = matched === nstems.length;
        var distinct = false;
        for (var k = 0; k < nstems.length; k++) if (nstems[k].length >= 4) distinct = true;
        if (!distinct) continue;
        matches.push({ p: p, all: all, matched: matched, idx: i });
      }
    }
    if (!matches.length) return null;
    matches.sort(function (a, b) {
      if (a.all !== b.all) return a.all ? -1 : 1;
      if (a.matched !== b.matched) return b.matched - a.matched;
      return a.idx - b.idx;
    });
    var top = matches[0].p;
    var others = matches.slice(1, 4).map(function (x) { return x.p; });
    var birthStr = formatWikiDate(top.b), deathStr = formatWikiDate(top.d);
    var wantBirth = /когда\s+родил/.test(t), wantDeath = /когда\s+умер/.test(t);
    var footer = '\n_Данные: офлайн-справочник LUMINA (часть сведений — Wikidata, CC0); для подробного рассказа подключите Ollama._';
    if (wantBirth && birthStr) {
      return '**' + top.n + ' — дата рождения: ' + birthStr + '.**' + (top.desc ? '\n\n' + top.desc.charAt(0).toUpperCase() + top.desc.slice(1) + '.' : '') + footer;
    }
    if (wantDeath && deathStr) {
      return '**' + top.n + ' — дата смерти: ' + deathStr + '.**' + (top.desc ? '\n\n' + top.desc.charAt(0).toUpperCase() + top.desc.slice(1) + '.' : '') + footer;
    }
    var head = '### ' + top.n + '\n\n';
    var body = '';
    if (top.desc) body += top.desc + '\n\n';
    if (birthStr) body += '**Дата рождения:** ' + birthStr + '.\n';
    if (deathStr) body += '**Дата смерти:** ' + deathStr + '.\n';
    if (wantBirth && !birthStr) body += 'Дата рождения в справочнике не указана.\n';
    if (wantDeath && !deathStr) body += 'Дата смерти в справочнике не указана (человек может быть жив или сведения отсутствуют).\n';
    if (!body) body = 'В справочнике есть карточка этого человека, но подробное описание отсутствует.\n';
    var out = head + body + footer;
    if (others.length) out += '\n\n**Другие совпадения:** ' + others.map(function (o) { return o.n; }).join('; ') + '.';
    return out;
  }

  function trySummarizeTool(raw, t) {
    var keyOnly = /(ключев[а-яё]* слов|выдели ключевые|главные слова)/.test(t);
    var trig = /(сократи|сделай (?:краткое|короткое) (?:содержание|изложение|резюме)|выдели главное|выжимк|суммируй|о ч[её]м (?:этот |данный )?текст|кратко перескажи|перескажи кратко|сделай краткий пересказ)/.test(t);
    if (!trig && !keyOnly) return null;
    var payload = '';
    var ci = raw.indexOf(':');
    if (ci >= 0 && raw.length - ci > 120) payload = raw.slice(ci + 1).trim();
    else {
      var mm = raw.match(/(?:сократи|суммируй|перескажи|выдели главное|сделай выжимку|о ч[её]м текст|ключевые слова)[^:]*[:\-]?\s*([\s\S]+)/i);
      if (mm) payload = mm[1].trim();
    }
    if (!payload) payload = raw.trim();
    var STOP = {};
    ('этот эта это эти того тому также который которая которые которых чтобы потому поэтому такой такая такие таких может могут нужно надо очень только если когда после перед между через среди около более менее много мало всегда часто иногда можно нельзя как что для при про без над под есть нет был была было были будет будут является являются свой своя свои своих которое которой которого которым которыми этого этом этой этих даже ведь вот там тут тогда сейчас теперь уже ещё еще или но и в на с по из от до о об у к за не ни же бы ли то все всё всех всем сам сама само сами такое другой другая другие нужен нужна нужны должен должна должны быть его ее её их он она они оно мы вы я нас вас них ним ней нему этим этими').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });
    function words(x) { return (String(x).toLowerCase().replace(/ё/g, 'е').match(/[а-яa-z0-9]{4,}/g) || []).filter(function (w) { return !STOP[w]; }); }
    if (keyOnly) {
      if (payload.length < 25) {
        return 'Пришлите текст для обработки — лучше после двоеточия: «Выдели ключевые слова: …».';
      }
      var kfreq = {};
      words(payload).forEach(function (w) { kfreq[w] = (kfreq[w] || 0) + 1; });
      var kwOnly = Object.keys(kfreq).sort(function (a, b) { var fa = kfreq[a] >= 2 ? kfreq[a] : 0, fb = kfreq[b] >= 2 ? kfreq[b] : 0; return fb - fa || kfreq[b] - kfreq[a] || b.length - a.length; }).slice(0, 8);
      if (!kwOnly.length) return 'В тексте не нашлось значимых ключевых слов.';
      return '**Ключевые слова:** ' + kwOnly.join(', ') + '.\n\n_Извлечено офлайн по частоте слов в тексте._';
    }
    if (payload.length < 220) {
      if (!/(текст|стать|абзац|заметк)/.test(t) && payload.length < 80) return null;
      return 'Пришлите текст для обработки — лучше после двоеточия: «Сократи текст: …» или «Выдели главные мысли: …». Чем длиннее текст (от 3–4 предложений), тем полезнее выжимка.';
    }
    var sentences = payload.replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 25; });
    if (sentences.length < 2) return 'В тексте слишком мало предложений для выжимки: пришлите связный текст из нескольких предложений.';
    var freq = {};
    sentences.forEach(function (s) {
      words(s).forEach(function (w) { freq[w] = (freq[w] || 0) + 1; });
    });
    var kws = Object.keys(freq).sort(function (a, b) { var fa = freq[a] >= 2 ? freq[a] : 0, fb = freq[b] >= 2 ? freq[b] : 0; return fb - fa || freq[b] - freq[a] || b.length - a.length; }).slice(0, 8);
    var scored = sentences.map(function (s, i) {
      var ws = words(s);
      var sc = 0;
      ws.forEach(function (w) { sc += (freq[w] || 0); });
      sc = sc / Math.sqrt(ws.length + 2);
      if (/\d/.test(s)) sc *= 1.1;
      return { s: s, i: i, sc: sc };
    });
    var pickN = Math.max(2, Math.min(5, Math.ceil(sentences.length * 0.3)));
    var top = scored.slice().sort(function (a, b) { return b.sc - a.sc; }).slice(0, pickN).sort(function (a, b) { return a.i - b.i; });
    var summary = top.map(function (x) { return x.s; }).join(' ');
    return '### Краткое содержание\n\n' + summary + '\n\n**Ключевые слова:** ' + (kws.length ? kws.join(', ') : '—') + '.\n\n_Экстрактивное офлайн-сокращение: отобраны самые значимые предложения исходного текста (без пересказа своими словами); для литературного изложения подключите Ollama._';
  }

  function tryProportionTool(raw, t) {
    if (!/(сколько|какова|какой|какое)/.test(t)) return null;
    var s = raw.toLowerCase().replace(/ё/g, 'е').replace(/,/g, '.').replace(/\s+/g, ' ').trim();
    var m = s.match(/(?:если\s+)?(-?\d+(?:\.\d+)?)\s*([а-яa-z%]*)\s*(?:стоят|стоит|весят|весит|дают|равны|это|обходятся в|стояли|стоили)\s*(\d+(?:\.\d+)?)\s*([а-яa-z%]*)[^0-9]*сколько\s+(?:стоят|стоит|будет|будут|весят|весит|получится|нужно|надо|понадобится)?[^0-9]*(\d+(?:\.\d+)?)\s*([а-яa-z%]*)/);
    if (!m) return null;
    var q1 = parseFloat(m[1]), total = parseFloat(m[3]), q2 = parseFloat(m[5]);
    if (!(q1 > 0) || !(q2 > 0)) return null;
    var per = total / q1, res = per * q2;
    var verb = /вес|весят|весит/.test(m[0]) ? 'весят' : (/получится|дадут|дают/.test(m[0]) ? 'получится' : 'будут стоить');
    var u1 = (m[2] || '').trim(), u2 = (m[6] || '').trim(), totalUnit = (m[4] || '').trim();
    var unitOut = u2 || u1 || '';
    var q2txt = fmtRu(q2, 4) + (unitOut ? ' ' + unitOut : '');
    var totalTxt = fmtRu(res, 4) + (totalUnit ? ' ' + totalUnit : '');
    return '**' + q2txt + ' — ' + verb + ' ' + totalTxt + '**\n\nПропорция:\n- ' + fmtRu(q1, 4) + (u1 ? ' ' + u1 : '') + ' → ' + fmtRu(total, 4) + (totalUnit ? ' ' + totalUnit : '') + '\n- 1 единица → ' + fmtRu(per, 4) + (totalUnit ? ' ' + totalUnit : '') + '\n- ' + q2txt + ' → ' + fmtRu(per, 4) + ' × ' + fmtRu(q2, 4) + ' = ' + totalTxt + '.';
  }

  var BOOK_AUTHORS = [
    { t: 'Война и мир', a: 'Лев Толстой', y: '1863–1869' },
    { t: 'Анна Каренина', a: 'Лев Толстой', y: '1873–1877' },
    { t: 'Преступление и наказание', a: 'Фёдор Достоевский', y: '1866' },
    { t: 'Идиот', a: 'Фёдор Достоевский', y: '1869' },
    { t: 'Братья Карамазовы', a: 'Фёдор Достоевский', y: '1880' },
    { t: 'Мастер и Маргарита', a: 'Михаил Булгаков', y: '1928–1940, опубликован в 1966–1967 годах' },
    { t: 'Евгений Онегин', a: 'Александр Пушкин', y: '1823–1831' },
    { t: 'Герой нашего времени', a: 'Михаил Лермонтов', y: '1840' },
    { t: 'Мёртвые души', a: 'Николай Гоголь', y: '1842' },
    { t: 'Ревизор', a: 'Николай Гоголь', y: '1836' },
    { t: 'Отцы и дети', a: 'Иван Тургенев', y: '1862' },
    { t: 'Обломов', a: 'Иван Гончаров', y: '1859' },
    { t: 'Гроза', a: 'Александр Островский', y: '1859' },
    { t: 'Вишнёвый сад', a: 'Антон Чехов', y: '1904' },
    { t: 'Тихий Дон', a: 'Михаил Шолохов', y: '1928–1940' },
    { t: 'Доктор Живаго', a: 'Борис Пастернак', y: '1945–1955, опубликован в 1957 году' },
    { t: 'Маленький принц', a: 'Антуан де Сент-Экзюпери', y: '1943' },
    { t: 'Граф Монте-Кристо', a: 'Александр Дюма', y: '1844–1846' },
    { t: 'Три мушкетёра', a: 'Александр Дюма', y: '1844' },
    { t: 'Собор Парижской Богоматери', a: 'Виктор Гюго', y: '1831' },
    { t: 'Отверженные', a: 'Виктор Гюго', y: '1862' },
    { t: 'Гордость и предубеждение', a: 'Джейн Остин', y: '1813' },
    { t: 'Джейн Эйр', a: 'Шарлотта Бронте', y: '1847' },
    { t: '1984', a: 'Джордж Оруэлл', y: '1949' },
    { t: 'Скотный двор', a: 'Джордж Оруэлл', y: '1945' },
    { t: '451 градус по Фаренгейту', a: 'Рэй Брэдбери', y: '1953' },
    { t: 'Старик и море', a: 'Эрнест Хемингуэй', y: '1952' },
    { t: 'Властелин колец', a: 'Джон Рональд Руэл Толкин', y: '1954–1955' },
    { t: 'Хоббит', a: 'Джон Рональд Руэл Толкин', y: '1937' },
    { t: 'Гарри Поттер', a: 'Джоан Роулинг', y: '1997–2007' },
    { t: 'Дюна', a: 'Фрэнк Герберт', y: '1965' },
    { t: 'Солярис', a: 'Станислав Лем', y: '1961' },
    { t: 'Пикник на обочине', a: 'Аркадий и Борис Стругацкие', y: '1972' },
    { t: 'А зори здесь тихие', a: 'Борис Васильев', y: '1969' },
    { t: 'Судьба человека', a: 'Михаил Шолохов', y: '1956' },
    { t: 'Мцыри', a: 'Михаил Лермонтов', y: '1840' },
    { t: 'Горе от ума', a: 'Александр Грибоедов', y: '1825' },
    { t: 'Капитанская дочка', a: 'Александр Пушкин', y: '1836' },
    { t: 'Дубровский', a: 'Александр Пушкин', y: '1841' },
    { t: 'Белые ночи', a: 'Фёдор Достоевский', y: '1848' },
    { t: 'Человек-амфибия', a: 'Александр Беляев', y: '1928' },
    { t: 'Два капитана', a: 'Вениамин Каверин', y: '1944' },
    { t: 'Золотой телёнок', a: 'Илья Ильф и Евгений Петров', y: '1931' },
    { t: 'Двенадцать стульев', a: 'Илья Ильф и Евгений Петров', y: '1928' },
    { t: 'Таинственный остров', a: 'Жюль Верн', y: '1874' },
    { t: 'Дети капитана Гранта', a: 'Жюль Верн', y: '1868' },
    { t: 'Двадцать тысяч лье под водой', a: 'Жюль Верн', y: '1870' },
    { t: 'Робинзон Крузо', a: 'Даниэль Дефо', y: '1719' },
    { t: 'Приключения Тома Сойера', a: 'Марк Твен', y: '1876' },
    { t: 'Приключения Шерлока Холмса', a: 'Артур Конан Дойл', y: '1891–1892' },
    { t: 'Убийство в «Восточном экспрессе»', a: 'Агата Кристи', y: '1934' },
    { t: 'Три товарища', a: 'Эрих Мария Ремарк', y: '1936' },
    { t: 'На Западном фронте без перемен', a: 'Эрих Мария Ремарк', y: '1929' },
    { t: 'Превращение', a: 'Франц Кафка', y: '1915' },
    { t: 'Сто лет одиночества', a: 'Габриэль Гарсиа Маркес', y: '1967' },
    { t: 'Дон Кихот', a: 'Мигель де Сервантес', y: '1605–1615' },
    { t: 'Божественная комедия', a: 'Данте Алигьери', y: '1307–1321' },
    { t: 'Фауст', a: 'Иоганн Вольфганг Гёте', y: '1808–1832' },
    { t: 'Гамлет', a: 'Уильям Шекспир', y: 'около 1600' },
    { t: 'Ромео и Джульетта', a: 'Уильям Шекспир', y: '1597' },
    { t: 'Одиссея', a: 'Гомер', y: 'VIII век до н. э.' },
    { t: 'Илиада', a: 'Гомер', y: 'VIII век до н. э.' }
  ];

  function tryBookTool(raw, t) {
    if (!/(кто\s+написал|кто\s+автор|автор\s+(?:книги|романа|повести|произведения)|кто\s+создал\s+(?:книгу|роман|повесть)|кто\s+сочинил)/.test(t)) return null;
    if (!window.LuminaKnowledge) return null;
    var K = window.LuminaKnowledge;
    var qtoks = K.tokenize(raw).map(K.stem);
    if (!qtoks.length) return null;
    var best = null, bestScore = 0;
    BOOK_AUTHORS.forEach(function (b) {
      var toks = K.tokenize(b.t);
      var stems = toks.map(K.stem).filter(function (s) { return !(s === 'и' || s === 'в' || s === 'на' || s === 'по' || s === 'с' || s === 'к'); });
      if (!stems.length) return;
      var ok = stems.every(function (s) {
        return qtoks.some(function (q) {
          return q === s || (s.length >= 3 && q.length >= 3 && Math.abs(s.length - q.length) <= 2 && (q.indexOf(s) === 0 || s.indexOf(q) === 0));
        });
      });
      if (ok) {
        var sc = stems.join(' ').length;
        if (sc > bestScore) { bestScore = sc; best = b; }
      }
    });
    if (!best) return null;
    return '**«' + best.t + '»** — автор **' + best.a + '**' + (best.y ? ' (' + best.y + ')' : '') + '.\n\n_Краткая справка из офлайн-справочника; подробный пересказ лучше попросить у Ollama._';
  }

  var HISTORY_EVENTS = [
    { t: 'Куликовская битва', d: '8 сентября 1380 года' },
    { t: 'Ледовое побоище', d: '5 апреля 1242 года' },
    { t: 'Невская битва', d: '15 июля 1240 года' },
    { t: 'Бородинское сражение', d: '7 сентября (26 августа по старому стилю) 1812 года' },
    { t: 'Бородинская битва', d: '7 сентября (26 августа по старому стилю) 1812 года' },
    { t: 'Битва при Бородино', d: '7 сентября (26 августа по старому стилю) 1812 года' },
    { t: 'Полтавская битва', d: '8 июля (27 июня по старому стилю) 1709 года' },
    { t: 'Великая Отечественная война', d: '22 июня 1941 года — 9 мая 1945 года' },
    { t: 'Полёт Гагарина', d: '12 апреля 1961 года (Юрий Гагарин, корабль «Восток-1»)' },
    { t: 'Холодная война', d: 'примерно 1947–1991 годы (точные даты начала и окончания дискуссионны)' },
    { t: 'Русско-японская война', d: '9 февраля 1904 года — 5 сентября 1905 года' },
    { t: 'Крымская война', d: '1853–1856 годы' },
    { t: 'Северная война', d: '1700–1721 годы' },
    { t: 'Взятие Казани Иваном Грозным', d: '2 октября 1552 года' },
    { t: 'Избрание Михаила Романова на царство', d: '1613 год (Земский собор; венчание на царство — 11 июля 1613 года)' },
    { t: 'Восстание декабристов', d: '14 (26) декабря 1825 года' },
    { t: 'Отмена крепостного права', d: '3 марта (19 февраля по старому стилю) 1861 года' },
    { t: 'Октябрьская революция', d: '7 ноября (25 октября по старому стилю) 1917 года' },
    { t: 'Начало Великой Отечественной войны', d: '22 июня 1941 года' },
    { t: 'Блокада Ленинграда', d: '8 сентября 1941 года — 27 января 1944 года' },
    { t: 'Сталинградская битва', d: '17 июля 1942 года — 2 февраля 1943 года' },
    { t: 'Курская битва', d: '5 июля — 23 августа 1943 года' },
    { t: 'День Победы', d: '9 мая 1945 года' },
    { t: 'Запуск первого искусственного спутника Земли', d: '4 октября 1957 года' },
    { t: 'Первый полёт человека в космос', d: '12 апреля 1961 года (Юрий Гагарин)' },
    { t: 'Распад СССР', d: 'декабрь 1991 года (Беловежские соглашения — 8 декабря, отставка М. Горбачёва — 25 декабря)' },
    { t: 'Принятие Конституции Российской Федерации', d: '12 декабря 1993 года' },
    { t: 'Падение Берлинской стены', d: '9 ноября 1989 года' },
    { t: 'Открытие Америки Христофором Колумбом', d: '12 октября 1492 года' },
    { t: 'Начало Реформации', d: '31 октября 1517 года (Мартин Лютер обнародовал 95 тезисов)' },
    { t: 'Великая французская революция', d: 'началась 14 июля 1789 года взятием Бастилии' },
    { t: 'Первая мировая война', d: '28 июля 1914 года — 11 ноября 1918 года' },
    { t: 'Вторая мировая война', d: '1 сентября 1939 года — 2 сентября 1945 года' },
    { t: 'Высадка союзников в Нормандии', d: '6 июня 1944 года' },
    { t: 'Атомные бомбардировки Хиросимы и Нагасаки', d: '6 и 9 августа 1945 года' },
    { t: 'Основание Санкт-Петербурга', d: '27 мая 1703 года' },
    { t: 'Первое упоминание Москвы', d: '1147 год' },
    { t: 'Крещение Руси', d: '988 год' },
    { t: 'Начало книгопечатания на Руси', d: '1 марта 1564 года (Иван Фёдоров, «Апостол»)' },
    { t: 'Основание Московского университета', d: '25 января 1755 года' },
    { t: 'Чернобыльская авария', d: '26 апреля 1986 года' },
    { t: 'Олимпиада в Москве', d: '19 июля — 3 августа 1980 года' },
    { t: 'Чемпионат мира по футболу в России', d: '14 июня — 15 июля 2018 года' },
    { t: 'Объявление пандемии COVID-19', d: '11 марта 2020 года (ВОЗ)' },
    { t: 'Падение Константинополя', d: '29 мая 1453 года' },
    { t: 'Декларация независимости США', d: '4 июля 1776 года' },
    { t: 'Конституция США', d: '1787 год' },
    { t: 'Основание ООН', d: '24 октября 1945 года' },
    { t: 'Всеобщая декларация прав человека', d: '10 декабря 1948 года' },
    { t: 'Первый полёт братьев Райт', d: '17 декабря 1903 года' },
    { t: 'Гибель «Титаника»', d: '15 апреля 1912 года' },
    { t: 'Открытие Суэцкого канала', d: '1869 год' },
    { t: 'Создание периодической таблицы Менделеева', d: '1869 год' },
    { t: 'Теория относительности Эйнштейна', d: 'специальная — 1905 год, общая — 1915 год' },
    { t: 'Изобретение телефона Беллом', d: '1876 год' },
    { t: 'Первая демонстрация радио Поповым', d: '7 мая 1895 года' },
    { t: 'Создание ARPANET — прообраза интернета', d: '29 октября 1969 года' },
    { t: 'Изобретение Всемирной паутины Тимом Бернерсом-Ли', d: '1989–1991 годы' }
  ];

  function tryHistoryTool(raw, t) {
    if (!/(когда|в\s+каком\s+году|какого\s+(?:числа|года)|какая\s+дата|дата\s+события)/.test(t)) return null;
    if (!window.LuminaKnowledge) return null;
    var K = window.LuminaKnowledge;
    var qtoks = K.tokenize(raw).map(K.stem);
    var best = null, bestScore = 0;
    HISTORY_EVENTS.forEach(function (e) {
      var toks = K.tokenize(e.t);
      var stems = toks.map(K.stem).filter(function (s) { return !(s === 'и' || s === 'в' || s === 'на' || s === 'по' || s === 'с' || s === 'к' || s === 'год'); });
      if (!stems.length) return;
      var ok = stems.every(function (s) {
        return qtoks.some(function (q) {
          return q === s || (s.length >= 4 && q.length >= 4 && Math.abs(s.length - q.length) <= 3 && (q.indexOf(s) === 0 || s.indexOf(q) === 0));
        });
      });
      if (ok) {
        var sc = stems.join(' ').length;
        if (sc > bestScore) { bestScore = sc; best = e; }
      }
    });
    if (!best) return null;
    return '**' + best.t + '** — ' + best.d + '.\n\n_Историческая справка из офлайн-справочника; даты по новому стилю, если не указано иное._';
  }

  function capRu(s) { s = String(s || ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
  function compareDateKey(s) {
    if (!s) return null;
    var m = String(s).match(/^(-?)(\d{1,4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return null;
    var y = parseInt(m[2], 10);
    if (m[1] === '-') y = -y;
    var mo = parseInt(m[3], 10) || 1, d = parseInt(m[4], 10) || 1;
    return y * 10000 + mo * 100 + d;
  }
  function findPersonByText(text) {
    if (!window.LuminaData || !window.LuminaData.people || !window.LuminaKnowledge) return null;
    var K = window.LuminaKnowledge;
    var toks = K.tokenize(text).filter(function (w) { return w.length >= 3 && !PERSON_STOP[w]; });
    if (!toks.length) return null;
    var stems = toks.map(K.stem);
    var people = window.LuminaData.people;
    var best = null, bestScore = 0;
    for (var i = 0; i < people.length; i++) {
      var p = people[i];
      var lstems = K.tokenize(p.n).map(K.stem);
      var matched = 0;
      for (var j = 0; j < stems.length; j++) {
        var qs = stems[j];
        if (lstems.some(function (ls) { return ls === qs || (ls.length >= 3 && qs.length >= 3 && Math.abs(ls.length - qs.length) <= 2 && (ls.indexOf(qs) === 0 || qs.indexOf(ls) === 0)); })) matched++;
      }
      if (!matched) continue;
      var all = matched === stems.length;
      var score = matched * 10 + (all ? 50 : 0) - Math.min(10, Math.abs(lstems.length - stems.length));
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best;
  }
  function tryPeopleCompareTool(raw, t) {
    if (!/(старше|младше|моложе|раньше|позже|сравни|возраст|дата рождения)/.test(t)) return null;
    if (!/(или|сравни|чем|\sи\s)/.test(t)) return null;
    var parts = raw.split(/\s+или\s+/i);
    if (parts.length < 2) parts = raw.split(/\s+и\s+/i);
    if (parts.length < 2) return null;
    var found = [];
    for (var i = 0; i < parts.length && found.length < 2; i++) {
      var cand = findPersonByText(parts[i]);
      if (cand && !found.some(function (x) { return x.n === cand.n; })) found.push(cand);
    }
    if (found.length < 2) return null;
    var p1 = found[0], p2 = found[1];
    var k1 = compareDateKey(p1.b), k2 = compareDateKey(p2.b);
    if (k1 === null || k2 === null) return 'В справочнике нет точных дат рождения для сравнения: ' + p1.n + ' и ' + p2.n + '.';
    var b1 = formatWikiDate(p1.b) || p1.b, b2 = formatWikiDate(p2.b) || p2.b;
    var older = k1 <= k2 ? p1 : p2;
    var younger = k1 <= k2 ? p2 : p1;
    return '**' + p1.n + '** — дата рождения: ' + b1 + '; **' + p2.n + '** — ' + b2 + '.\n\n**' + older.n + '** старше, чем **' + younger.n + '**.\n\n_Данные: офлайн-справочник LUMINA (часть сведений — Wikidata, CC0)._';
  }
  function findElementByText(text) {
    if (!window.LuminaData || !window.LuminaData.elements || !window.LuminaKnowledge) return null;
    var K = window.LuminaKnowledge;
    var els = window.LuminaData.elements;
    var toks = K.tokenize(text);
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (/^[a-z]{1,2}$/.test(t)) {
        for (var s = 0; s < els.length; s++) if (els[s].sym.toLowerCase() === t) return els[s];
      }
    }
    var qstems = toks.map(K.stem);
    var best = null, bestLen = 0;
    els.forEach(function (el) {
      var ns = K.stem(el.n);
      var hit = qstems.some(function (q) {
        if (q === ns) return true;
        if (q.length >= 4 && ns.length >= 4) {
          var n = Math.min(q.length, ns.length, 5);
          return q.slice(0, n) === ns.slice(0, n);
        }
        return false;
      });
      if (hit && ns.length > bestLen) { bestLen = ns.length; best = el; }
    });
    return best;
  }
  function tryElementCompareTool(raw, t) {
    if (!/(тяжелее|легче|больше|меньше|больший|меньший|сравни)/.test(t)) return null;
    if (!/(элемент|атомн|масс|номер|химическ)/.test(t)) return null;
    var parts = raw.split(/\s+или\s+/i);
    if (parts.length < 2) parts = raw.split(/\s+и\s+/i);
    if (parts.length < 2) return null;
    var found = [];
    for (var i = 0; i < parts.length && found.length < 2; i++) {
      var cand = findElementByText(parts[i]);
      if (cand && !found.some(function (x) { return x.z === cand.z; })) found.push(cand);
    }
    if (found.length < 2) return null;
    var e1 = found[0], e2 = found[1];
    var useZ = /(атомн[а-яё]*\s+номер|порядков[а-яё]*\s+номер)/.test(t);
    if (useZ) {
      var bigZ = e1.z >= e2.z ? e1 : e2;
      return '**' + capRu(e1.n) + ' (' + e1.sym + ')** — атомный номер ' + e1.z + '; **' + capRu(e2.n) + ' (' + e2.sym + ')** — ' + e2.z + '.\n\n**' + capRu(bigZ.n) + ' (' + bigZ.sym + ')** имеет больший атомный номер.\n\n_Данные: Wikidata (CC0)._';
    }
    if (!e1.m || !e2.m) return null;
    var bigM = e1.m >= e2.m ? e1 : e2;
    return '**' + capRu(e1.n) + ' (' + e1.sym + ')** — ' + fmtRu(e1.m, 4) + ' а. е. м.; **' + capRu(e2.n) + ' (' + e2.sym + ')** — ' + fmtRu(e2.m, 4) + ' а. е. м.\n\n**' + capRu(bigM.n) + ' (' + bigM.sym + ')** тяжелее (больше атомная масса).\n\n_Данные: Wikidata (CC0)._';
  }

  function gcd2(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = b; b = a % b; a = t; }
    return a;
  }
  function factorNum(n) {
    var res = [];
    var d = 2;
    while (d * d <= n && d <= 1000000) {
      while (n % d === 0) { res.push(d); n /= d; }
      d += (d === 2 ? 1 : 2);
    }
    if (n > 1) res.push(n);
    return res;
  }
  var SUPER = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function supNum(x) { return String(x).split('').map(function (c) { return SUPER[c] || c; }).join(''); }
  function factorExpr(factors) {
    var out = [], i = 0;
    while (i < factors.length) {
      var j = i;
      while (j < factors.length && factors[j] === factors[i]) j++;
      var cnt = j - i;
      out.push(factors[i] + (cnt > 1 ? supNum(cnt) : ''));
      i = j;
    }
    return out.join(' · ');
  }

  function tryNumberTool(raw, t) {
    var s = raw.toLowerCase().replace(/ё/g, 'е').replace(/,/g, '.').replace(/\s+/g, ' ').trim();
    // системы счисления
    if (/(переведи|перевести|переведите|конвертируй|перевод)\s+(?:число\s+|числа\s+)?|в\s+(двоичн|восьмеричн|шестнадцатеричн|десятичн)|из\s+(двоичн|восьмеричн|шестнадцатеричн|десятичн)|систем[аы] счисления|двоичн|шестнадцатеричн|восьмеричн/.test(s) && /[0-9a-f]/i.test(s)) {
      var baseMap = { 'двоичн': 2, 'восьмеричн': 8, 'десятичн': 10, 'шестнадцатеричн': 16 };
      function baseFromWord(w) { if (!w) return null; for (var k in baseMap) if (w.indexOf(k) === 0) return baseMap[k]; return null; }
      var srcW = s.match(/(?:из|от)\s+(двоичн|восьмеричн|шестнадцатеричн|десятичн)[а-яё]*/);
      var dstW = s.match(/(?:в|на)\s+(двоичн|восьмеричн|шестнадцатеричн|десятичн)[а-яё]*/);
      var srcBase = srcW ? baseFromWord(srcW[1]) : null;
      var dstBase = dstW ? baseFromWord(dstW[1]) : null;
      var token = null;
      var tm = raw.match(/(?:^|[^0-9A-Za-z])((?:0x|0b|0o)?[0-9A-Fa-f]+)(?![0-9A-Za-z])/);
      if (tm && /[0-9]/.test(tm[1])) token = tm[1];
      if (token && (srcW || dstW)) {
        var tok = token;
        if (/^0x/i.test(tok)) { srcBase = 16; tok = tok.slice(2); }
        else if (/^0b/i.test(tok)) { srcBase = 2; tok = tok.slice(2); }
        else if (/^0o/i.test(tok)) { srcBase = 8; tok = tok.slice(2); }
        if (!srcBase) srcBase = /[a-f]/i.test(tok) ? 16 : 10;
        if (!dstBase) dstBase = /двоичн/.test(s) ? 2 : (/шестнадцатеричн/.test(s) ? 16 : (/восьмеричн/.test(s) ? 8 : 10));
        if (srcBase === dstBase) {
          return 'Число уже записано в этой системе счисления: **' + tok.toUpperCase() + '** (' + baseName(srcBase) + ').';
        }
        var validRe = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^[0-9]+$/, 16: /^[0-9a-f]+$/ };
        if (!validRe[srcBase] || !validRe[srcBase].test(tok.toLowerCase())) {
          return 'Число «' + tok + '» не является корректной записью в ' + baseNameAdj(srcBase) + ' системе счисления.';
        }
        var val;
        try {
          if (typeof BigInt === 'function') {
            val = BigInt(0);
            var digits = '0123456789abcdef';
            for (var ci = 0; ci < tok.length; ci++) val = val * BigInt(srcBase) + BigInt(digits.indexOf(tok.charAt(ci).toLowerCase()));
            var outStr = val.toString(dstBase).toUpperCase();
            var sub = { 2: '₂', 8: '₈', 10: '₁₀', 16: '₁₆' };
            var resTxt = '**' + tok.toUpperCase() + sub[srcBase] + ' = ' + outStr + sub[dstBase] + '**\n\n' + capRu(baseName(srcBase)) + ' → ' + baseName(dstBase) + '.';
            if (dstBase === 10 && tok.length <= 14) {
              var powers = [];
              for (var pi = 0; pi < tok.length; pi++) {
                var dg = digits.indexOf(tok.charAt(pi).toLowerCase());
                if (dg) powers.push(dg + '·' + srcBase + supNum(tok.length - 1 - pi));
              }
              if (powers.length) resTxt += '\n\nРазложение по степеням: ' + powers.join(' + ') + ' = ' + outStr + '.';
            }
            return resTxt;
          }
        } catch (e) { /* fallback */ }
      }
    }
    // НОД
    var gm = s.match(/(?:нод|наибольш[а-яё]*\s+общ[а-яё]*\s+делител[а-яё]*|gcd)\s*(?:чисел|числа|для)?\s*((?:\d+\s*(?:и|,)\s*)+\d+)/);
    if (gm) {
      var gn = (gm[1].match(/\d+/g) || []).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; }).slice(0, 4);
      if (gn.length >= 2) {
        var g = gn[0];
        gn.forEach(function (x) { g = gcd2(g, x); });
        var gf = gn.map(function (x) { return x + ' = ' + factorExpr(factorNum(x)); }).join('; ');
        return '**НОД(' + gn.join(', ') + ') = ' + g + '**\n\n' + gf + '.\n\nНаибольший общий делитель — наибольшее число, на которое делятся все данные числа без остатка.';
      }
    }
    // НОК
    var lm = s.match(/(?:нок|наименьш[а-яё]*\s+общ[а-яё]*\s+кратн[а-яё]*|lcm)\s*(?:чисел|числа|для)?\s*((?:\d+\s*(?:и|,)\s*)+\d+)/);
    if (lm) {
      var ln = (lm[1].match(/\d+/g) || []).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; }).slice(0, 4);
      if (ln.length >= 2) {
        var l = ln[0];
        ln.forEach(function (x) { l = l / gcd2(l, x) * x; });
        var lf = ln.map(function (x) { return x + ' = ' + factorExpr(factorNum(x)); }).join('; ');
        return '**НОК(' + ln.join(', ') + ') = ' + l + '**\n\n' + lf + '.\n\nНаименьшее общее кратное — наименьшее число, которое делится на каждое из данных чисел.';
      }
    }
    // факториал
    var fm = s.match(/факториал\s*(\d+)|\b(\d+)\s*!/);
    if (fm) {
      var fn = parseInt(fm[1] || fm[2], 10);
      if (fn > 1000) return 'Факториал такого большого числа слишком длинный для вывода в чате — укажите число не больше 1000.';
      if (typeof BigInt === 'function') {
        var fv = BigInt(1);
        for (var fi = 2; fi <= fn; fi++) fv *= BigInt(fi);
        var str = fv.toString();
        var shown = str.length > 120 ? str.slice(0, 60) + '… (' + str.length + ' цифр)' : str;
        return '**' + fn + '! = ' + shown + '**\n\nФакториал — произведение всех натуральных чисел от 1 до ' + fn + (fn === 0 ? ' (0! = 1 по определению)' : '') + '.';
      }
    }
    // разложение на простые множители / проверка простоты
    if (/(разложи|разложение|простые множители|множители)/.test(s) || /(простое ли|простым ли|проверь.*простот|является ли.*простым)/.test(s)) {
      var pn = s.match(/\b(\d{2,15})\b/) || s.match(/\b(\d)\b/);
      if (pn) {
        var n = parseInt(pn[1], 10);
        if (n >= 2 && n <= 1e15) {
          if (/(простое ли|простым ли|проверь|является)/.test(s) && !/(разложи|множители)/.test(s)) {
            var fac = factorNum(n);
            if (fac.length === 1 && fac[0] === n) return '**' + n + ' — простое число.**\n\nОно делится только на 1 и на само себя.';
            return '**' + n + ' — составное число.**\n\nНапример, ' + n + ' = ' + fac[0] + ' · ' + (n / fac[0]) + '; разложение на простые множители: ' + n + ' = ' + factorExpr(fac) + '.';
          }
          var pf = factorNum(n);
          return '**' + n + ' = ' + factorExpr(pf) + '**\n\nРазложение на простые множители' + (pf.length === 1 ? ' (число простое).' : '.');
        }
      }
    }
    return null;
  }
  function baseName(b) { return b === 2 ? 'двоичная' : (b === 8 ? 'восьмеричная' : (b === 16 ? 'шестнадцатеричная' : 'десятичная')); }
  function baseNameAdj(b) { return b === 2 ? 'двоичной' : (b === 8 ? 'восьмеричной' : (b === 16 ? 'шестнадцатеричной' : 'десятичной')); }

  function tryGeometryTool(raw, t) {
    var s = raw.toLowerCase().replace(/ё/g, 'е').replace(/,/g, '.');
    var PI = Math.PI;
    if (/(круг|окружност)/.test(t) && /(площад|длин|периметр)/.test(t)) {
      var wantArea = /площад/.test(t);
      var wantLen = /(длин|периметр)/.test(t);
      var r = null, d = null;
      var rm = s.match(/радиус[а-яё]*\s*(?:[=:]|равен|равна|около)?\s*(\d+(?:\.\d+)?)/) || s.match(/радиусом\s*(\d+(?:\.\d+)?)/);
      var dm = s.match(/диаметр[а-яё]*\s*(?:[=:]|равен|равна|около)?\s*(\d+(?:\.\d+)?)/) || s.match(/диаметром\s*(\d+(?:\.\d+)?)/);
      if (rm) r = parseFloat(rm[1]);
      if (dm) d = parseFloat(dm[1]);
      if (r === null && d !== null) r = d / 2;
      if (r === null) { var ns = s.match(/\d+(?:\.\d+)?/); if (ns) r = parseFloat(ns[0]); }
      if (r === null || r < 0) return null;
      var parts = [];
      if (wantArea) parts.push('**Площадь круга радиуса ' + fmtRu(r, 4) + ':** S = πr² = π·' + fmtRu(r, 4) + '² = ' + fmtRu(r * r, 4) + 'π ≈ **' + fmtRu(PI * r * r, 4) + '** (кв. ед.).');
      if (wantLen) parts.push('**Длина окружности радиуса ' + fmtRu(r, 4) + ':** C = 2πr = ' + fmtRu(2 * r, 4) + 'π ≈ **' + fmtRu(2 * PI * r, 4) + '** (ед.).');
      if (!parts.length) return null;
      var extra = (d !== null && !rm) ? '\n\nДиаметр ' + fmtRu(d, 4) + ' → радиус ' + fmtRu(r, 4) + '.' : '';
      return '### Круг\n\n' + parts.join('\n\n') + extra + '\n\n_Формулы: S = πr², C = 2πr; π ≈ 3,14159265._';
    }
    if (/(прямоугольник|квадрат)/.test(t) && /(площад|периметр)/.test(t) && !/треугольник/.test(t)) {
      var isSq = /квадрат/.test(t);
      var wantA = /площад/.test(t), wantP = /периметр/.test(t);
      var a, b;
      var sm = s.match(/сторон[а-яё]*\s*(?:[=:]|равна|равны|около)?\s*(\d+(?:\.\d+)?)/) || s.match(/ребр[а-яё]*\s*(\d+(?:\.\d+)?)/);
      if (isSq) { if (!sm) return null; a = parseFloat(sm[1]); b = a; }
      else {
        var pm = s.match(/сторон[а-яё]*\s*(?:[=:]|равны|около)?\s*(\d+(?:\.\d+)?)\s*(?:и|на|х|×|\*)\s*(\d+(?:\.\d+)?)/) || s.match(/(\d+(?:\.\d+)?)\s*(?:на|х|×|\*)\s*(\d+(?:\.\d+)?)/);
        if (pm) { a = parseFloat(pm[1]); b = parseFloat(pm[2]); }
        else { var nums = s.match(/\d+(?:\.\d+)?/g); if (nums && nums.length >= 2) { a = parseFloat(nums[0]); b = parseFloat(nums[1]); } else return null; }
      }
      var out = [];
      if (wantA) out.push('**Площадь ' + (isSq ? 'квадрата' : 'прямоугольника') + ':** S = ' + (isSq ? 'a² = ' + fmtRu(a, 4) + '²' : 'a·b = ' + fmtRu(a, 4) + '·' + fmtRu(b, 4)) + ' = **' + fmtRu(a * b, 4) + '** (кв. ед.).');
      if (wantP) out.push('**Периметр:** P = ' + (isSq ? '4a = 4·' + fmtRu(a, 4) : '2(a + b) = 2·(' + fmtRu(a, 4) + ' + ' + fmtRu(b, 4) + ')') + ' = **' + fmtRu(2 * (a + b), 4) + '** (ед.).');
      if (!out.length) return null;
      return '### ' + (isSq ? 'Квадрат' : 'Прямоугольник') + '\n\n' + out.join('\n\n') + '\n\n_Формулы: S = a·b, P = 2(a + b); для квадрата S = a², P = 4a._';
    }
    if (/треугольник/.test(t)) {
      if (/гипотенуз/.test(t)) {
        var km = s.match(/катет[а-яё]*\s*(?:[=:]|равны|около)?\s*(\d+(?:\.\d+)?)\s*(?:и|,)\s*(\d+(?:\.\d+)?)/) || s.match(/(\d+(?:\.\d+)?)\s*(?:и|,)\s*(\d+(?:\.\d+)?)/);
        if (!km) return null;
        var ka = parseFloat(km[1]), kb = parseFloat(km[2]);
        var hyp = Math.sqrt(ka * ka + kb * kb);
        return '### Прямоугольный треугольник\n\n**Гипотенуза:** c = √(a² + b²) = √(' + fmtRu(ka * ka, 4) + ' + ' + fmtRu(kb * kb, 4) + ') = √' + fmtRu(ka * ka + kb * kb, 4) + ' ≈ **' + fmtRu(hyp, 4) + '**.\n\n_Теорема Пифагора: c² = a² + b²._';
      }
      if (/площад/.test(t)) {
        var om = s.match(/основани[а-яё]*\s*(?:[=:]|равно|около)?\s*(\d+(?:\.\d+)?)/);
        var hm = s.match(/высот[а-яё]*\s*(?:[=:]|равна|около)?\s*(\d+(?:\.\d+)?)/);
        if (om && hm) {
          var ba = parseFloat(om[1]), hh = parseFloat(hm[1]);
          return '### Треугольник\n\n**Площадь:** S = ½·a·h = ½·' + fmtRu(ba, 4) + '·' + fmtRu(hh, 4) + ' = **' + fmtRu(0.5 * ba * hh, 4) + '** (кв. ед.).\n\n_Формула площади треугольника по основанию и высоте._';
        }
        var cat = s.match(/катет[а-яё]*\s*(?:[=:]|равны|около)?\s*(\d+(?:\.\d+)?)\s*(?:и|,)\s*(\d+(?:\.\d+)?)/);
        if (cat) {
          var ca = parseFloat(cat[1]), cb = parseFloat(cat[2]);
          return '### Прямоугольный треугольник\n\n**Площадь:** S = ½·a·b = ½·' + fmtRu(ca, 4) + '·' + fmtRu(cb, 4) + ' = **' + fmtRu(0.5 * ca * cb, 4) + '** (кв. ед.).\n\n_Катеты взаимно перпендикулярны, поэтому площадь равна половине их произведения._';
        }
      }
      return null;
    }
    if (/куб/.test(t) && /(объем|объём|площад|поверхност)/.test(t)) {
      var em = s.match(/ребр[а-яё]*\s*(?:[=:]|равно|около)?\s*(\d+(?:\.\d+)?)/) || s.match(/сторон[а-яё]*\s*(?:[=:]|равна|около)?\s*(\d+(?:\.\d+)?)/);
      var ea = em ? parseFloat(em[1]) : null;
      if (ea === null) { var en = s.match(/\d+(?:\.\d+)?/); if (en) ea = parseFloat(en[0]); }
      if (ea === null) return null;
      var cout = [];
      if (/объем|объём/.test(t)) cout.push('**Объём куба:** V = a³ = ' + fmtRu(ea, 4) + '³ = **' + fmtRu(ea * ea * ea, 4) + '** (куб. ед.).');
      if (/площад|поверхност/.test(t)) cout.push('**Площадь поверхности куба:** S = 6a² = 6·' + fmtRu(ea * ea, 4) + ' = **' + fmtRu(6 * ea * ea, 4) + '** (кв. ед.).');
      if (!cout.length) return null;
      return '### Куб\n\n' + cout.join('\n\n') + '\n\n_Формулы: V = a³, S = 6a²._';
    }
    if (/шар/.test(t) && /(объем|объём|площад|поверхност)/.test(t)) {
      var rs = s.match(/радиус[а-яё]*\s*(?:[=:]|равен|около)?\s*(\d+(?:\.\d+)?)/) || s.match(/радиусом\s*(\d+(?:\.\d+)?)/);
      var rr = rs ? parseFloat(rs[1]) : null;
      if (rr === null) { var rn = s.match(/\d+(?:\.\d+)?/); if (rn) rr = parseFloat(rn[0]); }
      if (rr === null) return null;
      var sout = [];
      if (/объем|объём/.test(t)) sout.push('**Объём шара:** V = 4/3·πr³ = 4/3·π·' + fmtRu(rr * rr * rr, 4) + ' ≈ **' + fmtRu(4 / 3 * PI * rr * rr * rr, 4) + '** (куб. ед.).');
      if (/площад|поверхност/.test(t)) sout.push('**Площадь поверхности шара:** S = 4πr² = 4π·' + fmtRu(rr * rr, 4) + ' ≈ **' + fmtRu(4 * PI * rr * rr, 4) + '** (кв. ед.).');
      if (!sout.length) return null;
      return '### Шар\n\n' + sout.join('\n\n') + '\n\n_Формулы: V = 4/3·πr³, S = 4πr²._';
    }
    if (/цилиндр/.test(t) && /(объем|объём)/.test(t)) {
      var cr = s.match(/радиус[а-яё]*\s*(?:[=:]|равен|около)?\s*(\d+(?:\.\d+)?)/) || s.match(/радиусом\s*(\d+(?:\.\d+)?)/);
      var ch = s.match(/высот[а-яё]*\s*(?:[=:]|равна|около)?\s*(\d+(?:\.\d+)?)/) || s.match(/высотой\s*(\d+(?:\.\d+)?)/);
      if (!cr || !ch) return null;
      var crv = parseFloat(cr[1]), chv = parseFloat(ch[1]);
      return '### Цилиндр\n\n**Объём цилиндра:** V = πr²h = π·' + fmtRu(crv * crv, 4) + '·' + fmtRu(chv, 4) + ' = ' + fmtRu(crv * crv * chv, 4) + 'π ≈ **' + fmtRu(PI * crv * crv * chv, 4) + '** (куб. ед.).\n\n_Формула объёма цилиндра: V = πr²h._';
    }
    return null;
  }

  function tryQuadraticEquation(raw) {
    var s = String(raw || '').toLowerCase().replace(/ё/g, 'е').replace(/[−–—]/g, '-').replace(/²/g, '^2').replace(/\s+/g, '');
    if (s.indexOf('=') < 0 || !/x\^2/.test(s)) return null;
    s = s.replace(/^(пожалуйста,?)?(помоги(те)?)?(решить|реши(те)?|найти|найди(те)?|вычислить|вычисли(те)?)?(квадратное)?(уравнение|пример)?[:]?/, '');
    var parts = s.split('=');
    if (parts.length !== 2) return null;
    var left = parts[0], right = parts[1];
    if (!/^[+-]?\d+(?:\.\d+)?$/.test(right)) return null;
    var rhs = parseFloat(right);
    var terms = left.match(/[+-]?[^+-]+/g);
    if (!terms) return null;
    var a = 0, b = 0, c = 0;
    function coefVal(co) {
      if (co === '' || co === '+') return 1;
      if (co === '-') return -1;
      if (/^[+-]?\d+(?:\.\d+)?$/.test(co)) return parseFloat(co);
      return NaN;
    }
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      if (/x\^2$/.test(term)) {
        var ca = coefVal(term.slice(0, -3)); if (isNaN(ca)) return null; a += ca;
      } else if (/x$/.test(term)) {
        var cb = coefVal(term.slice(0, -1)); if (isNaN(cb)) return null; b += cb;
      } else if (/^[+-]?\d+(?:\.\d+)?$/.test(term)) {
        c += parseFloat(term);
      } else return null;
    }
    c -= rhs;
    function eqStr(aa, bb, cc) {
      var str = '';
      if (aa === 1) str += 'x²'; else if (aa === -1) str += '−x²'; else str += fmtRu(aa, 4) + 'x²';
      if (bb) str += (bb > 0 ? ' + ' : ' − ') + (Math.abs(bb) === 1 ? '' : fmtRu(Math.abs(bb), 4)) + 'x';
      if (cc) str += (cc > 0 ? ' + ' : ' − ') + fmtRu(Math.abs(cc), 4);
      return str + ' = 0';
    }
    var eq = eqStr(a, b, c);
    function nf(x, d) { return fmtRu(x, d === undefined ? 4 : d).replace('-', '−'); }
    if (a === 0) {
      if (b === 0) return null;
      var x0 = -c / b;
      return { result: x0, reply: '**' + eq + ' → x = ' + nf(x0, 6) + '**\n\nКоэффициент при x² равен нулю, поэтому уравнение линейное: x = −c ÷ b = ' + nf(-c, 4) + ' ÷ ' + nf(b, 4) + ' = ' + nf(x0, 6) + '.', tool: 'math' };
    }
    var D = b * b - 4 * a * c;
    var steps = ['Уравнение: `' + eq + '`.'];
    var bTerm = b < 0 ? '(' + nf(b, 4) + ')²' : nf(b, 4) + '²';
    var aTerm = a < 0 ? '(' + nf(a, 4) + ')' : nf(a, 4);
    var cTerm = c < 0 ? '(' + nf(c, 4) + ')' : nf(c, 4);
    steps.push('Дискриминант: D = b² − 4ac = ' + bTerm + ' − 4·' + aTerm + '·' + cTerm + ' = ' + nf(D, 4) + '.');
    if (D < 0) {
      return { result: null, reply: '**' + eq + ' — действительных корней нет**\n\n' + steps.join('\n') + '\nТак как D < 0, квадратное уравнение не имеет действительных корней.', tool: 'math' };
    }
    if (D === 0) {
      var x = -b / (2 * a);
      steps.push('D = 0, поэтому один корень: x = −b / (2a) = ' + nf(-b, 4) + ' / ' + nf(2 * a, 4) + ' = ' + nf(x, 6) + '.');
      return { result: x, reply: '**' + eq + ' → x = ' + nf(x, 6) + '**\n\n' + steps.join('\n'), tool: 'math' };
    }
    var sq = Math.sqrt(D);
    var x1 = (-b + sq) / (2 * a), x2 = (-b - sq) / (2 * a);
    if (x1 > x2) { var tmp = x1; x1 = x2; x2 = tmp; }
    steps.push('√D = ' + nf(sq, 6) + '.');
    steps.push('x₁ = (−b + √D) / (2a) = (' + nf(-b, 4) + ' + ' + nf(sq, 6) + ') / ' + nf(2 * a, 4) + ' = ' + nf(x1, 6) + '.');
    steps.push('x₂ = (−b − √D) / (2a) = (' + nf(-b, 4) + ' − ' + nf(sq, 6) + ') / ' + nf(2 * a, 4) + ' = ' + nf(x2, 6) + '.');
    return { result: [x1, x2], reply: '**' + eq + ' → x₁ = ' + nf(x1, 6) + ', x₂ = ' + nf(x2, 6) + '**\n\n' + steps.join('\n') + '\n\nПроверка: подстановка корней в исходное уравнение даёт 0.', tool: 'math' };
  }

  function toolReply(raw, t, modelId) {
    var r;
    r = tryDateTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['chat', 'date'] };
    r = tryGeometryTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['math', 'geometry'] };
    r = tryNumberTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['math', 'numbers'] };
    r = tryCountryCompareTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'countries', 'compare', 'data'] };
    r = tryCountrySuperlativeTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'countries', 'data'] };
    r = tryCountryListTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'countries', 'data'] };
    r = tryPeopleCompareTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'people', 'compare', 'data'] };
    r = tryElementCompareTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'elements', 'compare', 'data'] };
    r = tryCountryTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'countries', 'data'] };
    r = tryElementTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'elements', 'data'] };
    r = tryPeopleTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'people', 'data'] };
    r = tryBookTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'books', 'data'] };
    r = tryHistoryTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['knowledge', 'history', 'data'] };
    r = trySummarizeTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['text-tool', 'summary'] };
    r = tryProportionTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['math', 'proportion'] };
    r = tryUnitConvert(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['math', 'units'] };
    r = tryBmiTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['health', 'bmi'] };
    r = tryCaloriesTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['health', 'calories'] };
    r = tryPasswordTool(raw, t);
    if (r) return { text: r, tools: ['security', 'password'] };
    r = tryRandomTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['chat', 'random'] };
    r = tryTextTool(raw, t);
    if (r) return { text: voice(modelId, 'knowledge', r), tools: ['text-tool'] };
    return null;
  }

  // ---------------- main generator ----------------

  function generate(input) {
    var promptRaw = String(input && input.prompt || '').trim();
    var modelId = MODELS[input && input.modelId] ? input.modelId : 'astra';
    var model = MODELS[modelId];
    var hasImage = !!(input && input.hasImage);
    var t = promptRaw.toLowerCase().replace(/ё/g, 'е');

    // 0a. творческие просьбы: офлайн-генераторы по шаблонам (без отказа)
    var creativeRes = creativeReply(promptRaw, t, modelId);
    if (creativeRes) return creativeRes;

    // 0b. офлайн-инструменты: даты, единицы, ИМТ, калории, пароли, случайное, текст
    var toolRes = toolReply(promptRaw, t, modelId);
    if (toolRes) return toolRes;

    // 0. attached image
    if (hasImage) {
      if (/что на (фото|изображении|картинке|снимке)|опиши (фото|изображение|картинку)|распознай|что изображено/.test(t)) {
        var visionCore = 'Я работаю полностью офлайн, поэтому не могу распознать содержимое снимка — для этого нужна отдельная модель компьютерного зрения. Зато изображение можно обработать прямо здесь: в «Студии изображений» доступны яркость, контраст, насыщенность, ч/б, сепия, размытие, виньетка, зерно, поворот, отражение и изменение размера. Нажмите «В студии» под фото или откройте раздел «Студия изображений → Обработка».';
        return { text: voice(modelId, 'explain', visionCore), tools: ['vision-offline'], action: null };
      }
      var procCore = 'Изображение получено. Открываю его в студии обработки — там можно настроить фильтры, повернуть, изменить размер и скачать результат. Всё происходит локально, файл никуда не отправляется.';
      return {
        text: voice(modelId, 'explain', procCore),
        tools: ['image-lab', 'local'],
        action: { type: 'open-proc', dataUrl: input.imageDataUrl || null }
      };
    }

    if (!promptRaw) {
      return { text: 'Напишите запрос — например, «напиши калькулятор на Python» или «нарисуй неоновый закат».', tools: [] };
    }

    // 1. greeting / smalltalk
    if (/^(как дела|как ты|как настроение|что делаешь|чем занимаешься|как жизнь)[?!.\s]*$/i.test(promptRaw)) {
      return {
        text: modelId === 'astra' ? 'Отлично — работаю офлайн и готов к задачам. Что сделаем?' : 'Всё хорошо: я на связи и полностью офлайн. Расскажите, с чем помочь — код, изображение, объяснение или расчёт.',
        tools: ['chat']
      };
    }
    if (/^(привет|здравствуй|здравствуйте|добрый день|доброе утро|добрый вечер|хай|hello|hi|ку)\b[!.,\s]*$/i.test(promptRaw) || (promptRaw.length < 26 && /^(привет|здравствуй|хай|добрый (день|вечер)|доброе утро)/i.test(promptRaw))) {
      return {
        text: model.greeting + '\n\nМогу написать код, нарисовать изображение, обработать фото или объяснить тему — выберите подсказку ниже или напишите задачу.',
        tools: ['chat']
      };
    }
    if (/^что нового[?!.\s]*$/i.test(promptRaw)) {
      return { text: 'У меня всё по-прежнему: работаю офлайн, база знаний и инструменты на месте. А у вас что нового? Могу помочь с задачей или рассказать что-нибудь интересное — напишите «расскажи что-нибудь».', tools: ['chat'] };
    }
    if (/^(спасибо|благодарю|спс|thanks|thank you)\s*(большое|огромное)?\s*[!.,\s]*(за .*)?$/i.test(promptRaw)) {
      return { text: modelId === 'astra' ? 'Обращайтесь.' : 'Рад помочь. Если понадобится что-то ещё — я рядом, всё так же офлайн.', tools: ['chat'] };
    }
    if (/^(пожалуйста|не за что|незачто)[!.,\s]*$/i.test(promptRaw)) {
      return { text: 'Пожалуйста! Обращайтесь, если понадобится что-то ещё.', tools: ['chat'] };
    }
    if (/^(ок|окей|хорошо|понятно|ясно|ладно|круто|класс|супер|отлично|норм|принято|ага|угу)[!.,\s]*$/i.test(promptRaw)) {
      return { text: 'Хорошо! Если появятся вопросы — просто напишите.', tools: ['chat'] };
    }
    if (/^(ты\s+)?(молодец|умница|умный|умная|крутой|крутая|лучший|лучшая|супер|отлично справляешься|хорошо отвечаешь)[!.,\s]*$/i.test(promptRaw) || /^(спасибо,?\s+)?ты\s+(молодец|лучший|умница)[!.,\s]*$/i.test(promptRaw)) {
      return { text: 'Спасибо! Стараюсь отвечать по делу. Напишите, что сделать дальше.', tools: ['chat'] };
    }
    if (/^(ты\s+|ну ты\s+)?(дурак|дура|глупый|глупая|тупой|тупая|тупица|бесполезный|бесполезная|плохой|плохая|ужасный|ужасная|не понимаешь|ничего не знаешь)[!.,\s]*$/i.test(promptRaw) || /^ты\s+(бесполезен|бестолковый|глуп)[!.,\s]*$/i.test(promptRaw)) {
      return { text: 'Я не обижаюсь — я программа. Жаль, что ответ не помог: уточните вопрос или напишите, что именно нужно, и я попробую иначе. Если нужен свободный разговор на любые темы, подключите локальную модель через Ollama в Настройках.', tools: ['chat'] };
    }
    if (/^(пока|до свидания|прощай|спокойной ночи|увидимся|до встречи|goodbye|bye)[!.,\s]*$/i.test(promptRaw)) {
      return { text: 'До встречи! Я остаюсь в этом файле и работаю полностью офлайн — возвращайтесь с любым вопросом.', tools: ['chat'] };
    }
    if (/^(ты\s+робот|ты\s+человек|ты\s+живой|ты\s+искусственный интеллект|ты\s+ии|ты\s+нейросеть)[?!.\s]*$/i.test(promptRaw)) {
      return { text: 'Я — встроенный офлайн-движок LUMINA: программа, а не человек. Отвечаю по базе знаний, генерирую код, изображения и короткие тексты по шаблонам; всё работает без интернета. Для свободного диалога как с большой языковой моделью можно подключить Ollama в Настройках.', tools: ['chat', 'offline-engine'] };
    }
    if (/(сколько тебе лет|твой возраст|когда ты (родился|родилась|создан|появился|появилась)|из чего ты сделан)/.test(t)) {
      return { text: 'У меня нет возраста и дня рождения: я не человек, а программа. Я встроенный офлайн-движок LUMINA, написанный на JavaScript: база знаний, шаблоны кода, генератор изображений и текстов лежат в одном локальном файле и работают без интернета и серверов. Меня развивают в рамках проекта MultiTool. Для свободного диалога на любые темы можно подключить локальную модель через Ollama в Настройках.', tools: ['chat', 'offline-engine'] };
    }
    if (/(кто тебя (создал|создала|разработал|сделал|придумал)|кто твой (разработчик|создатель)|кто тебя выпустил|на чем ты написан|какой язык программирования у тебя внутри)/.test(t)) {
      return { text: 'Меня создали в проекте **MultiTool** как локальный офлайн-движок **LUMINA**. Я написан на JavaScript: база знаний, шаблоны кода, генератор изображений и текстов находятся в одном HTML-файле и работают без интернета и серверов. В основе — не обученная нейросеть, а база статей и правила; для свободного диалога можно подключить локальную модель через Ollama в Настройках.', tools: ['chat', 'offline-engine'] };
    }
    if (/(мне грустно|у меня плохое настроение|плохое настроение|я расстроен|я расстроена|мне печально|я плачу|мне плохо|я в депрессии|нет сил|я устал|я устала|я выгорел|я выгорела|я одинок|я одинока|мне одиноко|я тревожусь|у меня тревога|я боюсь|я в панике|не справляюсь|всё валится|хочу всё бросить)/.test(t) && promptRaw.length < 260 && !/^(что такое|расскажи|объясни|симптомы|причины|лечение|какие)/.test(t) && /(^|\s)(мне|у меня|я|меня|мой|моя|всё|все)\s/.test(t)) {
      var sadCore = 'Сочувствую, что вам сейчас непросто. Такие чувства случаются, и обращаться за поддержкой — нормально.\n\n**Что может помочь прямо сейчас:**\n- подышите медленно: вдох на 4 счёта, выдох на 6–8, 5–10 циклов;\n- выпейте воды, откройте окно, сделайте несколько шагов по комнате или пройдитесь;\n- напишите или позвоните человеку, которому доверяете;\n- выберите одно маленькое дело на сегодня и сделайте только его — без упрёков к себе.\n\nЕсли тяжесть не проходит неделями, мешает спать и есть или появляются мысли о самоповреждении — обратитесь к врачу или психологу; при угрозе жизни звоните в экстренную службу (112 или 103).\n\nВ базе есть темы «Депрессия», «Тревога и стресс», «Бессонница», «Паническая атака», «Когнитивные искажения» — спросите любую. Если хотите, расскажите чуть подробнее, что случилось.';
      return { text: voice(modelId, 'explain', sadCore), tools: ['chat', 'support'] };
    }
    if (/(не хочу жить|хочу умереть|покончить с собой|суицид|самоубийств|навредить себе|резать себя|покончу с собой)/.test(t)) {
      var crisisCore = 'Мне очень жаль, что вам настолько тяжело. Пожалуйста, не оставайтесь наедине с этим сейчас: позвоните близкому человеку или в экстренную службу (112 или 103), обратитесь к врачу, психологу или в ближайший кабинет кризисной помощи.\n\nЕсли есть непосредственная угроза жизни — вызывайте скорую немедленно. Уберите на время то, чем можно навредить себе, и побудьте рядом с людьми. Ваша жизнь важна, и помощь существует.';
      return { text: voice(modelId, 'explain', crisisCore), tools: ['chat', 'crisis-support'] };
    }

    // 2. identity / capabilities
    if (/(кто ты|что ты такое|расскажи о себе|ты кто|что за модель|какая ты модель|какие (у тебя )?модели|какие модели|что ты умеешь|твои возможности|чем (ты )?можешь помочь|что ты можешь|команды|помощь$|^help$|как тобой пользоваться)/.test(t)) {
      var kbCount = window.LuminaKnowledge ? window.LuminaKnowledge.articles.length : 0;
      var idCore = [
        'Я — **' + model.name + (model.id === 'astra' ? ' 6.3' : model.id === 'multitool' ? ' Local' : '') + '**, один из трёх профилей локального ИИ **LUMINA**.',
        '',
        '**Доступные профили:**',
        '- **Claude** — вдумчивый аналитик: структурные объяснения и аккуратный код.',
        '- **Astra 6.3** — быстрый универсал: короткие ответы, изображения, код.',
        '- **MultiTool Local** — режим инструментов: показывает, какие локальные модули применил.',
        '',
        '**Что я умею без интернета:**',
        '- писать код на 18 языках (Python, JavaScript, TypeScript, HTML/CSS, C++, C#, Java, Go, Rust, PHP, Ruby, Swift, Kotlin, SQL, Bash, Lua, R, 1С) по готовым шаблонам и заготовкам;',
        '- генерировать изображения по описанию (процедурная графика: аврора, неон, космос, закат, волны, геометрия, абстракция, минимал);',
        '- обрабатывать фото: фильтры, цвет, размытие, виньетка, зерно, поворот, отражение, размер, экспорт PNG/JPEG/WebP;',
        '- отвечать на вопросы из локальной базы знаний — **' + kbCount + ' тем**: программирование и IT, математика, физика и химия, биология и медицина, космос, история и география, общество, право и финансы, языки, искусство, дом, кулинария и здоровье;',
        '- считать математику: выражения, проценты, корни, степени.',
        '',
        'Спросите «Какие темы ты знаешь?» — покажу полный список статей. Понимаю вопросы вида «что такое…», «как работает…», «почему…», «чем отличается…», «расскажи про…».',
        '',
        '**Честно о движке:** это встроенный офлайн-движок LUMINA без облачных моделей. Профили меняют стиль и специализацию, но не являются весами Claude или другой облачной нейросети. Для свободного диалога на любые темы можно включить локальную LLM прямо в LUMINA: встроенные **Qwen2.5 14B / Coder 7B / 7B / 3B / 1.5B** (папка site/llm, запуск через site/LUMINA-LLM.bat) или **Ollama** в Настройках — обе работают без интернета.',
        '',
        'Попробуйте: «Напиши на Python калькулятор», «Нарисуй неоновый закат», «Объясни, как работает HTTP», «Сколько будет 15% от 2400».'
      ].join('\n');
      return { text: idCore, tools: ['offline-engine', 'guide'] };
    }

    // 3. offline / privacy questions about the app
    if (/(ты|приложение|lumina|движок|модель).*(без интернета|офлайн|оффлайн|в сети|сеть)|нужен ли интернет|работаешь ли ты без|данные.*(уходят|покидают|отправляются|сохраняются)|насколько это приватно|приватн(о|ость).*(данн|работ)|откуда ты берешь|откуда ты берёшь|ты скачиваешь|используешь интернет|есть ли у тебя доступ к интернету/.test(t)) {
      var offCore = 'Да — LUMINA полностью работает без подключения к интернету. Интерфейс, генератор кода, студия изображений, база знаний и математика находятся в одном локальном файле и не делают сетевых запросов в интернет. История чатов сохраняется только в хранилище вашего браузера. Единственное исключение — если вы сами включите локальную LLM: встроенные Qwen2.5 14B / Coder 7B / 7B / 3B / 1.5B (локальный сервер LUMINA) или Ollama в Настройках отвечают с вашего же компьютера, а не через интернет.';
      return { text: voice(modelId, 'explain', offCore), tools: ['privacy', 'offline'] };
    }

    // 4. model switching by text
    var requestedModel = detectModelFromText(promptRaw);
    if (requestedModel && /(переключ|выбери|включи|режим|модель|профиль|говори как|отвечай как)/.test(t) && promptRaw.length < 80) {
      return {
        text: 'Переключаю профиль на **' + MODELS[requestedModel].name + (requestedModel === 'astra' ? ' 6.3' : '') + '**. ' + MODELS[requestedModel].desc,
        tools: ['model-switch'],
        action: { type: 'switch-model', model: requestedModel }
      };
    }

    // 5. image processing intent without attached image
    if (/(обработ|отредакт|фильтр|ч\/?б|черно-?бел|виньетк|ретуш|увелич|поверн|обрез).*(фото|изображен|снимок|картинк)|(фото|изображен|снимок|картинк).*(обработ|отредакт|фильтр|ч\/?б|черно-?бел|виньетк)/.test(t)) {
      return {
        text: 'Открываю **Студию изображений → Обработка**. Загрузите фото или возьмите демо-снимок: дальше доступны яркость, контраст, насыщенность, оттенок, размытие, сепия, ч/б, инверсия, виньетка, зерно, поворот, отражение и изменение размера. Всё работает прямо в браузере, без загрузки на сервер.',
        tools: ['image-lab'],
        action: { type: 'open-proc', dataUrl: null }
      };
    }

    // 6. image generation intent
    var imgNoun = /(картинк|изображени|рисун|арт|постер|обои|фон|фото|пейзаж|сцену|иллюстрац|picture|image)/.test(t);
    var codeishWords = /(код|программ|скрипт|функци|класс|сайт|страниц|сервер|запрос|sql|таблиц|калькулятор|fizzbuzz|сортир|бот|приложен|игр|бот)/.test(t);
    var genMatch = /(нарисуй|нарисовать|изобрази|draw)(?![a-zа-я])/.test(t) ||
      (/(сгенерируй|сгенерировать|generate)(?![a-zа-я])/.test(t) && (imgNoun || !codeishWords)) ||
      (/(создай|сделай|покажи)(?![a-zа-я])/.test(t) && imgNoun);
    if (genMatch || /^\/?(img|image|draw|picture)\b/.test(t)) {
      var clean = imagePromptClean(promptRaw.replace(/^\/(img|image|draw|picture)\s*/i, ''));
      if (!clean) clean = 'абстрактная композиция';
      try {
        var art = window.LuminaArt.generate(clean, { style: 'auto', ratio: '1:1', variation: 0 });
        var dataUrl = art.canvas.toDataURL('image/jpeg', 0.9);
        var genCore = 'Изображение по описанию «' + clean + '» готово.\n\n**Стиль:** ' + art.styleName + ' · **формат:** ' + art.width + '×' + art.height + ' · **палитра:** ' + art.paletteName + '.\n\nЭто локальная процедурная генерация: картинка строится алгоритмами прямо в браузере. Можно скачать её, обработать в студии или попросить «ещё вариант».';
        return {
          text: voice(modelId, 'image', genCore),
          tools: ['art-engine', art.style],
          image: dataUrl,
          imageMeta: { prompt: clean, style: art.style, styleName: art.styleName, width: art.width, height: art.height }
        };
      } catch (e) {
        return { text: 'Не удалось построить изображение: ' + (e && e.message ? e.message : 'ошибка генератора') + '. Попробуйте изменить описание.', tools: ['art-engine'] };
      }
    }
    if (/^(еще вариант|ещё вариант|другой вариант|другая вариация|перерисуй)$/.test(t) && input.lastImage) {
      try {
        var art2 = window.LuminaArt.generate(input.lastImage.prompt, { style: input.lastImage.style, ratio: '1:1', variation: (input.lastImage.variation || 0) + 1 });
        return {
          text: voice(modelId, 'image', 'Вот ещё один вариант в том же стиле — **' + art2.styleName + '**.'),
          tools: ['art-engine', art2.style],
          image: art2.canvas.toDataURL('image/jpeg', 0.9),
          imageMeta: { prompt: input.lastImage.prompt, style: art2.style, styleName: art2.styleName, variation: art2.variation, width: art2.width, height: art2.height }
        };
      } catch (e2) { /* fall through */ }
    }

    // 7. code generation intent
    var langId = detectLanguage(promptRaw);
    var taskType = window.LuminaCode ? window.LuminaCode.detectTask(promptRaw) : null;
    var hasVerb = CODE_VERBS.test(t);
    var hasHint = CODE_TASK_HINTS.test(t);
    var questionCode = /(как|каким образом|чем|почему|что такое|объясни|расскажи)/.test(t) && !hasVerb;
    var isCode = false;
    if (hasVerb && (langId || taskType || /код|скрипт|программ|функци/.test(t))) isCode = true;
    else if (!questionCode && langId && (taskType || /код/.test(t))) isCode = true;
    else if (!questionCode && taskType && /(напиши|сделай|создай|реализуй|сгенерируй|покажи|выведи|набросай)/.test(t)) isCode = true;
    else if (!questionCode && /напиши\s+код|напиши\s+скрипт|напиши\s+программу/.test(t)) isCode = true;
    if (isCode) {
      if (!taskType && !langId) {
        return {
          text: voice(modelId, 'code', 'Уточните, пожалуйста, задачу и язык. Я умею генерировать код на **18 языках**: Python, JavaScript, TypeScript, HTML/CSS, C++, C#, Java, Go, Rust, PHP, Ruby, Swift, Kotlin, SQL, Bash, Lua, R и 1С.\n\nГотовые офлайн-шаблоны: Hello World, FizzBuzz, калькулятор, сортировка, числа Фибоначчи, HTTP-сервер, класс, работа с файлом, SQL-запросы, анализ данных в R, Bash-скрипт и веб-страница. Для остальных задач соберу стартовую заготовку на выбранном языке.\n\nНапример: «Напиши на Python калькулятор» или «FizzBuzz на Rust».'),
          tools: ['codegen']
        };
      }
      var useLang = langId || (taskType === 'page' ? 'html' : 'python');
      if (taskType === 'query' && !langId) useLang = 'sql';
      if (taskType === 'stats' && !langId && modelId === 'multitool') useLang = 'r';
      var taskText = promptRaw;
      var result = window.LuminaCode.generate(useLang, taskText);
      var codeCore = '';
      var introMap = {
        hello: 'Пример «Hello World» на **' + result.langName + '**:',
        fizzbuzz: '**FizzBuzz** на ' + result.langName + ' — числа от 1 до 100, кратные 3 и 5 заменяются словами:',
        calc: '**Калькулятор** на ' + result.langName + ': функция `calculate` выполняет четыре операции, обрабатывает деление на ноль и неизвестные операторы.',
        sort: '**Сортировка массива** на ' + result.langName + ':',
        fib: '**Числа Фибоначчи** на ' + result.langName + ':',
        server: '**Простой HTTP-сервер** на ' + result.langName + ', слушает `localhost:8000` и отвечает HTML-страницей:',
        'class': '**Класс и объект** на ' + result.langName + ':',
        file: '**Работа с файлом** на ' + result.langName + ': запись и чтение текста.',
        query: '**SQL-запрос** — создание таблицы, вставка данных и выборка:',
        stats: '**Анализ данных** на R: описательная статистика и линейная регрессия на встроенном наборе `mtcars`.',
        backup: '**Bash-скрипт** для резервного копирования `.txt` файлов:',
        page: '**Веб-страница** «' + ((/портфолио/i.test(taskText)) ? 'Портфолио' : (/todo|заметк|задач|список дел/i.test(taskText) ? 'Список задач' : 'Мои задачи')) + '» на HTML, CSS и JavaScript — готова к запуску в браузере:',
        skeleton: 'Вот стартовая заготовка на **' + result.langName + '** под задачу «' + taskText.replace(/\s+/g, ' ').slice(0, 80) + '».'
      };
      codeCore = (introMap[result.taskType] || introMap.skeleton);
      if (result.isSkeleton) {
        codeCore += '\n\nВстроенный офлайн-генератор не нашёл точный шаблон под этот запрос и собрал структуру с местом под реализацию. Для полноценной генерации произвольного кода подключите локальную модель **Ollama** в Настройках (она тоже работает без интернета).';
        var codeSuggest = window.LuminaKnowledge ? window.LuminaKnowledge.suggest(taskText, 2) : [];
        if (codeSuggest.length) {
          codeCore += '\n\nА ещё в базе знаний есть близкие темы: ' + codeSuggest.map(function (s) { return '**' + s.title + '**'; }).join(', ') + ' — спросите, например, «Как работает ' + codeSuggest[0].title + '?».';
        }
      }
      codeCore += '\n\n```' + result.lang + '\n' + result.code + '\n```\n\nФайл: `' + result.filename + '`.' + (result.run === 'js' ? ' Код можно сразу запустить в **Код-студии** кнопкой «Запустить».' : result.run === 'html' ? ' Страницу можно открыть в **Код-студии** кнопкой «Запустить».' : '');
      return {
        text: voice(modelId, 'code', codeCore),
        tools: ['codegen', result.langName, result.taskLabel]
      };
    }

    // 8. math
    var math = tryMath(promptRaw);
    if (math) {
      return { text: voice(modelId, 'math', math.reply), tools: ['math'] };
    }
    var eqRes = tryLinearEquation(promptRaw);
    if (eqRes) {
      return { text: voice(modelId, 'math', eqRes.reply), tools: ['math', 'equation'] };
    }
    var qeqRes = tryQuadraticEquation(promptRaw);
    if (qeqRes) {
      return { text: voice(modelId, 'math', qeqRes.reply), tools: ['math', 'equation', 'quadratic'] };
    }
    if (/(домашн(ее|юю|яя|его|ей) задани|домашк|домашн(яя|ее|ую) работ|(^|[^а-яё])дз($|[^а-яё]))/.test(t)) {
      return { text: 'Готов помочь с домашним заданием! Напишите конкретные примеры или вопросы: я решаю арифметику (например, «25×4»), проценты, линейные уравнения вида «2x+3=7» и объясняю темы из базы знаний по математике, физике, химии, биологии, истории и языкам. Если это задача с условием — пришлите условие текстом, и я подскажу ход решения.', tools: ['chat', 'study'] };
    }

    // 8b. перевод базовых фраз, обращение к интернету, имена, факты, актуальные данные, простые фактические вопросы
    if (/(загугли|погугли|поищи в интернете|поиск в интернете|найди в интернете|посмотри в интернете|узнай в интернете|используй (в )?интернет|можешь (поискать|найти|посмотреть) в интернете|открой сайт|перейди по ссылке|поищи в сети|найди в сети)/.test(t)) {
      return { text: 'У меня нет доступа к интернету и браузеру: я работаю полностью офлайн — отвечаю по локальной базе знаний и шаблонам, не открываю сайты и не ищу в сети. Свежие данные (погоду, курсы валют, новости, цены) смотрите в браузере или приложениях. Если вопрос об объяснении темы, напишите его проще — например, «как работает DNS» или «что такое фотосинтез», — и я отвечу по базе.', tools: ['chat', 'offline-limit'] };
    }
    var trRes = offlineTranslate(promptRaw);
    if (trRes) return trRes;
    if (/(придумай|придумайте|предложи|предложите|подбери|подберите|дай|дайте)(?![a-zа-я]).*(имя|кличк|никнейм|ник(?:$|[^а-яё])|псевдоним|название)|как назвать\s+(кота|кошку|собаку|щенка|питомца|ребенка|мальчика|девочку|компанию|кафе|проект|канал|бренд)/.test(t)) {
      var nkind = 'nick', nsub = '';
      if (/(кот|кошк|котан|котен)/.test(t)) nkind = 'cat';
      else if (/(собак|пёс|пес|щенок|щенк)/.test(t)) nkind = 'dog';
      else if (/(ребен|малыш|дочк|сын|мальчик|девочк)/.test(t)) {
        nkind = 'baby';
        if (/(мальчик|сын|мальчуган)/.test(t)) nsub = 'm';
        else if (/(девочк|дочк)/.test(t)) nsub = 'f';
      }
      else if (/(компан|бренд|проект|кафе|сайт|магазин|стартап|продукт|канал|название)/.test(t)) nkind = 'project';
      return { text: voice(modelId, 'knowledge', offlineNames(nkind, nsub)), tools: ['chat', 'names'] };
    }
    if (/^(а\s+)?(кто|назови(те)?)\s+(сейчас\s+)?президент(ом)?\s+(рф|россии|российской федерации)|^кто\s+президент\s+(рф|россии|российской федерации)/.test(t)) {
      return { text: 'Президент Российской Федерации — **Владимир Владимирович Путин**. Он вступил в должность 7 мая 2024 года по итогам выборов и занимает этот пост до 2030 года. Президент является главой государства; его полномочия и порядок избрания определены Конституцией РФ.', tools: ['knowledge', 'state'] };
    }
    if (/(который (сейчас )?час|сколько (сейчас )?времени|какое (сегодня )?(число|сегодняшнее число)|какая (сегодня )?дата|какой сегодня день|сегодняшняя дата)/.test(t)) {
      var now = new Date();
      var dstr = '', tstr = '';
      try {
        dstr = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        tstr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      } catch (e) { dstr = String(now); tstr = ''; }
      return { text: 'По времени вашего устройства сейчас **' + tstr + '**, дата — **' + dstr + '**. Я офлайн-программа и беру время из системы компьютера.', tools: ['chat', 'clock'] };
    }
    if (/(какая (сейчас|сегодня) погода|погода (сейчас|сегодня|на завтра)|прогноз погоды|погода в\s+[а-яёa-z-]+|будет ли дождь|будет ли снег|сколько градусов на улице|температура на улице)/.test(t)) {
      return { text: 'Я работаю полностью офлайн и не вижу текущую погоду — для этого нужен интернет или датчики. Зато могу объяснить, как читать прогноз, из чего складывается погода и почему меняется атмосферное давление. Посмотрите актуальные данные в системном приложении погоды, на сайте Гидрометцентра или в виджете телефона.', tools: ['chat', 'offline-limit'] };
    }
    if (/(курс (доллара|евро|валюты|рубля|биткоина|юаня|фунта)|сколько стоит (доллар|евро|биткоин|юань|фунт)|доллар (сегодня )?сколько|евро (сегодня )?сколько|какой курс валют|(переведи|переведите|конвертируй|посчитай)[а-яё]*\s+.*(доллар|евро|рубл|юан|фунт|валют)|(доллар|евро|рубл|юан|фунт)[а-яё]*\s+в\s+(рубл|доллар|евро|юан|фунт)|сколько\s+(рублей|долларов|евро|юаней)\s+в\s+(долларе|рубле|евро|юане))/.test(t)) {
      return { text: 'Курсы валют меняются каждый день, а я работаю офлайн и не получаю биржевых данных. Официальные курсы устанавливает Банк России (сайт cbr.ru), коммерческие курсы обмена смотрите в банковском приложении. Могу рассказать, что такое ключевая ставка, инфляция и чем курс ЦБ отличается от курса обмена.', tools: ['chat', 'offline-limit'] };
    }
    if (/^(а\s+)?кто\s+(самый\s+)?богатый\s+человек|самые богатые люди|список миллиардеров|рейтинг миллиардеров|кто богаче всех/.test(t)) {
      return { text: 'Точный ответ меняется каждый год: рейтинги миллиардеров составляют Forbes и другие издания по данным о капитале. Я работаю офлайн и не вижу свежих списков, поэтому не хочу называть устаревшее имя. Могу рассказать, из чего складывается богатство и какие привычки помогают его приумножать, — спросите «как стать богатым».', tools: ['chat', 'offline-limit'] };
    }
    if (/кто\s+(сейчас\s+)?(президент|премьер[- ]министр|канцлер|мэр|губернатор)(?![а-яё])/.test(t)) {
      return { text: 'Политические должности и действующие лица периодически меняются, а я работаю офлайн и не получаю свежих новостей. Актуальную информацию смотрите в официальных источниках и на сайтах органов власти. Я могу рассказать о должности, полномочиях и процедуре выборов — уточните, о какой стране или регионе идёт речь.', tools: ['chat', 'offline-limit'] };
    }
    if (/(последние новости|что нового в мире|новости (сегодня|за сегодня|мира)|что происходит в мире|свежие новости)/.test(t)) {
      return { text: 'У меня нет доступа к интернету и свежим новостям: я отвечаю по локальной базе знаний и шаблонам. Актуальные новости смотрите в проверенных СМИ или новостных агрегаторах, а я могу объяснить контекст темы, если расскажете, о чём именно речь.', tools: ['chat', 'offline-limit'] };
    }
    if (/(удиви меня|расскажи (что-нибудь|что-то|мне) (интересное|удивительное|необычное|забавное)|расскажи о чем[- ]?нибудь интересном|интересный факт|расскажи (мне )?факт|(ещё|еще) факт|что-нибудь интересное)/.test(t) || /^расскажи (мне )?(о чем[- ]?нибудь|что[- ]?нибудь|что[- ]?то)[!?.…\s]*$/.test(t)) {
      return { text: voice(modelId, 'knowledge', offlineFact()), tools: ['chat', 'fact'] };
    }

    // 9. knowledge base
    if (window.LuminaKnowledge) {
      var topicsOnly = /(какие темы|список тем|какие статьи|темы базы знаний|что есть в базе|база знаний$|о чем ты знаешь|о чём ты знаешь|что ты знаешь\??$)/.test(t) &&
        !/(про|о|об)\s+[a-zа-я0-9]/i.test(t.replace(/о себе/g, ''));
      if (topicsOnly) {
        var arts = window.LuminaKnowledge.articles;
        var titles = arts.map(function (a) { return a.title; });
        var listCore = 'В локальной базе знаний **' + arts.length + ' тем**. Вот полный список:\n\n' +
          titles.map(function (tt) { return '- ' + tt; }).join('\n') +
          '\n\nСпросите, например: «Что такое фотосинтез?», «Как работает HTTP?» или «Сколько планет в Солнечной системе?».';
        return { text: voice(modelId, 'knowledge', listCore), tools: ['knowledge', 'index'] };
      }
      // контекстные вопросы по предыдущей теме: «подробнее», «а пример?», «почему?»
      var histPrev = prevArticleFromHistory(input && input.history);
      var followIntent = /^(а\s+)?(подробнее|подробней|ещё|еще|дальше|продолжи|продолжай|что ещё|а что ещё|пример|примеры|приведи пример|короче|кратко|почему|а почему|как это работает|расскажи подробнее)[?!.\s]*$/i.test(t) || (t.length < 34 && /^(а\s+)?(подробнее|ещё|еще|дальше|пример|короче|кратко)\b/i.test(t));
      if (followIntent && histPrev) {
        var pa = histPrev.article;
        if (/(короче|кратко)/.test(t)) {
          return { text: voice(modelId, 'knowledge', 'Коротко о теме **«' + pa.title + '»**:\n\n' + briefFromArticle(pa)), tools: ['knowledge', pa.id, 'followup'] };
        }
        if (/(пример|примеры)/.test(t)) {
          var exs = examplesFromArticle(pa);
          var exCore = exs.length ? exs.map(function (x) { return '• ' + x; }).join('\n') : briefFromArticle(pa);
          return { text: voice(modelId, 'knowledge', 'Примеры и факты по теме **«' + pa.title + '»**:\n\n' + exCore + '\n\nЕсли хотите другое направление — спросите «а ещё».'), tools: ['knowledge', pa.id, 'followup'] };
        }
        if (/(почему|как это работает)/.test(t)) {
          var whyBody = String(pa.body || '').replace(/\*\*/g, '');
          var whySents = whyBody.split(/(?<=[.!?…])\s+|\n+/).filter(function (x) { return /(потому|поэтому|связан|зависит|механизм|работает|причин|так как|ведёт|приводит)/i.test(x); }).slice(0, 4);
          var whyCore = whySents.length ? whySents.join(' ') : briefFromArticle(pa);
          return { text: voice(modelId, 'knowledge', 'Объясняю по теме **«' + pa.title + '»**:\n\n' + whyCore), tools: ['knowledge', pa.id, 'followup'] };
        }
        if (histPrev.text && histPrev.text.length < 700 && !/^###\s/.test(histPrev.text.trim())) {
          return { text: voice(modelId, 'knowledge', 'Вот полная статья по теме **«' + pa.title + '»**:\n\n### ' + pa.title + '\n\n' + pa.body), tools: ['knowledge', pa.id, 'followup'] };
        }
        var relSug = window.LuminaKnowledge.suggest(pa.title, 5).filter(function (x) { return x.id !== pa.id; });
        var nextArt = relSug.length ? articleById(relSug[0].id) : null;
        if (nextArt) {
          return { text: voice(modelId, 'knowledge', 'Продолжаю тему **«' + pa.title + '»**. Следующая близкая тема — **«' + nextArt.title + '»**:\n\n### ' + nextArt.title + '\n\n' + nextArt.body), tools: ['knowledge', nextArt.id, pa.id, 'followup'] };
        }
        return { text: voice(modelId, 'knowledge', 'Это основная статья по теме **«' + pa.title + '»**. В базе пока нет других близких статей; могу разобрать смежный вопрос — напишите его своими словами.'), tools: ['knowledge', pa.id, 'followup'] };
      }
      var kb = window.LuminaKnowledge.match(promptRaw);
      var picked = [];
      function addTopic(art) {
        if (!art || picked.length >= 3) return;
        for (var pi = 0; pi < picked.length; pi++) if (picked[pi].id === art.id) return;
        picked.push(art);
      }
      var multiIntent = /(или|\bvs\b|сравн|отличи|разниц|лучше|хуже|против|а также|,\s| и )/i.test(t);
      if (kb) {
        addTopic(kb.article);
        var kbOthers = kb.others || [];
        for (var oi = 0; oi < kbOthers.length && picked.length < 3; oi++) {
          var cand = kbOthers[oi];
          if (cand.article.id === kb.article.id) continue;
          var need = multiIntent ? Math.max(4, kb.score * 0.7) : kb.score * 0.92;
          if (cand.score >= need) addTopic(cand.article); else break;
        }
      }
      // несколько тем в одном запросе: «Турция и Египет», «борщ, блины», «что такое инфаркт и инсульт»
      if (picked.length < 3) {
        var segs = promptRaw.split(/\s+(?:и|или|а также)\s+|[,;]\s*/i);
        if (segs.length >= 2) {
          for (var si = 0; si < segs.length && picked.length < 3; si++) {
            var seg = segs[si].replace(/^[\s\-—:]+|[\s?!.]+$/g, '');
            if (seg.length < 3) continue;
            var sm = window.LuminaKnowledge.match(seg);
            if (sm && sm.score >= 4) addTopic(sm.article);
          }
        }
      }
      // если целая фраза не совпала — ищем по ключевым словам запроса
      if (!picked.length) {
        var QSTOP = { 'какой': 1, 'какая': 1, 'какие': 1, 'какого': 1, 'какую': 1, 'сколько': 1, 'почему': 1, 'зачем': 1, 'когда': 1, 'где': 1, 'куда': 1, 'откуда': 1, 'кто': 1, 'что': 1, 'такое': 1, 'это': 1, 'как': 1, 'расскажи': 1, 'расскажите': 1, 'объясни': 1, 'объясните': 1, 'опиши': 1, 'опишите': 1, 'пожалуйста': 1, 'подскажи': 1, 'помоги': 1, 'можно': 1, 'нужно': 1, 'лучше': 1, 'про': 1, 'для': 1, 'если': 1, 'чтобы': 1, 'бывает': 1, 'является': 1, 'называется': 1, 'значит': 1, 'означает': 1, 'отличается': 1, 'разница': 1, 'отличие': 1, 'польза': 1, 'вред': 1, 'плюсы': 1, 'минусы': 1, 'сделать': 1, 'сделай': 1, 'напиши': 1, 'мне': 1, 'меня': 1, 'свой': 1, 'своими': 1, 'словами': 1, 'коротко': 1, 'подробно': 1, 'вообще': 1, 'просто': 1, 'такой': 1, 'такая': 1, 'такие': 1, 'есть': 1, 'нет': 1, 'очень': 1, 'более': 1, 'менее': 1, 'после': 1, 'перед': 1, 'между': 1, 'через': 1, 'всегда': 1, 'никогда': 1, 'иногда': 1, 'нужен': 1, 'нужна': 1, 'нужны': 1, 'стоит': 1, 'работает': 1, 'работают': 1, 'устроен': 1, 'устроено': 1, 'устройство': 1, 'происходит': 1, 'называют': 1, 'значат': 1, 'значит': 1, 'бывают': 1, 'особенности': 1, 'преимущества': 1, 'недостатки': 1, 'причины': 1, 'причина': 1, 'суть': 1, 'смысл': 1, 'пример': 1, 'примеры': 1, 'виды': 1, 'типы': 1, 'нибудь': 1, 'что-нибудь': 1, 'интересный': 1, 'интересная': 1, 'интересное': 1, 'интересно': 1, 'интересном': 1 };
        var words = window.LuminaKnowledge.tokenize(promptRaw);
        for (var wi = 0; wi < words.length && picked.length < 3; wi++) {
          var ww = words[wi];
          if (ww.length < 4 || QSTOP[ww] || /^\d+$/.test(ww)) continue;
          var wm = window.LuminaKnowledge.match(ww);
          if (wm && wm.score >= 8) addTopic(wm.article);
        }
      }
      // полнотекстовый поиск по телам статей, если по ключевым словам ничего не нашлось
      if (!picked.length) {
        var bodyHits = [];
        try { if (window.LuminaKnowledge.bodySearch) bodyHits = window.LuminaKnowledge.bodySearch(promptRaw, 4); } catch (e) { bodyHits = []; }
        bodyHits = bodyHits.filter(function (x) { return x.score >= 2.2; }).slice(0, 2);
        if (bodyHits.length) {
          var bodyCore = 'Точной отдельной статьи по запросу «' + promptRaw.replace(/\s+/g, ' ').slice(0, 90) + '» не нашлось, но в базе знаний есть подходящие фрагменты:\n\n' +
            bodyHits.map(function (h) { return '**«' + h.article.title + '»**\n\n' + h.snippet; }).join('\n\n') +
            '\n\nЧтобы открыть тему целиком, спросите: «Расскажи про ' + bodyHits[0].article.title.toLowerCase() + '».';
          return { text: voice(modelId, 'knowledge', bodyCore), tools: ['knowledge', 'body-search'].concat(bodyHits.map(function (h) { return h.article.id; })) };
        }
      }
      if (picked.length) {
        var kbCore = (picked.length > 1 ? 'Нашёл несколько тем по вашему запросу.\n\n' : '') +
          picked.map(function (art) { return '### ' + art.title + '\n\n' + art.body; }).join('\n\n---\n\n');
        var extraCore = '';
        if (picked.length === 1 && kb && kb.others && kb.others.length) {
          var rel = kb.others.filter(function (x) { return x.score >= 3; }).slice(0, 3).map(function (x) { return '«' + x.article.title + '»'; });
          if (rel.length) extraCore = '\n\n**Смотрите также:** ' + rel.join(', ') + '. Спросите о любой из этих тем отдельно.';
        }
        return { text: voice(modelId, 'knowledge', kbCore + extraCore), tools: ['knowledge'].concat(picked.map(function (a) { return a.id; })) };
      }
    }

    // 10. универсальный ответ на любой запрос (без тупиков)
    var shown = promptRaw.replace(/\s+/g, ' ').slice(0, 120);
    var suggestions = window.LuminaKnowledge ? window.LuminaKnowledge.suggest(promptRaw, 3) : [];
    var isDef = /^(что такое|кто такой|кто такая|что значит|что означает|дай определение|определение)/.test(t);
    var isWhy = /^(почему|зачем|отчего|с чего|по какой причине)/.test(t);
    var isTranslate = /(переведи|перевести|translate|как сказать по|как будет по|как по-английски|как по-русски|как по русски)/.test(t);
    var isAdvice = /(посоветуй|что лучше|стоит ли|как выбрать|как поступить|как мне быть|что бы вы выбрали|что думаешь|ваше мнение|твое мнение|дай совет)/.test(t);
    var isList = /^(перечисли|список|назови|приведи примеры|какие бывают|какие есть)/.test(t);
    var isHow = /(^|\s)(как|каким образом|что делать|что мне делать|помоги|подскажи|научи)(\s|$|\?)/.test(t) && !isTranslate;
    var fbBody;
    if (isDef) {
      fbBody = 'Точной статьи с определением именно этого понятия в офлайн-базе нет. Чтобы ответить по существу, уточните контекст: из какой это области, где вы встретили термин и что уже известно. Если переформулировать вопрос чуть иначе (например, «… простыми словами» или «… в биологии / в программировании»), я поищу близкие темы в базе.';
    } else if (isTranslate) {
      fbBody = 'Полноценный переводчик без языковой модели недоступен, но я могу помочь иначе: напишите фразу и укажите язык — я подскажу базовые разговорные формулы и советы. Для точного перевода подключите локальную LLM через Ollama в Настройках (она тоже работает без интернета) или воспользуйтесь офлайн-переводчиком на телефоне.';
    } else if (isAdvice) {
      fbBody = 'Чтобы дать полезный совет, взвесим варианты:\n\n• **Цель** — что для вас важнее всего: время, деньги, надёжность, удовольствие или развитие?\n• **Плюсы и минусы** каждого варианта — выпишите по 2–3 главных.\n• **Цена ошибки** — можно ли решение отменить или исправить?\n• **Маленький шаг** — что можно проверить уже сегодня без больших затрат.\n\nОпишите ситуацию чуть конкретнее (варианты, сроки, ограничения) — и я подберу подходящие темы из базы или разберу её по шагам.';
    } else if (isWhy) {
      fbBody = 'Прямого объяснения в базе не нашлось, но причину обычно находят так:\n\n1. Проверьте факты и источник информации (кто и на основании чего утверждает).\n2. Выделите возможные механизмы и связи: что на что влияет и в каком порядке.\n3. Отделите причину от совпадения: «после этого» не всегда «вследствие этого».\n4. Проверьте объяснение на примере и исключениях.\n\nЕсли назовёте явление или термин точнее, я поищу близкую статью.';
    } else if (isList) {
      fbBody = 'Готового списка именно по этому запросу в базе нет. Назовите тему чуть конкретнее (например, «виды спорта», «страны Европы», «типы файлов») — и я найду статью. А пока можно собрать список по категориям (кто/что, где, когда, зачем) — так он получается полнее.';
    } else if (isHow) {
      fbBody = 'Готового пошагового рецепта именно под эту формулировку в базе нет, но вот универсальный план, с которого стоит начать:\n\n1. **Сформулируйте результат**: что должно получиться и к какому сроку.\n2. **Соберите вводные**: что уже известно, какие есть ресурсы, время и ограничения.\n3. **Разбейте на 3–5 маленьких шагов** и начните с самого простого — первый шаг должен занимать не больше 15–30 минут.\n4. **Проверьте риски**: что может пойти не так и к кому обратиться (специалист, официальный сайт, инструкция).\n5. **Оцените результат** и скорректируйте план.\n\nЕсли уточните детали (для кого, в какой ситуации, что уже пробовали), я поищу более точную статью в базе.';
    } else {
      fbBody = 'Понимаю ваш запрос. В локальной базе нет готовой статьи точно под эту формулировку, поэтому отвечу тем, что есть: могу разобрать вопрос по шагам, подобрать близкие темы, посчитать, сгенерировать код или изображение.\n\nЧтобы ответить точнее, уточните, пожалуйста: что именно вы хотите получить — объяснение, инструкцию, список, совет или пример?';
    }
    var fallback = 'Вы спросили: «' + shown + '».\n\n' + fbBody;
    if (suggestions.length) {
      fallback += '\n\n**Возможно, вы об этом:** ' + suggestions.map(function (s) { return '«' + s.title + '»'; }).join(', ') +
        '. Напишите, например: «Расскажи про ' + suggestions[0].title.toLowerCase() + '».';
    }
    fallback += '\n\nДля глубокого ответа на свободные темы включите локальную LLM: **Настройки → Модель и движок → Локальная LLM в браузере · Qwen2.5 14B / Coder / 7B / 3B / 1.5B** (запуск через site/LUMINA-LLM.bat) или **Ollama на этом компьютере** — обе работают без интернета.';
    return { text: fallback, tools: ['offline-engine'].concat(suggestions.length ? ['suggest'] : []) };
  }

  window.LuminaEngine = {
    MODELS: MODELS,
    MODEL_ORDER: MODEL_ORDER,
    generate: generate,
    renderMarkdown: renderMarkdown,
    highlight: highlight,
    escapeHtml: escapeHtml,
    evalMath: evalMath,
    tryMath: tryMath,
    luckyPrompts: LUCKY_PROMPTS
  };
})();

