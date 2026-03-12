export class BasketballInstructions {
  constructor() {
    if (BasketballInstructions.instance) return BasketballInstructions.instance
    this.overlay = null
    this.playButton = null
    this.hideTimeout = null
    this.initialized = false
    this.autoHideDelay = 8000
    BasketballInstructions.instance = this
  }

  static getInstance() {
    if (!BasketballInstructions.instance) {
      BasketballInstructions.instance = new BasketballInstructions()
    }
    return BasketballInstructions.instance
  }

  init() {
    if (this.initialized) return
    this.overlay = document.getElementById('basketball-instructions-overlay')
    this.playButton = document.getElementById('instructions-play-button')
    if (!this.overlay) return
    if (this.playButton) this.playButton.addEventListener('click', () => this.hide())
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.hide()
    })
    this.initialized = true
  }

  show() {
    if (!this.overlay) return
    if (this.hideTimeout) clearTimeout(this.hideTimeout)
    this.overlay.classList.add('visible')
    this.hideTimeout = setTimeout(() => this.hide(), this.autoHideDelay)
  }

  hide() {
    if (!this.overlay) return
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout)
      this.hideTimeout = null
    }
    this.overlay.classList.add('fade-out')
    setTimeout(() => this.overlay.classList.remove('visible', 'fade-out'), 500)
  }
}
BasketballInstructions.instance = null
