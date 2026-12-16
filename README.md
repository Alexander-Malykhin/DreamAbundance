# DreamAbundance

Vue 3 + Tailwind CSS / Express + Sequelize / MySQL 8.4. Один Git-репозиторий, независимые lockfile и Dockerfile для frontend и backend. Все общие команды выполняются из корня.

## Требования

Node.js 24, npm, Docker Desktop или Docker Engine с Compose ≥ 2.24.4. Для Docker production локально устанавливать npm-зависимости не требуется.

## Локальная разработка

```powershell
npm run setup
npm run dev
```

MySQL для разработки запускается в Docker, Vue (HMR) и API (node --watch) — на компьютере. Сайт: http://localhost:5173, API: http://127.0.0.1:3000/api/health, MySQL: 127.0.0.1:3307. Порт MySQL можно изменить через `LOCAL_DB_PORT` в корневом `.env`. Ctrl+C останавливает локальные процессы; `npm run docker:dev:stop` останавливает БД разработки. Первого администратора в dev-БД можно создать из отдельного терминала: `npm run admin:create`.

Если MySQL установлен на компьютере, Docker для локальной разработки не обязателен: в корневом `.env` укажите `LOCAL_DB_MODE=external`, `LOCAL_DB_PORT=3306` и собственные `LOCAL_DB_NAME`, `LOCAL_DB_USER`, `LOCAL_DB_PASSWORD`. При необходимости настройте `LOCAL_DB_SERVER_PUBLIC_KEY` или `LOCAL_DB_SSL_CA`; получение RSA-ключа без проверки (`LOCAL_DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`) допустимо только для локального MySQL. Создайте БД и пользователя заранее.

## Разработка в Docker

Остановить локальный режим (Ctrl+C), затем:

```powershell
npm run docker:dev
npm run docker:dev:admin
```

Сайт: http://localhost:5173. Исходники Vue/API подключены как bind mounts, Vite использует HMR и polling, Node — watch. При изменении зависимостей или миграций повторить `npm run docker:dev`. Логи: `npm run docker:dev:logs`, остановка: `npm run docker:dev:stop`. Локальный и Docker dev используют общую dev-БД и `backend/uploads`, не запускайте оба режима одновременно.

## Production в Docker

```powershell
npm run docker:prod
npm run docker:admin
npm run docker:smoke
```

Сайт: http://localhost:8080, админка: http://localhost:8080/admin/login. API и MySQL не публикуются наружу. `migrate` — одноразовый контейнер, нормальное завершение с кодом 0. `docker:prod` можно повторять для обновления. Остановка: `npm run docker:stop`; логи: `npm run docker:logs`.

Production использует отдельный JWT-секрет и отдельные постоянные тома `mysql_data` и `uploads_data`. Для существующего домена укажите `VITE_SITE_URL=https://ваш-домен` в `.env` перед сборкой, настройте внешний HTTPS-прокси. Для обновления публичного SSG-снимка запустите `npm run catalog:snapshot` при работающем локальном API (либо задайте `CATALOG_BUILD_API_URL` в окружении фронтенда). Снимок нужен для автономной сборки; рабочий каталог обновляется через API. Не удаляйте тома командой `docker compose down -v`.

## Android-приложение «Мечта изобилия»

В корне проекта выполните `npm run android:apk`. Для новой копии репозитория сначала установите зависимости командой `npm --prefix frontend ci`. Нужны Node.js 24, JDK 21 или совместимый JBR и Android SDK с платформой 37. В Windows сборка ищет JBR в стандартном каталоге Android Studio и SDK в `%LOCALAPPDATA%\Android\Sdk`. Для других путей задайте `JAVA_HOME` и `ANDROID_HOME`.

| Команда из корня | Результат |
| --- | --- |
| `npm run android:assets` | Значки и заставки из `frontend/src/assets/logo/logo.webp` |
| `npm run android:sync` | Ресурсы, мобильная сборка Vue и синхронизация Capacitor |
| `npm run android:apk` | Всё перечисленное и установка отладочной подписи на APK |

Готовый файл находится в `frontend/android/app/build/outputs/apk/debug/app-debug.apk`. Это тестовая сборка для Android 8.0 и новее. Для публикации понадобится отдельная сборка release с ключом владельца. Секреты и файлы ключей храните вне Git.

Мобильный интерфейс загружается из `frontend/mobile` и собирается в `frontend/dist-android`. Сайт использует прежние `frontend/src/main.js` и `frontend/dist`. Android-сборка не запускает Docker и не меняет базу данных.

По умолчанию приложение читает публичное меню из `frontend/deploy/catalog.snapshot.json`. Фотографии из серверного каталога `/uploads` в снимок не входят. Для автоматического обновления меню и фотографий задайте `VITE_ANDROID_SITE_URL=https://ваш-домен` в `frontend/.env.android.local` и пересоберите APK. Используйте доступный телефону HTTPS-адрес сайта без пути `/api`. После запуска, возврата в приложение и восстановления сети загружается публичный каталог. Если сервер отвечает пустым списком, меню будет пустым. При ошибке остаётся последняя успешно загруженная в этом сеансе версия или встроенный снимок.

Уведомления отключены до добавления файла Firebase `frontend/android/app/google-services.json` для `com.dreamabundance.app` и повторной сборки. После настройки пользователь может включить их на вкладке «Кафе». Приложение поддерживает регистрацию и приём сообщений FCM. Отправка уведомлений и сохранение токенов на сервере в проекте не настроены.

## Переход со старых трёх папок

1. Сделайте резервные копии текущего кода, БД и фотографий. Остановите прежний production из старой папки `dreamAbundance-docker` командой `docker compose down` (без `-v`).
2. Скопируйте прежние `.env` и `.secrets/` из старой Docker-папки в корень нового проекта. Не генерируйте новые пароли поверх существующей БД. Если имя Compose-проекта осталось `dream-abundance` (или прежнее значение `COMPOSE_PROJECT_NAME`), production использует прежние именованные тома на том же Docker Engine. Не удаляйте старые папки до проверки.
3. Запустите `npm run docker:prod`, проверьте вход, товары и фотографии. Не создавайте администратора заново, если он уже есть.
4. Для нового Git-репозитория загрузите только содержимое новой папки, без старого `.git`. `.env`, `.secrets`, uploads, backup, node_modules и dist исключены через `.gitignore`.

## Общие команды

| Команда | Действие |
| --- | --- |
| `npm run setup` | Генерация/дополнение .env и ключей, npm ci для обоих приложений |
| `npm run dev:frontend` / `dev:backend` | Отдельный локальный запуск (API использует dev-БД) |
| `npm run build` | SSG-сборка из публичного снимка и статическая проверка |
| `npm run test` | Тесты обоих приложений |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run check` | Lint, форматирование, тесты, production build |
| `npm run db:migrate` | Миграция dev-БД |
| `npm run db:backup` | SQL-дамп работающей production-БД в backups/ (фотографии копируются отдельно) |
| `npm run docker:smoke` | HTTP, кеширование и файлы работающей production-сборки |

Интеграционные тесты MySQL: `npm --prefix backend run test:integration` с отдельной `backend/.env.test` и БД, имя которой заканчивается на `_test`.
