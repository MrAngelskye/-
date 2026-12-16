"use strict";

const campusLessons = [
  {
    id: "campus-lost-badge",
    title: "A Blue Badge",
    level: "A1",
    topic: "В университете",
    minutes: 1,
    description: "Помоги студенту забрать пропуск после занятия.",
    words: {badge: "пропуск", mine: "мой", desk: "стойка", bring: "принести"},
    paragraphs: [
      ["I find a blue badge under my chair in the computer room. It has a photo of a boy in a green cap. The name on it is Arman."],
      ["I take the badge to the front desk. Then I write to our class. Arman replies, “It’s mine! I can come at two.” The woman at the desk asks him to bring his student card."]
    ],
    questions: [
      {
        prompt: "Where is the badge now?",
        choices: ["Under a chair", "At the front desk", "In a green cap"],
        answer: 1, paragraph: 1,
        explanation: "Пропуск нашли под стулом, а затем отнесли на стойку."
      },
      {
        prompt: "What does Arman need to take with him?",
        choices: ["His student card", "A photo", "A computer"],
        answer: 0, paragraph: 1,
        explanation: "Армана попросили принести студенческий билет."
      }
    ]
  },
  {
    id: "campus-lab-pair",
    title: "Two Seats in Lab B",
    level: "A1",
    topic: "Работа в паре",
    minutes: 1,
    description: "Выбери подходящее время для работы над проектом.",
    words: {free: "свободный", seats: "места", together: "вместе", meet: "встретиться"},
    paragraphs: [
      ["Aida and Leo need two computers for an hour. They want to work together. Lab A has one free computer at ten. Lab B has two free seats at eleven."],
      ["Leo has a class at twelve. Aida sends him a message. “Let’s meet at the door of Lab B at ten fifty. That gives us ten minutes to get ready.”"]
    ],
    questions: [
      {
        prompt: "Why do they choose Lab B?",
        choices: ["It opens at ten.", "Leo has a class there.", "They can both use a computer."],
        answer: 2, paragraph: 0,
        explanation: "В лаборатории B одновременно свободны два места."
      },
      {
        prompt: "When do they plan to meet?",
        choices: ["At 10:50", "At 11:00", "At 12:00"],
        answer: 0, paragraph: 1,
        explanation: "Занятие за компьютерами начнётся в одиннадцать. Встреча у двери назначена на десять минут раньше."
      }
    ]
  },
  {
    id: "campus-bike-count",
    title: "One Bike, Two Beeps",
    level: "A2",
    topic: "Обработка данных",
    minutes: 2,
    description: "Разберись, почему счётчик у стойки для велосипедов ошибся.",
    words: {wheel: "колесо", sensor: "датчик", arrivals: "прибытия", rack: "велосипедная стойка"},
    paragraphs: [
      ["For a class project, Eva put a sensor beside the bike rack. On Monday morning, she saw ten bikes arrive. Her computer showed twenty arrivals."],
      ["She watched one bike closely. The sensor made a sound when the front wheel went past. A second later it made the same sound for the back wheel."],
      ["Eva changed the program to wait two seconds after each sound. It worked for one bike. Now she wants two friends to ride past together."]
    ],
    questions: [
      {
        prompt: "What did the sensor actually count on Monday?",
        choices: ["Students", "Wheels", "Parking spaces"],
        answer: 1, paragraph: 1,
        explanation: "Оба колеса одного велосипеда вызывали отдельный сигнал."
      },
      {
        prompt: "What could go wrong in Eva’s next test?",
        choices: ["A bike may need a new wheel.", "The rack may be too small.", "The program may miss the second bike."],
        answer: 2, paragraph: 2,
        explanation: "Если два велосипеда проедут почти одновременно, второй может попасть в двухсекундную паузу."
      }
    ]
  },
  {
    id: "campus-dim-screen",
    title: "The Screen by the Window",
    level: "A2",
    topic: "Техническая поддержка",
    minutes: 2,
    description: "Сопоставь жалобу на монитор с результатами двух проверок.",
    words: {dim: "тусклый", blinds: "жалюзи", sunlight: "солнечный свет", spare: "запасной"},
    paragraphs: [
      ["Every afternoon, the student at desk eight says the screen looks dim. In the morning, the picture is clear. Dana tries a spare monitor at the same desk. At three o’clock, the new screen is hard to read too."],
      ["Dana closes the blinds. The student can read the small text again. Dana moves the desk so the sunlight falls on the wall beside it. She leaves the original monitor in place."]
    ],
    questions: [
      {
        prompt: "What stayed the same when Dana tried a spare monitor?",
        choices: ["The position of the desk", "The age of the screen", "The monitor itself"],
        answer: 0, paragraph: 0,
        explanation: "Монитор заменили, но проверяли его на том же месте у окна."
      },
      {
        prompt: "Which note best describes the solution?",
        choices: ["A new screen was installed.", "The desk was moved away from direct light.", "The student now works only in the morning."],
        answer: 1, paragraph: 1,
        explanation: "После проверки с жалюзи Дана переставила стол и оставила старый монитор."
      }
    ]
  },
  {
    id: "campus-field-kit",
    title: "A Laptop for the River",
    level: "A2",
    topic: "Выбор оборудования",
    minutes: 2,
    description: "Подбери компьютер для выезда к реке и обработки проб.",
    words: {samples: "образцы", charge: "заряд", outlet: "розетка", lend: "одолжить"},
    paragraphs: [
      ["Our team will collect water samples for six hours. There is no power outlet by the river. We need a computer to enter short notes and numbers. We can run the large model back at the university."],
      ["The lab can lend us a fast laptop with a battery that lasts three hours. A smaller laptop runs for eight hours on one charge. Both have the program we use for notes."],
      ["We pack the smaller one. Before we leave, we open the program with Wi-Fi turned off and save a test note."]
    ],
    questions: [
      {
        prompt: "Why is the smaller laptop a good choice?",
        choices: ["It has a faster model.", "It is the only one with the program.", "It can last the whole trip."],
        answer: 2, paragraph: 1,
        explanation: "На выезде нужно шесть часов работы. Маленький ноутбук держит заряд восемь часов."
      },
      {
        prompt: "What do the students check before leaving?",
        choices: ["Whether they can save notes offline", "Whether the river is clean", "Whether the model runs faster"],
        answer: 0, paragraph: 2,
        explanation: "Команда отключает Wi-Fi и сохраняет пробную заметку."
      }
    ]
  },
  {
    id: "campus-print-queue",
    title: "Twenty Copies of a Map",
    level: "B1",
    topic: "Интерфейс программы",
    minutes: 2,
    description: "Найди причину лишних заданий в очереди печати.",
    words: {queue: "очередь", preview: "предварительный просмотр", tick: "галочка", visible: "видимый"},
    paragraphs: [
      ["A student opens a campus map in the library app and presses Print. The preview stays on the screen. Nothing seems to happen, so she presses the button several more times. At the printer, she finds a queue of identical jobs."],
      ["The team checks the records. Each request reached the printer within a second. The app displayed a small green tick at the bottom of the page, below the part visible on her phone."],
      ["In the next version, the button itself shows the position of the job in the queue. Anyone who needs a second copy can still select Print another."]
    ],
    questions: [
      {
        prompt: "Why did the student keep pressing Print?",
        choices: ["She needed copies for a class.", "She could not see the confirmation.", "The requests were lost."],
        answer: 1, paragraph: 1,
        explanation: "Подтверждение появлялось ниже видимой части страницы."
      },
      {
        prompt: "Which requirement does the new design meet?",
        choices: ["Deliberate repeat orders are still possible.", "Printing is limited to one copy per day.", "The printer works without a queue."],
        answer: 0, paragraph: 2,
        explanation: "Если нужна ещё одна копия, для неё есть отдельная команда."
      }
    ]
  },
  {
    id: "campus-shift-note",
    title: "Before the Night Shift",
    level: "B1",
    topic: "Передача смены",
    minutes: 2,
    description: "Определи, что уже проверено и какой вопрос осталось задать.",
    words: {shift: "смена", receipt: "квитанция", attached: "прикрепил", balance: "остаток на счёте"},
    paragraphs: [
      ["At the end of his shift, Amir leaves a note for Lena. Three students paid for lunch through the campus app. Each received a receipt, but the balance displayed on the home screen stayed the same."],
      ["Amir checked one account with the student present. After they closed the app and opened it again, the correct balance appeared. He attached a screen recording made with a test account."],
      ["Lena is about to close all three reports. Then she notices that the other two students have not replied. She asks them to reopen the app and confirm what they see before she changes the status."]
    ],
    questions: [
      {
        prompt: "What did Amir confirm?",
        choices: ["All three payments failed.", "The students got refunds.", "Reopening the app worked for one student."],
        answer: 2, paragraph: 1,
        explanation: "Амир проверил результат только с одним из трёх студентов."
      },
      {
        prompt: "Why does Lena keep the reports open?",
        choices: ["The recording has no sound.", "She needs evidence from the remaining students.", "Amir forgot to attach a file."],
        answer: 1, paragraph: 2,
        explanation: "Пока двое других студентов не ответили, Лена не знает, помогло ли им то же решение."
      }
    ]
  },
  {
    id: "campus-empty-search",
    title: "The Empty Search",
    level: "B1",
    topic: "Тестирование",
    minutes: 2,
    description: "Составь воспроизводимый отчёт об ошибке поиска в каталоге.",
    words: {title: "название", pasted: "вставленный", space: "пробел", patch: "исправление"},
    paragraphs: [
      ["The library catalogue finds a book when Mira types its title. When she copies the same title from a course page, the search returns no results. The two versions look identical in the search box."],
      ["Mira puts both versions between square brackets in a text editor. The pasted title has a space before the closing bracket. Removing it makes the book appear."],
      ["A developer proposes a patch that removes spaces at both ends of a search. Mira adds a second test using a title with two words. She wants to make sure that the space between them survives."]
    ],
    questions: [
      {
        prompt: "How can another tester reproduce the original problem?",
        choices: ["Add a space after the title.", "Change the order of the words.", "Remove the first letter."],
        answer: 0, paragraph: 1,
        explanation: "Ошибка появляется, если после названия остаётся пробел."
      },
      {
        prompt: "What should the patch preserve?",
        choices: ["Extra spaces at the start", "The brackets from the editor", "Spaces inside the title"],
        answer: 2, paragraph: 2,
        explanation: "Во втором тесте важно сохранить разделитель между словами."
      }
    ]
  },
  {
    id: "campus-room-sensor",
    title: "An Empty Room at Noon",
    level: "B2",
    topic: "Инженерное решение",
    minutes: 3,
    description: "Сравни два способа измерения загрузки переговорной.",
    words: {occupancy: "занятость помещения", motion: "движение", threshold: "порог", occupied: "занятый"},
    paragraphs: [
      ["An engineering team estimates room occupancy from a motion sensor. If it detects no movement for ten minutes, the room appears available. During a silent reading session, a second group walks in with a valid reservation."],
      ["One proposal is to extend the threshold to half an hour. This would prevent some interruptions, although an empty room could then remain unavailable for most of a short break."],
      ["Another proposal is to give the group a small button that renews its booking. The team decides to trial both designs. It will count interrupted sessions and measure how long empty rooms remain marked as occupied."]
    ],
    questions: [
      {
        prompt: "Which assumption failed during the reading session?",
        choices: ["Everyone had made a reservation.", "A lack of movement meant the room was empty.", "The group needed less than ten minutes."],
        answer: 1, paragraph: 0,
        explanation: "Читающие студенты могли долго сидеть неподвижно. Датчик принимал это за отсутствие людей."
      },
      {
        prompt: "Why record two different measures in the trial?",
        choices: ["To distinguish morning and afternoon classes", "To estimate the price of each sensor", "To see whether fewer interruptions come at the cost of wasted room time"],
        answer: 2, paragraph: 2,
        explanation: "Команда учитывает и помехи во время занятий, и время, когда пустое помещение нельзя забронировать."
      }
    ]
  },
  {
    id: "campus-handover",
    title: "Friday in Two Time Zones",
    level: "B2",
    topic: "Международная команда",
    minutes: 3,
    description: "Разбери договорённость о выпуске приложения для двух кампусов.",
    words: {deadline: "крайний срок", absent: "отсутствующий", release: "выпуск", reviewer: "проверяющий"},
    paragraphs: [
      ["Two student teams are releasing a timetable app. Their agreement says that testing will end by Friday afternoon. The second campus finishes work five hours earlier than the first. By the time the first team submits its report, nobody at the second campus is available to review it."],
      ["For the next release, the teams record a single deadline in UTC and reserve a shared half-hour for review. Each campus names one person who can stop the release. If either reviewer is absent, the existing timetable stays online."],
      ["The change means a finished update may occasionally wait until Monday. Both teams accept the delay because a failed release would otherwise leave students without a reliable timetable over the weekend."]
    ],
    questions: [
      {
        prompt: "What caused the first handover to fail?",
        choices: ["A local expression of time had two different meanings.", "The report was written in the wrong language.", "Neither team finished its tests."],
        answer: 0, paragraph: 0,
        explanation: "У каждого кампуса был свой конец рабочего дня, а общего момента передачи не назначили."
      },
      {
        prompt: "One reviewer misses the shared meeting. What should happen?",
        choices: ["Publish the new timetable immediately.", "Keep the current timetable available.", "Remove both versions until Monday."],
        answer: 1, paragraph: 1,
        explanation: "Договорённость требует участия обоих проверяющих. Без одного из них остаётся действующая версия."
      }
    ]
  }
];

campusLessons.forEach((lesson, index) => {
  lesson.nextPractice = campusLessons[index + 1]?.id;
});
