import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appPath = path.join(root, "web", "app.js");
const htmlPath = path.join(root, "web", "index.html");

class ClassList {
  constructor(classes) {
    this._set = new Set(classes);
  }
  add(...names) {
    names.forEach((name) => this._set.add(name));
  }
  remove(...names) {
    names.forEach((name) => this._set.delete(name));
  }
  contains(name) {
    return this._set.has(name);
  }
  toggle(name, force) {
    if (force === undefined) {
      if (this._set.has(name)) {
        this._set.delete(name);
        return false;
      }
      this._set.add(name);
      return true;
    }
    if (force) {
      this._set.add(name);
      return true;
    }
    this._set.delete(name);
    return false;
  }
  get value() {
    return [...this._set].join(" ");
  }
}

class Element {
  constructor(tagName, id, classes) {
    this.tagName = tagName;
    this.id = id || "";
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.style = {};
    this.attributes = {};
    this.listeners = {};
    this.textContent = "";
    this.value = "";
    this.max = undefined;
    this.disabled = false;
    this._classList = new ClassList(classes);
  }
  get classList() {
    return this._classList;
  }
  get className() {
    return this._classList.value;
  }
  set className(value) {
    this._classList = new ClassList(String(value).split(/\s+/).filter(Boolean));
  }
  get innerHTML() {
    return "";
  }
  set innerHTML(value) {
    if (value === "") {
      this.children = [];
    }
  }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  append(...nodes) {
    nodes.forEach((node) => this.appendChild(node));
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
  getAttribute(name) {
    return this.attributes[name] ?? null;
  }
  addEventListener(type, handler) {
    (this.listeners[type] ||= []).push(handler);
  }
  querySelectorAll(selector) {
    if (selector.startsWith(".")) {
      const className = selector.slice(1);
      return this.children.filter((child) => child.classList.contains(className));
    }
    return [];
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

function parseDocument(html) {
  const byId = new Map();
  const registry = [];
  const tagPattern = /<([a-zA-Z][\w-]*)\b([^>]*)>/g;
  let match;
  while ((match = tagPattern.exec(html)) !== null) {
    const tagName = match[1].toLowerCase();
    const attributes = match[2];
    const idMatch = /\bid\s*=\s*"([^"]*)"/i.exec(attributes);
    const classMatch = /\bclass\s*=\s*"([^"]*)"/i.exec(attributes);
    const id = idMatch ? idMatch[1] : "";
    const classes = classMatch
      ? classMatch[1].split(/\s+/).filter(Boolean)
      : [];
    const element = new Element(tagName, id, classes);
    registry.push(element);
    if (id && !byId.has(id)) {
      byId.set(id, element);
    }
  }
  return { byId, registry };
}

function createDocument(registry, byId) {
  return {
    documentElement: { dataset: {} },
    getElementById: (id) => byId.get(id) || null,
    createElement: (tagName) => new Element(tagName),
    querySelector: (selector) => {
      if (selector.startsWith(".")) {
        const className = selector.slice(1);
        return registry.find((el) => el.classList.contains(className)) || null;
      }
      if (selector.startsWith("#")) {
        return byId.get(selector.slice(1)) || null;
      }
      return null;
    },
    querySelectorAll: (selector) => {
      if (selector.startsWith(".")) {
        const className = selector.slice(1);
        return registry.filter((el) => el.classList.contains(className));
      }
      return [];
    },
    addEventListener: () => {},
  };
}

