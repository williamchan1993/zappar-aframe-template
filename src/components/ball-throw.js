/**
 * Hybrid throw system:
 * - Visual ball stays camera child (stable with zappar-camera).
 * - Hidden physics proxy ball (#ball-physics) is simulated by Ammo in world space.
 * - Visual ball follows physics proxy each frame.
 */
export const ballThrowComponent = {
  schema: {
    forceMultiplier: { type: 'number', default: 1.3 },
    minSwipeDistance: { type: 'number', default: 10 },
    upwardForceMultiplier: { type: 'number', default: 0.5 },
    minUpwardForce: { type: 'number', default: 4 },
    maxUpwardForce: { type: 'number', default: 14 },
    groundY: { type: 'number', default: -8 },
    throwTimeoutMs: { type: 'number', default: 10000 },
    physicsRadius: { type: 'number', default: 0.7 },
  },

  init() {
    this.defaultLocalPosition = new THREE.Vector3(0, -1.5, -2)
    this.state = 'holding' // 'holding' | 'flying'
    this.camera = document.getElementById('camera')
    this.sceneEl = this.el.sceneEl
    this.throwVelocity = null
    this.throwTimeoutId = null
    this.hasScored = false
    this.ballPhysics = null

    if (!this.camera) return

    this.touchStartPos = { x: 0, y: 0 }
    this.touchStartTime = 0
    this.onTouchStart = this.onTouchStart.bind(this)
    this.onTouchEnd = this.onTouchEnd.bind(this)
    this.onReset = this.onReset.bind(this)
    this.onScore = this.onScore.bind(this)

    this.sceneEl.addEventListener('touchstart', this.onTouchStart)
    this.sceneEl.addEventListener('touchend', this.onTouchEnd)
    this.sceneEl.addEventListener('basketball-reset', this.onReset)
    this.sceneEl.addEventListener('basketball-score', this.onScore)

    this.createPhysicsBall()
  },

  onTouchStart(e) {
    if (this.state !== 'holding') return
    const t = e.touches[0]
    this.touchStartPos = { x: t.clientX, y: t.clientY }
    this.touchStartTime = Date.now()
  },

  onTouchEnd(e) {
    if (this.state !== 'holding') return
    const t = e.changedTouches[0]
    const end = { x: t.clientX, y: t.clientY }
    const dx = end.x - this.touchStartPos.x
    const dy = end.y - this.touchStartPos.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    if (distance < this.data.minSwipeDistance) return

    const worldPos = new THREE.Vector3()
    this.el.object3D.getWorldPosition(worldPos)
    const velocity = this.computeVelocity(end)
    if (!velocity) return

    this.throwVelocity = velocity
    this.hasScored = false
    this.state = 'flying'

    this.logPositions('THROW START', worldPos)

    this.el.setAttribute('data-flying', 'true')

    this.launchPhysicsBall(worldPos, velocity)

    this.sceneEl.emit('basketball-shot', {
      position: { x: worldPos.x, y: worldPos.y, z: worldPos.z },
      velocity: { x: velocity.x, y: velocity.y, z: velocity.z },
    })

    this.throwTimeoutId = setTimeout(() => this.doReset(), this.data.throwTimeoutMs)
  },

  computeVelocity(touchEndPos) {
    const swipeX = touchEndPos.x - this.touchStartPos.x
    const swipeY = touchEndPos.y - this.touchStartPos.y
    const normX = swipeX / window.innerWidth
    const normY = -swipeY / window.innerHeight
    const cameraForward = new THREE.Vector3(0, 0, -1)
    const cameraRight = new THREE.Vector3(1, 0, 0)
    const cameraQuat = new THREE.Quaternion()
    this.camera.object3D.getWorldQuaternion(cameraQuat)
    cameraForward.applyQuaternion(cameraQuat)
    cameraRight.applyQuaternion(cameraQuat)
    const forceDir = new THREE.Vector3()
    forceDir.add(cameraRight.clone().multiplyScalar(normX * 2.2))
    const fwd = cameraForward.clone()
    fwd.y = 0
    fwd.normalize()
    forceDir.add(fwd.multiplyScalar(normY * 2.2))
    if (forceDir.lengthSq() < 1e-6) return null
    forceDir.normalize()
    const swipeDistance = Math.sqrt(swipeX * swipeX + swipeY * swipeY)
    const baseDistance = 100
    const normDist = Math.min(swipeDistance / baseDistance, 3)
    const forceMag = normDist * this.data.forceMultiplier
    const upwardComp = Math.max(0, -normY)
    const baseUp = this.data.minUpwardForce + normDist * (this.data.maxUpwardForce - this.data.minUpwardForce) * 0.5
    const dirUp = upwardComp * (this.data.maxUpwardForce - this.data.minUpwardForce) * 0.5
    const upForce = baseUp + dirUp
    const velY = upForce * this.data.upwardForceMultiplier + forceMag / 2
    return new THREE.Vector3(
      forceDir.x * forceMag,
      velY,
      forceDir.z * forceMag
    )
  },

  logPositions(label, ballPos) {
    const camPos = new THREE.Vector3()
    const rimPos = new THREE.Vector3()
    this.camera.object3D.getWorldPosition(camPos)
    const rimEl = document.getElementById('score-detection')
    if (rimEl) rimEl.object3D.getWorldPosition(rimPos)
    const imageGroup = document.getElementById('image-group')
    let imageGroupPos = 'N/A'
    if (imageGroup) {
      const p = new THREE.Vector3()
      imageGroup.object3D.getWorldPosition(p)
      imageGroupPos = `(${p.x.toFixed(3)}, ${p.y.toFixed(3)}, ${p.z.toFixed(3)})`
    }
    console.log('[BallThrow]', label, {
      ball: ballPos ? `(${ballPos.x.toFixed(3)}, ${ballPos.y.toFixed(3)}, ${ballPos.z.toFixed(3)})` : 'N/A',
      camera: `(${camPos.x.toFixed(3)}, ${camPos.y.toFixed(3)}, ${camPos.z.toFixed(3)})`,
      hoopRim: rimEl ? `(${rimPos.x.toFixed(3)}, ${rimPos.y.toFixed(3)}, ${rimPos.z.toFixed(3)})` : 'N/A',
      imageGroup: imageGroupPos,
    })
  },

  createPhysicsBall() {
    const existingBall = document.getElementById('ball-physics')
    if (existingBall && existingBall.parentNode) existingBall.parentNode.removeChild(existingBall)

    this.ballPhysics = document.createElement('a-sphere')
    this.ballPhysics.setAttribute('id', 'ball-physics')
    this.ballPhysics.setAttribute('radius', this.data.physicsRadius)
    this.ballPhysics.setAttribute('visible', 'false')
    this.ballPhysics.setAttribute('material', 'opacity: 0')
    this.ballPhysics.setAttribute('position', '0 -100 0')
    this.ballPhysics.setAttribute('ammo-body', {
      type: 'kinematic',
      mass: 0.62,
      restitution: 0.65,
      linearDamping: 0.18,
      angularDamping: 0.3,
      emitCollisionEvents: true,
    })
    this.ballPhysics.setAttribute('ammo-shape', {
      type: 'sphere',
      fit: 'manual',
      sphereRadius: this.data.physicsRadius,
    })
    this.sceneEl.appendChild(this.ballPhysics)
  },

  launchPhysicsBall(worldPos, velocity) {
    if (!this.ballPhysics) this.createPhysicsBall()
    if (!this.ballPhysics) return

    this.ballPhysics.removeAttribute('ammo-body')
    this.ballPhysics.removeAttribute('ammo-shape')
    this.ballPhysics.setAttribute('position', `${worldPos.x} ${worldPos.y} ${worldPos.z}`)
    this.ballPhysics.setAttribute('ammo-body', {
      type: 'dynamic',
      mass: 0.62,
      restitution: 0.65,
      linearDamping: 0.18,
      angularDamping: 0.3,
      activationState: 'active',
      emitCollisionEvents: true,
    })
    this.ballPhysics.setAttribute('ammo-shape', {
      type: 'sphere',
      fit: 'manual',
      sphereRadius: this.data.physicsRadius,
    })

    setTimeout(() => {
      if (!this.ballPhysics || !this.ballPhysics.body) {
        console.warn('[BallThrow] launchPhysicsBall: ball body unavailable')
        return
      }

      const transform = new Ammo.btTransform()
      transform.setIdentity()
      transform.getOrigin().setValue(worldPos.x, worldPos.y, worldPos.z)
      this.ballPhysics.body.setWorldTransform(transform)
      Ammo.destroy(transform)

      const vel = new Ammo.btVector3(velocity.x, velocity.y, velocity.z)
      this.ballPhysics.body.setLinearVelocity(vel)
      this.ballPhysics.body.setActivationState(1)
      Ammo.destroy(vel)
    }, 80)
  },

  tick() {
    if (!this.ballPhysics) this.ballPhysics = document.getElementById('ball-physics')

    if (this.state === 'holding') {
      if (!this.ballPhysics || !this.ballPhysics.body) return
      const worldPos = new THREE.Vector3()
      this.el.object3D.getWorldPosition(worldPos)
      const transform = new Ammo.btTransform()
      transform.setIdentity()
      transform.getOrigin().setValue(worldPos.x, worldPos.y, worldPos.z)
      this.ballPhysics.body.setWorldTransform(transform)
      Ammo.destroy(transform)
      return
    }

    if (this.state !== 'flying' || !this.ballPhysics || !this.ballPhysics.body) return

    const transform = this.ballPhysics.body.getWorldTransform()
    const origin = transform.getOrigin()
    const rotation = transform.getRotation()
    const worldPos = new THREE.Vector3(origin.x(), origin.y(), origin.z())
    const worldQuat = new THREE.Quaternion(rotation.x(), rotation.y(), rotation.z(), rotation.w())
    const localPos = this.camera.object3D.worldToLocal(worldPos.clone())

    this.el.object3D.position.copy(localPos)
    const cameraQuat = new THREE.Quaternion()
    this.camera.object3D.getWorldQuaternion(cameraQuat)
    const localQuat = cameraQuat.conjugate().multiply(worldQuat)
    this.el.object3D.quaternion.copy(localQuat)

    const frame = this.sceneEl.frame || 0
    if (frame % 20 === 0) this.logPositions('flying (ammo)', worldPos)

    if (worldPos.y < this.data.groundY) {
      if (!this.hasScored) this.sceneEl.emit('ball-ground-collision')
      this.doReset()
    }
  },

  onScore() {
    this.hasScored = true
  },

  onReset() {
    this.doReset()
  },

  doReset() {
    if (this.throwTimeoutId) {
      clearTimeout(this.throwTimeoutId)
      this.throwTimeoutId = null
    }
    this.state = 'holding'
    this.throwVelocity = null
    this.el.removeAttribute('data-flying')
    this.el.object3D.position.copy(this.defaultLocalPosition)
    this.el.setAttribute('position', `${this.defaultLocalPosition.x} ${this.defaultLocalPosition.y} ${this.defaultLocalPosition.z}`)

    if (this.ballPhysics && this.ballPhysics.parentNode) {
      this.ballPhysics.parentNode.removeChild(this.ballPhysics)
      this.ballPhysics = null
    }
    this.createPhysicsBall()
  },

  remove() {
    this.sceneEl.removeEventListener('touchstart', this.onTouchStart)
    this.sceneEl.removeEventListener('touchend', this.onTouchEnd)
    this.sceneEl.removeEventListener('basketball-reset', this.onReset)
    this.sceneEl.removeEventListener('basketball-score', this.onScore)
    if (this.throwTimeoutId) clearTimeout(this.throwTimeoutId)
  },
}
