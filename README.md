# Pavlo Pirogov — сайт-портфоліо

Двомовний (EN `/`, UA `/uk/`) сайт ретушера. Генератор без залежностей: `build.js` читає `content/site.json` і збирає статичні сторінки в `dist/`.

## Як редагувати
Відкрийте `https://<адреса-сайту>/admin/`, увійдіть через GitHub. Там можна:
- додавати, видаляти й перетягувати **розділи** (назва EN/UA, опис, колір плитки, обкладинка);
- додавати роботи в розділ (завантажити фото, необов'язкова назва);
- змінювати всі тексти, email, LinkedIn, головне фото.

Після «Publish» сайт оновлюється сам приблизно за хвилину. Фото можна завантажувати великими: Netlify Image CDN сам їх стискає.

## Локально
```
node build.js
python -m http.server 8766 --directory dist
```
Редагування без входу: `npx decap-server` + `python -m http.server 8080 --directory dist`, далі http://localhost:8080/admin/

## Структура
- `content/site.json` — увесь контент
- `static/` — CSS, JS, адмінка, зображення (`images/works/…`, нові — `images/uploads/`)
- `netlify.toml` — збірка на Netlify
