import planck from 'planck-js';

import * as util from './util';


export default class Map {
  constructor(data, options) {
    this.options = options;

    this.colliderLayer = data.layers.find((layer) => layer.name === 'colliders');
    this.tilemapLayer = data.layers.find((layer) => layer.name === 'tilemap');

    this.size = {
      width: data.width * data.tilewidth,
      height: data.height * data.tileheight
    };

    this.body = options.world.createBody();
    this.fixtures = [];

    for (let y = 0; y < this.tilemapLayer.height; y++) {
      for (let x = 0; x < this.tilemapLayer.width; x++) {
        let index = y * this.tilemapLayer.width + x;
        let value = this.tilemapLayer.data[index];

        if (value === 1) {
          // let body = options.world.createBody();

          let fixture = this.body.createFixture(planck.Box(
            10, 10,
            planck.Vec2((x + 0.5) * 20, (y + 0.5) * 20),
          ), { friction: 0 });

          this.fixtures.push(fixture);
        }
      }
    }


    /* let tileWidth = 20;
    let tileHeight = 20;

    for (let y = 0; y < this.tilemapLayer.height; y++) {
      let startX = -1;

      for (let x = 0; x <= this.tilemapLayer.width; x++) {
        let index = y * this.tilemapLayer.width + x;
        let value = x !== this.tilemapLayer.width ? this.tilemapLayer.data[index] : 0;

        if (value === 1) {
          if (startX < 0) {
            startX = x;
          }
        } else {
          if (startX >= 0 && x - startX > 0) {
            let fixture = this.body.createFixture(planck.Box(
              (x - startX) * tileWidth / 2,
              tileHeight / 2,
              planck.Vec2((startX - 0.5) * tileWidth, (y - 0.5) * tileHeight)
            ));

            this.fixtures.push(fixture);
          }

          startX = -1;
        }
      }
    } */
  }

  render(ctx) {
    for (let y = 0; y < this.tilemapLayer.height; y++) {
      for (let x = 0; x < this.tilemapLayer.width; x++) {
        let index = y * this.tilemapLayer.width + x;
        let value = this.tilemapLayer.data[index];

        if (value === 1) {
          let image = this.options.blockImage;

          ctx.drawImage(image,
            0, 0,
            image.width,
            image.height,
            x * image.width,
            y * image.height,
            image.width,
            image.height
          );
        }
      }
    }

    for (let f of this.fixtures) {
      util.renderFixture(ctx, f, 'red');
    }
  }
}
