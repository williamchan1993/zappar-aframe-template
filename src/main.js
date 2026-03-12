import './style.css'

console.log('Using AFrame', AFRAME.version)
console.log('Using ZapparAFrame', ZapparAFrame)

window.addEventListener('load', () => {
  const imageGroup = document.getElementById('image-group')
  if (!imageGroup) return

  let imageVisible = false

  imageGroup.addEventListener('zappar-visible', () => {
    // The image has appeared so show the group
    imageGroup.setAttribute('visible', 'true')
    imageVisible = true
  })

  imageGroup.addEventListener('zappar-notvisible', () => {
    // The image has disappeared so hide the group after a short delay
    imageVisible = false
    setTimeout(() => {
      if (!imageVisible) imageGroup.setAttribute('visible', 'false')
    }, 500)
  })
})
