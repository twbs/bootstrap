import { Dialog, Toast } from '@bootstrap'

const questions = [
  {
    category: 'Weight',
    question: 'About how much does a typical fluffy cumulus cloud weigh, counting only the water in it?',
    choices: ['About 500 kg', 'About 5,000 kg', 'About 50,000 kg', 'About 500,000 kg'],
    answer: 3,
    fact: 'A typical cumulus cloud holds about 500,000 kg of water. The water stays in the air because it is spread through about 1 cubic kilometre of air as tiny droplets.'
  },
  {
    category: 'Weight',
    question: 'How heavy is the heaviest bowling ball allowed in a game?',
    choices: ['About 2.5 kg', 'About 4.5 kg', 'About 7.3 kg', 'About 12 kg'],
    answer: 2,
    fact: 'Bowling rules set the maximum ball weight at 16 pounds. That weight is about 7.3 kg.'
  },
  {
    category: 'Height',
    question: 'How tall is the Eiffel Tower, including its antenna?',
    choices: ['About 120 m', 'About 210 m', 'About 330 m', 'About 520 m'],
    answer: 2,
    fact: 'The Eiffel Tower is about 330 m tall with its antenna. That height is close to the height of an 81-storey building.'
  },
  {
    category: 'Weight',
    question: 'About how much does a blue whale weigh?',
    choices: ['About 15,000 kg', 'About 50,000 kg', 'About 150,000 kg', 'About 1,500,000 kg'],
    answer: 2,
    fact: 'A blue whale weighs about 150,000 kg. That weight is close to the weight of 25 elephants.'
  },
  {
    category: 'Depth',
    question: 'How deep is the Mariana Trench at its deepest point?',
    choices: ['About 1 km', 'About 4 km', 'About 11 km', 'About 25 km'],
    answer: 2,
    fact: 'Challenger Deep is the deepest point of the Mariana Trench. It is about 10,935 m below the surface.'
  },
  {
    category: 'Length',
    question: 'How long is a Boeing 747 jumbo jet?',
    choices: ['About 35 m', 'About 70 m', 'About 120 m', 'About 200 m'],
    answer: 1,
    fact: 'A Boeing 747 is about 70 m long. That length is close to the length of 3 tennis courts placed end to end.'
  },
  {
    category: 'Weight',
    question: 'About how much does a human heart weigh?',
    choices: ['About 30 g', 'About 300 g', 'About 1 kg', 'About 3 kg'],
    answer: 1,
    fact: 'An adult human heart weighs about 300 g. The heart pumps about 7,500 litres of blood each day.'
  },
  {
    category: 'Volume',
    question: 'How much water does an Olympic swimming pool hold?',
    choices: ['About 250,000 litres', 'About 2.5 million litres', 'About 25 million litres', 'About 250 million litres'],
    answer: 1,
    fact: 'An Olympic pool is 50 m long and 25 m wide. At a depth of 2 m, it holds about 2.5 million litres of water.'
  },
  {
    category: 'Height',
    question: 'About how tall is an adult giraffe?',
    choices: ['About 2.5 m', 'About 3.5 m', 'About 5.5 m', 'About 9 m'],
    answer: 2,
    fact: 'An adult giraffe stands about 5.5 m tall. That height lets a giraffe look through a second-storey window.'
  },
  {
    category: 'Distance',
    question: 'About how many steps does an average adult take to walk 1 kilometre?',
    choices: ['About 130 steps', 'About 650 steps', 'About 1,300 steps', 'About 13,000 steps'],
    answer: 2,
    fact: 'An average step is about 0.75 m long. At that step length, a walk of 1 km takes about 1,300 steps.'
  }
]

const questionBadge = document.querySelector('#questionBadge')
const scoreBadge = document.querySelector('#scoreBadge')
const streakBadge = document.querySelector('#streakBadge')
const progress = document.querySelector('#quizProgress')
const progressBar = document.querySelector('#quizProgressBar')
const questionLabel = document.querySelector('#questionLabel')
const questionCategory = document.querySelector('#questionCategory')
const questionText = document.querySelector('#questionText')
const answerGroup = document.querySelector('#answerGroup')
const quizForm = document.querySelector('#quizForm')
const checkButton = document.querySelector('#checkButton')
const nextButton = document.querySelector('#nextButton')
const restartButton = document.querySelector('#restartButton')
const feedbackRegion = document.querySelector('#feedbackRegion')
const historyList = document.querySelector('#historyList')
const toastTitle = document.querySelector('#toastTitle')
const toastBody = document.querySelector('#toastBody')
const resultsSummary = document.querySelector('#resultsSummary')
const resultsBand = document.querySelector('#resultsBand')
const playAgainButton = document.querySelector('#playAgainButton')

const toast = new Toast(document.querySelector('#feedbackToast'), { delay: 4000 })
const resultsDialog = new Dialog(document.querySelector('#resultsDialog'))

let currentIndex = 0
let score = 0
let streak = 0
let answered = false

function bandFor(finalScore, total) {
  const ratio = total > 0 ? finalScore / total : 0
  if (ratio >= 0.9) {
    return 'Excellent estimating. Your size estimates were very close.'
  }

  if (ratio >= 0.7) {
    return 'Strong estimating. Most of your answers were close.'
  }

  if (ratio >= 0.4) {
    return 'Good progress. Practice with real objects will sharpen your estimates.'
  }

  return 'Keep practicing. Compare objects with objects you know, then estimate again.'
}

