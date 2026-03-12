export const hoopPhysicsCollidersComponent = {
  init() {
    this.colliders = []

    const backboard = this.el.querySelector('#backboard-collider')
    if (backboard) {
      backboard.setAttribute('ammo-body', {
        type: 'kinematic',
        restitution: 0.25,
      })
      backboard.setAttribute('ammo-shape', {
        type: 'box',
      })
      this.colliders.push(backboard)
    }

    // Create a ring of static sphere colliders around the hoop rim.
    // This is much more reliable than a thin mesh collider for fast balls.
    const rimCenter = { x: 0.95, y: 0.75, z: 0 }
    const rimRadius = 0.69
    const colliderRadius = 0.08
    const segments = 14

    for (let i = 0; i < segments; i += 1) {
      const angle = (i / segments) * Math.PI * 2
      const x = rimCenter.x + Math.cos(angle) * rimRadius
      const z = rimCenter.z + Math.sin(angle) * rimRadius

      const c = document.createElement('a-sphere')
      c.setAttribute('class', 'rim-physics-collider')
      c.setAttribute('position', `${x} ${rimCenter.y} ${z}`)
      c.setAttribute('radius', `${colliderRadius}`)
      c.setAttribute('visible', 'false')
      c.setAttribute('material', 'opacity: 0')
      c.setAttribute('ammo-body', {
        type: 'kinematic',
        restitution: 0.88,
      })
      c.setAttribute('ammo-shape', {
        type: 'sphere',
      })
      this.el.appendChild(c)
      this.colliders.push(c)
    }
  },

  tick() {
    if (!this.colliders || !this.colliders.length) return

    for (let i = 0; i < this.colliders.length; i += 1) {
      const collider = this.colliders[i]
      if (!collider || !collider.body) continue

      const wp = new THREE.Vector3()
      const wq = new THREE.Quaternion()
      collider.object3D.getWorldPosition(wp)
      collider.object3D.getWorldQuaternion(wq)

      const transform = new Ammo.btTransform()
      transform.setIdentity()
      transform.getOrigin().setValue(wp.x, wp.y, wp.z)
      transform.getRotation().setValue(wq.x, wq.y, wq.z, wq.w)
      collider.body.setWorldTransform(transform)
      const motionState = collider.body.getMotionState?.()
      if (motionState) motionState.setWorldTransform(transform)
      Ammo.destroy(transform)
    }
  },
}

