const states = window.stateMapData;
const svgNamespace = 'http://www.w3.org/2000/svg';
const map = document.querySelector('#state-map');
const form = document.querySelector('#answer-form');
const answerInput = document.querySelector('#capital-answer');
const feedback = document.querySelector('#answer-feedback');
const nextButton = document.querySelector('#next-state');
const completeMessage = document.querySelector('#round-complete');
const submitButton = form.querySelector('.submit-button');
const questionTitle = document.querySelector('#question-title');
const statePaths = new Map();
const stateLabels = new Map();

// These are the capital cities, matched to each state's two-letter code.
const capitals = {
  AL: ['Montgomery'], AK: ['Juneau'], AZ: ['Phoenix'], AR: ['Little Rock'],
  CA: ['Sacramento'], CO: ['Denver'], CT: ['Hartford'], DE: ['Dover'],
  FL: ['Tallahassee'], GA: ['Atlanta'], HI: ['Honolulu'], ID: ['Boise'],
  IL: ['Springfield'], IN: ['Indianapolis'], IA: ['Des Moines'], KS: ['Topeka'],
  KY: ['Frankfort'], LA: ['Baton Rouge'], ME: ['Augusta'], MD: ['Annapolis'],
  MA: ['Boston'], MI: ['Lansing'], MN: ['Saint Paul', 'St. Paul', 'St Paul'],
  MS: ['Jackson'], MO: ['Jefferson City'], MT: ['Helena'], NE: ['Lincoln'],
  NV: ['Carson City'], NH: ['Concord'], NJ: ['Trenton'], NM: ['Santa Fe'],
  NY: ['Albany'], NC: ['Raleigh'], ND: ['Bismarck'], OH: ['Columbus'],
  OK: ['Oklahoma City'], OR: ['Salem'], PA: ['Harrisburg'], RI: ['Providence'],
  SC: ['Columbia'], SD: ['Pierre'], TN: ['Nashville'], TX: ['Austin'],
  UT: ['Salt Lake City'], VT: ['Montpelier'], VA: ['Richmond'], WA: ['Olympia'],
  WV: ['Charleston'], WI: ['Madison'], WY: ['Cheyenne']
};

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(svgNamespace, name);
  for (const [attribute, value] of Object.entries(attributes)) {
    element.setAttribute(attribute, value);
  }
  return element;
}

// Draw all 50 state outlines, then add abbreviations where they fit clearly.
for (const state of states) {
  const path = svgElement('path', {
    class: 'state-shape',
    d: state.d,
    'data-state': state.abbr,
    'aria-label': state.name
  });
  const title = svgElement('title');
  title.textContent = state.name;
  path.append(title);
  map.append(path);
  statePaths.set(state.abbr, path);
}

for (const state of states) {
  const box = statePaths.get(state.abbr).getBBox();
  if (box.width < 12 || box.height < 10) continue;

  let x = box.x + box.width / 2;
  let y = box.y + box.height / 2 + 3;
  if (state.abbr === 'AK') { x = 136; y = 424; }
  if (state.abbr === 'HI') { x = 320; y = 428; }

  const label = svgElement('text', {
    class: 'state-label',
    x: x.toFixed(1),
    y: y.toFixed(1)
  });
  label.textContent = state.abbr;
  map.append(label);
  stateLabels.set(state.abbr, label);
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function normalizeAnswer(answer) {
  return answer.trim().toLocaleLowerCase().replace(/\s+/g, ' ').replace(/\./g, '');
}

const roundStates = shuffle(states).slice(0, 10);
let currentIndex = 0;
let correctCount = 0;

function setStateStatus(stateCode, status) {
  const path = statePaths.get(stateCode);
  const label = stateLabels.get(stateCode);
  path.classList.remove('current', 'correct', 'incorrect');
  path.classList.add(status);
  path.setAttribute('aria-label', `${states.find((state) => state.abbr === stateCode).name}, ${status}`);
  if (label) {
    label.classList.remove('current', 'correct', 'incorrect');
    label.classList.add(status);
  }
}

function showCurrentState() {
  const state = roundStates[currentIndex];
  document.querySelectorAll('.state-shape.current').forEach((path) => path.classList.remove('current'));
  document.querySelectorAll('.state-label.current').forEach((label) => label.classList.remove('current'));
  statePaths.get(state.abbr).classList.add('current');
  stateLabels.get(state.abbr)?.classList.add('current');

  questionTitle.replaceChildren(document.createTextNode(state.name));
  const questionMark = document.createElement('span');
  questionMark.className = 'question-mark';
  questionMark.textContent = '?';
  questionTitle.append(questionMark);
  document.querySelector('.step-current').textContent = String(currentIndex + 1).padStart(2, '0');
  map.querySelector('#map-title').textContent = `Map of the United States with ${state.name} highlighted`;
  answerInput.value = '';
  answerInput.disabled = false;
  submitButton.disabled = false;
  feedback.className = 'feedback';
  feedback.textContent = '';
  nextButton.classList.remove('visible');
  answerInput.focus();
}

function finishRound() {
  form.hidden = true;
  nextButton.classList.remove('visible');
  completeMessage.hidden = false;
  document.querySelector('#final-score').textContent = `${correctCount} / ${roundStates.length}`;
  document.querySelector('#score-note').textContent = `${correctCount} of ${roundStates.length} state capitals correct.`;
  document.querySelector('.question-label').textContent = 'ROUND COMPLETE';
  document.querySelector('.prompt-kicker').textContent = 'You answered all 10 states';
  questionTitle.textContent = 'Nice work!';
  document.querySelector('.prompt-hint').textContent = 'Your answers are marked on the map.';
  document.querySelector('.step-current').textContent = '10';
  map.querySelector('#map-title').textContent = 'Map of the United States with all 10 answers marked';
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const state = roundStates[currentIndex];
  const answer = normalizeAnswer(answerInput.value);
  const isCorrect = capitals[state.abbr].some((capital) => normalizeAnswer(capital) === answer);
  if (isCorrect) correctCount += 1;

  setStateStatus(state.abbr, isCorrect ? 'correct' : 'incorrect');
  document.querySelectorAll('.legend-result').forEach((item) => { item.hidden = false; });
  feedback.className = `feedback ${isCorrect ? 'is-correct' : 'is-incorrect'}`;
  feedback.textContent = isCorrect
    ? `Correct! ${capitals[state.abbr][0]} is the capital of ${state.name}.`
    : `Not quite. The capital of ${state.name} is ${capitals[state.abbr][0]}.`;

  answerInput.disabled = true;
  submitButton.disabled = true;
  if (currentIndex === roundStates.length - 1) {
    finishRound();
  } else {
    nextButton.textContent = 'Continue to next state';
    nextButton.classList.add('visible');
  }
});

nextButton.addEventListener('click', () => {
  currentIndex += 1;
  showCurrentState();
});

showCurrentState();
