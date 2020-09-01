import planck from 'planck-js';

import { Tileset } from './map';
import * as util from './util';


export default class Character {
  constructor(options) {
    this.hitbox = options.hitbox || {
      width: options.idleTileset.tileSize.width * options.physScale,
      height: options.idleTileset.tileSize.height * options.physScale
    };

    this.idleTileset = options.idleTileset;
    this.runTileset = options.runTileset;

    this.body = options.world.createDynamicBody({
      allowSleep: false,
      fixedRotation: true,
      position: planck.Vec2(options.position.x, options.position.y)
    });

    this.physScale = options.physScale;


    this.dirLeft = false;
    this.grounded = true;
    this.running = false;

    // this.lastFireTime = 0;

    this.body.createFixture(planck.Box(this.hitbox.width / 2, this.hitbox.height / 2), 1 /* density */);
  }

  get currentTileset() {
    return this.running
      ? this.runTileset
      : this.idleTileset;
  }

  render(ctx) {
    let value = Math.round(Date.now() / 100) % this.currentTileset.tileCount;
    let { image, x: imageX, y: imageY } = this.currentTileset.getTile(value);
    let imageSize = this.currentTileset.tileSize;

    if (this.dirLeft) {

    }

    let position = this.body.getPosition();

    ctx.drawImage(image,
      imageX, imageY,
      imageSize.width, imageSize.height,
      (position.x - this.hitbox.width / 2) / this.physScale,
      (position.y - this.hitbox.height / 2) / this.physScale,
      imageSize.width, imageSize.height
    );


    util.renderFixture(ctx, this.body.getFixtureList(), this.physScale);
  }

  setJumping() {
    if (this.grounded) {
      this.grounded = false;

      setTimeout(() => {
        this.grounded = true;
      }, 300);

      this.body.applyLinearImpulse(planck.Vec2(0, -12 * this.body.getMass()), this.body.getWorldCenter());
    }
  }

  setIdle() {
    if (!this.running) {
      return;
    }

    this.running = false;

    let velocity = this.body.getLinearVelocity();
    let impulse = (-velocity.x) * this.body.getMass();

    this.body.applyLinearImpulse(planck.Vec2(impulse, 0), this.body.getWorldCenter());
  }

  setRunning(dirLeft) {
    if (this.running && this.dirLeft === dirLeft) {
      return;
    }

    this.dirLeft = dirLeft;
    this.running = true;

    let velocity = this.body.getLinearVelocity();
    let impulse = (-velocity.x + 4 * (dirLeft ? -1 : 1)) * this.body.getMass();

    this.body.applyLinearImpulse(planck.Vec2(impulse, 0), this.body.getWorldCenter());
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


  static async load(options, extraOptions) {
    let [idleTileset, runTileset] = await Promise.all([
      Tileset.load(options.idleTilesetUrl),
      Tileset.load(options.runTilesetUrl)
    ]);

    return new Character({
      ...extraOptions,
      idleTileset,
      runTileset
    });
  }
}