function createFetchStub() {
  const topicsPayload = [
    { id: "python", label: "Python", count: 4 },
    { id: "all", label: "All topics", count: 4 },
  ];
  const quizPayload = {
    quizId: "test-quiz",
    topic: "All topics",
    total: 4,
    questions: [
      {
        topic: "Python",
        question: "Question one?",
        choices: ["Alpha", "Beta", "Gamma", "Delta"],
      },
      {
        topic: "Python",
        question: "Question two?",
        choices: ["Epsilon", "Zeta", "Eta", "Theta"],
      },
      {
        topic: "Python",
        question: "Question three?",
        choices: ["A", "B", "C", "D"],
      },
      {
        topic: "Python",
        question: "Question four?",
        choices: ["A", "B", "C", "D"],
      },
    ],
  };
  const calls = [];
  async function fetchStub(url, options = {}) {
    calls.push({ url, method: options.method || "GET", body: options.body });
    if (url === "/api/topics") {
      return { ok: true, json: async () => topicsPayload };
    }
    if (url === "/api/quiz") {
              const requestCount = calls.filter((call) => call.url === "/api/quiz").length;
          if (requestCount === 1) {
            return { ok: true, json: async () => ({ ...quizPayload, topic: "Python" }) };
          }

          return {
            ok: true,
            json: async () => ({
              ...quizPayload,
              quizId: "retry-quiz",
              topic: "Python",
              questions: [
                { ...quizPayload.questions[0], question: "First question on retry?" },
                ...quizPayload.questions.slice(1),
              ],
            }),
          };
    }
    if (url === "/api/submit") {
      return { ok: true, json: async () => ({ score: 1, total: 4, review: [] }) };
    }
    return { ok: false, json: async () => ({ error: `unexpected ${url}` }) };
  }
  return { fetchStub, calls };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

async function waitFor(predicate, message, tries = 100) {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    if (predicate()) {
      return;
    }
    await tick();
  }
  throw new Error(message);
}

function choiceButtonsOf(container) {
  return container.querySelectorAll(".choice");
}

function createEnvironment() {
  const { byId, registry } = parseDocument(
    fs.readFileSync(htmlPath, "utf8"),
  );
  const { fetchStub, calls } = createFetchStub();
  const documentStub = createDocument(registry, byId);

  const requiredIds = [
    "topics",
    "count",
    "count-hint",
    "start-btn",
    "start-screen",
    "quiz-screen",
    "quiz-topic",
    "quiz-progress",
    "progress-bar",
    "question-text",
    "choices",
    "previous-btn",
    "next-btn",
    "result-screen",
    "score",
    "score-message",
    "review",
    "again-btn",
    "error",
  ];
  const missingIds = requiredIds.filter((id) => !byId.has(id));
  if (missingIds.length > 0) {
    throw new Error(`index.html is missing required ids: ${missingIds.join(", ")}`);
  }

  let confirmAnswer = false;
  let confirmCalls = 0;
  const context = vm.createContext({
    document: documentStub,
    fetch: fetchStub,
    console,
    window: {
      matchMedia: () => ({ matches: false }),
      setTimeout: () => 0,
      confirm: () => {
      confirmCalls += 1;
      return confirmAnswer;
     },
      
    },
    localStorage: {
      getItem: () => null,
      setItem: () => {},
    },
  });

  if (typeof context.window.confirm !== "function") {
  throw new Error("Test setup failed: the simulated window needs confirm()");
  }
  vm.runInContext(fs.readFileSync(appPath, "utf8"), context, {
    filename: "web/app.js",
  });

  const click = async (element, type = "click") => {
    const handlers = element.listeners[type] || [];
    for (const handler of handlers) {
      await handler({ preventDefault() {} });
    }
  };

  return {
  byId,
  click,
  calls,
  allowFinish: () => {
    confirmAnswer = true;
  },
  confirmationCount: () => confirmCalls,
};
}

async function startQuiz(environment) {
  const { byId, click } = environment;

  await waitFor(
    () => byId.get("topics").children.length > 0,
    "topics never rendered (loadTopics did not finish)",
  );

  byId.get("count").value = "4";
  await click(byId.get("start-btn"));
  await waitFor(
    () => !byId.get("quiz-screen").classList.contains("hidden"),
    "quiz screen never opened",
  );
}

