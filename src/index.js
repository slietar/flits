import planck from 'planck-js';
import Stats from 'stats.js';

import Character from './character';
import Map from './map';
import * as util from './util';


let stats = new Stats();
document.body.appendChild(stats.dom);


const Options = {

};


class Game {
  constructor() {
    this.characters = [];
    this.map = null;

    this.world = new planck.World({
      gravity: planck.Vec2(0, 400)
    });
  }

  render(canvas, ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.map.render(ctx);

    for (let character of this.characters) {
      character.render(ctx);
    }
  }

  update(dt) {
    this.world.step(dt);

    for (let character of this.characters) {
      character.update(dt);
    }
  }
}


main().catch((err) => {
  console.error(err);
});


async function main() {
  let game = new Game();
  self.game = game;


  let res = await fetch('./assets/map.json');
  let mapData = await res.json();

  let map = new Map(mapData, {
    blockImage: await util.loadImage('./assets/block.png'),
    world: game.world
  });

  game.map = map;


  let player = new Character({
    bulletImage: await util.loadImage('./assets/bullet.png'),
    idleTileset: util.tileset(await util.loadImage('./assets/character_idle.png'), { width: 20, height: 20 }),
    runTileset: util.tileset(await util.loadImage('./assets/character_run.png'), { width: 20, height: 20 }),
    world: game.world
  }, game);

  game.characters.push(player);


  // ----

  let canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d');

  document.body.appendChild(canvas);

  let mapRatio = map.size.width / map.size.height;
  let windowRatio = window.innerWidth / window.innerHeight;

  let scale = mapRatio < windowRatio
    ? window.innerHeight / map.size.height
    : window.innerWidth / map.size.width;

  scale = Math.floor(scale);

  canvas.width = map.size.width * scale;
  canvas.height = map.size.height * scale;
  ctx.scale(scale, scale);

  ctx.imageSmoothingEnabled = false;


  let render = () => {
    stats.begin();
    game.render(canvas, ctx);
    stats.end();

    requestAnimationFrame(render);
  };

  requestAnimationFrame(render);


  /* setInterval(() => {
    game.update(1 / 60);
  }, 1e3 / 60); */

  let time = Date.now();

  let update = () => {
    let dt = Date.now() - time;
    time += dt;

    game.update(dt / 1e3);
  };

  setInterval(update, 1e3 / 60);


  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      player.setJumping();
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      // player.setRunning(true);
      player.setStatus(-1);
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      // player.setRunning(false);
      player.setStatus(+1);
    }

    if (event.key === ' ') {
      event.preventDefault();
      player.firing = true;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      // player.setIdle();
      player.setStatus(0);
    }

    if (event.key === ' ') {
      player.firing = false;
    }
  });

}

