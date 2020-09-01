import planck from 'planck-js';

import * as util from './util';


export default class Character {
  constructor(options, game) {
    this.options = options;
    this.game = game;

    this.dirLeft = false;
    this.status = 0; // idle = 0, left = -1, right = +1
    this.grounded = true;
    this.lastFireTime = 0;

    this.size = { width: 20, height: 20 };

    this.body = options.world.createDynamicBody({
      allowSleep: false,
      fixedRotation: true,
      position: planck.Vec2(110, 90)
    });

    this.fixture = this.body.createFixture(planck.Box(10, 10), 1);

    this.currentTileset = this.options.idleTileset;
  }

  get position() {
    let pos = this.body.getPosition();

    return {
      x: pos.x - 10,
      y: pos.y - 10
    };
  }


  get box() {
    return {
      ...this.position,
      ...this.size
    };
  }


  render(ctx) {
    let imageIndex = Math.round(Date.now() / 100) % this.currentTileset.length;
    this.currentTileset[imageIndex](ctx, this.position, { width: this.size.width, height: this.size.height }, /* flip */ this.dirLeft);

    util.renderFixture(ctx, this.fixture);
  }

  setJumping() {
    if (this.grounded) {
      this.grounded = false;
      this.jumping = true;

      setTimeout(() => {
        this.grounded = true;
      }, 300);

      /* this.grounded = false;
      this.body.applyLinearImpulse(planck.Vec2(-100000 * this.body.getMass(), 0), this.body.getWorldCenter());

      setTimeout(() => {
        this.grounded = true;
      }, 300); */
    }
  }

  setStatus(newStatus) {
    if (this.status === newStatus) {
      return;
    }

    let velocity = this.body.getLinearVelocity();
    let impulse = (-velocity.x + 80 * newStatus) * this.body.getMass();

    this.body.applyLinearImpulse(planck.Vec2(impulse, 0), this.body.getWorldCenter());


    this.currentTileset = newStatus === 0
      ? this.options.idleTileset
      : this.options.runTileset;

    if (newStatus !== 0) {
      this.dirLeft = newStatus === -1;
    }

    this.status = newStatus;
  }

  fire() {
    this.game.bullets.push(new Bullet({
      image: this.options.bulletImage,
      position: {
        x: this.position.x + this.size.width * (this.dirLeft ? 0 : 1),
        y: this.position.y + this.size.height * 0.7
      },
      velocity: {
        x: this.velocity.x + Options.bulletVelocity * (this.dirLeft ? -1 : 1),
        y: this.velocity.y,

        /* x: 0,
        y: Options.bulletVelocity * (this.dirLeft ? -1 : 1) */
      }
    }, this.game));
  }

  update(dt) {
    if (this.jumping) {
      this.jumping = false;

      // this.body.applyLinearImpulse(planck.Vec2(0, -10000 * this.body.getMass()), this.body.getWorldCenter());
      // this.body.applyLinearImpulse(planck.Vec2(0, -10000 * this.body.getMass()), this.body.getWorldCenter());

      // let velocity = this.body.getLinearVelocity();
      // this.body.setLinearVelocity(planck.Vec2(velocity.x, velocity.y - 10000));
    }

    /* let time = Date.now();

    if (this.firing && time - this.lastFireTime > 1 / Options.firingFrequency) {
      this.lastFireTime = time;
      this.fire();
    } */
  }
}