function updateStatus() {
  questionBadge.textContent = `Question ${currentIndex + 1} of ${questions.length}`
  scoreBadge.textContent = `Score: ${score}`
  streakBadge.textContent = `Streak: ${streak}`
  const percent = Math.round((currentIndex / questions.length) * 100)
  progress.setAttribute('aria-valuenow', String(percent))
  progressBar.style.width = `${percent}%`
}

function renderQuestion() {
  const current = questions[currentIndex]
  answered = false
  questionLabel.textContent = `Question ${currentIndex + 1}`
  questionCategory.textContent = current.category
  questionText.textContent = current.question
  feedbackRegion.replaceChildren()
  checkButton.hidden = false
  checkButton.disabled = false
  nextButton.hidden = true

  answerGroup.replaceChildren()
  current.choices.forEach((choice, index) => {
    const label = document.createElement('label')
    label.className = 'btn-check btn-outline theme-primary'
    const input = document.createElement('input')
    input.type = 'radio'
    input.name = 'quizAnswer'
    input.value = String(index)
    input.autocomplete = 'off'
    label.append(input, document.createTextNode(choice))
    answerGroup.append(label)
  })

  updateStatus()
  questionText.setAttribute('tabindex', '-1')
  questionText.focus({ preventScroll: true })
}

function showFeedback(correct, current) {
  const alert = document.createElement('div')
  alert.className = correct ? 'alert theme-success' : 'alert theme-danger'
  alert.setAttribute('role', 'status')

  const heading = document.createElement('h3')
  heading.className = 'alert-heading h5'
  heading.textContent = correct ? 'Correct. That is the closest answer.' : 'That is not the closest answer.'

  const fact = document.createElement('p')
  fact.className = 'mb-0'
  fact.textContent = current.fact

  alert.append(heading, fact)
  feedbackRegion.replaceChildren(alert)

  toastTitle.textContent = correct ? 'Correct answer' : 'Not the closest answer'
  toastBody.textContent = correct ? `Score: ${score} of ${currentIndex + 1}. Streak: ${streak}.` : `The closest answer was: ${current.choices[current.answer]}.`
  toast.show()
}

function addHistory(current, selectedIndex, correct) {
  document.querySelector('#historyEmpty')?.remove()
  const item = document.createElement('li')
  item.className = 'list-group-item d-flex justify-content-between align-items-start gap-3'

  const text = document.createElement('span')
  text.textContent = `${current.question} Your answer: ${current.choices[selectedIndex]}.`

  const badge = document.createElement('span')
  badge.className = correct ? 'badge theme-success' : 'badge theme-danger'
  badge.textContent = correct ? 'Correct' : 'Incorrect'

  item.append(text, badge)
  historyList.append(item)
}

function finishQuiz() {
  const percent = 100
  progress.setAttribute('aria-valuenow', String(percent))
  progressBar.style.width = `${percent}%`
  resultsSummary.textContent = `You scored ${score} of ${questions.length}.`
  resultsBand.textContent = bandFor(score, questions.length)
  resultsDialog.show()
}

function restartQuiz() {
  currentIndex = 0
  score = 0
  streak = 0
  historyList.replaceChildren()
  const empty = document.createElement('li')
  empty.className = 'list-group-item fg-2'
  empty.id = 'historyEmpty'
  empty.textContent = 'No answers yet. Your answered questions will appear here.'
  historyList.append(empty)
  renderQuestion()
}

quizForm.addEventListener('submit', event => {
  event.preventDefault()
  if (answered) {
    return
  }

  const selected = answerGroup.querySelector('input[name="quizAnswer"]:checked')
  if (!selected) {
    toastTitle.textContent = 'Choose an answer'
    toastBody.textContent = 'Select 1 answer, then select Check answer.'
    toast.show()
    answerGroup.querySelector('input')?.focus()
    return
  }

  answered = true
  const current = questions[currentIndex]
  const selectedIndex = Number(selected.value)
  const correct = selectedIndex === current.answer

  if (correct) {
    score += 1
    streak += 1
  } else {
    streak = 0
  }

  answerGroup.querySelectorAll('.btn-check').forEach((label, index) => {
    const input = label.querySelector('input')
    input.disabled = true
    if (index === current.answer) {
      label.classList.add('answer-correct')
    }

    if (index === selectedIndex && !correct) {
      label.classList.add('answer-incorrect')
    }
  })

  checkButton.hidden = true
  nextButton.hidden = false
  nextButton.textContent = currentIndex === questions.length - 1 ? 'See results' : 'Next question'
  showFeedback(correct, current)
  addHistory(current, selectedIndex, correct)
  updateStatus()
  nextButton.focus()
})

nextButton.addEventListener('click', () => {
  if (currentIndex === questions.length - 1) {
    finishQuiz()
    return
  }

  currentIndex += 1
  renderQuestion()
})

restartButton.addEventListener('click', restartQuiz)
playAgainButton.addEventListener('click', () => {
  resultsDialog.hide()
  restartQuiz()
})

renderQuestion()
