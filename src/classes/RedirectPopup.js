class _RedirectPopup {
  init() {
    this.container = document.getElementById('redirect-popup')
    this.state = null
    this.redirectBtn = document.getElementById('redirect-button')
    this.retryBtn = document.getElementById('retry-button')
    this.message = document.getElementById('redirect-message')
    if (!this.container || !this.retryBtn || !this.message) return
    this.retry = this.retry.bind(this)
    this.show = this.show.bind(this)
    this.hide = this.hide.bind(this)
    this.redirectUser = this.redirectUser.bind(this)
    this.onGroundCollision = this.onGroundCollision.bind(this)
    this.retryBtn.addEventListener('click', this.retry)
    if (this.redirectBtn) this.redirectBtn.addEventListener('click', this.redirectUser)
    const scene = document.querySelector('a-scene')
    if (scene) scene.addEventListener('ball-ground-collision', this.onGroundCollision)
  }

  retry() {
    this.hide()
    const scene = document.querySelector('a-scene')
    if (scene) {
      scene.emit('enable-collision')
      scene.emit('basketball-reset')
    }
  }

  onGroundCollision() {
    this.show('fail')
  }

  redirectUser() {
    if (!this.state) {
      this.retry()
      return
    }
    const params = new URLSearchParams(window.location.search)
    const rawReturnUrl = params.get('returnUrl')
    if (!rawReturnUrl) return
    try {
      const url = new URL(decodeURIComponent(rawReturnUrl))
      if (!url.hostname.includes('mapxus')) return
      url.searchParams.set('result', this.state)
      window.location.href = url.toString()
    } catch (e) {}
  }

  show(state) {
    this.state = state
    this.message.innerText =
      state === 'success'
        ? 'You scored, good job!'
        : 'You missed the shoot. Better luck next time!'
    this.container.style.display = 'flex'
  }

  hide() {
    this.container.style.display = 'none'
  }
}

const RedirectPopup = new _RedirectPopup()
export { RedirectPopup }
