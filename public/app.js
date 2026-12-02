const question = document.querySelector('#question');
const subject = document.querySelector('#subject');
const ask = document.querySelector('#ask');
const assistantForm = document.querySelector('#assistantForm');
const answer = document.querySelector('#answer');
const answerText = document.querySelector('#answerText');
const practicePanel = document.querySelector('#practicePanel');
const practiceTitle = document.querySelector('#practiceTitle');
const practicePrompt = document.querySelector('#practicePrompt');
const practiceFeedback = document.querySelector('#practiceFeedback');
const practiceAttempt = document.querySelector('#practiceAttempt');
const showNextStep = document.querySelector('#showNextStep');
const practiceProgress = document.querySelector('#practiceProgress');
const stepHint = document.querySelector('#stepHint');
const simplerPromptWrap = document.querySelector('#simplerPromptWrap');
const simplerPrompt = document.querySelector('#simplerPrompt');
const subjectBadge = document.querySelector('#subjectBadge');
const simpler = document.querySelector('#simpler');
const save = document.querySelector('#save');
const clear = document.querySelector('#clear');
const saved = document.querySelector('#saved');
const savedList = document.querySelector('#savedList');
const savedCount = document.querySelector('#savedCount');
const questionCount = document.querySelector('#questionCount');
const mathLevels = document.querySelector('#mathLevels');
const storageKey = 'studystep-explanations';

let lastQuestion = '';
let lastSubject = 'Math';
let lastAnswer = '';
let selectedStep = '';
let answerIntro = [];
let answerSteps = [];
let revealedStepCount = 0;

function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[character]));
}

function normalizeMath(value) {
  return String(value)
    .replace(/\\\((.*?)\\\)/g, '$1')
    .replace(/\\\[(.*?)\\\]/g, '$1')
    .replace(/\$\$(.*?)\$\$/g, '$1')
    .replace(/\$(.*?)\$/g, '$1')
    .replace(/\\left|\\right|\\displaystyle|\\mathrm\b/g, '')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\leq\b/g, '≤')
    .replace(/\\geq\b/g, '≥')
    .replace(/\\neq\b/g, '≠')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\infty\b/g, '∞')
    .replace(/\^\{([^{}]+)\}/g, '^$1')
    .replace(/_\{([^{}]+)\}/g, '_$1');
}

function formatInline(value) {
  return escapeHTML(normalizeMath(value))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\^(\d+)/g, '<sup>$1</sup>');
}

function formatSavedAnswer(value) {
  return formatInline(value || 'No explanation was saved.')
    .replace(/\r?\n/g, '<br>');
}

function resetStepSelection() {
  selectedStep = '';
  simplerPrompt.value = '';
  simplerPromptWrap.classList.add('hidden');
  stepHint.classList.remove('needs-selection');
  stepHint.textContent = 'Click a numbered step, then choose “Explain More Simply.”';
}

function clearPracticeFeedback() {
  practiceFeedback.textContent = '';
  practiceFeedback.className = 'practice-feedback hidden';
}

function setPracticeFeedback(result, feedback) {
  const labels = {
    correct: 'Looks right',
    partly_correct: 'Partly right',
    not_yet: 'Not quite yet',
    check_error: 'Could not check'
  };
  practiceFeedback.textContent = `${labels[result] || labels.check_error}: ${feedback}`;
  practiceFeedback.className = `practice-feedback ${result || 'check_error'}`;
}

function updatePracticePanel() {
  const hasNextStep = revealedStepCount < answerSteps.length;
  const hasFeedback = !practiceFeedback.classList.contains('hidden');
  practicePanel.classList.toggle('hidden', !hasNextStep && !hasFeedback);
  practiceAttempt.disabled = !hasNextStep;
  practiceAttempt.classList.toggle('hidden', !hasNextStep);
  showNextStep.classList.toggle('hidden', !hasNextStep);
  if (!hasNextStep) {
    practiceTitle.textContent = 'All steps revealed';
    practicePrompt.textContent = 'Nice work trying the problem before checking the full explanation.';
    practiceProgress.textContent = `${answerSteps.length} of ${answerSteps.length} steps shown`;
    showNextStep.disabled = true;
    return;
  }

  const nextStepNumber = revealedStepCount + 1;
  practiceTitle.textContent = `Try step ${nextStepNumber} yourself`;
  practicePrompt.textContent = `Before seeing step ${nextStepNumber}, write what you think should happen.`;
  practiceProgress.textContent = `${revealedStepCount} of ${answerSteps.length} steps shown`;
  practiceAttempt.disabled = false;
  showNextStep.disabled = !practiceAttempt.value.trim();
}

