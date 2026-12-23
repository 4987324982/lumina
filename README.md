# LUMINA — полная офлайн-сборка 30 ГБ

LUMINA 1.1 — локальный ИИ-ассистент без интернета: чат, студия изображений, код-студия, база знаний из 930 тем и пять локальных языковых моделей Qwen2.5 (14B, Coder 7B, 7B, 3B, 1.5B) в браузере через wllama 4.1.0.

- **Сайт-витрина:** https://4987324982.github.io/lumina/
- **Онлайн-версия с пятью LLM:** https://4987324982.github.io/lumina/lumina-ai.html?llm=1 — движок wllama на сайте, все пять моделей Qwen2.5 (27,84 ГБ) загружаются в браузер с Hugging Face по требованию и кэшируются в OPFS; кнопка «Проверить все 5 моделей» сверяет доступность всех 27,84 ГБ.
- **Лёгкая версия без LLM:** https://4987324982.github.io/lumina/lumina-ai.html
- **Полная офлайн-сборка 30 ГБ (16 частей):** https://github.com/4987324982/lumina/releases/tag/v1.0-full-30gb
- **Зеркало лёгкой версии:** https://neiromozhovay.netlify.app/
- **Новая ИИ — DeepSeek:** подключается в онлайн-версии (Настройки → «Модель и движок» → «DeepSeek · новая ИИ через бесплатный API-мост») через бесплатный OpenAI-совместимый мост [vetmolol/DeepSeek-Api-Free](https://github.com/vetmolol/DeepSeek-Api-Free): `POST /v1/chat/completions`, режимы `deepseek-chat`, `deepseek-think`, `deepseek-search`, `deepseek-think-search`. Мост запускается локально (`http://127.0.0.1:8000`), в его `.env` нужно разрешить источник `ALLOWED_ORIGINS=https://4987324982.github.io`.

## Что где лежит

| Путь | Что это |
|---|---|
| `index.html` | Витрина проекта: ссылки на все 16 частей и инструкция по сборке. |
| `lumina-ai.html` | Онлайн-версия (≈2,3 МБ): встроенный офлайн-движок и провайдер «Онлайн-LLM» для пяти Qwen2.5; с `?llm=1` он включается сразу. |
| `coi-sw.js` | Service worker, добавляющий COOP/COEP на GitHub Pages (нужны для SharedArrayBuffer и многопоточного wllama). |
| `llm/` | Движок wllama 4.1.0 (`wllama.js`, `wllama.wasm`), лицензии и `NOTICE.txt`. |
| `source/lumina/` | Исходники интерфейса и движка: HTML, CSS, JS, база знаний. |
| `source/app/` | Исходник локального сервера `lumina-server.cs`, лаунчеры и README. |
| `assembly/` | `README-PARTS.txt`, `SHA256SUMS.txt`, `MANIFEST.json` — инструкция и контрольные суммы частей. |
| `docs/PROJECT-README.md` | Полное описание проекта, возможностей, тестов и ограничений. |
| `lumina-changed-sources.zip` | Архив изменённых исходников и документации (≈0,8 МБ). |

## Полная сборка в GitHub Releases

В релизе `v1.0-full-30gb` — 16 стандартных ZIP-архивов `lumina-site-30gb-part01-core.zip` … `part16.zip` общим размером 27 854 771 960 байт (≈27,85 ГБ), а также `README-PARTS.txt`, `SHA256SUMS.txt` и `MANIFEST.json`. Каждая часть меньше 1,81 ГБ и открывается обычным Проводником Windows.

### Как собрать (Windows)

1. Скачайте все 16 архивов в одну папку, например `C:\LUMINA-30GB`.
2. Распакуйте их в эту же папку:

   ```powershell
   cd C:\LUMINA-30GB
   Get-ChildItem .\lumina-site-30gb-part*.zip | ForEach-Object { Expand-Archive -LiteralPath $_.FullName -DestinationPath . -Force }
   ```

3. Запустите `JOIN-MODELS.bat` — он склеит фрагменты моделей из `llm\_parts` в полноценные GGUF и проверит SHA-256.
4. Запустите `LUMINA-LLM.bat` — поднимется локальный сервер `http://127.0.0.1:41873` с COOP/COEP и Range-запросами, откроется окно LUMINA с выбранной локальной моделью.

Требования к ОЗУ: 14B — 14–16 ГБ, Coder 7B и 7B — 8–10 ГБ, 3B — 4–5 ГБ, 1.5B — около 2 ГБ. Модели 14B, Coder 7B и 7B больше 4 ГБ, поэтому запускаются только через `LUMINA-LLM.bat` (с COOP/COEP); 3B и 1.5B работают и в однопоточном режиме.

## Лицензии

Модели 14B, Coder 7B, 7B и 1.5B — Apache 2.0; 3B Q5_K_M — Qwen Research License; wllama — MIT. Подробности — в `source/lumina` и `docs/PROJECT-README.md`, а также в `llm/NOTICE.txt` внутри сборки.
