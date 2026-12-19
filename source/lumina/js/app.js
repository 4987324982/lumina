(function () {
  'use strict';

  var E = window.LuminaEngine, A = window.LuminaArt, C = window.LuminaCode;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var STORAGE_KEY = 'lumina.state.v1';
  var CLOSE_SCRIPT = '<' + '/script>';
  var OPEN_SCRIPT = '<' + 'script>';

  function ico(name) { return '<svg class="ico" aria-hidden="true"><use href="#i-' + name + '"></use></svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function fmtTime(ts) { try { return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function fmtDate(ts) {
    var d = new Date(ts), n = new Date();
    if (d.toDateString() === n.toDateString()) return fmtTime(ts);
    try { return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); } catch (e) { return ''; }
  }
  function modelTitle(id) {
    if (id === 'astra') return 'Astra 6.3';
    if (id === 'multitool') return 'MultiTool Local';
    return 'Claude';
  }

  // ---------------- storage ----------------
  var mem = {};
  function readRaw() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return mem[STORAGE_KEY] || null; }
  }
  function defaultState() {
    return {
      chats: [], activeChatId: null, model: 'astra', view: 'chat',
      settings: { motion: true, modelAccent: true, provider: 'builtin', ollamaUrl: 'http://localhost:11434', ollamaModel: '', llmModel: '' },
      code: { lang: 'python', task: '', code: '', filename: 'main.py', langName: 'Python' }
    };
  }
  function mergeState(def, loaded) {
    if (!loaded || typeof loaded !== 'object') return def;
    var s = def;
    if (Array.isArray(loaded.chats)) s.chats = loaded.chats.filter(function (c) { return c && c.id && Array.isArray(c.messages); });
    s.activeChatId = loaded.activeChatId || null;
    if (E.MODELS[loaded.model]) s.model = loaded.model;
    if (loaded.settings && typeof loaded.settings === 'object') {
      Object.keys(def.settings).forEach(function (k) { if (loaded.settings[k] !== undefined) s.settings[k] = loaded.settings[k]; });
    }
    if (loaded.code && typeof loaded.code === 'object') {
      Object.keys(def.code).forEach(function (k) { if (loaded.code[k] !== undefined) s.code[k] = loaded.code[k]; });
    }
    s.chats.forEach(function (c) {
      c.messages.forEach(function (m) { m.pending = false; });
    });
    return s;
  }
  var state = defaultState();
  var hadSavedState = false;
  try {
    var raw = readRaw();
    if (raw) { state = mergeState(defaultState(), JSON.parse(raw)); hadSavedState = true; }
  } catch (e) { state = defaultState(); hadSavedState = false; }
  if (!hadSavedState && /[?&]llm=1(?:&|$)/.test(location.search) && location.protocol !== 'file:') state.settings.provider = 'wllama';
  if (state.activeChatId && !state.chats.some(function (c) { return c.id === state.activeChatId; })) state.activeChatId = null;

  var saveTimer = null;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 220);
  }
  function saveNow() {
    if (state.chats.length > 40) state.chats.length = 40;
    var json;
    try { json = JSON.stringify(state); } catch (e) { return; }
    try { localStorage.setItem(STORAGE_KEY, json); }
    catch (e) {
      try {
        var clone = JSON.parse(json);
        clone.chats.forEach(function (c) {
          c.messages.forEach(function (m) { if (m.image) { m.image = null; m.imageStripped = true; } });
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(clone));
      } catch (e2) { mem[STORAGE_KEY] = json; }
    }
    updateStorageNote();
  }
  function updateStorageNote() {
    var el = $('#storage-note'); if (!el) return;
    var chars = 0;
    try { chars = JSON.stringify(state).length; } catch (e) {}
    el.textContent = 'Диалогов: ' + state.chats.length + ' · занято в хранилище: ~' + Math.max(1, Math.round(chars / 1024)) + ' КБ.';
  }

  // ---------------- ui utils ----------------
  function toast(text, kind) {
    var box = $('#toasts');
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = ico(kind === 'err' ? 'alert' : kind === 'info' ? 'info' : 'check') + '<span>' + esc(text) + '</span>';
    box.appendChild(el);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 320); }, 2600);
  }

  var modalResolve = null;
  function askConfirm(title, text, confirmLabel) {
    $('#modal-title').textContent = title;
    $('#modal-text').textContent = text;
    $('#modal-confirm').textContent = confirmLabel || 'Подтвердить';
    $('#modal').hidden = false;
    return new Promise(function (resolve) { modalResolve = resolve; });
  }
  function closeModal(result) {
    $('#modal').hidden = true;
    if (modalResolve) { var r = modalResolve; modalResolve = null; r(result); }
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
      toast('Скопировано', 'ok');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast('Скопировано', 'ok'); }, fallback);
    } else fallback();
  }
  function downloadUrl(url, filename) {
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function readFileAsDataURL(file, cb) {
    var reader = new FileReader();
    reader.onload = function () { cb(String(reader.result)); };
    reader.onerror = function () { toast('Не удалось прочитать файл', 'err'); };
    reader.readAsDataURL(file);
  }

  // ---------------- ephemeral ui ----------------
  var ui = {
    busy: false, stopRequested: false, pendingImage: null,
    genStyle: 'auto', genRatio: '1:1', genHistory: [], genCurrent: null, genVar: 0, genPromptBase: '', genBusy: false,
    proc: null, genSeq: 0, procNoise: null,
    codeLang: 'python', historyQuery: '',
    paletteItems: [], paletteIndex: 0, paletteOpen: false,
    lastImageMeta: null, lastImageMetaModel: null, historyQuery: '',
    suppressBlur: false, saveCodeTimer: null
  };

  // ---------------- models / theme ----------------
  function applyModel(id) {
    var m = E.MODELS[id] || E.MODELS.astra;
    var root = document.documentElement;
    if (state.settings.modelAccent) {
      root.style.setProperty('--acc', m.accent);
      root.style.setProperty('--acc-2', m.accent2);
      root.style.setProperty('--acc-rgb', m.rgb);
    } else {
      root.style.setProperty('--acc', '#8b7cff');
      root.style.setProperty('--acc-2', '#4cd9ff');
      root.style.setProperty('--acc-rgb', '139,124,255');
    }
    renderModelSwitch();
    $('#hero-sub').textContent = m.heroSub;
    $('#insp-name').textContent = modelTitle(id);
    $('#insp-desc').textContent = m.desc;
    $('#insp-tags').innerHTML = m.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    renderSettingsModels();
  }
  function renderModelSwitch() {
    var wrap = $('#model-switch');
    wrap.innerHTML = E.MODEL_ORDER.map(function (id) {
      var m = E.MODELS[id];
      var active = state.model === id;
      return '<button type="button" class="ms-btn' + (active ? ' active' : '') + '" data-model="' + id + '" aria-pressed="' + active + '" title="' + esc(m.name + ' — ' + m.tagline) + '">' +
        '<span class="ms-dot" style="background:radial-gradient(circle at 35% 30%,#fff,' + m.accent + ' 48%,' + m.accent2 + ')"></span>' +
        '<span>' + esc(m.name) + '</span><span class="ms-ver">' + esc(m.version) + '</span></button>';
    }).join('');
  }
  function setModel(id, announce) {
    if (!E.MODELS[id]) return;
    state.model = id;
    applyModel(id);
    saveState();
    if (announce) toast('Профиль: ' + modelTitle(id), 'ok');
  }

  // ---------------- routing / sidebar ----------------
  var VIEW_META = {
    chat: ['Диалог', 'Чат'], studio: ['Лаборатория', 'Студия изображений'], code: ['Разработка', 'Код-студия'],
    history: ['Архив', 'История'], settings: ['Система', 'Настройки']
  };
  var currentView = 'chat';
  function setView(view) {
    if (!VIEW_META[view]) view = 'chat';
    currentView = view;
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.dataset.view === view); });
    $$('.nav-item').forEach(function (n) { n.classList.toggle('active', n.dataset.view === view); });
    $('#view-eyebrow').textContent = VIEW_META[view][0];
    $('#view-heading').textContent = VIEW_META[view][1];
    if (window.innerWidth <= 900) closeSidebar();
    if (view === 'history') renderHistory();
    if (view === 'settings') { syncSettingsUI(); renderSettingsModels(); updateStorageNote(); }
    if (view === 'code') { setTimeout(syncEditorScroll, 30); }
  }
  function openSidebar() { $('#app').classList.add('sidebar-open'); }
  function closeSidebar() { $('#app').classList.remove('sidebar-open'); }
  function toggleMenu() {
    if (window.innerWidth <= 900) {
      if ($('#app').classList.contains('sidebar-open')) closeSidebar(); else openSidebar();
    } else {
      $('#app').classList.toggle('sidebar-collapsed');
      setTimeout(syncEditorScroll, 420);
    }
  }

  function newChat() {
    if (ui.busy) stopGeneration();
    state.activeChatId = null;
    renderRecent();
    renderMessagesAll();
    $('#prompt').value = ''; autoGrow($('#prompt'));
    ui.pendingImage = null; renderAttachPreview();
    setView('chat');
    $('#chat-empty').hidden = false;
    $('#prompt').focus();
    saveState();
  }

  // ---------------- recent ----------------
  function renderRecent() {
    var list = $('#recent-list');
    var sorted = state.chats.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; }).slice(0, 7);
    if (!sorted.length) {
      list.innerHTML = '<div class="recent-empty">Здесь появятся ваши диалоги. Начните с любого вопроса.</div>';
    } else {
      list.innerHTML = sorted.map(function (c) {
        var m = E.MODELS[c.model] || E.MODELS.astra;
        return '<button type="button" class="recent-item' + (c.id === state.activeChatId ? ' active' : '') + '" data-chat="' + c.id + '" title="' + esc(c.title) + '">' +
          '<span class="ri-dot" style="background:' + m.accent + '"></span><span class="ri-title">' + esc(c.title) + '</span></button>';
      }).join('');
    }
    $('#history-count').textContent = state.chats.length;
  }

  // ---------------- chat ----------------
  function activeChat() {
    for (var i = 0; i < state.chats.length; i++) if (state.chats[i].id === state.activeChatId) return state.chats[i];
    return null;
  }
  function ensureChat() {
    var c = activeChat();
    if (c) return c;
    c = { id: uid(), title: 'Новый диалог', model: state.model, createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    state.chats.unshift(c);
    state.activeChatId = c.id;
    return c;
  }
  function makeTitle(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (t.length > 46) t = t.slice(0, 46).replace(/\s+\S*$/, '') + '…';
    return t || 'Новый диалог';
  }
  function scrollBottom(force) {
    var sc = $('#chat-scroll');
    if (!sc) return;
    var near = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 160;
    if (force || near) sc.scrollTop = sc.scrollHeight;
  }

  function msgHTML(m, i) {
    if (m.role === 'user') {
      var img = m.image ? '<div class="msg-image"><img src="' + m.image + '" alt="Прикреплённое изображение"></div>' : '';
      var bubble = m.text ? '<div class="msg-body">' + esc(m.text) + '</div>' : '';
      return '<div class="msg user" data-idx="' + i + '"><div class="msg-main">' + img + bubble +
        '<div class="msg-head"><span>' + fmtTime(m.ts) + '</span></div></div></div>';
    }
    var model = E.MODELS[m.model || state.model] || E.MODELS.astra;
    var avatar = '<span class="orb orb-sm msg-avatar" aria-hidden="true" style="--acc:' + model.accent + ';--acc-2:' + model.accent2 + ';--acc-rgb:' + model.rgb + '"><span class="orb-glow"></span><span class="orb-body"></span></span>';
    var bodyHtml = '';
    if (m.pending) {
      bodyHtml = '<div class="typing" aria-label="Генерация ответа"><i></i><i></i><i></i></div>' + (m.status ? '<div class="pending-status">' + esc(m.status) + '</div>' : '');
    } else {
      if (m.text) bodyHtml += '<div class="md">' + E.renderMarkdown(m.text) + '</div>';
      if (m.image) {
        var alt = 'Сгенерированное изображение' + (m.imageMeta && m.imageMeta.prompt ? ': ' + m.imageMeta.prompt : '');
        bodyHtml += '<div class="msg-image"><img src="' + m.image + '" alt="' + esc(alt) + '"><div class="msg-image-actions">' +
          '<button type="button" class="img-btn" data-action="download-image" data-idx="' + i + '">' + ico('download') + 'Скачать</button>' +
          '<button type="button" class="img-btn" data-action="edit-image" data-idx="' + i + '">' + ico('sliders') + 'Обработать</button>' +
          '</div></div>';
      }
      if (m.imageStripped) bodyHtml += '<div class="hint">Изображение не сохранено в истории: недостаточно места в локальном хранилище.</div>';
    }
    var toolsHtml = '';
    if (!m.pending && m.tools && m.tools.length) {
      toolsHtml = '<div class="tool-chips">' + m.tools.map(function (t, ti) {
        return '<span class="tool-chip">' + (ti === 0 ? ico('cpu') : '') + esc(t) + '</span>';
      }).join('') + '</div>';
    }
    var actions = (!m.pending && m.text) ? '<div class="msg-actions"><button type="button" class="msg-act" data-action="copy-msg" data-idx="' + i + '" aria-label="Копировать ответ" title="Копировать">' + ico('copy') + '</button></div>' : '';
    var foot = (toolsHtml || actions) ? '<div class="msg-foot">' + toolsHtml + actions + '</div>' : '';
    return '<div class="msg assistant" data-idx="' + i + '">' + avatar + '<div class="msg-main">' +
      '<div class="msg-head"><strong>' + esc(modelTitle(model.id)) + '</strong><span class="msg-model">локально</span><span>' + fmtTime(m.ts) + '</span></div>' +
      '<div class="msg-body">' + bodyHtml + '</div>' + foot + '</div></div>';
  }

  function renderMessagesAll() {
    var chat = activeChat();
    var msgs = chat ? chat.messages : [];
    var box = $('#messages');
    if (!msgs.length) {
      box.innerHTML = '';
      $('#chat-empty').hidden = false;
      updateInspectorStats();
      return;
    }
    $('#chat-empty').hidden = true;
    box.innerHTML = msgs.map(function (m, i) { return msgHTML(m, i); }).join('');
    updateInspectorStats();
  }

  function updateInspectorStats() {
    var chat = activeChat();
    var msgs = chat ? chat.messages : [];
    var symbols = 0, images = 0;
    msgs.forEach(function (m) { symbols += (m.text || '').length; if (m.image) images++; });
    $('#stat-messages').textContent = msgs.length;
    $('#stat-symbols').textContent = symbols > 999 ? (Math.round(symbols / 100) / 10) + 'k' : symbols;
    $('#stat-images').textContent = images;
  }

  function refreshMessageEl(msg, idx) {
    var el = $('#messages .msg[data-idx="' + idx + '"]');
    if (!el) return;
    el.outerHTML = msgHTML(msg, idx);
  }
  function updateStreamingEl(idx, text) {
    var el = $('#messages .msg[data-idx="' + idx + '"]');
    if (!el) return;
    var body = el.querySelector('.msg-body');
    if (!body) return;
    var md = body.querySelector('.md');
    if (!md) {
      body.innerHTML = '<div class="md"></div>';
      md = body.querySelector('.md');
    }
    md.innerHTML = E.renderMarkdown(text) + '<span class="caret"></span>';
    scrollBottom(false);
  }

  function setBusyUI(busy) {
    var btn = $('#send-btn');
    var use = $('#send-icon use');
    if (busy) {
      btn.classList.add('busy');
      btn.setAttribute('aria-label', 'Остановить генерацию');
      btn.title = 'Остановить';
      use.setAttribute('href', '#i-stop');
    } else {
      btn.classList.remove('busy');
      btn.setAttribute('aria-label', 'Отправить сообщение');
      btn.title = 'Отправить';
      use.setAttribute('href', '#i-arrow-up');
    }
  }

  function setPendingStatus(msg, idx, text) {
    msg.status = text;
    var el = $('#messages .msg[data-idx="' + idx + '"]');
    if (!el) return;
    var body = el.querySelector('.msg-body');
    if (!body) return;
    body.innerHTML = '<div class="typing" aria-label="Генерация ответа"><i></i><i></i><i></i></div><div class="pending-status">' + esc(text) + '</div>';
  }

  function stopGeneration() {
    if (!ui.busy) return;
    ui.stopRequested = true;
    if (localLlm.abortCtrl) {
      try { localLlm.abortCtrl.abort(); } catch (e) {}
    }
  }

  function streamText(msg, idx, full) {
    return new Promise(function (resolve) {
      if (!state.settings.motion || full.length < 6) {
        msg.text = full;
        refreshMessageEl(msg, idx);
        resolve();
        return;
      }
      var shown = 0;
      var ticks = full.length > 8000 ? 60 : 150;
      var step = Math.max(2, Math.ceil(full.length / ticks));
      function tick() {
        if (ui.stopRequested) { resolve(); return; }
        shown = Math.min(full.length, shown + step);
        msg.text = full.slice(0, shown);
        updateStreamingEl(idx, msg.text);
        if (shown >= full.length) { resolve(); return; }
        setTimeout(tick, 16);
      }
      tick();
    });
  }

  function askOllama(chat) {
    var url = String(state.settings.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
    var model = state.settings.ollamaModel;
    if (!model) return Promise.reject(new Error('модель не выбрана'));
    var m = E.MODELS[state.model] || E.MODELS.astra;
    var msgs = [{ role: 'system', content: 'Ты — профиль ' + m.name + ' в локальном приложении LUMINA. Отвечай на языке пользователя, по делу и без выдуманных фактов. Ты работаешь локально через Ollama.' }];
    chat.messages.slice(0, -1).filter(function (x) { return x.text && (x.role === 'user' || x.role === 'assistant') && !x.pending; }).slice(-12).forEach(function (x) {
      msgs.push({ role: x.role, content: x.text });
    });
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 120000);
    return fetch(url + '/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model, messages: msgs, stream: false }), signal: ctrl.signal
    }).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      var content = data && data.message && data.message.content;
      if (!content) throw new Error('пустой ответ');
      return { text: content, tools: ['ollama', model] };
    }, function (err) {
      clearTimeout(timer);
      throw new Error(err && err.name === 'AbortError' ? 'таймаут' : (err && err.message) || 'сеть недоступна');
    });
  }

  var LLM_MODELS = {
    '14b': { id: '14b', label: 'Qwen2.5 14B Q6_K', file: 'qwen2.5-14b-instruct-q6_k.gguf', mb: 12125, n_ctx: 4096, n_threads: 8, max_tokens: 512, threadsCap: 8, temp: 0.4, mem: '≈14–16 ГБ свободной ОЗУ', sys: 'Ты — локальный ИИ-ассистент LUMINA, работаешь офлайн в браузере на модели Qwen2.5-14B-Instruct. Отвечай на языке пользователя, по делу, дружелюбно и без выдуманных фактов. Если не знаешь ответа — честно скажи об этом. Не говори, что ты облачная модель.' },
    'coder7b': { id: 'coder7b', label: 'Qwen2.5 Coder 7B Q6_K', file: 'qwen2.5-coder-7b-instruct-q6_k.gguf', mb: 6254, n_ctx: 8192, n_threads: 8, max_tokens: 768, threadsCap: 8, temp: 0.2, mem: '≈8–10 ГБ свободной ОЗУ', sys: 'Ты — локальный ИИ-ассистент LUMINA, работаешь офлайн в браузере на модели Qwen2.5-Coder-7B-Instruct — специализированной модели для программирования. Отвечай на языке пользователя, пиши рабочий и понятный код в блоках ```язык, объясняй кратко и по делу, не выдумывай фактов и API. Не говори, что ты облачная модель.' },
    '7b': { id: '7b', label: 'Qwen2.5 7B Q6_K', file: 'qwen2.5-7b-instruct-q6_k.gguf', mb: 6254, n_ctx: 4096, n_threads: 8, max_tokens: 512, threadsCap: 8, temp: 0.4, mem: '≈8–10 ГБ свободной ОЗУ', sys: 'Ты — локальный ИИ-ассистент LUMINA, работаешь офлайн в браузере на модели Qwen2.5-7B-Instruct. Отвечай на языке пользователя, по делу, дружелюбно и без выдуманных фактов. Если не знаешь ответа — честно скажи об этом. Не говори, что ты облачная модель.' },
    '3b': { id: '3b', label: 'Qwen2.5 3B Q5_K_M', file: 'qwen2.5-3b-instruct-q5_k_m.gguf', mb: 2225, n_ctx: 4096, n_threads: 8, max_tokens: 512, threadsCap: 8, temp: 0.4, mem: '≈4–5 ГБ свободной ОЗУ', sys: 'Ты — локальный ИИ-ассистент LUMINA, работаешь офлайн в браузере на модели Qwen2.5-3B-Instruct. Отвечай на языке пользователя, по делу, дружелюбно и без выдуманных фактов. Если не знаешь ответа — честно скажи об этом. Не говори, что ты облачная модель.' },
    '1.5b': { id: '1.5b', label: 'Qwen2.5 1.5B Q4_K_M', file: 'qwen2.5-1.5b-instruct-q4_k_m.gguf', mb: 986, n_ctx: 2048, n_threads: 6, max_tokens: 384, threadsCap: 6, temp: 0.4, mem: '≈2 ГБ ОЗУ', sys: 'Ты — локальный ИИ-ассистент LUMINA, работаешь офлайн в браузере на модели Qwen2.5-1.5B-Instruct. Отвечай на языке пользователя, по делу, дружелюбно и без выдуманных фактов. Если не знаешь ответа — честно скажи об этом. Не говори, что ты облачная модель.' }
  };
  var LLM_ORDER = ['14b', 'coder7b', '7b', '3b', '1.5b'];
  function llmModelId() {
    var id = state.settings.llmModel;
    if (!LLM_MODELS[id]) {
      if (!id) {
        var hc = navigator.hardwareConcurrency || 4;
        var mem = (navigator.deviceMemory || 8);
        id = (hc >= 8 && mem >= 8) ? '7b' : (hc >= 4 && mem >= 4 ? '3b' : '1.5b');
      } else {
        id = '7b';
      }
      state.settings.llmModel = id;
    }
    return id;
  }
  var localLlm = { instance: null, loadPromise: null, loaded: false, loadedId: null, busy: false, abortCtrl: null, mod: null };

  function llmBaseUrl() {
    var rel = /\/lumina\/(index\.html)?$/.test(String(location.pathname || '')) ? '../site/llm/' : 'llm/';
    try { return new URL(rel, document.baseURI).href; } catch (e) { return rel; }
  }
  function setWllamaStatus(text, cls) {
    var el = $('#wllama-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'ollama-status' + (cls ? ' ' + cls : '');
  }
  function renderLlmInfo() {
    var el = $('#wllama-info');
    if (!el) return;
    var mid = llmModelId();
    var cfg = LLM_MODELS[mid];
    var hc = navigator.hardwareConcurrency || 4;
    var threads = Math.max(2, Math.min(cfg.threadsCap, hc));
    var stateText = (localLlm.loaded && localLlm.loadedId === mid) ? 'загружена' : (localLlm.loadPromise ? 'загружается…' : 'не загружена');
    var mem = cfg.mem || '≈2 ГБ ОЗУ';
    el.textContent = 'Выбрано: ' + cfg.label + ' · ' + cfg.mb + ' МБ · ' + mem + ' · потоков: ' + threads + ' · ' + stateText + '.';
  }
  async function unloadLocalModel() {
    if (localLlm.busy) return;
    if (localLlm.instance) {
      var inst = localLlm.instance;
      localLlm.instance = null;
      localLlm.loaded = false;
      localLlm.loadedId = null;
      localLlm.loadPromise = null;
      try { if (typeof inst.exit === 'function') await inst.exit(); } catch (e) {}
      if (state.settings.provider === 'wllama') setWllamaStatus('Модель выгружена', '');
      renderLlmInfo();
    }
  }
  function loadLocalModel(onProgress) {
    var mid = llmModelId();
    var cfg = LLM_MODELS[mid];
    if (localLlm.loaded && localLlm.instance && localLlm.loadedId === mid) return Promise.resolve(localLlm.instance);
    if (localLlm.loadPromise) return localLlm.loadPromise;
    if (location.protocol === 'file:') return Promise.reject(new Error('для локальной LLM запустите LUMINA через локальный сервер: site/LUMINA-LLM.bat'));
    if (typeof WebAssembly !== 'object') return Promise.reject(new Error('браузер не поддерживает WebAssembly'));
    var base = llmBaseUrl();
    var run = (async function () {
      try {
        if (localLlm.instance) { var old = localLlm.instance; localLlm.instance = null; localLlm.loaded = false; localLlm.loadedId = null; try { if (typeof old.exit === 'function') await old.exit(); } catch (e) {} }
        setWllamaStatus('Загружаю движок wllama…', '');
        if (!localLlm.mod) {
          var importModule = new Function('u', 'return import(u);');
          localLlm.mod = await importModule(base + 'wllama.js');
        }
        var mod = localLlm.mod;
        var w = new mod.Wllama({ default: base + 'wllama.wasm' }, { suppressNativeLog: true, logger: mod.LoggerWithoutDebug });
        if (typeof w.setCompat === 'function') w.setCompat(null);
        setWllamaStatus('Загружаю модель ' + cfg.label + ' (' + cfg.mb + ' МБ)…', '');
        var hc = navigator.hardwareConcurrency || 4;
        await w.loadModelFromUrl(base + cfg.file, {
          n_ctx: cfg.n_ctx,
          n_threads: Math.max(2, Math.min(cfg.threadsCap, hc)),
          n_gpu_layers: 0,
          useCache: true,
          progressCallback: function (p) {
            if (!p || !p.total) return;
            var pct = Math.min(100, Math.round(p.loaded / p.total * 100));
            setWllamaStatus('Загрузка модели ' + cfg.label + ': ' + pct + '%', '');
            if (typeof onProgress === 'function') onProgress(pct);
          }
        });
        localLlm.instance = w;
        localLlm.loaded = true;
        localLlm.loadedId = mid;
        localLlm.loadPromise = null;
        setWllamaStatus('Модель загружена · ' + cfg.label, 'ok');
        renderLlmInfo();
        return w;
      } catch (err) {
        localLlm.loadPromise = null;
        localLlm.instance = null;
        localLlm.loaded = false;
        localLlm.loadedId = null;
        setWllamaStatus('Ошибка загрузки: ' + ((err && err.message) || err), 'err');
        renderLlmInfo();
        throw err;
      }
    })();
    localLlm.loadPromise = run;
    run.then(function () {}, function () {});
    return run;
  }
  async function askWllama(chat, onStatus, onToken) {
    var mid = llmModelId();
    var cfg = LLM_MODELS[mid];
    if (onStatus) onStatus('Готовлю локальную модель ' + cfg.label + '…');
    var lastPct = -1;
    var w = await loadLocalModel(function (pct) {
      if (pct === lastPct || pct % 5 !== 0) return;
      lastPct = pct;
      if (onStatus) onStatus('Загружаю модель ' + cfg.label + '… ' + pct + '%');
    });
    if (localLlm.busy) throw new Error('локальная модель уже генерирует ответ');
    var m = E.MODELS[state.model] || E.MODELS.astra;
    var msgs = [{ role: 'system', content: cfg.sys + ' Профиль пользователя: ' + m.name + '.' }];
    chat.messages.slice(0, -1).filter(function (x) { return x.text && (x.role === 'user' || x.role === 'assistant') && !x.pending; }).slice(-8).forEach(function (x) {
      msgs.push({ role: x.role, content: String(x.text).slice(0, 1200) });
    });
    var ctrl = new AbortController();
    localLlm.busy = true;
    localLlm.abortCtrl = ctrl;
    var timer = setTimeout(function () { ctrl.abort(); }, 900000);
    try {
      if (onStatus) onStatus('Локальная модель печатает…');
      var acc = '';
      await w.createChatCompletion({
        messages: msgs,
        max_tokens: cfg.max_tokens,
        temp: cfg.temp != null ? cfg.temp : 0.4,
        top_p: 0.8,
        top_k: 20,
        penalty_repeat: 1.05,
        abortSignal: ctrl.signal,
        stream: true,
        onData: function (chunk) {
          var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta && chunk.choices[0].delta.content;
          if (!delta) return;
          acc += delta;
          if (typeof onToken === 'function') onToken(acc);
        }
      });
      if (!acc || !String(acc).trim()) throw new Error('пустой ответ модели');
      return { text: String(acc).trim(), tools: ['wllama', cfg.label], streamed: true };
    } catch (err) {
      if (ctrl.signal.aborted && !ui.stopRequested) throw new Error('таймаут генерации');
      throw err;
    } finally {
      clearTimeout(timer);
      localLlm.busy = false;
      localLlm.abortCtrl = null;
    }
  }

  function sendPrompt(overrideText) {
    if (ui.busy) return;
    var input = $('#prompt');
    var text = (overrideText != null ? String(overrideText) : input.value).trim();
    var pending = ui.pendingImage;
    if (!text && !pending) { input.focus(); return; }
    setView('chat');
    var chat = ensureChat();
    var userMsg = { id: uid(), role: 'user', text: text, ts: Date.now() };
    if (pending) userMsg.image = pending.dataUrl;
    chat.messages.push(userMsg);
    if (!chat.title || chat.title === 'Новый диалог') chat.title = makeTitle(text || 'Изображение');
    chat.updatedAt = Date.now();
    chat.model = state.model;
    input.value = ''; autoGrow(input);
    if (pending) { ui.pendingImage = null; renderAttachPreview(); }
    renderMessagesAll();
    renderRecent();
    scrollBottom(true);
    saveState();
    produceReply(chat, text, pending ? pending.dataUrl : null);
  }

  async function produceReply(chat, text, imageDataUrl) {
    ui.busy = true; ui.stopRequested = false; setBusyUI(true);
    var asst = { id: uid(), role: 'assistant', text: '', model: state.model, ts: Date.now(), tools: [], pending: true };
    chat.messages.push(asst);
    var idx = chat.messages.length - 1;
    var historyForEngine = chat.messages.slice(0, -2).slice(-8).map(function (m) { return { role: m.role, text: m.text || '', tools: m.tools || [] }; });
    $('#chat-empty').hidden = true;
    $('#messages').insertAdjacentHTML('beforeend', msgHTML(asst, idx));
    scrollBottom(true);
    await sleep(state.settings.motion ? 380 : 20);
    var reply;
    var useOllama = state.settings.provider === 'ollama' && state.settings.ollamaModel && !imageDataUrl;
    var useWllama = state.settings.provider === 'wllama' && !imageDataUrl;
    if (ui.stopRequested) {
      asst.pending = false; asst.text = 'Генерация остановлена.'; asst.tools = ['stopped'];
      finishReply(chat, asst, idx, null);
      return;
    }
    if (useOllama) {
      try {
        reply = await askOllama(chat);
      } catch (err) {
        var fb = E.generate({ prompt: text, modelId: state.model, hasImage: !!imageDataUrl, imageDataUrl: imageDataUrl, history: historyForEngine, lastImage: ui.lastImageMetaModel === state.model ? ui.lastImageMeta : null });
        reply = fb;
        reply.text = '*Ollama недоступна (' + err.message + '). Отвечаю встроенным офлайн-движком.*\n\n' + reply.text;
        reply.tools = ['ollama:offline'].concat(reply.tools || []);
        toast('Ollama недоступна — отвечает встроенный движок', 'info');
      }
    } else if (useWllama) {
      try {
        var lastPaint = 0;
        reply = await askWllama(chat, function (status) { setPendingStatus(asst, idx, status); }, function (partial) {
          var now = Date.now();
          if (now - lastPaint < 70) return;
          lastPaint = now;
          asst.text = partial;
          updateStreamingEl(idx, partial);
        });
      } catch (err) {
        if (ui.stopRequested) {
          asst.pending = false; asst.status = ''; asst.text = 'Генерация остановлена.'; asst.tools = ['stopped'];
          finishReply(chat, asst, idx, null);
          return;
        }
        var errMsg = (err && err.message) || 'ошибка модели';
        var fbLocal = E.generate({ prompt: text, modelId: state.model, hasImage: !!imageDataUrl, imageDataUrl: imageDataUrl, history: historyForEngine, lastImage: ui.lastImageMetaModel === state.model ? ui.lastImageMeta : null });
        reply = fbLocal;
        var llmNotice = location.protocol === 'file:'
          ? '*Локальная LLM недоступна: модели Qwen2.5 14B, Coder 7B, 7B, 3B и 1.5B работают только при запуске через site/LUMINA-LLM.bat (локальный сервер). Отвечаю встроенным офлайн-движком.*\n\n'
          : '*Локальная LLM недоступна (' + errMsg + '). Проверьте папку site/llm и повторите запрос. Отвечаю встроенным офлайн-движком.*\n\n';
        reply.text = llmNotice + reply.text;
        reply.tools = ['wllama:offline'].concat(reply.tools || []);
        toast('Локальная LLM недоступна — отвечает встроенный движок', 'info');
      }
    } else {
      if (state.settings.provider === 'ollama' && !state.settings.ollamaModel) {
        toast('Модель Ollama не выбрана — отвечает встроенный движок', 'info');
      }
      if (state.settings.provider === 'wllama' && imageDataUrl) {
        toast('Локальная LLM не разбирает изображения — отвечает встроенный движок', 'info');
      }
      try {
        reply = E.generate({ prompt: text, modelId: state.model, hasImage: !!imageDataUrl, imageDataUrl: imageDataUrl, history: historyForEngine, lastImage: ui.lastImageMetaModel === state.model ? ui.lastImageMeta : null });
      } catch (err) {
        reply = { text: 'Не удалось обработать запрос: ' + (err && err.message ? err.message : 'неизвестная ошибка') + '.', tools: ['error'] };
      }
    }
    asst.pending = false;
    asst.status = '';
    asst.tools = reply.tools || [];
    var full = reply.text || '';
    if (ui.stopRequested) {
      asst.text = 'Генерация остановлена.';
      finishReply(chat, asst, idx, null);
      return;
    }
    // переключаем пузырь на markdown и печатаем
    if (reply.streamed) {
      asst.text = full;
      refreshMessageEl(asst, idx);
    } else {
      asst.text = '';
      refreshMessageEl(asst, idx);
      await streamText(asst, idx, full);
    }
    if (ui.stopRequested && asst.text.length < full.length) {
      asst.text = asst.text.replace(/\s+$/, '') + ' …';
      asst.tools = ['stopped'];
      finishReply(chat, asst, idx, null);
      return;
    }
    asst.text = full;
    finishReply(chat, asst, idx, reply);
  }

  function finishReply(chat, asst, idx, reply) {
    if (reply) {
      if (reply.image) {
        asst.image = reply.image;
        asst.imageMeta = reply.imageMeta || null;
        if (reply.imageMeta) {
          ui.lastImageMetaModel = asst.model;
          ui.lastImageMeta = { prompt: reply.imageMeta.prompt, style: reply.imageMeta.style, variation: reply.imageMeta.variation || 0 };
        }
      }
    }
    asst.pending = false;
    asst.ts = Date.now();
    chat.updatedAt = Date.now();
    refreshMessageEl(asst, idx);
    ui.busy = false; ui.stopRequested = false; setBusyUI(false);
    updateInspectorStats();
    renderRecent();
    saveState();
    scrollBottom(false);
    if (reply && reply.action) handleAction(reply.action);
  }

  function handleAction(action) {
    if (!action) return;
    if (action.type === 'open-proc') {
      setView('studio');
      switchStudioTab('proc');
      if (action.dataUrl) loadProcFromDataURL(action.dataUrl, 'image-from-chat.png');
      else if (!ui.proc) toast('Загрузите фото или возьмите демо-снимок', 'info');
    } else if (action.type === 'switch-model') {
      setModel(action.model, true);
    }
  }

  // ---------------- attach in chat ----------------
  function renderAttachPreview() {
    var box = $('#attach-preview');
    if (!ui.pendingImage) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<img class="attach-thumb" src="' + ui.pendingImage.dataUrl + '" alt="Прикреплённое изображение">' +
      '<span class="attach-name">' + esc(ui.pendingImage.name) + '</span>' +
      '<button type="button" class="attach-remove" id="attach-remove" aria-label="Убрать изображение">' + ico('close') + '</button>';
  }
  function handleChatFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('Нужен файл изображения (JPG, PNG, WebP)', 'err'); return; }
    if (file.size > 8 * 1024 * 1024) { toast('Файл слишком большой — максимум 8 МБ', 'err'); return; }
    readFileAsDataURL(file, function (url) {
      ui.pendingImage = { dataUrl: url, name: file.name };
      renderAttachPreview();
      $('#prompt').focus();
      toast('Изображение прикреплено. Отправьте сообщение или опишите, что с ним сделать', 'ok');
    });
  }

  // ---------------- chat events ----------------
  function bindChat() {
    var form = $('#composer');
    var input = $('#prompt');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (ui.busy) { stopGeneration(); return; }
      sendPrompt();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!ui.busy) sendPrompt();
      }
      if (e.key === 'Escape' && ui.busy) { e.preventDefault(); stopGeneration(); }
    });
    input.addEventListener('input', function () { autoGrow(input); });
    $('#attach-btn').addEventListener('click', function () { $('#chat-file').click(); });
    $('#chat-file').addEventListener('change', function () {
      if (this.files && this.files[0]) handleChatFile(this.files[0]);
      this.value = '';
    });
    $$('.mini-chip', form).forEach(function (chip) {
      chip.addEventListener('click', function () {
        input.value = chip.dataset.fill || '';
        input.focus(); autoGrow(input);
        try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
      });
    });
    $('#attach-preview').addEventListener('click', function (e) {
      if (e.target.closest('#attach-remove')) { ui.pendingImage = null; renderAttachPreview(); }
    });
    $('#suggest-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('.suggest');
      if (!btn) return;
      if (btn.dataset.action === 'studio-demo') {
        setView('studio'); switchStudioTab('proc'); loadProcDemo();
      } else if (btn.dataset.prompt) {
        sendPrompt(btn.dataset.prompt);
      }
    });
    $('#messages').addEventListener('click', onMessagesClick);
    $('#quick-export').addEventListener('click', exportActiveChatMarkdown);
  }
  function autoGrow(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(160, ta.scrollHeight) + 'px';
  }

  function onMessagesClick(e) {
    var copyCodeBtn = e.target.closest('[data-copy-code]');
    if (copyCodeBtn) {
      var block = copyCodeBtn.closest('.codeblock');
      var codeEl = block && block.querySelector('code');
      if (codeEl) {
        copyText(codeEl.textContent);
        var old = copyCodeBtn.innerHTML;
        copyCodeBtn.innerHTML = ico('check') + 'Готово';
        setTimeout(function () { copyCodeBtn.innerHTML = old; }, 1400);
      }
      return;
    }
    var openCodeBtn = e.target.closest('[data-open-code]');
    if (openCodeBtn) {
      var b2 = openCodeBtn.closest('.codeblock');
      if (b2) { var code2 = b2.querySelector('code'); openCodeInStudio(b2.dataset.lang || 'python', code2 ? code2.textContent : ''); }
      return;
    }
    var actBtn = e.target.closest('[data-action]');
    if (!actBtn) return;
    var chat = activeChat(); if (!chat) return;
    var idx = parseInt(actBtn.dataset.idx, 10);
    var msg = chat.messages[idx];
    if (!msg) return;
    var act = actBtn.dataset.action;
    if (act === 'copy-msg') copyText(msg.text || '');
    else if (act === 'download-image' && msg.image) {
      var ext = msg.image.indexOf('image/png') === 0 ? 'png' : 'jpg';
      downloadUrl(msg.image, 'lumina-image-' + Date.now() + '.' + ext);
    } else if (act === 'edit-image' && msg.image) {
      setView('studio'); switchStudioTab('proc'); loadProcFromDataURL(msg.image, 'image-from-chat.jpg');
    }
  }

  function exportActiveChatMarkdown() {
    var chat = activeChat();
    if (!chat || !chat.messages.length) { toast('Нет активного диалога для экспорта', 'info'); return; }
    var lines = ['# ' + chat.title, '', 'Профиль: ' + modelTitle(chat.model) + ' · Дата: ' + new Date(chat.updatedAt).toLocaleString('ru-RU'), ''];
    chat.messages.forEach(function (m) {
      lines.push('## ' + (m.role === 'user' ? 'Пользователь' : modelTitle(m.model || chat.model)));
      if (m.text) lines.push(m.text);
      if (m.image) lines.push('', '*[изображение]*');
      lines.push('');
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    downloadUrl(url, 'lumina-chat-' + new Date().toISOString().slice(0, 10) + '.md');
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('Диалог экспортирован в Markdown', 'ok');
  }

  // ---------------- studio: generation ----------------
  function renderStyleGrid() {
    var grid = $('#style-grid');
    grid.innerHTML = A.styles.map(function (s) {
      return '<button type="button" class="style-btn' + (ui.genStyle === s.id ? ' active' : '') + '" data-style="' + s.id + '" aria-pressed="' + (ui.genStyle === s.id) + '">' +
        '<span class="style-swatch" style="background:' + s.swatch + '"></span><span>' + esc(s.name) + '</span></button>';
    }).join('');
  }
  function updateGenPalette() {
    var prompt = $('#gen-prompt').value;
    var parsed = A.parsePrompt(prompt);
    var dots = $$('#gen-palette i');
    var palette = parsed.palette;
    var name = parsed.paletteName;
    if (!palette) {
      palette = A.palettes.violet;
      name = 'авто (по стилю)';
    }
    var accents = palette.length >= 5 ? palette.slice(2) : palette;
    dots.forEach(function (d, i) { d.style.background = accents[i % accents.length]; });
    $('#gen-palette-name').textContent = name;
  }
  function switchStudioTab(tab) {
    var isGen = tab !== 'proc';
    $('#tab-gen').classList.toggle('active', isGen);
    $('#tab-proc').classList.toggle('active', !isGen);
    $('#tab-gen').setAttribute('aria-selected', String(isGen));
    $('#tab-proc').setAttribute('aria-selected', String(!isGen));
    $('#gen-tab').hidden = !isGen;
    $('#proc-tab').hidden = isGen;
  }
  function runStudioGen(prompt, style, ratio, variation, recordHistory) {
    if (ui.genBusy) return;
    ui.genBusy = true;
    var seq = ++ui.genSeq;
    $('#gen-loading').hidden = false;
    $('#gen-btn').disabled = true;
    var delay = state.settings.motion ? 480 : 20;
    setTimeout(function () {
      if (seq !== ui.genSeq) return;
      var res;
      try {
        res = A.generate(prompt, { style: style, ratio: ratio, variation: variation });
      } catch (err) {
        ui.genBusy = false; $('#gen-loading').hidden = true; $('#gen-btn').disabled = false;
        toast('Ошибка генератора: ' + (err && err.message ? err.message : 'неизвестно'), 'err');
        return;
      }
      var cv = $('#gen-canvas');
      cv.width = res.width; cv.height = res.height;
      cv.getContext('2d').drawImage(res.canvas, 0, 0);
      cv.hidden = false;
      $('#gen-empty').hidden = true;
      var dataUrl = res.canvas.toDataURL('image/png');
      var id = uid();
      ui.genCurrent = {
        id: id, prompt: prompt, requestedStyle: style, style: res.style, styleName: res.styleName, ratio: ratio,
        variation: variation, width: res.width, height: res.height, dataUrl: dataUrl, canvas: res.canvas
      };
      ui.genVar = variation;
      ui.genPromptBase = prompt;
      $('#gen-meta').textContent = res.width + '×' + res.height + ' · ' + res.styleName + ' · вариация ' + (variation + 1);
      ['gen-variation', 'gen-download', 'gen-to-chat'].forEach(function (idb) { $('#' + idb).disabled = false; });
      if (recordHistory !== false) {
        var thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = 120; thumbCanvas.height = 120;
        var tctx = thumbCanvas.getContext('2d');
        tctx.drawImage(res.canvas, 0, 0, 120, 120);
        ui.genHistory.unshift({ id: id, prompt: prompt, style: style, ratio: ratio, variation: variation, thumb: thumbCanvas.toDataURL('image/jpeg', 0.75) });
        if (ui.genHistory.length > 12) ui.genHistory.length = 12;
        renderGenHistory();
      }
      ui.genBusy = false;
      $('#gen-loading').hidden = true;
      $('#gen-btn').disabled = false;
      toast('Изображение готово: ' + res.styleName, 'ok');
    }, delay);
  }
  function renderGenHistory() {
    var box = $('#gen-history');
    if (!ui.genHistory.length) { box.innerHTML = ''; return; }
    box.innerHTML = ui.genHistory.map(function (h) {
      return '<button type="button" class="var-thumb' + (ui.genCurrent && ui.genCurrent.id === h.id ? ' active' : '') + '" data-var="' + h.id + '" title="' + esc(h.prompt) + '" aria-label="Открыть вариант: ' + esc(h.prompt) + '"><img src="' + h.thumb + '" alt=""></button>';
    }).join('');
  }
  function startStudioGenerate() {
    var prompt = $('#gen-prompt').value.trim();
    if (!prompt) { toast('Опишите изображение — например, «неоновый закат над океаном»', 'info'); $('#gen-prompt').focus(); return; }
    if (prompt !== ui.genPromptBase) ui.genVar = 0;
    runStudioGen(prompt, ui.genStyle, ui.genRatio, 0, true);
  }
  function genVariation() {
    var cur = ui.genCurrent; if (!cur || ui.genBusy) return;
    runStudioGen(cur.prompt, cur.style, cur.ratio, ui.genVar + 1, true);
  }
  function genToChat() {
    var cur = ui.genCurrent; if (!cur) return;
    var chat = ensureChat();
    var jpeg = cur.canvas.toDataURL('image/jpeg', 0.88);
    chat.messages.push({ id: uid(), role: 'user', text: 'Сгенерировано в студии: «' + cur.prompt + '»', ts: Date.now() });
    chat.messages.push({
      id: uid(), role: 'assistant', model: state.model, ts: Date.now(),
      text: 'Изображение из студии.\n\n**Стиль:** ' + cur.styleName + ' · **формат:** ' + cur.width + '×' + cur.height + ' · **палитра:** по промпту.',
      image: jpeg, imageMeta: { prompt: cur.prompt, style: cur.style, variation: cur.variation }, tools: ['art-engine', cur.style]
    });
    if (!chat.title || chat.title === 'Новый диалог') chat.title = makeTitle('Изображение: ' + cur.prompt);
    chat.updatedAt = Date.now();
    saveNow();
    setView('chat'); renderMessagesAll(); renderRecent(); scrollBottom(true);
    toast('Изображение добавлено в чат', 'ok');
  }

  // ---------------- studio: processing ----------------
  function defaultProcFilters() {
    return { brightness: 100, contrast: 100, saturation: 100, hue: 0, blur: 0, sepia: 0, grayscale: 0, invert: false, vignette: 0, grain: 0 };
  }
  function getProcNoise() {
    if (ui.procNoise) return ui.procNoise;
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(128, 128);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.floor(Math.random() * 255);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 70;
    }
    ctx.putImageData(img, 0, 0);
    ui.procNoise = c;
    return c;
  }
  function outText(key, val) {
    if (key === 'hue') return val + '°';
    if (key === 'blur') return val + ' px';
    return val + '%';
  }
  function resetProc(keepGeometry, silent) {
    var p = ui.proc; if (!p) return;
    Object.assign(p, defaultProcFilters());
    if (!keepGeometry) {
      p.rotate = 0; p.flipH = false; p.flipV = false;
      p.w = p.initW; p.h = p.initH;
    }
    syncProcUI();
    renderProc();
    if (!silent) toast('Настройки сброшены', 'info');
  }
  function loadProcFromDataURL(dataUrl, name) {
    var img = new Image();
    img.onload = function () {
      var maxSide = 2048;
      var scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      var w0 = Math.max(16, Math.round(img.naturalWidth * scale));
      var h0 = Math.max(16, Math.round(img.naturalHeight * scale));
      var p = defaultProcFilters();
      p.img = img; p.name = name || 'photo';
      p.origW = img.naturalWidth; p.origH = img.naturalHeight;
      p.initW = w0; p.initH = h0; p.w = w0; p.h = h0;
      p.lock = true; p.rotate = 0; p.flipH = false; p.flipV = false;
      p.format = 'image/png'; p.quality = 0.92;
      ui.proc = p;
      $('#proc-file-name').textContent = 'Фото загружено · заменить';
      $('#proc-controls').hidden = false;
      $('#proc-empty').hidden = true;
      $('#proc-canvas').hidden = false;
      ['proc-reset', 'proc-download', 'proc-to-chat'].forEach(function (id) { $('#' + id).disabled = false; });
      syncProcUI();
      renderProc();
      var cv = $('#proc-canvas');
      cv.scrollIntoView({ block: 'nearest', behavior: state.settings.motion ? 'smooth' : 'auto' });
    };
    img.onerror = function () { toast('Не удалось открыть изображение', 'err'); };
    img.src = dataUrl;
  }
  function syncProcUI() {
    var p = ui.proc; if (!p) return;
    $$('#proc-controls input[type=range][data-key]').forEach(function (el) {
      var key = el.dataset.key;
      el.value = p[key];
      var out = $('#proc-controls output[data-out="' + key + '"]');
      if (out) out.textContent = outText(key, p[key]);
    });
    $('#chk-invert').checked = !!p.invert;
    $('#proc-w').value = p.w;
    $('#proc-h').value = p.h;
    $('#proc-lock').checked = !!p.lock;
    $('#proc-format').value = p.format;
    $('#proc-quality').value = Math.round(p.quality * 100);
    $('#proc-quality-val').textContent = Math.round(p.quality * 100);
  }
  function renderProc() {
    var p = ui.proc; if (!p || !p.img) return;
    var w = clamp(Math.round(p.w) || 1, 16, 4096), h = clamp(Math.round(p.h) || 1, 16, 4096);
    p.w = w; p.h = h;
    var cv = $('#proc-canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (p.format !== 'image/png') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); }
    var filter = 'brightness(' + p.brightness + '%) contrast(' + p.contrast + '%) saturate(' + p.saturation + '%) hue-rotate(' + p.hue + 'deg) sepia(' + p.sepia + '%) grayscale(' + p.grayscale + '%) invert(' + (p.invert ? 100 : 0) + '%)';
    if (p.blur > 0) filter += ' blur(' + p.blur + 'px)';
    ctx.save();
    ctx.filter = filter;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(p.rotate * Math.PI / 180);
    ctx.scale(p.flipH ? -1 : 1, p.flipV ? -1 : 1);
    var pad = p.blur > 0 ? p.blur * 2 : 0;
    if (p.rotate % 180 !== 0) ctx.drawImage(p.img, -h / 2 - pad, -w / 2 - pad, h + pad * 2, w + pad * 2);
    else ctx.drawImage(p.img, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
    ctx.restore();
    if (p.vignette > 0) {
      var vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,' + (p.vignette / 100 * 0.85) + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    }
    if (p.grain > 0) {
      ctx.save();
      ctx.globalAlpha = p.grain / 100 * 0.55;
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = ctx.createPattern(getProcNoise(), 'repeat');
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    var fmtLabel = p.format === 'image/png' ? 'PNG' : p.format === 'image/jpeg' ? 'JPEG' : 'WebP';
    $('#proc-meta').textContent = w + ' × ' + h + ' px · ' + fmtLabel + ' · ' + p.name;
  }
  function loadProcDemo() {
    try {
      var res = A.generate('закат над океаном, золотые и розовые оттенки, горы на горизонте', { style: 'sunset', ratio: '16:9', variation: 3 });
      loadProcFromDataURL(res.canvas.toDataURL('image/jpeg', 0.92), 'demo-sunset.jpg');
      toast('Демо-снимок загружен — двигайте ползунки', 'ok');
    } catch (e) { toast('Не удалось создать демо-снимок', 'err'); }
  }
  function procDownload() {
    var p = ui.proc; if (!p) return;
    var cv = $('#proc-canvas');
    var mime = p.format;
    var url;
    try { url = cv.toDataURL(mime, p.quality); }
    catch (e) { url = cv.toDataURL('image/png'); mime = 'image/png'; }
    var ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    downloadUrl(url, 'lumina-photo-' + Date.now() + '.' + ext);
    toast('Фото сохранено', 'ok');
  }
  function procToChat() {
    var p = ui.proc; if (!p) return;
    var cv = $('#proc-canvas');
    var jpeg = cv.toDataURL('image/jpeg', 0.9);
    var chat = ensureChat();
    chat.messages.push({ id: uid(), role: 'user', text: 'Обработано в студии: ' + p.name, ts: Date.now() });
    chat.messages.push({
      id: uid(), role: 'assistant', model: state.model, ts: Date.now(),
      text: 'Фото **' + p.name + '** обработано в студии.\n\n**Размер:** ' + p.w + '×' + p.h + ' px · **формат:** ' + (p.format === 'image/png' ? 'PNG' : p.format === 'image/jpeg' ? 'JPEG' : 'WebP') + '.\n\nФильтры применены локально в браузере.',
      image: jpeg, tools: ['image-lab', 'local']
    });
    if (!chat.title || chat.title === 'Новый диалог') chat.title = makeTitle('Фото: ' + p.name);
    chat.updatedAt = Date.now();
    saveNow();
    setView('chat'); renderMessagesAll(); renderRecent(); scrollBottom(true);
    toast('Фото добавлено в чат', 'ok');
  }

  function bindStudio() {
    renderStyleGrid();
    updateGenPalette();
    $('#style-grid').addEventListener('click', function (e) {
      var b = e.target.closest('.style-btn'); if (!b) return;
      ui.genStyle = b.dataset.style;
      renderStyleGrid();
    });
    $('#ratio-seg').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn'); if (!b) return;
      ui.genRatio = b.dataset.ratio;
      $$('.seg-btn', $('#ratio-seg')).forEach(function (x) { x.classList.toggle('active', x === b); });
    });
    $('#gen-prompt').addEventListener('input', updateGenPalette);
    $('#gen-lucky').addEventListener('click', function () {
      var list = E.luckyPrompts;
      var p = list[Math.floor(Math.random() * list.length)];
      $('#gen-prompt').value = p;
      updateGenPalette();
      $('#gen-prompt').focus();
    });
    $('#gen-btn').addEventListener('click', startStudioGenerate);
    $('#gen-variation').addEventListener('click', genVariation);
    $('#gen-download').addEventListener('click', function () {
      if (!ui.genCurrent) return;
      downloadUrl(ui.genCurrent.dataUrl, 'lumina-' + ui.genCurrent.style + '-' + Date.now() + '.png');
      toast('PNG сохранён', 'ok');
    });
    $('#gen-to-chat').addEventListener('click', genToChat);
    $('#gen-history').addEventListener('click', function (e) {
      var b = e.target.closest('.var-thumb'); if (!b || ui.genBusy) return;
      var h; ui.genHistory.forEach(function (x) { if (x.id === b.dataset.var) h = x; });
      if (!h) return;
      $('#gen-prompt').value = h.prompt; updateGenPalette();
      ui.genVar = h.variation;
      runStudioGen(h.prompt, h.style, h.ratio, h.variation, false);
    });
    $('#tab-gen').addEventListener('click', function () { switchStudioTab('gen'); });
    $('#tab-proc').addEventListener('click', function () { switchStudioTab('proc'); });

    // proc controls
    $$('#proc-controls input[type=range][data-key]').forEach(function (el) {
      el.addEventListener('input', function () {
        var p = ui.proc; if (!p) return;
        var key = el.dataset.key;
        var val = parseFloat(el.value);
        p[key] = val;
        var out = $('#proc-controls output[data-out="' + key + '"]');
        if (out) out.textContent = outText(key, val);
        renderProc();
      });
    });
    $('#chk-invert').addEventListener('change', function () {
      if (!ui.proc) return; ui.proc.invert = this.checked; renderProc();
    });
    $('#proc-rotate').addEventListener('click', function () {
      var p = ui.proc; if (!p) return;
      p.rotate = (p.rotate + 90) % 360;
      var tmp = p.w; p.w = p.h; p.h = tmp;
      $('#proc-w').value = p.w; $('#proc-h').value = p.h;
      renderProc();
    });
    $('#proc-fliph').addEventListener('click', function () { if (!ui.proc) return; ui.proc.flipH = !ui.proc.flipH; renderProc(); });
    $('#proc-flipv').addEventListener('click', function () { if (!ui.proc) return; ui.proc.flipV = !ui.proc.flipV; renderProc(); });
    $('#proc-w').addEventListener('change', function () {
      var p = ui.proc; if (!p) return;
      var w = clamp(parseInt(this.value, 10) || p.w, 16, 4096);
      var ratio = p.h / p.w;
      p.w = w;
      if (p.lock) p.h = clamp(Math.round(w * ratio), 16, 4096);
      this.value = p.w; $('#proc-h').value = p.h;
      renderProc();
    });
    $('#proc-h').addEventListener('change', function () {
      var p = ui.proc; if (!p) return;
      var h = clamp(parseInt(this.value, 10) || p.h, 16, 4096);
      var ratio = p.w / p.h;
      p.h = h;
      if (p.lock) p.w = clamp(Math.round(h * ratio), 16, 4096);
      this.value = p.h; $('#proc-w').value = p.w;
      renderProc();
    });
    $('#proc-lock').addEventListener('change', function () { if (ui.proc) ui.proc.lock = this.checked; });
    $('#proc-format').addEventListener('change', function () { if (!ui.proc) return; ui.proc.format = this.value; renderProc(); });
    $('#proc-quality').addEventListener('input', function () {
      $('#proc-quality-val').textContent = this.value;
      if (ui.proc) ui.proc.quality = clamp(parseInt(this.value, 10) || 92, 50, 100) / 100;
    });
    $('#proc-reset').addEventListener('click', function () { resetProc(false); });
    $('#proc-download').addEventListener('click', procDownload);
    $('#proc-to-chat').addEventListener('click', procToChat);
    $('#proc-demo').addEventListener('click', function (e) { e.stopPropagation(); loadProcDemo(); });
    var drop = $('#proc-drop');
    drop.addEventListener('click', function (e) { if (!e.target.closest('#proc-demo')) $('#proc-file').click(); });
    drop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { if (e.target === drop) { e.preventDefault(); $('#proc-file').click(); } }
    });
    $('#proc-file').addEventListener('change', function () {
      if (this.files && this.files[0]) handleProcFile(this.files[0]);
      this.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('drag'); });
    });
    ['dragleave', 'dragend'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('drag'); });
    });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) handleProcFile(e.dataTransfer.files[0]);
    });
    $('#proc-stage').addEventListener('dragover', function (e) { e.preventDefault(); });
    $('#proc-stage').addEventListener('drop', function (e) {
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) handleProcFile(e.dataTransfer.files[0]);
    });
  }
  function handleProcFile(file) {
    if (!/^image\//.test(file.type)) { toast('Нужен файл изображения (JPG, PNG, WebP)', 'err'); return; }
    if (file.size > 15 * 1024 * 1024) { toast('Файл слишком большой — максимум 15 МБ', 'err'); return; }
    readFileAsDataURL(file, function (url) {
      loadProcFromDataURL(url, file.name);
      switchStudioTab('proc');
    });
  }

  // ---------------- code studio ----------------
  function renderLangGrid() {
    var grid = $('#lang-grid');
    grid.innerHTML = C.languages.map(function (l) {
      return '<button type="button" class="lang-btn' + (ui.codeLang === l.id ? ' active' : '') + '" data-lang="' + l.id + '" aria-pressed="' + (ui.codeLang === l.id) + '" title="' + esc(l.name) + '">' + esc(l.name) + '</button>';
    }).join('');
  }
  function renderTaskChips() {
    var box = $('#task-chips');
    box.innerHTML = C.taskPresets.map(function (t) {
      return '<button type="button" class="task-chip" data-task-id="' + t.id + '" data-prompt="' + esc(t.prompt) + '">' + esc(t.label) + '</button>';
    }).join('');
  }
  function updateEditorMeta() {
    $('#editor-filename').textContent = state.code.filename || 'main.py';
    $('#editor-lang').textContent = state.code.langName || 'Python';
    var meta = C.findLang(state.code.lang || 'python');
    var canRun = meta.run === 'js' || meta.run === 'html';
    $('#run-btn').hidden = !canRun;
  }
  function syncEditorScroll() {
    var ta = $('#code-editor'), pre = $('#code-highlight'), gutter = $('#gutter');
    if (!ta || !pre) return;
    pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft;
    gutter.scrollTop = ta.scrollTop;
  }
  function syncEditor() {
    var ta = $('#code-editor');
    var code = ta.value;
    var lang = state.code.lang || 'python';
    var hl = $('#code-highlight code');
    hl.innerHTML = E.highlight(code, lang) + '\n';
    var lines = code.split('\n').length;
    var nums = [];
    for (var i = 1; i <= lines; i++) nums.push(i);
    $('#gutter').textContent = nums.join('\n');
    syncEditorScroll();
  }
  function setEditorCode(langId, code, filename, langName) {
    state.code.lang = langId;
    state.code.code = code;
    state.code.filename = filename || C.findLang(langId).filename;
    state.code.langName = langName || C.findLang(langId).name;
    ui.codeLang = langId;
    renderLangGrid();
    $('#code-editor').value = code;
    updateEditorMeta();
    syncEditor();
    hideRun();
  }
  function generateCodeInStudio(presetPrompt) {
    var taskInput = $('#code-task');
    if (presetPrompt != null) taskInput.value = presetPrompt;
    var task = taskInput.value.trim() || 'Привет, мир';
    var langId = ui.codeLang || 'python';
    var res = C.generate(langId, task);
    state.code.task = task;
    setEditorCode(res.lang, res.code, res.filename, res.langName);
    saveNow();
    toast(res.isSkeleton ? 'Собрана стартовая заготовка: ' + res.langName : 'Код готов: ' + res.langName + ' · ' + res.taskLabel, res.isSkeleton ? 'info' : 'ok');
  }
  function openCodeInStudio(langId, code) {
    var meta = C.findLang(langId);
    setEditorCode(meta.id, code, meta.filename, meta.name);
    $('#code-task').value = '';
    setView('code');
    saveNow();
    toast('Код открыт в Код-студии', 'ok');
    syncEditorScroll();
  }
  function hideRun() {
    $('#run-panel').hidden = true;
    var host = $('#run-host'); if (host) { host.hidden = true; host.innerHTML = ''; }
  }
  function jsRunnerDoc(code) {
    var safe = String(code).replace(/<\/script/gi, '<\\/script');
    var head = '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>html,body{margin:0;background:#070912;color:#dfe4f4;font:12.5px/1.65 ui-monospace,Consolas,monospace}body{padding:12px 14px}#out{white-space:pre-wrap;word-break:break-word}.err{color:#ff8f8f}.warn{color:#ffcf7a}.info{color:#7fd7ff}</style></head><body><div id="out"></div>' + OPEN_SCRIPT;
    var runtime = [
      '(function(){',
      'var out=document.getElementById("out");',
      'function line(kind,text){var d=document.createElement("div");d.className=kind==="error"?"err":kind==="warn"?"warn":kind==="info"?"info":"";d.textContent=text;out.appendChild(d);}',
      'function fmt(a){var parts=[];for(var i=0;i<a.length;i++){var x=a[i];try{parts.push(typeof x==="object"&&x!==null?JSON.stringify(x,null,2):String(x));}catch(e){parts.push(String(x));}}return parts.join(" ");}',
      'var orig={log:"log",info:"info",warn:"warn",error:"error"};',
      '["log","info","warn","error"].forEach(function(k){console[k]=function(){var args=Array.prototype.slice.call(arguments);line(k==="error"?"error":k, (k==="error"?"Ошибка: ":k==="warn"?"Предупреждение: ":"")+fmt(args));};});',
      'window.onerror=function(m,s,l){line("error","Ошибка: "+m+" (строка "+l+")");return true;};',
      'try{'
    ].join('\n');
    var tail = '\n}catch(e){line("error","Ошибка: "+(e&&e.message?e.message:String(e)));}\n})();' + CLOSE_SCRIPT + '</body></html>';
    return head + runtime + '\n' + safe + tail;
  }
  function runCode() {
    var lang = state.code.lang;
    var code = $('#code-editor').value;
    var meta = C.findLang(lang);
    if (meta.run !== 'js' && meta.run !== 'html') return;
    var panel = $('#run-panel'), host = $('#run-host');
    panel.hidden = false;
    host.hidden = false;
    host.innerHTML = '';
    var frame = document.createElement('iframe');
    frame.className = 'run-frame';
    frame.setAttribute('sandbox', 'allow-scripts');
    if (meta.run === 'js') {
      frame.title = 'Консоль JavaScript';
      frame.srcdoc = jsRunnerDoc(code);
    } else {
      frame.title = 'Предпросмотр HTML';
      frame.srcdoc = code;
    }
    host.appendChild(frame);
  }
  function bindCode() {
    renderLangGrid();
    renderTaskChips();
    var ta = $('#code-editor');
    if (!state.code.code) {
      var init = C.generate('python', 'Привет, мир');
      state.code = { lang: 'python', task: '', code: init.code, filename: init.filename, langName: init.langName };
    }
    ui.codeLang = state.code.lang;
    renderLangGrid();
    ta.value = state.code.code;
    updateEditorMeta();
    syncEditor();
    $('#code-task').value = state.code.task || '';
    $('#lang-grid').addEventListener('click', function (e) {
      var b = e.target.closest('.lang-btn'); if (!b) return;
      ui.codeLang = b.dataset.lang;
      renderLangGrid();
      var meta = C.findLang(ui.codeLang);
      toast('Язык: ' + meta.name + ' — нажмите «Сгенерировать код»', 'info');
    });
    var PRESET_LANG = { query: 'sql', stats: 'r', backup: 'bash', page: 'html' };
    $('#task-chips').addEventListener('click', function (e) {
      var b = e.target.closest('.task-chip'); if (!b) return;
      var id = b.dataset.taskId;
      if (PRESET_LANG[id]) { ui.codeLang = PRESET_LANG[id]; renderLangGrid(); }
      generateCodeInStudio(b.dataset.prompt);
    });
    $('#code-gen-btn').addEventListener('click', function () { generateCodeInStudio(null); });
    ta.addEventListener('input', function () {
      state.code.code = ta.value;
      syncEditor();
      clearTimeout(ui.saveCodeTimer);
      ui.saveCodeTimer = setTimeout(saveState, 400);
    });
    ta.addEventListener('scroll', syncEditorScroll);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        var start = ta.selectionStart, end = ta.selectionEnd;
        ta.value = ta.value.slice(0, start) + '    ' + ta.value.slice(end);
        ta.selectionStart = ta.selectionEnd = start + 4;
        state.code.code = ta.value;
        syncEditor();
      }
    });
    $('#copy-code-btn').addEventListener('click', function () { copyText(ta.value); });
    $('#download-code-btn').addEventListener('click', function () {
      var blob = new Blob([ta.value], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      downloadUrl(url, state.code.filename || 'code.txt');
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('Файл скачан: ' + (state.code.filename || 'code.txt'), 'ok');
    });
    $('#run-btn').addEventListener('click', runCode);
    $('#run-close').addEventListener('click', hideRun);
    $('#code-to-chat-btn').addEventListener('click', function () {
      var chat = ensureChat();
      var lang = state.code.lang || 'python';
      var meta = C.findLang(lang);
      var code = ta.value;
      chat.messages.push({ id: uid(), role: 'user', text: 'Код из студии: ' + (state.code.filename || 'code'), ts: Date.now() });
      chat.messages.push({
        id: uid(), role: 'assistant', model: state.model, ts: Date.now(),
        text: 'Код из Код-студии на **' + meta.name + '**.\n\n```' + lang + '\n' + code + '\n```',
        tools: ['code-studio', meta.name]
      });
      if (!chat.title || chat.title === 'Новый диалог') chat.title = makeTitle('Код: ' + (state.code.filename || meta.name));
      chat.updatedAt = Date.now();
      saveNow();
      setView('chat'); renderMessagesAll(); renderRecent(); scrollBottom(true);
    });
  }

  // ---------------- history view ----------------
  function renderHistory() {
    var grid = $('#history-grid');
    var q = (ui.historyQuery || '').trim().toLowerCase();
    var chats = state.chats.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    if (q) {
      chats = chats.filter(function (c) {
        if ((c.title || '').toLowerCase().indexOf(q) !== -1) return true;
        return c.messages.some(function (m) { return (m.text || '').toLowerCase().indexOf(q) !== -1; });
      });
    }
    if (!chats.length) {
      grid.innerHTML = '<div class="history-empty">' + ico('history') + '<strong>' + (state.chats.length ? 'Ничего не найдено' : 'История пока пуста') + '</strong><span>' + (state.chats.length ? 'Попробуйте изменить поисковый запрос.' : 'Начните диалог в чате — он появится здесь и сохранится локально.') + '</span></div>';
      return;
    }
    grid.innerHTML = chats.map(function (c) {
      var m = E.MODELS[c.model] || E.MODELS.astra;
      var firstUser = '';
      for (var i = 0; i < c.messages.length; i++) if (c.messages[i].role === 'user' && c.messages[i].text) { firstUser = c.messages[i].text; break; }
      return '<div class="history-card" role="button" tabindex="0" data-chat="' + c.id + '" aria-label="Открыть диалог: ' + esc(c.title) + '">' +
        '<div class="hc-top"><span class="hc-model"><i style="background:' + m.accent + '"></i>' + esc(modelTitle(c.model)) + '</span><span class="hc-date">' + fmtDate(c.updatedAt) + '</span></div>' +
        '<h3 class="hc-title">' + esc(c.title) + '</h3>' +
        '<p class="hc-preview">' + esc(firstUser || 'Диалог') + '</p>' +
        '<div class="hc-foot"><span>' + c.messages.length + ' сообщ.</span><button type="button" class="hc-del" data-del-chat="' + c.id + '" aria-label="Удалить диалог" title="Удалить">' + ico('trash') + '</button></div></div>';
    }).join('');
  }
  function openChat(id) {
    if (ui.busy) stopGeneration();
    state.activeChatId = id;
    renderRecent();
    setView('chat');
    renderMessagesAll();
    scrollBottom(true);
    saveState();
  }
  async function deleteChat(id) {
    var c = state.chats.find(function (x) { return x.id === id; });
    if (!c) return;
    var ok = await askConfirm('Удалить диалог?', 'Диалог «' + c.title + '» будет удалён из локальной истории без возможности восстановления.', 'Удалить');
    if (!ok) return;
    state.chats = state.chats.filter(function (x) { return x.id !== id; });
    if (state.activeChatId === id) state.activeChatId = null;
    saveNow();
    renderRecent(); renderHistory(); renderMessagesAll();
    toast('Диалог удалён', 'ok');
  }
  function bindHistory() {
    $('#history-search').addEventListener('input', function () {
      ui.historyQuery = this.value;
      renderHistory();
    });
    $('#history-grid').addEventListener('click', function (e) {
      var del = e.target.closest('[data-del-chat]');
      if (del) { e.stopPropagation(); deleteChat(del.dataset.delChat); return; }
      var card = e.target.closest('.history-card');
      if (card) openChat(card.dataset.chat);
    });
    $('#history-grid').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.history-card');
      if (card && e.target === card) { e.preventDefault(); openChat(card.dataset.chat); }
    });
  }

  // ---------------- settings ----------------
  function renderSettingsModels() {
    var box = $('#settings-models'); if (!box) return;
    box.innerHTML = E.MODEL_ORDER.map(function (id) {
      var m = E.MODELS[id];
      var active = state.model === id;
      return '<button type="button" class="profile-btn' + (active ? ' active' : '') + '" data-model="' + id + '" aria-pressed="' + active + '">' +
        '<span class="orb orb-xs" aria-hidden="true" style="--acc:' + m.accent + ';--acc-2:' + m.accent2 + ';--acc-rgb:' + m.rgb + '"><span class="orb-glow"></span><span class="orb-body"></span></span>' +
        '<span class="pb-body"><strong>' + esc(modelTitle(id)) + ' · ' + esc(m.tagline) + '</strong><small>' + esc(m.desc) + '</small></span>' +
        '<span class="pb-check">' + ico('check') + '</span></button>';
    }).join('');
  }
  function syncSettingsUI() {
    if (['builtin', 'ollama', 'wllama'].indexOf(state.settings.provider) === -1) state.settings.provider = 'builtin';
    $$('input[name="provider"]').forEach(function (r) { r.checked = r.value === state.settings.provider; });
    $('#ollama-box').hidden = state.settings.provider !== 'ollama';
    var wbox = $('#wllama-box');
    if (wbox) wbox.hidden = state.settings.provider !== 'wllama';
    var mid = llmModelId();
    var cfg = LLM_MODELS[mid];
    var llmSel = $('#wllama-model');
    if (llmSel) llmSel.value = mid;
    if (!localLlm.loadPromise && !localLlm.busy) {
      if (state.settings.provider === 'wllama' && location.protocol === 'file:') setWllamaStatus('Нужен локальный сервер: site/LUMINA-LLM.bat', 'err');
      else if (localLlm.loaded && localLlm.loadedId === mid) setWllamaStatus('Модель загружена · ' + cfg.label, 'ok');
      else setWllamaStatus('Не загружена — ' + cfg.label + ' (' + cfg.mb + ' МБ) загрузится при первом запросе', '');
    }
    renderLlmInfo();
    $('#set-motion').checked = !!state.settings.motion;
    $('#set-accent').checked = !!state.settings.modelAccent;
    $('#ollama-url').value = state.settings.ollamaUrl || 'http://localhost:11434';
    if (state.settings.ollamaModel) {
      var sel = $('#ollama-model');
      if (!$$('option', sel).some(function (o) { return o.value === state.settings.ollamaModel; })) {
        var opt = document.createElement('option'); opt.value = state.settings.ollamaModel; opt.textContent = state.settings.ollamaModel; sel.appendChild(opt);
      }
      sel.value = state.settings.ollamaModel;
    }
    document.documentElement.classList.toggle('no-motion', !state.settings.motion);
    updateStorageNote();
  }
  function setOllamaStatus(text, cls) {
    var el = $('#ollama-status');
    el.textContent = text;
    el.className = 'ollama-status' + (cls ? ' ' + cls : '');
  }
  async function checkOllama() {
    var url = String($('#ollama-url').value || 'http://localhost:11434').trim().replace(/\/+$/, '');
    state.settings.ollamaUrl = url;
    saveState();
    setOllamaStatus('Проверяю…', '');
    var btn = $('#ollama-check'); btn.disabled = true;
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 4000);
    try {
      var res = await fetch(url + '/api/tags', { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      var models = (data.models || []).map(function (m) { return m.name; }).filter(Boolean);
      var sel = $('#ollama-model');
      if (models.length) {
        sel.innerHTML = models.map(function (name) { return '<option value="' + esc(name) + '">' + esc(name) + '</option>'; }).join('');
        if (state.settings.ollamaModel && models.indexOf(state.settings.ollamaModel) !== -1) sel.value = state.settings.ollamaModel;
        else { sel.value = models[0]; state.settings.ollamaModel = models[0]; }
        saveState();
        setOllamaStatus('Подключено · моделей: ' + models.length, 'ok');
        toast('Ollama подключена: ' + models.length + ' модел(ей)', 'ok');
      } else {
        setOllamaStatus('Ollama отвечает, но моделей нет. Выполните: ollama pull llama3.2', 'err');
      }
    } catch (err) {
      clearTimeout(timer);
      setOllamaStatus('Нет соединения. Запустите Ollama (ollama serve) и проверьте адрес.', 'err');
    }
    btn.disabled = false;
  }
  function exportAllData() {
    var payload = { app: 'LUMINA', version: 1, exportedAt: new Date().toISOString(), state: state };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    downloadUrl(url, 'lumina-data-' + new Date().toISOString().slice(0, 10) + '.json');
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('Данные экспортированы', 'ok');
  }
  function importAllData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var loaded = parsed && parsed.state ? parsed.state : parsed;
        if (!loaded || !Array.isArray(loaded.chats)) throw new Error('неверный формат');
        state = mergeState(defaultState(), loaded);
        if (!state.activeChatId) state.activeChatId = null;
        saveNow();
        ui.codeLang = state.code.lang || 'python';
        $('#code-editor').value = state.code.code || '';
        $('#code-task').value = state.code.task || '';
        updateEditorMeta(); syncEditor(); hideRun();
        applyModel(state.model);
        renderModelSwitch(); renderRecent(); renderMessagesAll(); syncSettingsUI(); renderSettingsModels(); renderHistory();
        setView('chat');
        toast('Данные импортированы: диалогов ' + state.chats.length, 'ok');
      } catch (err) {
        toast('Не удалось импортировать: ' + (err && err.message ? err.message : 'ошибка файла'), 'err');
      }
    };
    reader.readAsText(file);
  }
  async function clearAllData() {
    var ok = await askConfirm('Очистить все данные?', 'Будут удалены все диалоги, настройки и черновик кода в этом браузере. Действие необратимо.', 'Очистить всё');
    if (!ok) return;
    state = defaultState();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { mem = {}; }
    var init = C.generate('python', 'Привет, мир');
    state.code = { lang: 'python', task: '', code: init.code, filename: init.filename, langName: init.langName };
    ui.pendingImage = null; renderAttachPreview();
    ui.genHistory = []; ui.genCurrent = null; renderGenHistory();
    $('#gen-canvas').hidden = true; $('#gen-empty').hidden = false; $('#gen-meta').textContent = 'Готово к работе';
    ['gen-variation', 'gen-download', 'gen-to-chat'].forEach(function (id) { $('#' + id).disabled = true; });
    ui.proc = null; $('#proc-controls').hidden = true; $('#proc-canvas').hidden = true; $('#proc-empty').hidden = false; $('#proc-meta').textContent = 'Фото не выбрано'; $('#proc-file-name').textContent = 'Перетащите фото сюда';
    ['proc-reset', 'proc-download', 'proc-to-chat'].forEach(function (id) { $('#' + id).disabled = true; });
    $('#code-task').value = '';
    setEditorCode('python', init.code, init.filename, init.langName);
    applyModel(state.model);
    syncSettingsUI(); renderSettingsModels();
    renderRecent(); renderMessagesAll(); renderHistory();
    setView('chat');
    saveNow();
    toast('Все данные очищены', 'ok');
  }
  function bindSettings() {
    $$('input[name="provider"]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (!this.checked) return;
        state.settings.provider = this.value;
        $('#ollama-box').hidden = this.value !== 'ollama';
        var wbox = $('#wllama-box');
        if (wbox) wbox.hidden = this.value !== 'wllama';
        saveState();
        if (this.value === 'ollama') {
          setOllamaStatus(state.settings.ollamaModel ? 'Выбрана модель: ' + state.settings.ollamaModel : 'Не проверено', '');
          toast('Ollama: проверьте соединение и выберите модель', 'info');
        } else if (this.value === 'wllama') {
          var mid = llmModelId();
          var cfg = LLM_MODELS[mid];
          if (location.protocol === 'file:') {
            setWllamaStatus('Нужен локальный сервер: site/LUMINA-LLM.bat', 'err');
            toast('Локальная LLM не работает из file:// — запустите site/LUMINA-LLM.bat', 'info');
          } else if (localLlm.loaded && localLlm.loadedId === mid) {
            setWllamaStatus('Модель загружена · ' + cfg.label, 'ok');
            toast('Включена локальная LLM ' + cfg.label, 'ok');
          } else {
            setWllamaStatus('Не загружена — ' + cfg.label + ' (' + cfg.mb + ' МБ) загрузится при первом запросе', '');
            toast('Локальная LLM: ' + cfg.label + ' (' + cfg.mb + ' МБ) загрузится при первом запросе', 'info');
          }
          renderLlmInfo();
        } else {
          toast('Включён встроенный офлайн-движок', 'ok');
        }
      });
    });
    var wllamaModelSel = $('#wllama-model');
    if (wllamaModelSel) {
      wllamaModelSel.addEventListener('change', async function () {
        if (localLlm.loadPromise) {
          toast('Дождитесь окончания загрузки текущей модели', 'info');
          this.value = llmModelId();
          return;
        }
        var mid = LLM_MODELS[this.value] ? this.value : '7b';
        state.settings.llmModel = mid;
        saveState();
        var cfg = LLM_MODELS[mid];
        if (localLlm.busy) {
          toast('Дождитесь окончания ответа или остановите генерацию', 'info');
          return;
        }
        if (localLlm.instance) {
          setWllamaStatus('Выгружаю предыдущую модель…', '');
          await unloadLocalModel();
        }
        if (state.settings.provider === 'wllama') setWllamaStatus('Выбрана ' + cfg.label + ' (' + cfg.mb + ' МБ) — загрузится при первом запросе', '');
        renderLlmInfo();
        toast('Модель локальной LLM: ' + cfg.label, 'ok');
      });
    }
    $('#ollama-check').addEventListener('click', checkOllama);
    $('#ollama-url').addEventListener('change', function () { state.settings.ollamaUrl = this.value.trim(); saveState(); });
    $('#ollama-model').addEventListener('change', function () { state.settings.ollamaModel = this.value; saveState(); });
    var wllamaLoadBtn = $('#wllama-load');
    if (wllamaLoadBtn) {
      wllamaLoadBtn.addEventListener('click', async function () {
        var btn = this;
        btn.disabled = true;
        try {
          var cfg = LLM_MODELS[llmModelId()];
          await loadLocalModel(function (pct) { setWllamaStatus('Загрузка модели ' + cfg.label + ': ' + pct + '%', ''); });
          toast('Локальная модель ' + cfg.label + ' загружена', 'ok');
          renderLlmInfo();
        } catch (err) {
          toast('Не удалось загрузить модель: ' + ((err && err.message) || err), 'err');
        }
        btn.disabled = false;
      });
    }
    $('#set-motion').addEventListener('change', function () {
      state.settings.motion = this.checked;
      document.documentElement.classList.toggle('no-motion', !this.checked);
      saveState();
    });
    $('#set-accent').addEventListener('change', function () {
      state.settings.modelAccent = this.checked;
      applyModel(state.model);
      saveState();
    });
    $('#set-fullscreen').addEventListener('click', toggleFullscreen);
    $('#data-export').addEventListener('click', exportAllData);
    $('#data-import').addEventListener('click', function () { $('#import-file').click(); });
    $('#import-file').addEventListener('change', function () {
      if (this.files && this.files[0]) importAllData(this.files[0]);
      this.value = '';
    });
    $('#data-clear').addEventListener('click', clearAllData);
    $('#settings-models').addEventListener('click', function (e) {
      var b = e.target.closest('.profile-btn'); if (!b) return;
      setModel(b.dataset.model, true);
    });
  }

  // ---------------- fullscreen ----------------
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function notifyParentFullscreen() {
    if (window.parent && window.parent !== window) {
      try { window.parent.postMessage('lumina:fullscreen', '*'); } catch (e) {}
    }
  }
  function toggleFullscreen() {
    var el = document.documentElement;
    if (window.parent && window.parent !== window) {
      notifyParentFullscreen();
      return;
    }
    if (!isFullscreen()) {
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) { toast('Полноэкранный режим недоступен в этом браузере', 'info'); return; }
      try {
        var p = req.call(el);
        if (p && p.catch) p.catch(function () { toast('Браузер не разрешил полноэкранный режим', 'info'); });
      } catch (e) { toast('Полноэкранный режим недоступен', 'info'); }
    } else {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document);
    }
  }
  function updateFsUI() {
    var full = isFullscreen();
    var use = $('#fs-icon use');
    if (use) use.setAttribute('href', full ? '#i-minimize' : '#i-fullscreen');
    var btn = $('#fs-btn');
    if (btn) {
      btn.setAttribute('aria-label', full ? 'Выйти из полноэкранного режима' : 'Полный экран');
      btn.title = full ? 'Выйти из полного экрана' : 'Полный экран';
    }
  }

  // ---------------- command palette ----------------
  function getCommands() {
    var cmds = [
      { icon: 'plus', label: 'Новый чат', hint: 'Ctrl N', run: newChat },
      { icon: 'chat', label: 'Открыть чат', hint: '', run: function () { setView('chat'); } },
      { icon: 'image', label: 'Студия изображений', hint: '', run: function () { setView('studio'); } },
      { icon: 'wand', label: 'Сгенерировать изображение', hint: '', run: function () { setView('studio'); switchStudioTab('gen'); setTimeout(function () { $('#gen-prompt').focus(); }, 80); } },
      { icon: 'layers', label: 'Обработка фото', hint: '', run: function () { setView('studio'); switchStudioTab('proc'); } },
      { icon: 'code', label: 'Код-студия', hint: '', run: function () { setView('code'); } },
      { icon: 'history', label: 'История диалогов', hint: '', run: function () { setView('history'); } },
      { icon: 'settings', label: 'Настройки', hint: '', run: function () { setView('settings'); } }
    ];
    E.MODEL_ORDER.forEach(function (id) {
      cmds.push({ icon: 'spark', label: 'Профиль: ' + modelTitle(id), hint: 'модель', run: function () { setModel(id, true); } });
    });
    cmds.push({ icon: 'fullscreen', label: isFullscreen() ? 'Выйти из полного экрана' : 'Полный экран', hint: '', run: toggleFullscreen });
    cmds.push({ icon: 'download', label: 'Экспортировать диалог в Markdown', hint: '', run: exportActiveChatMarkdown });
    cmds.push({ icon: 'menu', label: 'Свернуть или показать меню', hint: 'Ctrl B', run: toggleMenu });
    cmds.push({ icon: 'trash', label: 'Очистить все данные', hint: '', run: clearAllData });
    return cmds;
  }
  function renderPalette() {
    var q = ($('#palette-input').value || '').trim().toLowerCase();
    var all = getCommands();
    ui.paletteItems = q ? all.filter(function (c) { return c.label.toLowerCase().indexOf(q) !== -1; }) : all;
    if (ui.paletteIndex >= ui.paletteItems.length) ui.paletteIndex = 0;
    var list = $('#palette-list');
    if (!ui.paletteItems.length) {
      list.innerHTML = '<div class="pal-empty">Ничего не найдено</div>';
      return;
    }
    list.innerHTML = ui.paletteItems.map(function (c, i) {
      return '<button type="button" class="pal-item' + (i === ui.paletteIndex ? ' sel' : '') + '" role="option" aria-selected="' + (i === ui.paletteIndex) + '" data-pal="' + i + '">' + ico(c.icon) + '<span>' + esc(c.label) + '</span>' + (c.hint ? '<small>' + esc(c.hint) + '</small>' : '') + '</button>';
    }).join('');
    var sel = list.querySelector('.pal-item.sel');
    if (sel) sel.scrollIntoView({ block: 'nearest' });
  }
  function openPalette() {
    if (ui.paletteOpen) return;
    ui.paletteOpen = true; ui.paletteIndex = 0;
    $('#palette').hidden = false;
    $('#palette-input').value = '';
    renderPalette();
    setTimeout(function () { $('#palette-input').focus(); }, 20);
  }
  function closePalette() {
    ui.paletteOpen = false;
    $('#palette').hidden = true;
  }
  function runPalette(i) {
    var item = ui.paletteItems[i];
    if (!item) return;
    closePalette();
    setTimeout(function () { try { item.run(); } catch (e) {} }, 0);
  }
  function bindPalette() {
    $('#palette-input').addEventListener('input', function () { ui.paletteIndex = 0; renderPalette(); });
    $('#palette-input').addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); ui.paletteIndex = (ui.paletteIndex + 1) % Math.max(1, ui.paletteItems.length); renderPalette(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); ui.paletteIndex = (ui.paletteIndex - 1 + Math.max(1, ui.paletteItems.length)) % Math.max(1, ui.paletteItems.length); renderPalette(); }
      else if (e.key === 'Enter') { e.preventDefault(); runPalette(ui.paletteIndex); }
      else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    });
    $('#palette').addEventListener('mousedown', function (e) {
      if (e.target === this) closePalette();
    });
    $('#palette-list').addEventListener('click', function (e) {
      var b = e.target.closest('.pal-item'); if (b) runPalette(parseInt(b.dataset.pal, 10));
    });
  }

  // ---------------- global events ----------------
  function bindGlobal() {
    // topbar model switch
    $('#model-switch').addEventListener('click', function (e) {
      var b = e.target.closest('.ms-btn'); if (!b) return;
      if (state.model !== b.dataset.model) setModel(b.dataset.model, true);
    });
    // sidebar nav
    $$('.nav-item').forEach(function (n) {
      n.addEventListener('click', function () { setView(n.dataset.view); });
    });
    $('#new-chat').addEventListener('click', newChat);
    $('#menu-btn').addEventListener('click', toggleMenu);
    $('#sidebar-close').addEventListener('click', closeSidebar);
    $('#scrim').addEventListener('click', closeSidebar);
    $('#recent-list').addEventListener('click', function (e) {
      var b = e.target.closest('.recent-item'); if (b) openChat(b.dataset.chat);
    });
    $('#cmd-btn').addEventListener('click', openPalette);
    $('#fs-btn').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', updateFsUI);
    document.addEventListener('webkitfullscreenchange', updateFsUI);
    // quick actions
    $('#quick-studio').addEventListener('click', function () { setView('studio'); });
    $('#quick-code').addEventListener('click', function () { setView('code'); });
    // modal
    $('#modal-cancel').addEventListener('click', function () { closeModal(false); });
    $('#modal-confirm').addEventListener('click', function () { closeModal(true); });
    $('#modal').addEventListener('mousedown', function (e) { if (e.target === this) closeModal(false); });
    // keyboard
    document.addEventListener('keydown', function (e) {
      var mod = e.ctrlKey || e.metaKey;
      if (mod && (e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л')) {
        e.preventDefault();
        if (ui.paletteOpen) closePalette(); else openPalette();
        return;
      }
      if (mod && (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т')) {
        if (currentView === 'chat' || currentView === 'history') { e.preventDefault(); newChat(); }
        return;
      }
      if (mod && (e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И')) {
        e.preventDefault(); toggleMenu();
        return;
      }
      if (e.key === 'Escape') {
        if (ui.paletteOpen) { closePalette(); return; }
        if (!$('#modal').hidden) { closeModal(false); return; }
        if ($('#app').classList.contains('sidebar-open')) { closeSidebar(); return; }
        if (ui.busy) stopGeneration();
      }
    });
  }

  // ---------------- init ----------------
  function init() {
    document.documentElement.classList.toggle('no-motion', !state.settings.motion);
    bindChat();
    bindStudio();
    bindCode();
    bindHistory();
    bindSettings();
    bindPalette();
    bindGlobal();
    applyModel(state.model);
    syncSettingsUI();
    renderRecent();
    renderMessagesAll();
    setView('chat');
    if (state.activeChatId) { renderMessagesAll(); scrollBottom(true); }
    updateFsUI();
    // prevent accidental unload loss
    window.addEventListener('beforeunload', function () { try { saveNow(); } catch (e) {} });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