function renderVisibleSteps() {
  const introHTML = answerIntro.map(line => `<p>${formatInline(line)}</p>`).join('');
  const visibleSteps = answerSteps.slice(0, revealedStepCount);
  const stepsHTML = visibleSteps.length
    ? `<h3>Steps</h3><ol>${visibleSteps.map((step, index) => `<li><button type="button" class="step-choice" data-step-index="${index}" aria-pressed="false" aria-label="Select step ${index + 1} to explain more simply">${formatInline(step)}</button></li>`).join('')}</ol>`
    : '';
  answerText.innerHTML = introHTML + stepsHTML;
  resetStepSelection();
  updatePracticePanel();
}

function renderAnswer(rawAnswer) {
  const lines = String(rawAnswer || '').replace(/\r/g, '').split('\n');
  const stepPattern = /^\s*(?:\d+[.)]|[-*])\s+(.+)$/;
  const headingPattern = /^\s*#{0,3}\s*(?:steps?|step-by-step explanation)\s*:??\s*$/i;
  answerIntro = [];
  answerSteps = [];
  let inSteps = false;

  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (headingPattern.test(trimmed)) {
      inSteps = true;
      return;
    }
    const match = trimmed.match(stepPattern);
    if (match) {
      answerSteps.push(match[1]);
    } else if (inSteps) {
      answerSteps.push(trimmed);
    } else {
      answerIntro.push(trimmed.replace(/^#{1,3}\s+/, ''));
    }
  });

  if (!answerSteps.length) {
    const fallback = answerIntro.length > 1 ? answerIntro.splice(1) : answerIntro.splice(0);
    answerSteps.push(...fallback);
  }

  revealedStepCount = Math.min(1, answerSteps.length);
  practiceAttempt.value = '';
  clearPracticeFeedback();
  renderVisibleSteps();
}

const storage = {
  read() {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  },
  add(item) {
    const items = [item, ...this.read()].slice(0, 10);
    localStorage.setItem(storageKey, JSON.stringify(items));
    renderSaved();
  }
};

function renderSaved() {
  const items = storage.read();
  saved.classList.toggle('hidden', items.length === 0);
  savedCount.textContent = items.length ? `${items.length} saved` : '';
  savedList.innerHTML = items.map(item => {
    let date = '';
    if (item.date) {
      const parsedDate = new Date(item.date);
      if (!Number.isNaN(parsedDate.getTime())) {
        date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(parsedDate);
      }
    }
    return `<article class="saved-item">
      <div class="saved-meta"><b>${escapeHTML(item.subject || 'General')}</b>${date ? `<time datetime="${escapeHTML(item.date)}">Saved ${escapeHTML(date)}</time>` : ''}</div>
      <p class="saved-question">${escapeHTML(item.question || '')}</p>
      <details>
        <summary>Review explanation</summary>
        <div class="saved-answer">${formatSavedAnswer(item.answer)}</div>
      </details>
    </article>`;
  }).join('');
}

