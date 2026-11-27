# StackPhrase · Ролики и подключение

Подготовлено 26 ноября 2026 года. Три сценария продолжают тему «На просвет». Первый рассчитан на главную, третий — на страницу входа. Второй можно поставить на главную для сравнения впечатления. Формат каждого подготовленного места — 4:3.

## Цвет и общий характер

Добавляем тёплый коралловый **#E8A18A**. Он появляется небольшой подложкой под ромбовидным вырезом и на кнопке «Моё обучение». На странице входа им выделено слово *again*. Стол остаётся тёмно-зелёным #0B2B26, бумага — молочной #F0EEE1, второй лист — приглушённым шалфейным.

Тёмный текст #051F20 на коралловом даёт расчётный контраст 8,09:1. Коралловый на бумажном фоне даёт 1,82:1, поэтому текст на светлой поверхности набираем зелёным. Достаточно одного небольшого кораллового участка в кадре.

Во всей серии свет падает сверху слева, камера стоит неподвижно, бумага и предметы сохраняют свою форму. Английские фразы и подписи набираются в HTML рядом с изображением.

## 1. «На просвет» для главной

Справа от заголовка. Готовый монтаж 7 секунд, 4:3, плавный цикл. Первый и последний кадры совпадают с постером. Сначала подготовить исходное изображение по следующему запросу.

### Запрос на стартовый кадр

> Photorealistic editorial still for StackPhrase, an English learning website for technology professionals. Overhead close-up, 4:3 landscape composition, 1200 by 900 pixels. Two thick unprinted paper sheets sit side by side on a deep pine-green desk, color #0B2B26. Ivory paper #F0EEE1 on the left, muted sage paper on the right. Each facing edge has one clean triangular notch. The two notches align into a single small diamond-shaped opening at the center of the seam, revealing a flat warm coral paper insert, color #E8A18A. Soft daylight from the upper left, real paper fibres visible along the rigid cut edges, restrained contact shadows, generous space around the sheets. The coral opening occupies a small part of the frame. Keep the entire composition inside the frame. Unprinted surfaces, no hands, lettering, logos or overlays.

### Запрос на видео по этому кадру

> Use the supplied still as the exact opening frame. A locked overhead camera, 4:3. Hold the opening composition for one second. Only the sage sheet slides slowly downward along the seam by one notch width during the next two seconds. Pause briefly. Return it along the same straight path to its exact opening position during the next two seconds, then hold. The ivory sheet, coral insert and desk remain fixed. Preserve the thickness, fibres and rigid geometry of the paper. Shadows move only with the sage sheet. Maintain constant exposure and daylight. Silent continuous shot, seamless seven-second cycle, exact matching opening and ending composition. No camera movement, extra objects, lettering, hands, elastic deformation or flickering.

Три повтора подряд должны выглядеть как одно непрерывное движение. Проверить совпадение вырезов, яркость на стыке и неподвижность стола. Если генератор меняет геометрию, собрать движение из слоёв утверждённого кадра.

## 2. «Перед первым созвоном» как вариант главной

Фотореализм с человеком. 4:3, 8–10 секунд, один показ, затем удержание последнего кадра. Это другой сюжет для того же места на главной. В маленьком размере фирменная карточка должна оставаться видимой.

### Запрос на стартовый кадр

> Photorealistic editorial still, 4:3 landscape, 1200 by 900 pixels. Fixed camera at desk height with a natural three-quarter view of a modest home workspace. In the sharp foreground a thick ivory paper card has a clean diamond-shaped opening revealing a small warm coral #E8A18A insert on a pine-green #0B2B26 desk mat. A plain ceramic cup stands beside it. In the softer background an adult developer wearing headphones sits naturally at a laptop. Both hands rest comfortably at the keyboard. Soft morning light from the upper left, credible materials and quiet concentration. Keep the card and person visible in the same frame. The laptop screen is softly defocused, with no readable text or visible software brands. No graphic overlays or dramatic lighting.

### Запрос на видео

