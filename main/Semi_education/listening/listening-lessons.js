"use strict";

const listeningLessons = [
  {
    id: "first-team-call",
    level: "A1",
    title: "Your first team call",
    type: "Голосовое сообщение",
    context: "Ты только пришёл в команду поддержки. Майя рассказывает, как подготовиться к первому звонку.",
    transcript: [
      "Hi, I'm Maya. I work with the support team. We have a short call at ten. Please open the team chat before the call.",
      "After the call, send me a message. I can help you set up your laptop."
    ],
    followUp: {
      task: "Скажи новому коллеге по-английски, когда будет звонок и что открыть перед ним.",
      example: "The call is at ten. Open the team chat before the call."
    },
    questions: [
      {
        prompt: "What time is the call?",
        choices: ["At nine", "At ten", "At eleven"],
        answer: 1,
        explanation: "Майя говорит, что короткий звонок будет в десять.",
        quote: "We have a short call at ten."
      },
      {
        prompt: "What should you open before the call?",
        choices: ["Your email", "A document", "The team chat"],
        answer: 2,
        explanation: "До звонка Майя просит открыть чат команды.",
        quote: "Please open the team chat before the call."
      },
      {
        prompt: "What can Maya help you set up?",
        choices: ["Your laptop", "Your phone", "Your account"],
        answer: 0,
        explanation: "После звонка Майя может помочь настроить ноутбук.",
        quote: "I can help you set up your laptop."
      }
    ]
  },
  {
    id: "demo-room",
    playback: "speech",
    level: "A1",
    title: "Where is the demo?",
    type: "Озвучка браузера",
    context: "Джо готовит показ приложения для команды. Послушай её сообщение Бену.",
    transcript: [
      "Hi, Ben. It's Jo. The demo is in room three today. Room two is too small.",
      "Please bring your laptop. I have the screen and the cable. See you at ten!"
    ],
    followUp: {
      task: "Ответь Джо от имени Бена. Подтверди по-английски, куда придёшь и что возьмёшь.",
      example: "See you in room three. I'll bring my laptop."
    },
    questions: [
      {
        prompt: "Where is the demo today?",
        choices: ["In room two", "In room three", "Online"],
        answer: 1,
        explanation: "Встреча пройдёт в третьей комнате. Вторая слишком мала.",
        quote: "The demo is in room three today."
      },
      {
        prompt: "What should Ben bring?",
        choices: ["His laptop", "A screen", "A cable"],
        answer: 0,
        explanation: "Экран и кабель уже есть у Джо. Бену нужно взять ноутбук.",
        quote: "Please bring your laptop."
      },
      {
        prompt: "When will Ben and Jo meet?",
        choices: ["At eight", "At nine", "At ten"],
        answer: 2,
        explanation: "В конце сообщения Джо называет время встречи — десять часов.",
        quote: "See you at ten!"
      }
    ]
  },
  {
    id: "blank-booking-page",
    level: "A2",
    title: "A message about the booking page",
    type: "Сообщение об ошибке",
    context: "Коллега сообщает о проблеме на странице бронирования. Послушай, как её повторить.",
    transcript: [
      "Hi, it's Jordan from the web team. I found a problem on the booking page this morning. When I choose a date and press Save, the page goes blank.",
      "It happens on my phone, but the same steps work on my laptop. I've added a screenshot to the ticket. Please try it on your phone before we change anything."
    ],
    followUp: {
      task: "Передай коллеге по-английски, на каком устройстве возникла проблема и что ему нужно проверить.",
      example: "The problem happens on Jordan's phone. Try the same steps on your phone before changing the page."
    },
    nextLesson: "support-ticket",
    questions: [
      {
        prompt: "What happens when Jordan presses Save?",
        choices: ["The selected date changes", "A warning appears", "The page goes blank"],
        answer: 2,
        explanation: "После нажатия Save на странице ничего не остаётся.",
        quote: "When I choose a date and press Save, the page goes blank."
      },
      {
        prompt: "Where does Jordan see the problem?",
        choices: ["On a phone", "On a laptop", "On both devices"],
        answer: 0,
        explanation: "Ошибка появляется на телефоне. На ноутбуке те же шаги работают.",
        quote: "It happens on my phone, but the same steps work on my laptop."
      },
      {
        prompt: "What does Jordan ask the team to do first?",
        choices: ["Change the Save button", "Try the same steps on a phone", "Add a new date"],
        answer: 1,
        explanation: "Прежде чем менять страницу, Джордан просит команду повторить шаги на телефоне.",
        quote: "Please try it on your phone before we change anything."
      }
    ]
  },
  {
    id: "support-ticket",
    level: "A2",
    title: "An update from support",
    type: "Голосовое сообщение",
    context: "Кейси оставляет сообщение о заявке в поддержку. Выясни, где возникла проблема и с чего начать проверку.",
    transcript: [
      "Hi, I'm Casey from support. I opened the help page and clicked Send. A message said my request was saved, but the form stayed on the screen.",
      "I saw this on my laptop. The same form closes on my phone. Before we edit the page, please check if the request is in the support system. I added the details to ticket forty-two."
    ],
    followUp: {
      task: "Скажи по-английски, что увидел Кейси и какое действие в итоге просит выполнить.",
      example: "Casey sent the form, but it stayed open. Please check if the request reached the support system."
    },
    questions: [
      {
        prompt: "What happens to the form after Casey clicks Send?",
        choices: ["It stays on the screen", "It closes", "A new form opens"],
        answer: 0,
        explanation: "На экране появляется сообщение, но сама форма остаётся открытой.",
        quote: "A message said my request was saved, but the form stayed on the screen."
      },
      {
        prompt: "Where did Casey see the problem?",
        choices: ["On a phone", "On both devices", "On a laptop"],
        answer: 2,
        explanation: "Кейси заметил проблему на ноутбуке. На телефоне форма закрывается.",
        quote: "I saw this on my laptop. The same form closes on my phone."
      },
      {
        prompt: "What should the team check first?",
        choices: ["Whether the Send button is visible", "Whether the request reached the support system", "Whether the customer can log in"],
        answer: 1,
        explanation: "Прежде чем менять страницу, нужно проверить, попала ли заявка в систему поддержки.",
        quote: "Before we edit the page, please check if the request is in the support system."
      }
    ]
  },
  {
    id: "search-update",
    level: "B1",
    title: "Rolling out a search update",
    type: "План выпуска",
    context: "Команда готовится обновить поиск. Послушай, что она проверит перед запуском для всех пользователей.",
    transcript: [
      "Before we deploy, here's the plan for the search update. We'll turn it on for a small group of users first. The new search is faster in our tests, but we don't know how it will behave when everyone is online.",
      "I'll watch the error rate for the first twenty minutes. If it goes up, we'll switch back to the old search. If it stays steady, we can give the rest of our users access tomorrow."
    ],
    followUp: {
      task: "Кратко перескажи план по-английски. Упомяни первый этап и объясни, при каком условии команда вернёт старый поиск.",
      example: "We'll enable the new search for a small group first and watch for errors. If the error rate rises, we'll go back to the old search."
    },
    questions: [
      {
        prompt: "Why will only a small group get the update first?",
        choices: ["The old search has stopped working", "The team needs to see how it works with real users", "The new search is still slower in tests"],
        answer: 1,
        explanation: "В тестах поиск быстрее, но пока неизвестно, как он поведёт себя под реальной нагрузкой.",
        quote: "The new search is faster in our tests, but we don't know how it will behave when everyone is online."
      },
      {
        prompt: "What will the team watch during the first twenty minutes?",
        choices: ["The number of new accounts", "The size of the search index", "The error rate"],
        answer: 2,
        explanation: "В первые двадцать минут команда будет следить за долей ошибок.",
        quote: "I'll watch the error rate for the first twenty minutes."
      },
      {
        prompt: "When would the team switch back to the old search?",
        choices: ["If the error rate goes up", "If the error rate stays steady", "As soon as the update is live"],
        answer: 0,
        explanation: "Команда вернёт старый поиск, если ошибок станет больше.",
        quote: "If it goes up, we'll switch back to the old search."
      },
      {
        prompt: "If the error rate stays steady, when can everyone get access?",
        choices: ["Today", "Tomorrow", "Next week"],
        answer: 1,
        explanation: "Если доля ошибок не вырастет, остальных пользователей можно подключить завтра.",
        quote: "If it stays steady, we can give the rest of our users access tomorrow."
      }
    ]
  }
];
