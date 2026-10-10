# Enter Marketing — сайт digital-агентства

**Live:** <https://enter-marketing.vercel.app> · промер: HTTP 200, 17 097 знаков текста,
hero-видео `hero-showreel.mp4` играет (`readyState 4`), битых картинок нет.

Публичная версия агентства под прежним именем. Позже бренд переехал в
[LUNO](https://github.com/NikitaKoreshkov/luno-agency), этот репозиторий сохраняет
раннюю сборку: те же страницы, но с GSAP-шейдерами в первом экране.

## Страницы

| Маршрут | Что внутри |
| --- | --- |
| `/` | Видео-герой, услуги, кейсы, формы заявок |
| `/cases` | Клиентский список кейсов с графиками на Recharts |
| `/login`, `/register`, `/forgot-password`, `/profile` | Личный кабинет с проектным дашбордом |
| `/offer`, `/privacy` | Оферта и политика конфиденциальности |
| `/test-scroll` | Служебная страница для отладки скролла, не для посетителей |

API: 14 роутов (`app/api/**`), включая отправку писем и кабинет.

## Стек

- Next.js (App Router), TypeScript, Tailwind CSS
- Анимация: GSAP + `@paper-design/shaders-react`, `lenis`, `framer-motion`, `@use-gesture/react`
- Авторизация: собственные JWT-сессии (`jose` + `bcryptjs`), почта через `nodemailer`
- Данные: `pg` (пул в `lib/db/pool.ts`, `DATABASE_URL`)
- Графики: `recharts`

## Запуск

```bash
npm install
cp -n .env.example .env.local 2>/dev/null || true   # .env в git не лежит
npm run dev
```

Без `DATABASE_URL` и SMTP-настроек публичные страницы рендерятся (контент в коде),
кабинет и отправка заявок требуют бэкенда.