> Begin with the supplied still and keep its framing, lens and exposure. The developer listens, gives one small natural nod, then types a short reply with relaxed hands and settles again. The foreground card, coral insert, cup, desk and background objects remain fixed. Keep human anatomy and hand proportions consistent. Soft daylight stays constant. Silent continuous shot lasting eight to ten seconds. End in a quiet settled pose and hold the final composition. No camera motion, readable screen text, logos, floating graphics, exaggerated acting, moving furniture or morphing objects.

Проверить пальцы, положение плеч, постоянство лица и предметов. В настройке главной для этого ролика поставить `loop: false`. Последний кадр остаётся на месте до следующего открытия страницы.

## 3. «Совпало» для страницы входа

Небольшое движение рядом с формой. Итог 1,5–2 секунды, 4:3, один показ. Для статичного постера выбрать финальную позицию, где ромб уже собран. Стартовый кадр для генератора должен показывать смещённые вырезы.

### Запрос на стартовый кадр

> Photorealistic miniature paper composition, overhead, 4:3 landscape, 1200 by 900 pixels. Two thick paper tabs rest on a warm ivory #F0EEE1 tabletop. The left tab is deep pine-green #0B2B26 and the right one muted sage. Each facing edge has a single clean triangular notch. The sage tab is displaced slightly downward so the two notches are visibly misaligned. A small flat coral #E8A18A insert rests under the seam. Fine paper texture, rigid cut edges, short contact shadows and soft daylight from the upper left. Generous space around the tabs. No lettering, logos, hands or overlays.

### Запрос на видео

> Use the supplied still as the exact starting composition. The sage paper tab slides gently upward along one straight axis until the two triangular notches align into one clean diamond-shaped opening. The coral insert becomes clearly visible through the opening. The tab eases to a complete stop and the final composition holds. Keep the left tab, insert and camera fixed. Preserve rigid geometry, paper fibres, steady daylight and believable contact shadows. One short silent shot. The final edited action lasts about two seconds. No bounce, elastic deformation, camera motion, particles, lettering or extra objects.

Форма входа доступна с момента открытия страницы. В финале остаётся неподвижное изображение. Если сервис выдаёт более длинный ролик, вырезать из него завершённый жест с остановкой.

## Подготовка файлов

Для выбранных сцен экспортировать постер WebP и видео MP4 с H.264, без звуковой дорожки. Размер 1200×900 достаточен для предусмотренного блока. Для главной ориентир по весу ролика — до 1,5 МБ, для входа — до 700 КБ. Проверить читаемость волокон и ровность кромок после сжатия. [web.dev о подготовке видео для сайта](https://web.dev/learn/performance/video-performance)

Сохранить файлы в этой папке под следующими именами.

- `home-poster.webp` и `home-film.mp4` для главной.
- `login-poster.webp` и `login-film.mp4` для входа.

## Подключение к сайту

Открыть соседний файл `../brand-motion.js`. В начале находится объект `mediaFiles`. Вписать пути, например так.

```js
const mediaFiles = {
  home: {
    poster: "media/home-poster.webp",
    video: "media/home-film.mp4",
    loop: true
  },
  login: {
    poster: "media/login-poster.webp",
    video: "media/login-film.mp4",
    loop: false
  }
};
```

Пути считаются от папки `assets`. Для второго сюжета главной задать `loop: false`, а описание `alt` у `brand-media-poster` в обеих главных заменить на «Рабочее место разработчика с фирменной карточкой StackPhrase». Если готов только постер, заполнить `poster`, а значение `video` оставить пустой строкой.

Место для медиа уже подключено к `home.html`, `index.html` и `index_1.html`. Оформление находится в отдельных `home.css` и `index_1.css`.

После загрузки постер занимает место действующей иллюстрации. На телефоне, при системном уменьшении движения или включённой экономии трафика в поддерживаемом браузере остаётся постер. На главной ролик запускается, когда попадает в поле зрения, и приостанавливается при скрытии вкладки. Если браузер блокирует автовоспроизведение, на главной остаётся постер. [MDN о запуске видео](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play)

После подключения проверить главную и вход на большом и маленьком экране. На главной проверить запуск ролика, паузу при смене вкладки и вид постера при уменьшении движения или недоступном видео.