async function runBackButtonScenario() {
  const checks = [];
  const check = (name, condition, detail) => {
    checks.push({ name, passed: Boolean(condition), detail: condition ? "" : detail });
  };

  const environment = createEnvironment();
  const { byId, click } = environment;
  await startQuiz(environment);

  const questionText = byId.get("question-text");
  const choicesContainer = byId.get("choices");
  const nextButton = byId.get("next-btn");
  const previousButton = byId.get("previous-btn");

  check(
    "question 1 is rendered on start",
    questionText.textContent === "Question one?",
    `question text was "${questionText.textContent}"`,
  );

  let choices = choiceButtonsOf(choicesContainer);
  check(
    "question 1 has four choices",
    choices.length === 4,
    `found ${choices.length} choices`,
  );

  await click(choices[1]);
  check(
    "selecting choice 2 highlights it",
    choices[1].classList.contains("selected"),
    "choice 2 was not highlighted after selection",
  );
  check(
    "next button is enabled after selecting",
    nextButton.disabled === false,
    "next button stayed disabled after selecting a choice",
  );

  await click(nextButton);
  await waitFor(
    () => questionText.textContent === "Question two?",
    "clicking Next did not move to question 2",
  );
  check(
    "Next moves to question 2",
    questionText.textContent === "Question two?",
    `question text was "${questionText.textContent}"`,
  );
  check(
    "previous button is enabled on question 2",
    previousButton.disabled === false,
    "previous button stayed disabled on question 2",
  );

  await click(previousButton);
  await waitFor(
    () => questionText.textContent === "Question one?",
    "clicking Back did not return to question 1",
  );
  check(
    "Back returns to question 1",
    questionText.textContent === "Question one?",
    `question text was "${questionText.textContent}"`,
  );

  choices = choiceButtonsOf(choicesContainer);
  check(
    "original selection is still highlighted after Back",
    choices[1].classList.contains("selected"),
    "choice 2 was no longer highlighted after navigating away and back",
  );
  check(
    "no other choice is highlighted after Back",
    choices.every((choice, index) =>
      index === 1 ? true : !choice.classList.contains("selected"),
    ),
    "more than one choice was highlighted after Back",
  );
  check(
    "next button is enabled after Back",
    nextButton.disabled === false,
    "next button was disabled after Back even though an answer was selected",
  );

  await click(choices[2]);
  check(
    "student can change the restored selection",
    choices[2].classList.contains("selected") &&
      !choices[1].classList.contains("selected"),
    "changing the selection from choice 2 to choice 3 did not update the highlight",
  );

  await click(nextButton);
  await waitFor(
    () => questionText.textContent === "Question two?",
    "second Next click did not move to question 2",
  );
  await click(previousButton);
  await waitFor(
    () => questionText.textContent === "Question one?",
    "second Back click did not return to question 1",
  );
  choices = choiceButtonsOf(choicesContainer);
  check(
    "changed selection persists after another Next/Back round trip",
    choices[2].classList.contains("selected") &&
      !choices[1].classList.contains("selected"),
    "the changed answer did not persist after navigating away and back",
  );

  const errors = checks.filter((entry) => !entry.passed);
  return {
    name: "question 1 selection survives Next then Back and can be changed",
    passed: errors.length === 0,
    checks,
    errors,
  };
}

async function runForwardNavigationScenario() {
  const checks = [];
  const check = (name, condition, detail) => {
    checks.push({ name, passed: Boolean(condition), detail: condition ? "" : detail });
  };

  const environment = createEnvironment();
  const { byId, click } = environment;
  await startQuiz(environment);

  const questionText = byId.get("question-text");
  const nextButton = byId.get("next-btn");

  check(
    "quiz starts on question 1",
    questionText.textContent === "Question one?",
    `question text was "${questionText.textContent}"`,
  );

  const choices = choiceButtonsOf(byId.get("choices"));
  check(
    "question 1 is left unanswered",
    choices.every((choice) => !choice.classList.contains("selected")),
    "a choice was already selected before the student answered",
  );
  check(
    "Next is enabled before question 1 is answered",
    nextButton.disabled === false,
    "Next was disabled while question 1 was unanswered",
  );

  await click(nextButton);

  check(
    "clicking Next moves to question 2 without answering question 1",
    questionText.textContent === "Question two?",
    `after clicking Next the question text was "${questionText.textContent}"`,
  );

  const errors = checks.filter((entry) => !entry.passed);
  return {
    name: "Next moves forward without answering question 1",
    passed: errors.length === 0,
    checks,
    errors,
  };
}

async function runAnsweredProgressScenario() {
  const environment = createEnvironment();
  const { byId, click } = environment;
  await startQuiz(environment);

  function expectProgress(expected, action) {
    const actual = byId.get("progress-bar").style.width;
    if (actual !== expected) {
      throw new Error(`After ${action}: expected ${expected}, saw ${actual}`);
    }
  }

  expectProgress("0%", "starting the quiz");

  await click(byId.get("next-btn"));
  await waitFor(
    () => byId.get("question-text").textContent === "Question two?",
    "Test setup failed: Next did not open question 2",
  );
  expectProgress("0%", "skipping question 1");

  const choices = () => choiceButtonsOf(byId.get("choices"));
  await click(choices()[0]);
  expectProgress("25%", "answering question 2");

  await click(choices()[1]);
  expectProgress("25%", "changing the answer to question 2");

  await click(byId.get("previous-btn"));
  expectProgress("25%", "returning to question 1");

  await click(choices()[0]);
  expectProgress("50%", "answering question 1");

  return {
    name: "Progress bar counts answered questions",
    passed: true,
    checks: [],
    errors: [],
  };
}

