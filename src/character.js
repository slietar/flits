import planck from 'planck-js';

import { Bullet } from './bullet';
import { Tileset } from './map';
import * as util from './util';


export default class Character {
  constructor(options) {
    this.game = options.game;

    this.bulletImage = options.bulletImage;
    this.idleTileset = options.idleTileset;
    this.jumpTileset = options.jumpTileset;
    this.runTileset = options.runTileset;

    this.body = options.world.createDynamicBody({
      allowSleep: false,
      fixedRotation: true,
      position: planck.Vec2(options.position.x, options.position.y)
    });

    this.physScale = options.physScale;
    this.settings = options.settings;


    this.dirLeft = false;
    this.firing = false;
    this.groundContacts = 0;
    this.lastFireTime = 0;
    this.running = false;

    this.size = {
      width: options.idleTileset.tileSize.width * options.physScale,
      height: options.idleTileset.tileSize.height * options.physScale
    };

    let hitbox = options.hitbox || {
      width: this.size.width * 0.8,
      height: this.size.height
    };

    this.fixture = this.body.createFixture(planck.Box(hitbox.width / 2, hitbox.height / 2), 1 /* density */);
    this.sensorFixture = this.body.createFixture(planck.Box(hitbox.width / 2 * 0.8, 0.1, planck.Vec2(0, 0.5)));
    this.sensorFixture.setSensor(true);
  }

  get currentTileset() {
    return this.grounded
      ? this.running
        ? this.runTileset
        : this.idleTileset
      : this.jumpTileset;
  }

  get grounded() {
    return this.groundContacts > 0;
  }

  beginContact(contact) {
    /* let localNormal = contact.getManifold().localNormal;
    if (localNormal.x === 0 && localNormal.y === -1) { */

    let fixtureA = contact.getFixtureA();
    let fixtureB = contact.getFixtureB();

    if (fixtureA === this.sensorFixture || fixtureB === this.sensorFixture) {
      this.groundContacts++;
    }
  }

  endContact(contact) {
    let fixtureA = contact.getFixtureA();
    let fixtureB = contact.getFixtureB();

    if (fixtureA === this.sensorFixture || fixtureB === this.sensorFixture) {
      this.groundContacts--;
    }


    let velocity = this.body.getLinearVelocity();

    if (this.running && velocity.x === 0) {
      this.running = false;
      this.setRunning();
    }
  }

  render(ctx) {
    let value = Math.round(Date.now() / 100) % this.currentTileset.tileCount;
    let { image, x: imageX, y: imageY } = this.currentTileset.getTile(value);
    let imageSize = this.currentTileset.tileSize;

    let position = this.body.getPosition();
    let targetX = (position.x - this.size.width / 2) / this.physScale;
    let targetY = (position.y - this.size.height / 2) / this.physScale;

    ctx.save();

    if (this.dirLeft) {
      ctx.translate(2 * targetX + imageSize.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(image,
      imageX, imageY,
      imageSize.width, imageSize.height,
      targetX, targetY,
      imageSize.width, imageSize.height
    );

    ctx.restore();


    util.renderFixture(ctx, this.fixture, this.physScale);
    util.renderFixture(ctx, this.sensorFixture, this.physScale);
  }

  setJumping() {
    if (this.grounded) {
      this.body.applyLinearImpulse(planck.Vec2(0, -this.settings.jumpVelocity * this.body.getMass()), this.body.getWorldCenter());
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

  setRunning(dirLeft = this.dirLeft) {
    if (this.running && this.dirLeft === dirLeft) {
      return;
    }

    this.dirLeft = dirLeft;
    this.running = true;

    let velocity = this.body.getLinearVelocity();
    let impulse = (-velocity.x + this.settings.runVelocity * (dirLeft ? -1 : 1)) * this.body.getMass();

    this.body.applyLinearImpulse(planck.Vec2(impulse, 0), this.body.getWorldCenter());
  }

  fire() {
    let position = this.body.getPosition();
    let velocity = this.body.getLinearVelocity();

    this.game.bullets.add(new Bullet({
      image: this.bulletImage,
      position: {
        x: position.x + this.size.width / 2 * (this.dirLeft ? -1 : 1),
        y: position.y + this.size.height * 0.2
      },
      velocity: {
        x: velocity.x + this.settings.bulletVelocity * (this.dirLeft ? -1 : 1),
        y: velocity.y
      },

      physScale: this.physScale,
      world: this.game.world
    }, this.game));
  }

  update(dt) {
    let time = Date.now();

    if (this.firing && time - this.lastFireTime > this.settings.firingInterval) {
      this.lastFireTime = time;
      this.fire();
    }
  }


  static async load(options, extraOptions) {
    let [bulletImage, idleTileset, jumpTileset, runTileset] = await Promise.all([
      util.loadImage(options.bulletImageUrl),
      Tileset.load(options.idleTilesetUrl),
      Tileset.load(options.jumpTilesetUrl),
      Tileset.load(options.runTilesetUrl)
    ]);

    return new Character({
      ...extraOptions,
      bulletImage,
      idleTileset,
      jumpTileset,
      runTileset
    });
  }
}

