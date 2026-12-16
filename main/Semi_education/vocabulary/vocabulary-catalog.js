"use strict";

const vocabularyTopics = {
  interface: {
    name: "Интерфейс",
    A1: [
      ["screen", "экран", "Look at the screen."],
      ["button", "кнопка", "The green button is on the left."],
      ["page", "страница", "Go to the next page."],
      ["menu", "меню", "The menu is on the left."],
      ["click", "нажимать мышью", "Click the blue button."],
      ["close", "закрывать", "Close this window, please."]
    ],
    A2: [
      ["sign in", "войти в аккаунт", "Use your email to sign in."],
      ["search box", "поле поиска", "Type a city in the search box."],
      ["scroll down", "прокрутить вниз", "Scroll down to see the price."],
      ["tab", "вкладка", "Open the map in a new tab."],
      ["tap", "коснуться экрана", "Tap the photo to make it bigger."],
      ["go back", "вернуться назад", "Go back to the first page."]
    ],
    B1: [
      ["settings", "настройки", "You can change the language in settings."],
      ["shortcut", "сочетание клавиш", "This shortcut opens a new tab."],
      ["preview", "предпросмотр", "Check the preview before you publish."],
      ["layout", "расположение элементов", "The new layout fits a smaller screen."],
      ["drop-down list", "выпадающий список", "Pick a language from the drop-down list."],
      ["undo", "отменить действие", "Can I undo the last change?"]
    ],
    B2: [
      ["clutter", "визуальный шум", "Hiding unused tools reduces clutter."],
      ["placeholder", "текст-подсказка", "The placeholder shows the expected date format."],
      ["accessibility", "доступность", "Keyboard navigation improves accessibility."],
      ["hover over", "навести указатель на", "Hover over a date to see your notes."],
      ["contrast", "контраст", "The grey text needs more contrast."],
      ["responsive", "адаптивный", "A responsive layout adjusts to the width of the screen."]
    ]
  },

  team: {
    name: "Команда",
    A1: [
      ["team", "команда", "Our team is small."],
      ["help", "помощь", "I need help with my laptop."],
      ["ask", "спрашивать", "Can I ask a question?"],
      ["call", "звонок", "Our call is at two."],
      ["together", "вместе", "We work together every day."],
      ["join", "присоединиться", "Can I join the team?"]
    ],
    A2: [
      ["meeting", "встреча", "Our meeting starts at nine."],
      ["share", "делиться", "Please share your screen."],
      ["task", "задача", "My first task is to check the links."],
      ["agree", "соглашаться", "I agree with your idea."],
      ["plan", "план", "What is the plan for today?"],
      ["take turns", "делать по очереди", "We take turns leading the meeting."]
    ],
    B1: [
      ["deadline", "крайний срок", "Can we move the deadline to Friday?"],
      ["feedback", "обратная связь", "Thanks for the feedback on my design."],
      ["catch up", "обменяться новостями", "Let's catch up after lunch."],
      ["in charge of", "отвечать за", "Who is in charge of the demo?"],
      ["postpone", "отложить", "Let's postpone the call until Friday."],
      ["keep in touch", "поддерживать связь", "We keep in touch through the team chat."]
    ],
    B2: [
      ["hand over", "передавать дела", "I'll hand over the project to Maya next week."],
      ["scope", "объём работ", "We reduced the scope to meet the deadline."],
      ["trade-off", "компромисс", "We faced a trade-off between speed and cost."],
      ["delegate", "делегировать", "I need to delegate a few tasks this week."],
      ["reach a decision", "принять решение", "Can we reach a decision by noon?"],
      ["bottleneck", "узкое место", "The approval process has become a bottleneck."]
    ]
  },

  code: {
    name: "Разработка",
    A1: [
      ["open", "открывать", "Open the file."],
      ["start", "запускать", "Start the app."],
      ["change", "менять", "Change the colour to blue."],
      ["line", "строка", "Read the first line of code."],
      ["write", "писать", "I write code at home."],
      ["stop", "останавливать", "Stop the program here."]
    ],
    A2: [
      ["fix", "исправлять", "Can we fix this error today?"],
      ["test", "проверять", "Let's test the new game together."],
      ["run", "запускать", "How do I run this program?"],
      ["error", "ошибка", "I see an error on line ten."],
      ["file", "файл", "Save the file before you close it."],
      ["check", "проверять", "Check the spelling of the file name."]
    ],
    B1: [
      ["bug", "ошибка в программе", "We found a bug in the shopping cart."],
      ["release", "выпуск версии", "We have two days until the next release."],
      ["source code", "исходный код", "The source code is available to everyone."],
      ["function", "функция", "This function adds two numbers."],
      ["loop", "цикл", "The loop stops at the last item."],
      ["branch", "ветка кода", "Create a new branch for this fix."]
    ],
    B2: [
      ["workaround", "временное решение", "We found a workaround while we wait for a fix."],
      ["roll back", "откатить изменения", "We had to roll back the latest update."],
      ["dependency", "зависимость", "The build failed because a dependency was missing."],
      ["refactor", "улучшить структуру кода", "Let's refactor this function without changing its behaviour."],
      ["edge case", "граничный случай", "An empty list is an edge case we forgot to test."],
      ["merge conflict", "конфликт при слиянии", "We solved the merge conflict together."]
    ]
  },

  data: {
    name: "Данные",
    A1: [
      ["name", "имя", "Write your name here."],
      ["number", "число", "Type a number from one to ten."],
      ["list", "список", "My name is on the list."],
      ["date", "дата", "What date is on the file?"],
      ["table", "таблица", "The table has three columns."],
      ["find", "находить", "Can you find my name on the list?"]
    ],
    A2: [
      ["folder", "папка", "Keep the photos in one folder."],
      ["save", "сохранять", "Save your work before you leave."],
      ["copy", "копия", "I have a copy on my laptop."],
      ["row", "строка таблицы", "Put each name in a new row."],
      ["column", "столбец", "The last column shows the price."],
      ["sort", "сортировать", "Sort the files by date."]
    ],
    B1: [
      ["backup", "резервная копия", "Make a backup before the update."],
      ["upload", "загружать на сервер", "Upload the report to the shared folder."],
      ["access", "доступ", "Who has access to these files?"],
      ["filter", "отфильтровать", "Filter the results by country."],
      ["record", "запись в базе данных", "Each record contains a name and a date."],
      ["remove", "удалять", "Remove the empty rows before you save the table."]
    ],
    B2: [
      ["retrieve", "извлекать данные", "The app can retrieve a record by its ID."],
      ["query", "запрос к базе данных", "This query returns the ten most recent orders."],
      ["retention", "хранение данных", "Our retention policy covers old messages too."],
      ["duplicate", "дубликат", "The import created a duplicate of the first record."],
      ["outlier", "нетипичное значение", "One outlier pushed the average up."],
      ["data loss", "потеря данных", "A daily backup limits the risk of data loss."]
    ]
  },

  devices: {
    name: "Устройства",
    A1: [
      ["laptop", "ноутбук", "My laptop is on the desk."],
      ["keyboard", "клавиатура", "I need a new keyboard."],
      ["mouse", "компьютерная мышь", "This mouse is too small."],
      ["phone", "телефон", "My phone is in my bag."],
      ["camera", "камера", "Is your camera on?"],
      ["printer", "принтер", "The printer is next to the door."]
    ],
    A2: [
      ["charger", "зарядное устройство", "Can I use your charger?"],
      ["headphones", "наушники", "I wear headphones during calls."],
      ["plug in", "подключить к сети", "Please plug in the printer."],
      ["turn off", "выключать", "Turn off the camera after the call."],
      ["battery", "аккумулятор", "My battery is almost empty."],
      ["cable", "кабель", "This cable is too short for my desk."]
    ],
    B1: [
      ["wireless", "беспроводной", "I use a wireless keyboard at work."],
      ["storage space", "место на диске", "How much storage space do we need?"],
      ["second monitor", "второй монитор", "I keep my notes on a second monitor."],
      ["overheat", "перегреваться", "A laptop can overheat on a soft surface."],
      ["adapter", "переходник", "We need an adapter for this projector."],
      ["touchpad", "сенсорная панель", "Use two fingers to scroll on the touchpad."]
    ],
    B2: [
      ["compatible", "совместимый", "Is this monitor compatible with my laptop?"],
      ["power supply", "блок питания", "The old power supply makes a buzzing sound."],
      ["wear out", "изнашиваться", "The keys wear out after years of daily use."],
      ["built-in", "встроенный", "The built-in microphone picks up keyboard noise."],
      ["peripheral", "периферийное устройство", "A scanner is a peripheral you can connect to your computer."],
      ["battery life", "время работы от аккумулятора", "Lowering the brightness can extend battery life."]
    ]
  },

  internet: {
    name: "Интернет",
    A1: [
      ["website", "сайт", "Our school has a website."],
      ["link", "ссылка", "Here is the link to the video."],
      ["online", "в сети", "Are you online now?"],
      ["video", "видео", "This video is two minutes long."],
      ["search", "искать", "Search for a hotel near the station."],
      ["map", "карта", "Find my town on the map."]
    ],
    A2: [
      ["browser", "браузер", "Try another browser on your phone."],
      ["download", "скачивать", "You can download the guide here."],
      ["connect", "подключаться", "I can't connect to the internet."],
      ["address", "адрес", "Type the address into your browser."],
      ["refresh", "обновить страницу", "Refresh the page to see the new price."],
      ["offline", "без доступа к сети", "You can read this article offline."]
    ],
    B1: [
      ["connection", "соединение", "My connection dropped during the call."],
      ["bookmark", "закладка", "Add a bookmark so you can find this page later."],
      ["signal", "сигнал", "The signal is stronger by the window."],
      ["load", "загружаться", "Some images take a long time to load."],
      ["stream", "смотреть онлайн", "We can stream the lecture from home."],
      ["network", "сеть", "All the printers use the same network."]
    ],
    B2: [
      ["bandwidth", "пропускная способность", "Video calls need more bandwidth than text messages."],
      ["latency", "задержка передачи данных", "High latency makes the game feel slow."],
      ["outage", "перебой в работе", "The outage affected three of our offices."],
      ["redirect", "перенаправлять", "The old link should redirect visitors to our new site."],
      ["unreliable", "нестабильный", "The connection gets unreliable in heavy rain."],
      ["keep up with", "справляться с", "Our servers can barely keep up with the traffic."]
    ]
  },

  support: {
    name: "Поддержка",
    A1: [
      ["problem", "проблема", "I have a problem with my phone."],
      ["slow", "медленный", "The app is very slow today."],
      ["again", "снова", "Please try again."],
      ["work", "работать", "Does the printer work now?"],
      ["show", "показывать", "Can you show me the message?"],
      ["wait", "подождать", "Please wait a minute."]
    ],
    A2: [
      ["restart", "перезапустить", "Can you restart the app?"],
      ["update", "обновление", "There is a new update for your phone."],
      ["missing", "отсутствующий", "One photo is missing from the folder."],
      ["try", "попробовать", "Try a different cable."],
      ["describe", "описать", "Can you describe the problem?"],
      ["turn on", "включить", "Turn on the printer and wait a minute."]
    ],
    B1: [
      ["screenshot", "снимок экрана", "Please send a screenshot of the error."],
      ["issue", "неполадка", "Does the issue happen on every call?"],
      ["freeze", "зависать", "Does the app freeze when you open a photo?"],
      ["support ticket", "заявка в поддержку", "I opened a support ticket about the printer."],
      ["steps", "последовательность действий", "What steps did you take before the app closed?"],
      ["resolve", "устранить проблему", "A small update should resolve the issue."]
    ],
    B2: [
      ["reproduce", "воспроизвести ошибку", "We couldn't reproduce the problem on another device."],
      ["rule out", "исключить", "We tested a second cable to rule out a loose connection."],
      ["root cause", "первопричина", "The team is still looking for the root cause."],
      ["intermittent", "периодически возникающий", "An intermittent fault is hard to diagnose."],
      ["escalate", "передать на следующий уровень", "I'll escalate this ticket to our engineering team."],
      ["affected users", "затронутые пользователи", "We sent an update to all affected users."]
    ]
  },

  email: {
    name: "Переписка",
    A1: [
      ["email", "электронное письмо", "I got your email today."],
      ["message", "сообщение", "I have a message for you."],
      ["send", "отправлять", "Please send me the photo."],
      ["read", "читать", "I read my email every morning."],
      ["thank you", "спасибо", "Thank you for your help."],
      ["from", "от", "This email is from my teacher."]
    ],
    A2: [
      ["reply", "ответить", "Can you reply before lunch?"],
      ["subject", "тема письма", "Write the date in the subject line."],
      ["inbox", "входящие письма", "My inbox is full."],
      ["attach", "прикрепить", "Please attach a photo of the box."],
      ["forward", "переслать", "I'll forward the email to you."],
      ["let me know", "дай мне знать", "Let me know when you get the file."]
    ],
    B1: [
      ["attachment", "вложение", "The invoice is in the attachment."],
      ["recipient", "получатель", "Check the recipient before you click Send."],
      ["draft", "черновик", "I saved my reply as a draft."],
      ["confirm", "подтвердить", "Could you confirm the meeting time?"],
      ["by the way", "кстати", "By the way, the link works now."],
      ["get back to", "ответить позже", "I'll get back to you after the meeting."]
    ],
    B2: [
      ["follow up", "вернуться к вопросу", "I'm writing to follow up on my last email."],
      ["clarify", "уточнить", "Could you clarify what you mean by urgent?"],
      ["for reference", "для справки", "I've included the old schedule for reference."],
      ["overlook", "упустить из виду", "It's easy to overlook an attachment on a small screen."],
      ["keep me posted", "держи меня в курсе", "Please keep me posted on any changes."],
      ["acknowledge", "подтвердить", "Please acknowledge receipt of the signed form."]
    ]
  },

  career: {
    name: "Карьера",
    A1: [
      ["job", "работа", "I like my new job."],
      ["office", "офис", "Our office is near the park."],
      ["company", "компания", "My sister works for a small company."],
      ["manager", "руководитель", "Our manager is here today."],
      ["full-time", "с полной занятостью", "I'm looking for a full-time job."],
      ["start work", "начинать работу", "I start work at nine."]
    ],
    A2: [
      ["interview", "собеседование", "I have an interview on Monday."],
      ["skill", "навык", "What new skill would you like to learn?"],
      ["apply for", "подать заявку на", "I'd like to apply for this job."],
      ["salary", "зарплата", "What is the starting salary?"],
      ["work from home", "работать из дома", "We work from home on Fridays."],
      ["experience", "опыт работы", "Do you have experience with this software?"]
    ],
    B1: [
      ["internship", "стажировка", "My internship starts in June."],
      ["job offer", "предложение о работе", "I received a job offer yesterday."],
      ["strength", "сильная сторона", "My main strength is explaining difficult ideas."],
      ["role", "должность", "What do you enjoy most about your current role?"],
      ["portfolio", "портфолио", "My portfolio includes three mobile apps."],
      ["take on", "брать на себя", "I'm ready to take on more responsibility."]
    ],
    B2: [
      ["qualifications", "квалификация", "What qualifications do you need for this position?"],
      ["negotiate", "согласовать условия", "Can we negotiate a later start date?"],
      ["career path", "путь профессионального развития", "My first project changed my career path."],
      ["meet the criteria", "соответствовать критериям", "Does my experience meet the criteria for this role?"],
      ["probation period", "испытательный срок", "My probation period ends in August."],
      ["transferable skills", "навыки, полезные в разных профессиях", "Teaching gave me transferable skills such as public speaking."]
    ]
  },

  study: {
    name: "Учёба",
    A1: [
      ["lesson", "урок", "Our English lesson starts at ten."],
      ["word", "слово", "What does this word mean?"],
      ["question", "вопрос", "I have one more question."],
      ["answer", "ответ", "Write your answer here."],
      ["listen", "слушать", "Listen to the short story."],
      ["learn", "учить", "I want to learn five new words today."]
    ],
    A2: [
      ["practise", "практиковаться", "We practise English after class."],
      ["repeat", "повторить", "Could you repeat the last sentence?"],
      ["example", "пример", "Can you give me an example?"],
      ["mistake", "ошибка в задании", "I made a mistake in the first sentence."],
      ["remember", "помнить", "Do you remember this word?"],
      ["take notes", "делать записи", "I take notes while I watch the lesson."]
    ],
    B1: [
      ["assignment", "учебное задание", "We have to finish the assignment by Friday."],
      ["look up", "посмотреть в словаре", "I often look up new words on my phone."],
      ["pronunciation", "произношение", "I record my voice to check my pronunciation."],
      ["make progress", "делать успехи", "Short daily lessons help me make progress."],
      ["revise", "повторять материал", "I need to revise these verbs before the test."],
      ["hand in", "сдать работу", "You can hand in your essay online."]
    ],
    B2: [
      ["summarise", "кратко изложить", "Can you summarise the article in three sentences?"],
      ["put into practice", "применить на практике", "This is an idea we can put into practice today."],
      ["fluency", "беглость речи", "Regular conversations improve fluency."],
      ["fall behind", "отставать", "It's easy to fall behind if you miss a week."],
      ["retain", "сохранять в памяти", "Using new words in context helps me retain them."],
      ["in your own words", "своими словами", "Explain the main idea in your own words."]
    ]
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = vocabularyTopics;
