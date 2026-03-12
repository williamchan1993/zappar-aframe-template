export class BasketballReset {
  constructor() {
    if (BasketballReset.instance) return BasketballReset.instance
    this.container = null
    this.button = null
    this.scene = null
    this.initialized = false
    BasketballReset.instance = this
  }

  static getInstance() {
    if (!BasketballReset.instance) BasketballReset.instance = new BasketballReset()
    return BasketballReset.instance
  }

  init() {
    this.container = document.getElementById('basketball-reset-container')
    this.button = document.getElementById('reset-button')
    this.scene = document.querySelector('a-scene')
    if (!this.container || !this.button) return
    this.button.addEventListener('click', () => this.handleReset())
    this.button.style.cursor = 'pointer'
    this.button.style.pointerEvents = 'auto'
    this.initialized = true
    // Don't show until basketball-game-ready (image tracked)
  }

  show() {
    if (this.container) this.container.classList.add('visible')
  }

  hide() {
    if (this.container) this.container.classList.remove('visible')
  }

  handleReset() {
    if (!this.scene) this.scene = document.querySelector('a-scene')
    const camera = document.getElementById('camera')
    if (camera) camera.setAttribute('position', '0 0 0')
    if (this.scene) this.scene.emit('basketball-reset', { timestamp: Date.now() })
  }
}
BasketballReset.instance = null
