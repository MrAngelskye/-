"use strict";

const readingLessons = [
  {
    id: "a-picnic-in-the-park",
    title: "A Picnic in the Park",
    level: "A1",
    topic: "Еда и свободное время",
    minutes: 1,
    description: "Мия и её брат обедают в парке.",
    nextPractice: "the-new-meeting-time",
    words: {
      picnic: "пикник",
      sandwiches: "бутерброды",
      blanket: "плед",
      ducks: "утки"
    },
    paragraphs: [
      [
        "It is Sunday. Mia and her brother Ben go to the park. They want to have a ",
        {word: "picnic"},
        ". Mia has two ",
        {word: "sandwiches"},
        " and an apple. Ben has water."
      ],
      [
        "They sit on a red ",
        {word: "blanket"},
        " under a tree. Mia eats a sandwich. Ben eats the other sandwich. Then they share the apple."
      ],
      [
        "After lunch, Mia and Ben walk to the lake. They see three ",
        {word: "ducks"},
        ". At two o’clock, they go home."
      ]
    ],
    questions: [
      {
        prompt: "What day is it?",
        choices: ["Monday", "Sunday", "Friday"],
        answer: 1,
        paragraph: 0,
        explanation: "В первом предложении сказано, что сегодня воскресенье."
      },
      {
        prompt: "What does Ben bring?",
        choices: ["An apple", "Juice", "Water"],
        answer: 2,
        paragraph: 0,
        explanation: "У Бена с собой вода. Яблоко принесла Мия."
      },
      {
        prompt: "What colour is the blanket?",
        choices: ["Red", "Blue", "Green"],
        answer: 0,
        paragraph: 1,
        explanation: "Мия и Бен сидят под деревом на красном пледе."
      },
      {
        prompt: "Mia and Ben see two ducks.",
        choices: ["True", "False"],
        answer: 1,
        paragraph: 2,
        explanation: "У озера они видят трёх уток."
      },
      {
        prompt: "When do they go home?",
        choices: ["At one o’clock", "At three o’clock", "At two o’clock"],
        answer: 2,
        paragraph: 2,
        explanation: "В последнем предложении сказано, что они идут домой в два часа."
      }
    ]
  },
  {
    id: "a-plant-on-the-bus",
    title: "A Plant on the Bus",
    level: "A2",
    topic: "Повседневная жизнь",
    minutes: 2,
    description: "Поездка на рынок, бумажный пакет и неожиданная встреча.",
    nextPractice: "a-note-for-the-next-shift",
    words: {
      pot: "цветочный горшок",
      soil: "земля, почва",
      swap: "обмениваться",
      mint: "мята"
    },
    paragraphs: [
      [
        "On Saturday morning, Lina took the bus to the market. At stop six, an older man got on with a small plant. He sat beside Lina and held the ",
        {word: "pot"},
        " with both hands."
      ],
      [
        "When the bus turned a corner, a little ",
        {word: "soil"},
        " fell on the floor. The man looked worried. Lina took an empty paper bag from her backpack. They put the pot inside the bag, and the rest of the soil stayed inside."
      ],
      [
        "At the market, Lina saw the man again. He was standing beside a table with a sign that said, “",
        {word: "swap", text: "Swap"},
        " a plant.” He told her she could take a plant if she brought one to share."
      ],
      [
        "The next Saturday, Lina came back with a plant from her kitchen. She put it on the table and chose a small ",
        {word: "mint"},
        " plant. On the bus home, she kept it in a paper bag."
      ]
    ],
    questions: [
      {
        prompt: "Where was Lina going at the start of the story?",
        choices: ["To a park", "To the market", "To a friend’s house"],
        answer: 1,
        paragraph: 0,
        explanation: "В первом абзаце сказано, что Лина ехала на рынок."
      },
      {
        prompt: "Why did Lina take a paper bag from her backpack?",
        choices: ["To carry her lunch", "To clean the bus window", "To keep more soil off the bus floor"],
        answer: 2,
        paragraph: 1,
        explanation: "Земля просыпалась на пол. Пакет помог удержать её внутри."
      },
      {
        prompt: "At the market, Lina could take a plant if she brought one to share.",
        choices: ["True", "False"],
        answer: 0,
        paragraph: 2,
        explanation: "Мужчина объяснил правило обмена. Чтобы взять растение, нужно принести своё."
      },
      {
        prompt: "What did Lina choose the next Saturday?",
        choices: ["A larger pot", "A mint plant", "A new backpack"],
        answer: 1,
        paragraph: 3,
        explanation: "Лина принесла своё растение и выбрала мяту."
      },
      {
        prompt: "How did Lina carry her plant on the bus home?",
        choices: ["She sat near the driver.", "She left the plant at the market.", "She carried her plant in a paper bag."],
        answer: 2,
        paragraph: 3,
        explanation: "На обратном пути Лина сразу держала растение в бумажном пакете."
      }
    ]
  },
  {
    id: "the-new-meeting-time",
    title: "The New Meeting Time",
    level: "A1",
    topic: "Сообщение команды",
    minutes: 1,
    description: "Найди актуальное время и место встречи в коротком объявлении.",
    strategy: "Найди в объявлении время и место. В сообщении есть старая и новая информация. Выбери один ответ на каждый вопрос.",
    words: {
      meeting: "встреча",
      desk: "стойка поддержки (help desk)",
      laptop: "ноутбук",
      account: "учётная запись"
    },
    paragraphs: [
      ["Our short team meeting is on Thursday at two o’clock. We meet in Room B, next to the help desk. The old note in the team chat says one o’clock. Please use the new time."],
      ["Bring your laptop. After the meeting, Tom can help you open your work account. If you are late, send Tom a message."]
    ],
    questions: [
      {
        prompt: "What time is the meeting now?",
        choices: ["One o’clock", "Two o’clock", "Three o’clock"],
        answer: 1,
        paragraph: 0,
        explanation: "Два часа — время из нового сообщения. Один час указан в старой заметке."
      },
      {
        prompt: "Where does the team meet?",
        choices: ["In Room B", "At Tom’s desk", "In the team chat"],
        answer: 0,
        paragraph: 0,
        explanation: "Встреча в Room B. Стойку поддержки упоминают как ориентир."
      },
      {
        prompt: "What should you bring?",
        choices: ["A phone", "An account form", "A laptop"],
        answer: 2,
        paragraph: 1,
        explanation: "В начале второго абзаца команду просят принести ноутбуки."
      }
    ]
  },
  {
    id: "a-note-for-the-next-shift",
    title: "A Note for the Next Shift",
    level: "A2",
    topic: "Передача смены в поддержке",
    minutes: 2,
    description: "Разбери заметку об ошибке и найди факты, которые помогают понять её причину.",
    strategy: "Сначала найди, что изменилось перед сбоем. Затем проверь, какой факт подтверждает объяснение. Выбери один ответ на каждый вопрос.",
    words: {
      shift: "рабочая смена",
      delay: "задержка",
      log: "журнал событий",
      ticket: "заявка с описанием проблемы"
    },
    paragraphs: [
      ["Asha started the morning shift at nine. Two customers said the account page was slow. She first checked the office network, but other pages on the site loaded quickly."],
      ["Next, Asha checked the server log. The delay began just after a change to the account page. She turned that change off at ten. By ten past ten, the account page was loading normally again."],
      ["Asha left a note for the next shift. She asked the team to keep the change off and try it on the test site. If the page is slow again, the team should add the exact time to the ticket."]
    ],
    questions: [
      {
        prompt: "What most likely made the account page slow?",
        choices: ["An office network problem", "A change to the account page", "Two customers opening a ticket"],
        answer: 1,
        paragraph: 1,
        explanation: "Задержка началась после изменения страницы. Когда его отключили, страница снова стала загружаться нормально."
      },
      {
        prompt: "Which detail best supports that explanation?",
        choices: ["Asha started work at nine.", "Other pages loaded quickly.", "The account page worked normally after Asha turned off the change."],
        answer: 2,
        paragraph: 1,
        explanation: "Поведение страницы изменилось после отключения правки. Быстрая работа других страниц лишь помогает исключить общую проблему сети."
      },
      {
        prompt: "What should the next shift do with the change?",
        choices: ["Try it on the test site.", "Turn it on again for customers.", "Remove the ticket."],
        answer: 0,
        paragraph: 2,
        explanation: "Аша просит оставить изменение выключенным на рабочем сайте и сначала проверить его на тестовом."
      }
    ]
  }
];
