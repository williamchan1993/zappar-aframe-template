import { worldTrackingState } from '../world-tracking-state'

const MODEL_ROSTER = [
  { file: 'waving.glb', label: 'Waving' },
  { file: 'cloth_jacket.glb', label: 'Jacket' },
  { file: 'office_chair.glb', label: 'Chair' },
  { file: 'potted_plant.glb', label: 'Plant' },
]

function resolveModelUrl(file) {
  return new URL(`../models/${file}`, window.location.href).href
}

function applyAnimationMixerForPlacement(modelEl) {
  const ts = worldTrackingState.placementMode ? 0 : 1
  modelEl.setAttribute('animation-mixer', {
    clip: '*',
    loop: 'repeat',
    timeScale: ts,
  })
}

export function initModelSwitcher() {
  const btn = document.getElementById('model-switch-button')
  const nameEl = document.getElementById('model-switch-name')
  const modelEl = document.getElementById('model')

  if (!btn || !modelEl) return

  let index = 0
  let loadGeneration = 0

  const updateLabel = () => {
    if (nameEl) nameEl.textContent = MODEL_ROSTER[index].label
    btn.setAttribute('aria-label', `Change model, current ${MODEL_ROSTER[index].label}`)
  }

  const switchToIndex = (nextIndex) => {
    index = ((nextIndex % MODEL_ROSTER.length) + MODEL_ROSTER.length) % MODEL_ROSTER.length
    const url = resolveModelUrl(MODEL_ROSTER[index].file)
    const gen = ++loadGeneration

    modelEl.removeAttribute('gltf-model')

    requestAnimationFrame(() => {
      if (gen !== loadGeneration) return

      const onLoaded = () => {
        if (gen !== loadGeneration) return
        applyAnimationMixerForPlacement(modelEl)
      }
      modelEl.addEventListener('model-loaded', onLoaded, { once: true })
      modelEl.addEventListener('model-error', () => {}, { once: true })

      modelEl.setAttribute('gltf-model', url)
    })

    updateLabel()
  }

  btn.addEventListener('click', () => {
    switchToIndex(index + 1)
  })

  updateLabel()
}
