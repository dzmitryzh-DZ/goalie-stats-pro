# 🥅 Goalie Stats Pro

Приложение для анализа бросков вратаря по зонам.
**React + TypeScript + Vite + Tailwind CSS**, тёмная «трансляционная» тема.

## ✨ Возможности

- **🏒 Интерактивная схема поля** — кликайте по зонам для записи сейвов и голов
- **💾 Автосохранение** — все данные сохраняются в браузере мгновенно (Zustand Persist)
- **☁️ Синхронизация** — Яндекс.Диск через REST API (OAuth-токен, шифрование AES-256-GCM паролем сайта), автобэкап через 10 с после изменений
- **📑 Вкладки (Роутинг)** — Game / Season / Dashboard / Seasons через React Router
- **🔄 Режимы** — переключение Shot/Goal, выбор периода, времени, атрибутов гола
- **⇄ Зеркалирование** — переворот схемы (сетка справа/слева)
- **📊 Статистика** — SV%, Danger SV%, GAA, разбивка по зонам в реальном времени
- **🎯 Индекс качества (Index, exp)** — экспериментальная метрика: взвешенная оценка игры по методике «зона × тип броска» (веса из тетради «Оценка вратаря»): индекс сейвов ÷ общий индекс, 0–1; трудные сейвы ценятся выше, «нестыдные» голы весят меньше. Считается автоматически из зоны и типа play каждого броска; веса и маппинги будут дорабатываться.
- **🏆 Сезоны и команды** — игры привязаны к сезонам, у сезонов есть команды с логотипами

## 🚀 Запуск

```bash
cd goalie-stats-app
pnpm install
pnpm run dev
```

Откройте http://localhost:5173 (или просто запустите `start.sh` / `Запустить.command`).

## 📦 Сборка для продакшена

```bash
pnpm run build
pnpm run preview
```

## 🌐 Деплой на GitHub Pages

Сайт: https://dzmitryzh-DZ.github.io/goalie-stats-pro/

- `base` в `vite.config.ts` задаёт подпапку `/goalie-stats-pro/` для production-сборки;
  в `npm run dev` приложение по-прежнему на корне `http://localhost:5173`.
- `scripts/postbuild.mjs` после сборки создаёт `dist/404.html` (SPA-фолбэк для прямых
  ссылок `/period`, `/dashboard`, `/seasons`) и `dist/.nojekyll`.
- Ветка `gh-pages` содержит только содержимое `dist` (сборка, без исходников).

```bash
npm run deploy   # build + force-push dist в ветку gh-pages
```

Публикация занимает ~1 минуту после пуша. Для пуша нужен доступ к репозиторию
(credential helper, SSH-ключ или токен; `REPO_URL=... npm run deploy` для другого remote).

## 🧪 Тесты

```bash
npm test   # esbuild собирает tests/logic.test.ts → node --test (встроенный раннер)
```

Покрыта чистая логика: `gaa`, `goalieOfRecord`, `normalizeTime`, агрегация зон,
границы `svColor` и операции store (`mergeData`, `addGoalie`, `deleteGoalie`, `setActiveSeason`).
`npm run build` и `npm test` также гоняются в GitHub Actions (`.github/workflows/ci.yml`) на каждый push.

## 🗂 Структура проекта

```
src/
├── components/
│   ├── DataPanel.tsx   # Экспорт/импорт + синхронизация с Яндекс.Диском
│   ├── LockScreen.tsx  # Экран ввода пароля
│   └── SeasonReport.tsx # Печатный отчёт вкладки Season
├── pages/
│   ├── GamePage.tsx      # Матч: схема поля, лог событий, статистика
│   ├── PeriodPage.tsx    # Сезон: агрегаты, отчёт/PDF
│   ├── DashboardPage.tsx # Дашборд вратарей
│   └── SeasonsPage.tsx   # Обзор сезонов
├── store/
│   └── index.ts        # Zustand store + persist + миграции
├── utils/
│   ├── stats.ts        # Агрегация, форматирование
│   ├── colors.ts       # Единая палитра и шкала SV%
│   ├── yndx.ts         # Яндекс.Диск REST API
│   ├── crypto.ts       # AES-256-GCM шифрование облачного файла
│   └── auth.ts         # Пароль сайта (SHA-256)
├── types.ts            # Типы, зоны, SVG-геометрия ринка
├── App.tsx             # Шапка, навигация, выбор игры, модалки
├── main.tsx            # Точка входа + автозагрузка с Яндекс.Диска
└── index.css           # Дизайн-токены (CSS-переменные), Tailwind
tests/
└── logic.test.ts       # Тесты чистой логики (node:test)
```

## 💾 Хранение данных

Данные хранятся в `localStorage` под ключом `goalieZoneStatsV2`.
Бэкап/перенос: экспорт в JSON-файл (или drag & drop файла на страницу)
и синхронизация с Яндекс.Диском (файл `Goalie Stats Backups/sync-data.json`,
зашифрован паролем сайта).

## 🔧 Миграция со старой версии

Данные v1 (ключ `goalieZoneStatsV1`) мигрируют автоматически при первом
запуске; также поддерживается импорт старых JSON-бэкапов (команды и сезоны
будут созданы по умолчанию).
