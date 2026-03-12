import { RedirectPopup } from './RedirectPopup'

export class BasketballScore {
  constructor() {
    if (BasketballScore.instance) return BasketballScore.instance
    this.container = null
    this.scoreElement = null
    this.attemptsElement = null
    this.percentageElement = null
    this.toggleButton = null
    this.closeButton = null
    this.scene = null
    this.initialized = false
    this.isPanelVisible = false
    this.score = 0
    this.attempts = 0
    BasketballScore.instance = this
  }

  static getInstance() {
    if (!BasketballScore.instance) BasketballScore.instance = new BasketballScore()
    return BasketballScore.instance
  }

  init() {
    this.container = document.getElementById('basketball-score-container')
    this.scoreElement = document.getElementById('score-value')
    this.attemptsElement = document.getElementById('attempts-value')
    this.percentageElement = document.getElementById('percentage-value')
    this.toggleButton = document.getElementById('score-toggle-button')
    this.closeButton = document.getElementById('score-close-button')
    this.scene = document.querySelector('a-scene')
    if (!this.container || !this.scoreElement || !this.attemptsElement) return
    if (this.toggleButton) this.toggleButton.addEventListener('click', this.showPanel.bind(this))
    if (this.closeButton) this.closeButton.addEventListener('click', this.hidePanel.bind(this))
    if (this.scene) {
      this.scene.addEventListener('basketball-shot', this.onShot.bind(this))
      this.scene.addEventListener('basketball-score', this.onScore.bind(this))
      this.scene.addEventListener('basketball-reset', this.onReset.bind(this))
    }
    this.initialized = true
  }

  showPanel() {
    if (this.container) {
      this.container.classList.add('visible')
      this.isPanelVisible = true
      if (this.toggleButton) this.toggleButton.classList.add('hidden')
    }
  }

  hidePanel() {
    if (this.container) {
      this.container.classList.remove('visible')
      this.isPanelVisible = false
      if (this.toggleButton) this.toggleButton.classList.remove('hidden')
    }
  }

  onShot() {
    this.attempts++
    this.updateDisplay()
  }

  onScore() {
    this.score++
    this.updateDisplay()
    if (this.scoreElement) {
      this.scoreElement.classList.remove('score-change')
      void this.scoreElement.offsetWidth
      this.scoreElement.classList.add('score-change')
    }
    if (this.toggleButton && !this.isPanelVisible) {
      this.toggleButton.classList.remove('glow')
      void this.toggleButton.offsetWidth
      this.toggleButton.classList.add('glow')
      setTimeout(() => this.toggleButton && this.toggleButton.classList.remove('glow'), 1000)
    }
    setTimeout(() => RedirectPopup.show('success'), 1000)
  }

  onReset() {}

  updateDisplay() {
    if (this.scoreElement) this.scoreElement.textContent = this.score
    if (this.attemptsElement) this.attemptsElement.textContent = this.attempts
    if (this.percentageElement) {
      const pct = this.attempts > 0 ? Math.round((this.score / this.attempts) * 100) : 0
      this.percentageElement.textContent = `${pct}%`
    }
  }

  getStats() {
    return {
      score: this.score,
      attempts: this.attempts,
      percentage: this.attempts > 0 ? Math.round((this.score / this.attempts) * 100) : 0,
    }
  }
}
BasketballScore.instance = null
