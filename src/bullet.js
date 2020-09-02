import planck from 'planck-js';

import * as util from './util';


export class Bullet {
  constructor(options) {
    this.image = options.image;
    this.physScale = options.physScale;
    this.world = options.world;

    this.body = options.world.createDynamicBody({
      allowSleep: false,
      bullet: true,
      fixedRotation: true,
      gravityScale: 0,
      linearVelocity: planck.Vec2(options.velocity.x, options.velocity.y),
      position: planck.Vec2(options.position.x, options.position.y)
    });


    let hitbox = options.hitbox || {
      width: this.image.width * options.physScale * 0.1,
      height: this.image.height * options.physScale * 0.1
    };

    this.body.createFixture(planck.Box(hitbox.width / 2, hitbox.height / 2));
  }

  destroy() {
    setTimeout(() => {
      this.world.destroyBody(this.body);
    });
  }

  render(ctx) {
    let position = this.body.getPosition();
    let targetX = position.x / this.physScale - this.image.width / 2;
    let targetY = position.y / this.physScale - this.image.height / 2;

    ctx.drawImage(this.image,
      0, 0,
      this.image.width, this.image.height,
      targetX, targetY,
      this.image.width, this.image.height
    );

    util.renderFixture(ctx, this.body.getFixtureList(), this.physScale, 'green');
  }

  update(dt) {

  }
}

