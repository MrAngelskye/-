"use strict";

const introductionRubric = {
  level: "A1",
  minWords: 40,
  maxWords: 70,
  goals: ["Представься и назови свою роль.", "Упомяни два рабочих инструмента.", "Скажи, с какой задачей можешь помочь."],
  phrases: ["Hi, I'm …", "I work as …", "I use …", "I can help with …"],
  revisionTips: [
    "Напиши первое предложение с именем и второе с ролью. Можно использовать «I'm …» и «I work as …».",
    "Назови два инструмента. По возможности уточни, что делаешь с одним из них.",
    "Добавь одну конкретную задачу после «I can help with …»."
  ],
  finishTip: "Прочитай черновик вслух. Длинное предложение можно разбить на два коротких."
};

const bugRubric = {
  level: "A2",
  minWords: 70,
  maxWords: 110,
  goals: ["Опиши шаги, чтобы повторить ошибку.", "Сравни ожидаемый и фактический результат.", "Укажи браузер и устройство."],
  phrases: ["Steps to reproduce:", "I expected …", "Instead, …", "I tested this in …"],
  revisionTips: [
    "Начни с названия страницы. Перечисли действия до сбоя по порядку.",
    "Напиши отдельное предложение для того, что должно было случиться, и для того, что случилось.",
    "Возьми название браузера и тип устройства прямо из условия."
  ],
  finishTip: "Сверь отчёт с условием. Оставь только те действия, которые действительно были в этой ситуации."
};

const reviewRubric = {
  level: "B1",
  minWords: 100,
  maxWords: 160,
  goals: ["Вежливо опиши наблюдение и риск.", "Предложи общее решение без приказного тона.", "Пригласи к обсуждению и предложи проверку."],
  phrases: ["I noticed that …", "This could make it harder to …", "Could we …?", "What do you think about …?"],
  revisionTips: [
    "Назови, где именно заметил проблему, и объясни, почему она может помешать команде.",
    "Сформулируй одно решение как предложение коллеге, например с «Could we …?»",
    "Добавь вопрос коллеге и описываемую одним предложением проверку изменения."
  ],
  finishTip: "Проверь, сможет ли коллега по твоему комментарию понять решение и повторить предложенную проверку."
};

const writingTasks = [
  {
    ...introductionRubric,
    id: "work-intro",
    title: "Meet your team",
    prompt: "You have joined a small software team. Write a short message to introduce yourself in the team chat. Say what you do, name two tools you use, and describe one task you can help with.",
    guide: "Это твоё первое сообщение в чате новой команды. Напиши его по-английски и сверь с пунктами ниже.",
    example: "Hi, I'm Alex. I'm a junior developer on the web team. I use VS Code to write code and Git to save my work. I can help with small changes to our website. I like working with other people. I'm happy to join the team!"
  },
  {
    ...bugRubric,
    id: "bug-report",
    title: "Write a bug report",
    prompt: "You are testing a website in Chrome on a laptop. On the sign-in page, you enter a valid email and password and click Sign in. The button becomes grey, but the page does not open and no error appears. Write a clear bug report to your teammate. Include steps, the expected result, the actual result, your browser and your device.",
    example: "The sign-in form does not open the website after I click Sign in. To reproduce the issue, open the sign-in page, enter a valid email address and password, and click the button. I expected to see the home page. Instead, the button becomes grey and nothing else happens. There is no error message. I tested this in Chrome on a laptop. Could you check what happens when the form is submitted?"
  },
  {
    ...reviewRubric,
    id: "code-review",
    title: "Leave a review comment",
    prompt: "You are reviewing a teammate's change. The same input validation is repeated in three parts of a form. You are concerned that a future update might change one copy and leave the others different. Write a respectful review comment: explain what you noticed, why it matters, and suggest a shared validation function. Ask what your teammate thinks and suggest a way to test the change.",
    example: "Thanks for working on this form. I noticed that the same input validation appears in three places. It works now, but I am concerned that a future change could update one copy and leave the others different. Could we move the common rules into a small shared function? That would give us one place to update and make the individual form handlers easier to read. We could keep the field-specific messages in each handler if that makes the code clearer. What do you think about this approach? To check the change, we could test valid input, empty fields and a few invalid values in all three parts of the form."
  },
  {
    ...introductionRubric,
    id: "join-an-app-test",
    title: "Join an app test",
    independent: true,
    guide: "Напиши команде тестирования перед первой встречей. Представься и расскажи, чем можешь помочь.",
    prompt: "You are meeting a group that will test the next version of an app. Introduce yourself in their chat before the first test. Include your name and role, two tools you can use during the test, and one thing you can help with.",
    example: "Hi, I'm Sam. I'm a trainee on the support team. I use a screen recorder to show problems and a spreadsheet to list them. I can help check the app on a small screen. I have a phone for the test. See you at the meeting!"
  },
  {
    ...bugRubric,
    id: "report-a-profile-bug",
    title: "Report a profile bug",
    independent: true,
    prompt: "You are testing an account page in Firefox on a tablet. You open Profile, change the display name, and tap Save. The loading icon disappears, but the old name is still on the screen. There is no message. Report the issue to a teammate. Include the steps, expected result, actual result, browser and device.",
    example: "The profile page does not save a new display name. To see the issue, open the account page, go to Profile, change the display name and tap Save. I expected the page to show the new name after saving. The loading icon disappears, but I can still see the old name and there is no message. I tested the profile page in Firefox on a tablet. Could you check the save action?"
  },
  {
    ...reviewRubric,
    id: "review-an-error-message",
    title: "Review an error message",
    independent: true,
    prompt: "You are reviewing new error messages. When a save fails, regular users and admins see exactly the same short warning. Support staff cannot tell which error happened. Write a respectful comment that describes the risk, suggests a fix, invites a response and explains how to test the change.",
    example: "Thanks for adding these messages. I noticed that regular users and admins see the same warning when a save fails. That makes the screen consistent, but it might be hard for support to find out what happened. Could we keep the short message for users and add an error code for support? The code could point to a log entry without showing private data on the page. What do you think about that split? To check the change, we could force a save error in each role. Then we can confirm that both people get a useful message and that the error code matches the log."
  }
];

// Условия общие для страницы и сервера: пользователь не может подменить задание в запросе.
if (typeof module !== "undefined" && module.exports) {
  module.exports = writingTasks;
}
