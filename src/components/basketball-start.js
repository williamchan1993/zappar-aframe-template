import { BasketballInstructions } from '../classes/BasketballInstructions'
import { BasketballReset } from '../classes/BasketballReset'
import { BasketballScore } from '../classes/BasketballScore'
import { RedirectPopup } from '../classes/RedirectPopup'

export const basketBallStartComponent = {
  init() {
    // Zappar: game starts when image tracking is found (main.js emits basketball-game-ready)
    this.sceneEl = this.el
    this.sceneEl.addEventListener('basketball-game-ready', () => {
      this.setupGame()
    })
  },

  setupGame() {
    const resetController = BasketballReset.getInstance()
    if (resetController.initialized) {
      resetController.show()
    }

    const scoreEl = document.getElementById('score-toggle-button')
    if (scoreEl) {
      const scoreController = BasketballScore.getInstance()
      scoreController.init()
    }

    const instructionEl = document.getElementById('basketball-instructions-overlay')
    if (instructionEl) {
      const instructionsController = BasketballInstructions.getInstance()
      instructionsController.init()
      setTimeout(() => {
        instructionsController.show()
      }, 1000)
    }

    RedirectPopup.init()
  },
}
