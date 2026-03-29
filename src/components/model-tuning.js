function parseRotationY(model) {
  const r = model.getAttribute('rotation')
  if (r && typeof r === 'object' && 'y' in r) return Number(r.y) || 0
  if (typeof r === 'string') {
    const parts = r.trim().split(/\s+/).map(Number)
    return parts.length >= 2 ? parts[1] || 0 : 0
  }
  return 0
}

function parseUniformScale(model) {
  const s = model.getAttribute('scale')
  if (s && typeof s === 'object' && 'x' in s) return Number(s.x) || 1
  if (typeof s === 'string') {
    const parts = s.trim().split(/\s+/).map(Number)
    return parts[0] || 1
  }
  return 1
}

export function initModelTuning() {
  const scene = document.querySelector('a-scene')
  const model = document.getElementById('model')
  const rotationSlider = document.getElementById('model-rotation-y-slider')
  const scaleSlider = document.getElementById('model-scale-slider')
  const rotationValue = document.getElementById('model-rotation-y-value')
  const scaleValue = document.getElementById('model-scale-value')

  if (!scene || !model || !rotationSlider || !scaleSlider) return

  const apply = () => {
    const y = parseFloat(rotationSlider.value, 10)
    const sc = parseFloat(scaleSlider.value, 10)
    const scaleClamped = Number.isFinite(sc) ? sc : 1
    model.setAttribute('rotation', { x: 0, y, z: 0 })
    model.setAttribute('scale', {
      x: scaleClamped,
      y: scaleClamped,
      z: scaleClamped,
    })
    if (rotationValue) rotationValue.textContent = `${Math.round(y)}°`
    if (scaleValue) scaleValue.textContent = scaleClamped.toFixed(2)
  }

  const syncSlidersFromModel = () => {
    rotationSlider.value = String(parseRotationY(model))
    scaleSlider.value = String(parseUniformScale(model))
    apply()
  }

  rotationSlider.addEventListener('input', apply)
  scaleSlider.addEventListener('input', apply)

  if (scene.hasLoaded) syncSlidersFromModel()
  else scene.addEventListener('loaded', syncSlidersFromModel)
}