function setSubject(value) {
  const isMath = value === 'Math' || value.startsWith('Math — ');
  const selectedValue = value === 'Math'
    ? (subject.value.startsWith('Math — ') ? subject.value : 'Math — Algebra 1')
    : value;
  subject.value = selectedValue;
  document.querySelectorAll('.subject-category').forEach(button => {
    const active = isMath ? button.dataset.subject === 'Math' : button.dataset.subject === selectedValue;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  mathLevels.classList.toggle('hidden', !isMath);
  document.querySelectorAll('.math-level').forEach(button => {
    const active = isMath && button.dataset.subject === selectedValue;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function setAnswerActions(enabled) {
  simpler.disabled = !enabled;
  save.disabled = !enabled;
}

function updateQuestionCount() {
  questionCount.textContent = `${question.value.length} / ${question.maxLength}`;
}

async function askAI(isSimpler = false) {
  const text = question.value.trim();
  if (isSimpler && !selectedStep) {
    stepHint.classList.add('needs-selection');
    stepHint.textContent = 'Select a numbered step first, then click Explain More Simply.';
    return;
  }
  const message = isSimpler ? lastQuestion : text;
  if (!message) {
    question.focus();
    return;
  }

  ask.disabled = true;
  simpler.disabled = true;
  save.disabled = true;
  ask.innerHTML = '<span class="spinner" aria-hidden="true"></span> Thinking…';
  answer.classList.remove('hidden');
  practiceAttempt.value = '';
  practicePanel.classList.add('hidden');
  clearPracticeFeedback();
  answerText.innerHTML = '<p class="loading-copy">Thinking through the problem…</p>';
  subjectBadge.textContent = subject.value.toUpperCase();

  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        subject: subject.value,
        simpler: isSimpler,
        focusStep: isSimpler ? selectedStep : '',
        focusNote: isSimpler ? simplerPrompt.value.trim() : ''
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = typeof data.error === 'string' ? data.error : data.error?.message;
      throw new Error(error || `The request failed (${response.status}). Please try again.`);
    }

    lastQuestion = text || lastQuestion;
    lastSubject = subject.value;
    if (data.refused) {
      lastAnswer = '';
      answerIntro = [];
      answerSteps = [];
      revealedStepCount = 0;
      practiceAttempt.value = '';
      practicePanel.classList.add('hidden');
      clearPracticeFeedback();
      resetStepSelection();
      answerText.innerHTML = `<p class="refusal-copy">${escapeHTML(data.answer || 'Please ask a respectful school-related question.')}</p>`;
      setAnswerActions(false);
      return;
    }
    lastAnswer = data.answer || '';
    renderAnswer(lastAnswer);
    setAnswerActions(true);
  } catch (error) {
    lastAnswer = '';
    answerText.innerHTML = `<p class="error-copy">${escapeHTML(error.message || 'I could not answer right now. Please try again.')}</p>`;
    setAnswerActions(false);
  } finally {
    ask.disabled = false;
    ask.innerHTML = 'Explain Step by Step <span aria-hidden="true">→</span>';
  }
}

answerText.addEventListener('click', event => {
  const stepButton = event.target.closest('.step-choice');
  if (!stepButton) return;
  selectedStep = stepButton.textContent.trim();
  document.querySelectorAll('.step-choice').forEach(button => {
    const active = button === stepButton;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
  stepHint.classList.remove('needs-selection');
  stepHint.textContent = 'Step selected. Click Explain More Simply.';
  simplerPromptWrap.classList.remove('hidden');
});

document.querySelectorAll('.subject-category, .math-level').forEach(button => {
  button.addEventListener('click', () => setSubject(button.dataset.subject));
});

assistantForm.addEventListener('submit', event => {
  event.preventDefault();
  askAI();
});

simpler.addEventListener('click', () => askAI(true));

clear.addEventListener('click', () => {
  question.value = '';
  lastQuestion = '';
  lastAnswer = '';
  answerIntro = [];
  answerSteps = [];
  revealedStepCount = 0;
  practiceAttempt.value = '';
  practicePanel.classList.add('hidden');
  clearPracticeFeedback();
  subjectBadge.textContent = '';
  answerText.innerHTML = '';
  resetStepSelection();
  answer.classList.add('hidden');
  setAnswerActions(false);
  updateQuestionCount();
  question.focus();
});

practiceAttempt.addEventListener('input', () => {
  if (practiceAttempt.value.trim()) clearPracticeFeedback();
  updatePracticePanel();
});

showNextStep.addEventListener('click', async () => {
  if (!practiceAttempt.value.trim() || revealedStepCount >= answerSteps.length) return;

  const attempt = practiceAttempt.value.trim();
  const expectedStep = answerSteps[revealedStepCount];
  showNextStep.disabled = true;
  showNextStep.textContent = 'Checking…';

  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'checkAttempt',
        question: lastQuestion,
        subject: subject.value,
        attempt,
        expectedStep
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `The check failed (${response.status}).`);
    setPracticeFeedback(data.result, data.feedback || 'Compare your idea with the next step.');
  } catch (error) {
    setPracticeFeedback('check_error', 'I could not check your guess right now. Compare it with the next step below.');
  }

  revealedStepCount += 1;
  practiceAttempt.value = '';
  renderVisibleSteps();
  showNextStep.textContent = 'Show Next Step';
  updatePracticePanel();
  if (revealedStepCount < answerSteps.length) practiceAttempt.focus();
});

save.addEventListener('click', () => {
  if (!lastQuestion || !lastAnswer) return;
  storage.add({ subject: lastSubject, question: lastQuestion, answer: lastAnswer, date: new Date().toISOString() });
  save.innerHTML = '✓ Saved Explanation';
  save.disabled = true;
});

question.addEventListener('input', updateQuestionCount);
updateQuestionCount();
setSubject(subject.value);
setAnswerActions(false);
renderSaved();
