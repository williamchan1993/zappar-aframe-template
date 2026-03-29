import './face-tracking.css'

const MAX_LOG_LINES = 14

/** After picking the top vertex (max dot(vertex, face.up)), nudge slightly further along face.up (meters). */
const FACE_MESH_TOP_EXTRA = 0.012

function appendLog(pre, line) {
  const t = new Date().toLocaleTimeString()
  const text = pre.textContent.trim()
  const lines = text ? text.split('\n') : []
  lines.push(`[${t}] ${line}`)
  while (lines.length > MAX_LOG_LINES) lines.shift()
  pre.textContent = `${lines.join('\n')}\n`
}

function findFirstMesh(root) {
  let found = null
  root.traverse((obj) => {
    if (!found && obj.isMesh && obj.geometry?.attributes?.position) found = obj
  })
  return found
}

function getActiveFaceMeshEntity() {
  const fullG = document.getElementById('face-mesh-fullhead-group')
  const defG = document.getElementById('face-mesh-default-group')
  if (fullG?.object3D?.visible) {
    return document.getElementById('face-mesh-fullhead-geometry')
  }
  if (defG?.object3D?.visible) {
    return document.getElementById('face-mesh-default-geometry')
  }
  return null
}

/**
 * Places #demo-sphere-marker at the face-mesh point farthest along #face-anchor's local up axis
 * (top of the deforming mesh in head space). Uses CPU vertex positions; GPU-only morph may differ slightly.
 */
function startFaceMeshTopSphereSync() {
  const THREE = AFRAME.THREE
  const v = new THREE.Vector3()
  const topWorld = new THREE.Vector3()

  function frame() {
    const faceRoot = document.getElementById('face-anchor')?.object3D
    const holder = document.getElementById('demo-sphere-marker')
    const meshHost = getActiveFaceMeshEntity()
    const mesh = meshHost ? findFirstMesh(meshHost.object3D) : null

    if (faceRoot && holder && mesh?.geometry) {
      const pos = mesh.geometry.attributes.position
      if (pos?.count) {
        mesh.updateWorldMatrix(true, true)
        const up = faceRoot.up
        let best = -Infinity
        let any = false

        if (mesh.isSkinnedMesh) {
          const box = new THREE.Box3().setFromObject(mesh)
          const corners = [
            new THREE.Vector3(box.min.x, box.min.y, box.min.z),
            new THREE.Vector3(box.max.x, box.min.y, box.min.z),
            new THREE.Vector3(box.min.x, box.max.y, box.min.z),
            new THREE.Vector3(box.max.x, box.max.y, box.min.z),
            new THREE.Vector3(box.min.x, box.min.y, box.max.z),
            new THREE.Vector3(box.max.x, box.min.y, box.max.z),
            new THREE.Vector3(box.min.x, box.max.y, box.max.z),
            new THREE.Vector3(box.max.x, box.max.y, box.max.z),
          ]
          for (let i = 0; i < corners.length; i++) {
            const s = corners[i].dot(up)
            if (s > best) {
              best = s
              topWorld.copy(corners[i])
              any = true
            }
          }
        } else {
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i)
            v.applyMatrix4(mesh.matrixWorld)
            const s = v.dot(up)
            if (s > best) {
              best = s
              topWorld.copy(v)
              any = true
            }
          }
        }

        if (any) {
          topWorld.addScaledVector(up, FACE_MESH_TOP_EXTRA)
          faceRoot.worldToLocal(topWorld)
          holder.setAttribute('position', { x: topWorld.x, y: topWorld.y, z: topWorld.z })
        }
      }
    }

    requestAnimationFrame(frame)
  }

  requestAnimationFrame(frame)
}

function bindToggles() {
  const landmarks = document.getElementById('landmarks-container')
  const meshDefault = document.getElementById('face-mesh-default-group')
  const meshFull = document.getElementById('face-mesh-fullhead-group')
  const demoSphere = document.getElementById('demo-sphere-marker')
  const toggleLandmarks = document.getElementById('toggle-landmarks')
  const toggleMeshDefault = document.getElementById('toggle-face-mesh-default')
  const toggleMeshFull = document.getElementById('toggle-face-mesh-fullhead')
  const toggleDemoSphere = document.getElementById('toggle-demo-sphere')

  toggleLandmarks?.addEventListener('change', (e) => {
    landmarks?.setAttribute('visible', e.target.checked)
  })

  toggleMeshDefault?.addEventListener('change', (e) => {
    const on = e.target.checked
    meshDefault?.setAttribute('visible', on)
    if (on && toggleMeshFull?.checked) {
      toggleMeshFull.checked = false
      meshFull?.setAttribute('visible', false)
    }
  })

  toggleMeshFull?.addEventListener('change', (e) => {
    const on = e.target.checked
    meshFull?.setAttribute('visible', on)
    if (on) {
      if (toggleMeshDefault) toggleMeshDefault.checked = false
      meshDefault?.setAttribute('visible', false)
    } else if (!toggleMeshDefault?.checked) {
      if (toggleMeshDefault) toggleMeshDefault.checked = true
      meshDefault?.setAttribute('visible', true)
    }
  })

  toggleDemoSphere?.addEventListener('change', (e) => {
    demoSphere?.setAttribute('visible', e.target.checked)
  })
}

window.addEventListener('load', () => {
  const scene = document.querySelector('a-scene')
  const start = () => {
    const face = document.getElementById('face-anchor')
    const pre = document.getElementById('face-event-log')
    if (face && pre) {
      face.addEventListener('zappar-visible', () => appendLog(pre, 'zappar-visible'))
      face.addEventListener('zappar-notvisible', () => appendLog(pre, 'zappar-notvisible'))
    }
    bindToggles()
    startFaceMeshTopSphereSync()
  }

  if (scene?.hasLoaded) start()
  else scene?.addEventListener('loaded', start)
})
