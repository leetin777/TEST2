const STORAGE_KEY = "englishAppProgress";

function loadProgress() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    return JSON.parse(raw);
  }
  return { known: [], unknown: [], quizCorrect: 0, quizTotal: 0 };
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

let progress = loadProgress();
let cardIndex = 0;

// ---------- Tabs ----------
const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabBtns.forEach((b) => b.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "quiz") {
      startQuizQuestion();
    } else if (btn.dataset.tab === "progress") {
      renderProgress();
    }
  });
});

// ---------- Flashcards ----------
const flashcard = document.getElementById("flashcard");
const cardFront = document.getElementById("cardFront");
const cardBack = document.getElementById("cardBack");
const cardCounter = document.getElementById("cardCounter");

function renderCard() {
  const word = WORDS[cardIndex];
  cardFront.textContent = word.en;
  cardBack.textContent = word.ko;
  cardCounter.textContent = `${cardIndex + 1} / ${WORDS.length}`;
  flashcard.classList.remove("flipped");
}

flashcard.addEventListener("click", () => {
  flashcard.classList.toggle("flipped");
});

document.getElementById("prevBtn").addEventListener("click", () => {
  cardIndex = (cardIndex - 1 + WORDS.length) % WORDS.length;
  renderCard();
});

document.getElementById("nextBtn").addEventListener("click", () => {
  cardIndex = (cardIndex + 1) % WORDS.length;
  renderCard();
});

document.getElementById("flipBtn").addEventListener("click", () => {
  flashcard.classList.toggle("flipped");
});

function markWord(listName, otherListName) {
  const word = WORDS[cardIndex].en;
  progress[otherListName] = progress[otherListName].filter((w) => w !== word);
  if (!progress[listName].includes(word)) {
    progress[listName].push(word);
  }
  saveProgress();
  cardIndex = (cardIndex + 1) % WORDS.length;
  renderCard();
}

document.getElementById("knowBtn").addEventListener("click", () => {
  markWord("known", "unknown");
});

document.getElementById("dontKnowBtn").addEventListener("click", () => {
  markWord("unknown", "known");
});

// ---------- Quiz ----------
const quizQuestion = document.getElementById("quizQuestion");
const quizOptions = document.getElementById("quizOptions");
const quizFeedback = document.getElementById("quizFeedback");
const quizNextBtn = document.getElementById("quizNextBtn");
const quizScore = document.getElementById("quizScore");

let currentQuizWord = null;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function startQuizQuestion() {
  currentQuizWord = WORDS[Math.floor(Math.random() * WORDS.length)];
  quizQuestion.textContent = currentQuizWord.en;
  quizFeedback.textContent = "";
  quizNextBtn.style.display = "none";

  const wrongChoices = shuffle(
    WORDS.filter((w) => w.en !== currentQuizWord.en)
  ).slice(0, 3);
  const options = shuffle([currentQuizWord, ...wrongChoices]);

  quizOptions.innerHTML = "";
  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.textContent = opt.ko;
    btn.addEventListener("click", () => handleQuizAnswer(btn, opt));
    quizOptions.appendChild(btn);
  });

  updateQuizScore();
}

function handleQuizAnswer(btn, opt) {
  const buttons = quizOptions.querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true));

  progress.quizTotal += 1;
  if (opt.en === currentQuizWord.en) {
    btn.classList.add("correct");
    quizFeedback.textContent = "정답입니다! 🎉";
    progress.quizCorrect += 1;
  } else {
    btn.classList.add("wrong");
    quizFeedback.textContent = `오답입니다. 정답: ${currentQuizWord.ko}`;
    buttons.forEach((b) => {
      if (b.textContent === currentQuizWord.ko) {
        b.classList.add("correct");
      }
    });
  }

  saveProgress();
  updateQuizScore();
  quizNextBtn.style.display = "block";
}

function updateQuizScore() {
  quizScore.textContent = `점수: ${progress.quizCorrect} / ${progress.quizTotal}`;
}

quizNextBtn.addEventListener("click", startQuizQuestion);

// ---------- Progress ----------
function renderProgress() {
  document.getElementById("knownCount").textContent = progress.known.length;
  document.getElementById("unknownCount").textContent = progress.unknown.length;
  document.getElementById("quizCorrect").textContent = progress.quizCorrect;
  document.getElementById("quizTotal").textContent = progress.quizTotal;
}

document.getElementById("resetBtn").addEventListener("click", () => {
  if (confirm("정말로 모든 학습 진도를 초기화하시겠습니까?")) {
    progress = { known: [], unknown: [], quizCorrect: 0, quizTotal: 0 };
    saveProgress();
    renderProgress();
  }
});

// ---------- Init ----------
renderCard();
renderProgress();
