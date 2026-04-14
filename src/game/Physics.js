// ───────────────────────────────────────────────
//  Arcade Physics Engine  (no cannon-es needed at runtime)
//  Handles car body integration, friction, drift, collision AABB
// ───────────────────────────────────────────────
import * as THREE from 'three';

const _v = new THREE.Vector3();

export class PhysicsBody {
  constructor({ mass = 1, position = new THREE.Vector3(), maxSpeed = 30 } = {}) {
    this.mass = mass;
    this.position = position.clone();
    this.velocity = new THREE.Vector3();
    this.angularVelocity = 0;         // yaw rate rad/s
    this.heading = 0;                 // yaw in radians (world)
    this.maxSpeed = maxSpeed;
    this.drag = 0.96;
    this.angularDrag = 0.88;
    this.size = new THREE.Vector3(2, 1, 4);  // AABB half-extents
    this.onGround = true;
  }

  /** Apply force in the car's local forward direction */
  applyAcceleration(amount) {
    this.velocity.x += Math.sin(this.heading) * amount;
    this.velocity.z += Math.cos(this.heading) * amount;
  }

  /** Apply lateral steering yaw */
  applyYaw(rate) {
    this.angularVelocity += rate;
  }

  integrate(dt) {
    // damping
    this.velocity.multiplyScalar(this.drag);
    this.angularVelocity *= this.angularDrag;

    // clamp speed
    const spd = this.velocity.length();
    if (spd > this.maxSpeed) this.velocity.multiplyScalar(this.maxSpeed / spd);

    // update yaw
    this.heading += this.angularVelocity * dt;

    // update position
    this.position.addScaledVector(this.velocity, dt);
    this.position.y = 0;  // keep on ground
  }

  /** Axis-aligned bounding-box overlap test */
  overlaps(other) {
    return (
      Math.abs(this.position.x - other.position.x) < this.size.x + other.size.x &&
      Math.abs(this.position.z - other.position.z) < this.size.z + other.size.z
    );
  }

  /** Shallow elastic collision response between two bodies */
  static resolveCollision(a, b) {
    _v.subVectors(a.position, b.position).normalize();
    const impulse = 6;
    a.velocity.addScaledVector(_v, impulse / a.mass);
    b.velocity.addScaledVector(_v, -impulse / b.mass);
    // separate them
    a.position.addScaledVector(_v, 1.2);
    b.position.addScaledVector(_v, -1.2);
  }
}

export class PhysicsWorld {
  constructor() {
    this.bodies = [];
  }
  addBody(body) { this.bodies.push(body); }
  removeBody(body) { this.bodies = this.bodies.filter(b => b !== body); }

  step(dt) {
    for (const body of this.bodies) body.integrate(dt);

    // broad-phase AABB collision between all car pairs
    for (let i = 0; i < this.bodies.length; i++) {
      for (let j = i + 1; j < this.bodies.length; j++) {
        if (this.bodies[i].overlaps(this.bodies[j])) {
          PhysicsBody.resolveCollision(this.bodies[i], this.bodies[j]);
        }
      }
    }
  }
}
