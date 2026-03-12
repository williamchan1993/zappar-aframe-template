import './style.css'

console.log('Using AFrame', AFRAME?.version)
console.log('Using ZapparAFrame', typeof ZapparAFrame !== 'undefined' ? 'loaded' : 'N/A')

// Basketball Reset: init on DOM ready (button listener); shown when game is ready
import { BasketballReset } from './classes/BasketballReset'
const initResetButton = () => {
  const resetEl = document.getElementById('basketball-reset-container')
  if (resetEl) {
    BasketballReset.getInstance().init()
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResetButton)
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initResetButton)
} else {
  initResetButton()
}

// A-Frame basketball components
import { basketBallStartComponent } from './components/basketball-start'
import { ballThrowComponent } from './components/ball-throw'
import { basketballScoreDetectorComponent } from './components/basketball-score-detector'
import { hoopPhysicsCollidersComponent } from './components/hoop-physics-colliders'
AFRAME.registerComponent('basketball-start', basketBallStartComponent)
AFRAME.registerComponent('ball-throw', ballThrowComponent)
AFRAME.registerComponent('basketball-score-detector', basketballScoreDetectorComponent)
AFRAME.registerComponent('hoop-physics-colliders', hoopPhysicsCollidersComponent)

// Image tracking: show content when tracking starts, do NOT hide when tracking is lost
window.addEventListener('load', () => {
  const imageGroup = document.getElementById('image-group')
  if (!imageGroup) return
  let gameReadyEmitted = false
  imageGroup.addEventListener('zappar-visible', () => {
    imageGroup.setAttribute('visible', 'true')
    if (!gameReadyEmitted) {
      gameReadyEmitted = true
      const scene = document.querySelector('a-scene')
      if (scene) scene.emit('basketball-game-ready')
    }
  })
  // Intentionally no zappar-notvisible handler: contents stay visible when tracking is lost
})