async function runRetryTopicScenario() {
  const { byId, click, calls } = createEnvironment();
  const isVisible = (id) => !byId.get(id).classList.contains("hidden");
  const choices = () => choiceButtonsOf(byId.get("choices"));

  await waitFor(
    () => byId.get("topics").children.some((button) => button.dataset.topic === "python"),
    "Test setup failed: the Python topic did not load",
  );

  const pythonButton = byId.get("topics").children.find(
    (button) => button.dataset.topic === "python",
  );
  await click(pythonButton);
  await startQuiz({ byId, click });

  for (let question = 0; question < 4; question += 1) {
    await click(choices()[0]);
    await click(byId.get("next-btn"));
  }

  await waitFor(
    () => isVisible("result-screen"),
    "Test setup failed: the first attempt did not reach the results screen",
  );

  const retryButton = byId.get("retry-topic-btn");
  if (!retryButton) {
    throw new Error("Task 6 failed: Retry same topic button is missing");
  }
  await click(retryButton);

  await waitFor(
    () => isVisible("quiz-screen") &&
      byId.get("question-text").textContent === "First question on retry?",
    "Task 6 failed: retry did not open question 1 of a new quiz",
  );

  const quizRequests = calls.filter(
    (call) => call.url === "/api/quiz" && call.method === "POST",
  );
  const retry = JSON.parse(quizRequests[1]?.body ?? "{}");
  if (quizRequests.length !== 2 || retry.topic !== "python" || retry.count !== 4) {
    throw new Error("Task 6 failed: retry should request a new four-question Python quiz");
  }

  if (choices().some((choice) => choice.classList.contains("selected"))) {
    throw new Error("Task 6 failed: the previous answer is still selected");
  }

  return { name: "Retry the same topic", passed: true, checks: [], errors: [] };
}


async function runConfirmFinishScenario() {
  const environment = createEnvironment();
  const { byId, click, calls, allowFinish, confirmationCount } = environment;
  await startQuiz(environment);

  const choices = () => choiceButtonsOf(byId.get("choices"));
  const next = byId.get("next-btn");
  const submissions = () => calls.filter(
    (call) => call.url === "/api/submit" && call.method === "POST",
  );

  for (let question = 0; question < 3; question += 1) {
    await click(choices()[0]);
    await click(next);
  }
  await click(choices()[0]);
  const lastQuestion = byId.get("question-text").textContent;

  await click(next);
  if (confirmationCount() !== 1 || submissions().length !== 0) {
    throw new Error("Task 8 failed: Finish quiz should ask before submitting");
  }
  if (
    byId.get("quiz-screen").classList.contains("hidden") ||
    byId.get("question-text").textContent !== lastQuestion ||
    !choices()[0].classList.contains("selected")
  ) {
    throw new Error("Task 8 failed: cancelling should keep the last question and answer");
  }

  allowFinish();
  await click(next);
  if (confirmationCount() !== 2 || submissions().length !== 1) {
    throw new Error("Task 8 failed: confirming should submit the quiz once");
  }

  return { name: "Confirm before submitting", passed: true, checks: [], errors: [] };
}


async function main() {
  const scenarios = [];
  const runners = [runConfirmFinishScenario];

  for (const run of runners) {
    try {
      scenarios.push(await run());
    } catch (error) {
      scenarios.push({
        name: run.name,
        passed: false,
        checks: [],
        errors: [
          {
            name: "harness",
            detail: error && error.stack ? error.stack : String(error),
          },
        ],
      });
    }
  }

  const errors = scenarios.flatMap((scenario) =>
    scenario.errors.map((entry) => ({ scenario: scenario.name, ...entry })),
  );

  return {
    passed: errors.length === 0,
    test: "web quiz behaviour scenarios",
    scenarios,
    errors,
  };
}

let report;
try {
  report = await main();
} catch (error) {
  report = {
    passed: false,
    test: "web quiz behaviour scenarios",
    scenarios: [],
    errors: [{ name: "harness", detail: error && error.stack ? error.stack : String(error) }],
  };
}

console.log(JSON.stringify(report, null, 2));
process.exitCode = report.passed ? 0 : 1;
