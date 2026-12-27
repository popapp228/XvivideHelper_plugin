# xvivide helper

Плагин для **BetterDiscord**, который добавляет удобную панель комнат с фильтрами, поиском и телепортом.

[![version](https://img.shields.io/badge/version-2.2-blue)](https://github.com/popapp228/XvivideHelper_plugin/releases/tag/v2.2)
![author](https://img.shields.io/badge/author-popapp228-purple)
[![platform](https://img.shields.io/badge/platform-BetterDiscord-5865f2)](https://betterdiscord.app/)

---

## ✨ Возможности

- 🔴⚪ **Две вкладки** — красные и белые комнаты
- 👩👨 **Фильтр по полу** — девушки / парни
- 🏷 **Фильтр по ролям** — включай/выключай любые роли
- 🔍 **Поиск по нику** — мгновенная фильтрация комнат
- 📊 **Сортировка** — по номеру или по количеству
- 🚀 **Телепорт в один клик** — заход в комнату по клику
- 🪟 **Прозрачный фон + blur** — стеклянный эффект
- 🎨 **6 тем** — Midnight, Blood, Neon, Ocean, Matrix, Custom
- 📐 **Ресайз и перетаскивание** — панель можно двигать и растягивать
- ⚙ **Гибкие настройки** — шрифт, компактный режим, интервал обновления
- 💾 **Сохранение конфига** — настройки живут между сессиями

---

## 📦 Установка

1. Скачай файл **`xvivide helper.plugin.js`**
2. Положи его в папку плагинов BetterDiscord:
   - **Windows:** `%AppData%\BetterDiscord\plugins`
   - **macOS:** `~/Library/Application Support/BetterDiscord/plugins`
   - **Linux:** `~/.config/BetterDiscord/plugins`
3. Перезапусти Discord или нажми `Ctrl+R`
4. Открой **Настройки → Плагины** и включи **xvivide helper**

---

## 🧩 Технические детали

- **Версия:** 2.2
- **Автор:** popapp228
- **Платформа:** BetterDiscord
- **Язык:** JavaScript (CommonJS)
- **Зависимости:** только `BdApi` (встроен в BetterDiscord)

### Конфиг

Настройки сохраняются через `BdApi.Data` под ключом `xvivide-helper-config`. Если `BdApi.Data` недоступен — используется `localStorage`.
