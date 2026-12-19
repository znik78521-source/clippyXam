# Проверки 0.10.3 — FreeLLMAPI

`npm run verify`, `npm run build`, targeted transport/native tests and `git diff --check` pass. Tests cover model-ID URL rejection, fixed desktop/server loopback endpoints, separate encrypted key storage, explicit upstream-billing acknowledgement, and browser refusal to call localhost. Windows CI passed typecheck, unit suites, Chromium E2E, portable packaging, real Piper synthesis, packaged smoke and portable launcher: [run 50445963353](https://github.com/znik78521-source/clippyXam/actions/runs/50445963353). The portable prerelease is published below.

FreeLLMAPI chat was not tested against a live gateway with a user key; upstream charges depend on that gateway's configuration. This is not claimed as a fix for the previously undiagnosed send issue. Windows CI also reported the existing motion/Piper checks; no real user machine microphone or audio QA was performed.

**Portable 0.10.3:** [release page](https://github.com/znik78521-source/clippyXam/releases/tag/v0.10.3-portable), [EXE](https://github.com/znik78521-source/clippyXam/releases/download/v0.10.3-portable/clippyXam-0.10.3-win-x64-portable.exe), 123062730 bytes, SHA-256 `a1e7c49225ea5e448fe2a3be1b51208ec7e7c04e341319cb84e30f98dd246dc5`. Windows portable smoke passed. Prerelease is unsigned; PR #1 remains open.

---

# Проверки 0.10.2 — поддержка маршрутов Groq и TeamoRouter

Локально: `npm run check`, `npm test` (80/80), native key-vault/provider/preferences tests (22/22), `npm run build` прошли. Тесты подтверждают fixed endpoints, строгие model allowlists, отдельные зашифрованные ключи, ручные opt-in флаги, отсутствие provider-переключения и сохранение OpenRouter zero-price guard. Точный доступ конкретных Groq-моделей в аккаунтах Free не гарантирован документацией и не проверяется приложением; реальный запрос пользовательским ключом не выполнялся. Windows portable/package smoke и GitHub Actions ещё должны пройти перед публикацией.

Симптом «сообщение исчезает без ответа» не воспроизведён; BUSY-повтор не подтвердил причину и не считается исправлением. Для дальнейшего анализа нужна диагностика подключения из настроек.

---

# Проверки 0.10.1 — восстановление отправки при занятом транспорте

Исправлен мгновенный сбой при ответе native transport `BUSY`: число ограниченных параллельных операций увеличено с двух до четырёх (достаточно для перекрывающихся запросов каталога и чата), а renderer кратко и отменяемо повторяет попытки до шести раз. Добавлены тесты на восстановление после временного BUSY и на отмену во время ожидания. Авторские комические сценки теперь запускаются сразу при готовности ответа, не ожидая инициализации/начала озвучки.

Локально прошли `npm run verify` и production `npm run build`; targeted native OpenRouter tests: 12/12. Windows portable build/launch и e2e ещё должны пройти в CI перед выдачей нового EXE.

---

# Проверки 0.10 — новые комические сценки

Добавлены тесты распознавания явных запросов (не перехватывают обычную помощь по Windows), ротации реплик, первого автоматического события и двойного cooldown, soft/allowRude/absence/background/long-answer opt-out, хешей новых PNG, очищенного времени старта в snapshot.

Браузер: явный Windows-прикол без запроса к модели, фактическая смена пикселей двух поз и завершение; отдельная бита; reduced motion; третий успешный ответ с сохранением полезного текста; неудачный API-запрос не считается; «не шути» отменяет; preview из настроек; виджет пропускает истёкшие события и возвращает alpha-mask после окончания.

Исправлен найденный дефект: постоянное `snapshot.animation` держало hit-map виджета прямоугольным после конца авторской сцены. Теперь авторский renderer сообщает активность, а после завершения снова берутся реальные альфа-пиксели. Также часы prototype-теста устанавливаются до загрузки страницы, чтобы первый большой dt не выбрасывал импульс тестового drag. Новые scene/prototype тесты повторены дважды: 12/12.

Локально прошли typecheck, production build и **196 тестов**: 77 logic, 72 Electron unit/mock, 5 launcher, 42 browser. Дополнительно проверено восстановление мягкого режима при native-запуске: синхронизирован рабочий ref, а не только UI-состояние. Полный браузерный набор пройден после исправления часов и hit-map. Рисунки и собранные сцены визуально осмотрены. Windows gates и публикация 0.10 **успешны**: [CI 38716137053](https://github.com/znik78521-source/clippyXam/actions/runs/38716137053), **7 минут 57 секунд**, commit `351d6465726f9479bd179589ef5930c4b3589aa1`.

- На Windows прошли все 196 тестов, сборка, real Piper, packaged smoke, portable launch и публикация.
- Packaged smoke дополнительно проверил Windows-кнопку в основном окне и запрос биты из пассивного виджета; число native chat-запросов осталось прежним. Новые рисунки загружаются из production bundle. Инерция/средний наклон/удар также прошли прежнюю native-проверку.
- Piper cold/warm: 1056/830 мс, 3.646/3.100 с обычный/ускоренный WAV, process reuse/rate/cancel recovery успешны. Это измерение runner, не гарантия скорости OpenRouter/устройства пользователя.
- Сохранены обязательные OpenRouter catalogue 200/invalid-key 401, DPAPI/autosave/privacy/portable checks. Пользовательская генерация с действительным ключом и физическое прослушивание/DPI/drag не проверены.
- Первый run 38715910848 отменён новым коммитом до сборки: дополнительно исправлено восстановление мягкого режима. Старый бинарник не публиковался и не подменялся.

[Релиз 0.10.0](https://github.com/znik78521-source/clippyXam/releases/tag/v0.10.0-portable): [clippyXam-0.10.0-win-x64-portable.exe](https://github.com/znik78521-source/clippyXam/releases/download/v0.10.0-portable/clippyXam-0.10.0-win-x64-portable.exe), **123057967 байт**, SHA-256 `c36f1cf7b993bfcd30c6de390a9136d422db4fd6406353331b389a49792cd153`. Digest GitHub asset совпадает с release notes. Предварительная версия без подписи. Старые релизы/данные сохранены, PR #1 открыт. Следующий коммит меняет только отчёт и ручной QA; код EXE — `351d646`.

Ниже исторические результаты прежних релизов.

---

# Поправка 0.9.1 — проверка нижней границы среднего движения

Новый regression-test: разгон до 220 DIP/s за 0.2 секунды в обе стороны, частоты 20/60/120 Гц → изгиб не менее 10 px без удара и с перемещением менее 35 px. При постоянной скорости возвращается в покой, при торможении качает вперёд. Плавный разгон до 70 DIP/s сохраняет изгиб менее 2 px. Тряска печати и коэффициент перемещения тела не менялись.

Браузерная проверка теперь требует заметного изгиба уже от 220 DIP/s вместо 450. Packaged smoke: шаг 12 px каждые 50 ms (~240 DIP/s) вместо 25 px; изгиб >10 px и ни одного столкновения, затем отдельный сильный рывок. Превью среднего движения замедлено до 1.4 s.

Локально прошли типы, production build и **184 теста**: 71 logic, 71 Electron unit/mock, 5 launcher, 37 browser. Для одного и того же разгона 220 DIP/s пик изгиба вырос с 6.497 до 10.996 px, перемещение осталось 9.672 px. Windows также прошёл: [CI 38708927242](https://github.com/znik78521-source/clippyXam/actions/runs/38708927242), **5 минут 23 секунды**, commit `834e597d6944d8049650064dc5eb8289991da756`. Успешны все 184 теста, сборка, настоящий native low-medium bend без столкновения и отдельный сильный удар, Piper, packaged/portable launch и публикация. Piper cold/warm: 686/243 мс на runner; не гарантия пользовательской задержки.

[Portable 0.9.1](https://github.com/znik78521-source/clippyXam/releases/tag/v0.9.1-portable): [clippyXam-0.9.1-win-x64-portable.exe](https://github.com/znik78521-source/clippyXam/releases/download/v0.9.1-portable/clippyXam-0.9.1-win-x64-portable.exe), **122455333 байт**, SHA-256 `f43d98ccf1ff2af0d92e7120da67ba0f706031642694f0b24b16fcde7dfe5623`. Хеш release notes совпадает с digest GitHub asset. Предварительная сборка без подписи; прежние релизы и данные не удалены, PR #1 открыт. Физический drag/DPI и аппаратный QA пользователя остаются непроверенными.

Исторический отчёт 0.9 ниже.

---

# Проверки 0.9.0 — 15 октября 2026

Локально: типы, production build, **183 теста**: 70 logic, 71 Electron unit/mock, 5 launcher, 37 browser. Весь браузерный набор прошёл после стабилизации часов прототипа; его два теста отдельно повторены по три раза (6/6). Аудит исходных ресурсов сохраняется (145 анимаций / 3284 кадра); они не используются новым renderer Скрепки.

Проверяются:
- Инерция от изменения скорости, торможение вперёд, средний заметный наклон без удара, сильное движение и четыре стороны, контакт/отскок/затухание, reduced motion.
- Native-пакеты: ограничение ±4000 DIP/s, отсутствие координат, coalescing/stop, reset при изменении layout. Локальные unit-проверки и реальная Windows-проверка описаны ниже.
- Новая Скрепка в owner/widget, новая alpha-mask, физическое изменение пикселей, самостоятельные Curious/Stretch без загрузки исходных Clippy-кадров, тряска каждого ввода, preview и явный legacy fallback. Переключатель сохраняется.
- Прежние проверки free-only chat, длинных реплик, ошибок/черновиков, autosave, Piper, privacy и fail-safe сохранены. Rover/Merlin и legacy-Clippy тестируются отдельно.

## Windows 0.9 — пройден

[CI 38707490112](https://github.com/znik78521-source/clippyXam/actions/runs/38707490112), **7 минут 14 секунд**, commit `1651ddc33d47fd174b16a70b16ba383c82066853`. Все gates успешны: verify, browser, portable build, реальный Piper, packaged smoke, portable launcher, публикация.

- Все 183 проверки также прошли на Windows.
- Packaged smoke: настоящий BrowserWindow.setPosition → native IPC → видимый средний изгиб **без удара** → сильный рывок/левый контакт. Стартовое позиционирование не входит в измерение. Также проверена доставка движения отдельному виджету.
- Сохранены mandatory native OpenRouter catalogue 200 / invalid-key 401, DPAPI, autosave, чат с тестовым ответом, виджет/settings/restore, перезапуск.
- Реальный Piper: первый синтез **936 мс**, повторный **503 мс**; обычный WAV **3.599 с**, ускоренный **3.100 с**; три запуска (начальный/смена скорости/восстановление), cancel recovery успешен. Это измерение runner, не обещание задержки API или устройства пользователя.
- Portable запущен и закрыт без установщика. Реальный вход в Windows, физические перетаскивания/клики, DPI/устройства не заменяются этими автоматическими тестами.

[Релиз 0.9.0](https://github.com/znik78521-source/clippyXam/releases/tag/v0.9.0-portable), предварительный, без цифровой подписи.

[clippyXam-0.9.0-win-x64-portable.exe](https://github.com/znik78521-source/clippyXam/releases/download/v0.9.0-portable/clippyXam-0.9.0-win-x64-portable.exe): **122450781 байт**. SHA-256: `b00090787e75b8de253ecb8adc65b045866abc334f8dbecd597625162270c651`.

Хеш в release notes совпадает с digest GitHub asset. Сборка относится к `1651ddc`; последующий коммит обновляет только документацию. Старые релизы и пользовательские данные сохранены. PR #1 остаётся открытым, не слит.

Новые neutral/curious/left/right PNG осмотрены. Правый контакт использует отдельный рисунок с собственным соотношением сторон, не зеркало левого. Рисовка предварительная; генерации + локальная деформация не равны полной независимой покадровой перерисовке. Вертикальные ударные рисунки, новые Rover/Merlin и полные мемные наборы остаются в работе. Физическое перетаскивание/DPI и прочие аппаратные ограничения требуют ручного QA.

---

# Проверки 0.8.0 — 15 октября 2026

Локально прошли типы, production build, **164 теста**: 60 logic, 68 Electron unit/mock, 5 launcher, 31 browser. Аудит ресурсов: 145 анимаций / 3284 кадра.

## Регрессии из отзыва

- Original idle-паки содержат начальные ветви с 85–97% вероятностью пропуска всего действия. Явный запрос нового director обходит только эту начальную ветвь, остальные кадры/ветвления сохранены; отдельный regression-test.
- Имена всех новых оригинальных mappings существуют в поставляемых ресурсах. Для каждого персонажа браузер проверяет несколько разных idle-действий и реальные изменения пикселей canvas.
- Четыре направления движения имеют разные canvas-изображения без CSS-поворота. Каждый отдельный ввод вызывает короткое подрагивание; reduced motion подавляет реакции.
- Preview использует оригинальные действия; старых SVG-сценок/руки нет. Уход/возврат не заменяют полный ответ таймером/штатной фразой.
- Длинная реплика >4000 символов сохраняет абзацы и конец, доступна прокрутка. Запрос использует 2048 токенов; стандартный router первый, Liquid исключён.
- Сетевая диагностика не появляется в облачке. Ошибки сохраняют сообщение и новые правки; проверяются native DNS/отсутствие повторов, zero-price и отдельная диагностика.
- Autosave без Apply; проверены последовательные медленные записи, новая правка во время записи, flush по Escape, ошибка диска и повтор, сохранение без секретов. Миграция старых предпочтений на router/1.25, последующий ручной выбор не сбрасывается.
- Persistent Piper unit: два задания одним процессом, накопительная PCM-граница, stderr раньше/позже stdout, отмена владельцем/навигацией. Голосовой driver готовит следующий фрагмент до окончания первого, не теряет длинный текст. Представление ответа привязано к старту воспроизведения; stop не вызывает поздние callbacks.
- Сохранены проверки DPAPI, native network/IPC, launcher, alpha click-through и его fail-safe.

## Windows release gate — пройден

[CI 38700242101](https://github.com/znik78521-source/clippyXam/actions/runs/38700242101), **6 минут 41 секунда**, commit `57e67641d7a0994d5bae8bfe5ca0e093a3e54009`.

- Все 164 теста также прошли на Windows, EXE собран.
- Настоящий Piper: два задания одним процессом, смена скорости, отмена и успешный синтез после отмены. Для фиксированной тестовой реплики: первый синтез **902 мс**, повторный **487 мс**; длина WAV при обычной скорости **3.564 с**, при 1.25 — **3.100 с**. Три процесса всего: начальный, смена скорости, восстановление после отмены. Это измерение синтеза на runner, **не** время ответа OpenRouter или гарантия задержки на устройстве пользователя.
- Packaged EXE: живой каталог OpenRouter 200 / invalid-key POST 401 через IPC, DPAPI, UI-autosave и allowlisted файл, mocked chat, виджет/settings/restore/alpha, reload.
- Сам portable запущен и закрыт; startup-capability проверена без записи автозапуска на runner.
- Тест разнообразия idle дополнительно повторён локально трижды; исходные начальные skip-ветви 85–97% больше не подавляют явно запланированную анимацию.

Первый run 38698955208 остановился на устаревшем ожидании файла preferences.json до первого изменения настроек. Исправленный тест создаёт файл реальным UI-autosave; сетевые/голосовые gates не отключались.

## Опубликованный portable

[Релиз 0.8.0](https://github.com/znik78521-source/clippyXam/releases/tag/v0.8.0-portable), предварительный, без подписи.

[clippyXam-0.8.0-win-x64-portable.exe](https://github.com/znik78521-source/clippyXam/releases/download/v0.8.0-portable/clippyXam-0.8.0-win-x64-portable.exe): **121416005 байт**.

SHA-256: `07e1bc8cd7bd6699aabe58ce437b2bab5c4616095dd591a29e574e330e604662`.

Хеш в release notes совпадает с digest загруженного GitHub asset. Сборка относится к `57e6764`, последующий commit обновляет только отчёт. Старые релизы и данные не удалены; PR #1 открыт, не слит.

Не проверены генерация с пользовательским ключом, его сеть/скорость, физические колонки/микрофон, GPU/DPI/мониторы, физические клики/перетаскивание и реальный вход в Windows. Courtney/Earl, оригинальные грубые кадры, lip-sync и подпись — открытые ограничения, не выполненные пункты.
