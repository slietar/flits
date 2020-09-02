import planck from 'planck-js';
import Stats from 'stats.js';

import Character from './character';
import { Map, Tileset } from './map';
import * as util from './util';


let stats = new Stats();
document.body.appendChild(stats.dom);


const Options = {

};


class Game {
  constructor() {
    this.characters = [];
    this.bullets = new Set();
    this.map = null;

    this.world = new planck.World({
      gravity: planck.Vec2(0, 20)
    });
  }

  render(canvas, ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.map.render(ctx);

    for (let character of this.characters) {
      character.render(ctx);
    }

    for (let bullet of this.bullets) {
      bullet.render(ctx);
    }
  }

  update(dt) {
    this.world.step(dt);

    for (let character of this.characters) {
      character.update(dt);
    }

    for (let bullet of this.bullets) {
      bullet.update(dt);
    }
  }
}


main().catch((err) => {
  console.error(err);
});


async function main() {
  let game = new Game();
  self.game = game;

  let physScale = 1 / 20;


  // -- Map --

  let map = await Map.load('./assets/tiled/map0.json', {
    physScale,
    world: game.world
  });

  game.map = map;


  // -- Character --

  let player = await Character.load({
    bulletImageUrl: './assets/bullet.png',
    idleTilesetUrl: './assets/player/player_idle.json',
    jumpTilesetUrl: './assets/player/player_jump.json',
    runTilesetUrl: './assets/player/player_run.json',
  }, {
    game,
    position: { x: 10, y: 6 },
    physScale,
    world: game.world
  });

  game.characters.push(player);

  game.world.on('begin-contact', (contact) => {
    let bodyA = contact.getFixtureA().getBody();
    let bodyB = contact.getFixtureB().getBody();

    if (bodyA === map.body || bodyB === map.body) {
      for (let bullet of game.bullets) {
        if (bullet.body === bodyA || bullet.body === bodyB) {
          bullet.destroy();
          game.bullets.delete(bullet);
          return;
        }
      }

      for (let character of game.characters) {
        if (character.body === bodyA || character.body === bodyB) {
          character.beginContact(contact);
          return;
        }
      }
    }
  });

  game.world.on('end-contact', (contact) => {
    let bodyA = contact.getFixtureA().getBody();
    let bodyB = contact.getFixtureB().getBody();

    if (bodyA === map.body || bodyB === map.body) {
      for (let character of game.characters) {
        if (character.body === bodyA || character.body === bodyB) {
          character.endContact(contact);
          return;
        }
      }
    }

    /* let fixtureA = contact.getFixtureA();
    let fixtureB = contact.getFixtureB();

    for (let character of game.characters) {
      if (character.fixture === fixtureA || character.fixture === fixtureB) {
        character.beginContact(contact);
      }
    } */
  });


  // ----

  let canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d');

  document.body.appendChild(canvas);

  let mapPixelSize = map.pixelSize;
  let mapRatio = mapPixelSize.width / mapPixelSize.height;
  let windowRatio = window.innerWidth / window.innerHeight;

  let scale = mapRatio < windowRatio
    ? window.innerHeight / mapPixelSize.height
    : window.innerWidth / mapPixelSize.width;

  scale = Math.floor(scale);

  canvas.width = mapPixelSize.width * scale;
  canvas.height = mapPixelSize.height * scale;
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
      player.setRunning(true);
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      player.setRunning(false);
    }

    if (event.key === ' ') {
      event.preventDefault();
      player.firing = true;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      player.setIdle();
    }

    if (event.key === ' ') {
      player.firing = false;
    }
  });

}

