import * as planck from 'planck-js';

import * as util from './util';


export class Flag {
  constructor(options) {
    this.key = options.key;
    this.physScale = options.physScale;
    this.tileset = options.tileset;

    this.carrier = null;

    this.body = options.world.createDynamicBody({
      allowSleep: false,
      position: planck.Vec2(options.position.x, options.position.y),
      gravityScale: 0
    });

    this.body.createFixture({
      filterCategoryBits: 0b1000,
      filterMaskBits: 0b0010,
      isSensor: true,
      shape: planck.Box(0.5, 0.5)
    });

    this.renderFrame = this.tileset.renderAnimation({
      loop: true
    });
  }

  drop(position) {
    this.carrier = null;

    setTimeout(() => {
      this.body.setActive(true);
      this.body.setPosition(planck.Vec2(position.x, position.y));
    });
  }

  setCarrier(carrier) {
    this.carrier = carrier;
    this.body.setActive(false);
  }

  render(ctx) {
    if (this.carrier) {
      let carrierPos = this.carrier.body.getPosition();

      this.tileset.renderTile(ctx, 0, {
        x: carrierPos.x / this.physScale,
        y: (carrierPos.y - this.carrier.size.height) / this.physScale
      });
    } else {
      let position = this.body.getPosition();

      this.renderFrame(ctx, {
        x: position.x / this.physScale,
        y: (position.y - 0.3) / this.physScale
      });
    }

    util.renderFixture(ctx, this.body.getFixtureList(), this.physScale, 'blue');
  }
}

