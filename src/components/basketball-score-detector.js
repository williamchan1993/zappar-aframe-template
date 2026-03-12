export const basketballScoreDetectorComponent = {
  init() {
    this.ballPhysics = null
    this.scoreCircle = null
    this.lastBallY = 0
    this.canScore = true
    this.scoreThreshold = 0.75
    this.el.sceneEl.addEventListener('basketball-shot', this.onShot.bind(this))
    setTimeout(() => {
      this.scoreCircle = document.getElementById('score-detection')
    }, 1000)
  },

  onShot() {},

  tick() {
    const visualBall = document.getElementById('ball')
    if (!visualBall || visualBall.getAttribute('data-flying') !== 'true') return
    const physicsBall = document.getElementById('ball-physics')
    if (physicsBall !== this.ballPhysics) this.ballPhysics = physicsBall
    if (!this.ballPhysics || !this.ballPhysics.body || !this.scoreCircle) return

    const transform = this.ballPhysics.body.getWorldTransform()
    const origin = transform.getOrigin()
    const ballWorldPos = new THREE.Vector3(origin.x(), origin.y(), origin.z())
    const circleWorldPos = new THREE.Vector3()
    this.scoreCircle.object3D.getWorldPosition(circleWorldPos)

    const ballY = ballWorldPos.y
    const circleY = circleWorldPos.y
    const isMovingDown = ballY < this.lastBallY
    const isAboveCircle = ballY > circleY + 0.5
    if (isAboveCircle && !isMovingDown) this.canScore = true
    const isAtCircleHeight = Math.abs(ballY - circleY) < 0.2

    if (isMovingDown && isAtCircleHeight && this.canScore) {
      const distanceXZ = Math.sqrt(
        Math.pow(ballWorldPos.x - circleWorldPos.x, 2) +
        Math.pow(ballWorldPos.z - circleWorldPos.z, 2)
      )
      if (distanceXZ < this.scoreThreshold) {
        this.canScore = false
        this.el.sceneEl.emit('basketball-score', {
          position: { x: ballWorldPos.x, y: ballWorldPos.y, z: ballWorldPos.z },
        })
      }
    }
    this.lastBallY = ballY
  },

  remove() {
    this.el.sceneEl.removeEventListener('basketball-shot', this.onShot.bind(this))
  },
}
