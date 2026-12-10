const states = window.stateMapData;
const svgNamespace = 'http://www.w3.org/2000/svg';
const map = document.querySelector('#state-map');
const form = document.querySelector('#answer-form');
const questionCountSelect = document.querySelector('#question-count');
const answerInput = document.querySelector('#capital-answer');
const feedback = document.querySelector('#answer-feedback');
const nextButton = document.querySelector('#next-state');
const completeMessage = document.querySelector('#round-complete');
const submitButton = form.querySelector('.submit-button');
const questionTitle = document.querySelector('#question-title');
const stepTotal = document.querySelector('#step-total');
const roundSizeLabel = document.querySelector('#round-size');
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

// Draw all 50 state outlines.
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

function getStatePolygons(pathData) {
  const tokens = pathData.match(/[MLZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi) || [];
  const polygons = [];
  let points = [];
  let command = '';

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (/^[MLZ]$/i.test(token)) {
      command = token.toUpperCase();
      if (command === 'M' && points.length >= 3) {
        polygons.push(points);
        points = [];
      } else if (command === 'Z') {
        if (points.length >= 3) polygons.push(points);
        points = [];
        command = '';
      }
      continue;
    }

    if (command === 'M' || command === 'L') {
      points.push({ x: Number(token), y: Number(tokens[index + 1]) });
      index += 1;
      command = 'L';
    }
  }

  if (points.length >= 3) polygons.push(points);
  return polygons;
}

function polygonArea(points) {
  let doubleArea = 0;
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const next = points[(index + 1) % points.length];
    doubleArea += point.x * next.y - next.x * point.y;
  }
  return Math.abs(doubleArea) / 2;
}

function polygonCentroid(points) {
  let doubleArea = 0;
  let xTotal = 0;
  let yTotal = 0;
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const next = points[(index + 1) % points.length];
    const cross = point.x * next.y - next.x * point.y;
    doubleArea += cross;
    xTotal += (point.x + next.x) * cross;
    yTotal += (point.y + next.y) * cross;
  }
  if (Math.abs(doubleArea) < 0.001) return null;
  return { x: xTotal / (3 * doubleArea), y: yTotal / (3 * doubleArea) };
}

function pointInPolygon(point, points) {
  let inside = false;
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
    const currentPoint = points[index];
    const previousPoint = points[previous];
    const crossesEdge = (currentPoint.y > point.y) !== (previousPoint.y > point.y);
    if (crossesEdge && point.x < ((previousPoint.x - currentPoint.x) * (point.y - currentPoint.y))
      / (previousPoint.y - currentPoint.y) + currentPoint.x) {
      inside = !inside;
    }
  }
  return inside;
}

function distanceToPolygonEdge(point, points) {
  let closestDistance = Infinity;
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const edgeLengthSquared = dx * dx + dy * dy;
    const fraction = edgeLengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
      ((point.x - start.x) * dx + (point.y - start.y) * dy) / edgeLengthSquared));
    const nearestX = start.x + fraction * dx;
    const nearestY = start.y + fraction * dy;
    closestDistance = Math.min(closestDistance, Math.hypot(point.x - nearestX, point.y - nearestY));
  }
  return closestDistance;
}

function interiorPolygonCenter(points) {
  const centroid = polygonCentroid(points);
  if (centroid && pointInPolygon(centroid, points)) return centroid;

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  let bestPoint = null;
  let bestDistance = -1;
  const gridSize = 24;

  for (let row = 0; row <= gridSize; row += 1) {
    for (let column = 0; column <= gridSize; column += 1) {
      const point = {
        x: minX + ((maxX - minX) * column) / gridSize,
        y: minY + ((maxY - minY) * row) / gridSize
      };
      if (!pointInPolygon(point, points)) continue;
      const distance = distanceToPolygonEdge(point, points);
      if (distance > bestDistance) {
        bestPoint = point;
        bestDistance = distance;
      }
    }
  }

  return bestPoint || centroid || { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

function stateLabelCenter(state, path) {
  if (state.abbr === 'AK') return { x: 136, y: 424 };
  if (state.abbr === 'HI') return { x: 320, y: 428 };

  const polygons = getStatePolygons(state.d);
  const mainPolygon = polygons.reduce((largest, polygon) => (
    !largest || polygonArea(polygon) > polygonArea(largest) ? polygon : largest
  ), null);
  if (mainPolygon) return interiorPolygonCenter(mainPolygon);

  const box = path.getBBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

// Place each abbreviation at the center of its main land area.
for (const state of states) {
  const path = statePaths.get(state.abbr);
  const box = path.getBBox();
  const { x, y } = stateLabelCenter(state, path);
  const labelClass = box.width < 14 || box.height < 12 ? 'state-label state-label-small' : 'state-label';

  const label = svgElement('text', {
    class: labelClass,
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

let roundStates = [];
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

function showCurrentState({ focusAnswer = true } = {}) {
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
  if (focusAnswer) answerInput.focus();
}

function startRound({ focusAnswer = true } = {}) {
  roundStates = shuffle(states).slice(0, Number(questionCountSelect.value));
  currentIndex = 0;
  correctCount = 0;

  for (const state of states) {
    const path = statePaths.get(state.abbr);
    path.classList.remove('current', 'correct', 'incorrect');
    path.setAttribute('aria-label', state.name);
    const label = stateLabels.get(state.abbr);
    label?.classList.remove('current', 'correct', 'incorrect');
  }
  document.querySelectorAll('.legend-result').forEach((item) => { item.hidden = true; });
  form.hidden = false;
  completeMessage.hidden = true;
  document.querySelector('.question-label').textContent = 'YOUR QUESTION';
  document.querySelector('.prompt-kicker').textContent = 'What is the capital of';
  document.querySelector('.prompt-hint').textContent = 'Type the city name below.';
  stepTotal.textContent = String(roundStates.length);
  roundSizeLabel.textContent = `${roundStates.length} QUESTIONS · ONE AT A TIME`;
  showCurrentState({ focusAnswer });
}

function finishRound() {
  form.hidden = true;
  nextButton.classList.remove('visible');
  completeMessage.hidden = false;
  document.querySelector('#final-score').textContent = `${correctCount} / ${roundStates.length}`;
  document.querySelector('#score-note').textContent = `${correctCount} of ${roundStates.length} state capitals correct.`;
  document.querySelector('.question-label').textContent = 'ROUND COMPLETE';
  document.querySelector('.prompt-kicker').textContent = `You answered all ${roundStates.length} questions`;
  questionTitle.textContent = 'Nice work!';
  document.querySelector('.prompt-hint').textContent = 'Your answers are marked on the map.';
  document.querySelector('.step-current').textContent = String(roundStates.length).padStart(2, '0');
  map.querySelector('#map-title').textContent = `Map of the United States with all ${roundStates.length} answers marked`;
}

questionCountSelect.addEventListener('change', () => startRound({ focusAnswer: false }));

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

startRound();
