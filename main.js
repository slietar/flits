let canvas = document.querySelector('canvas');
let stats = new Stats();

stats.dom.style.left = 'initial';
stats.dom.style.right = '0';
document.body.appendChild(stats.dom);

/* canvas.width = window.innerWidth;
canvas.height = window.innerHeight; */


let ctx = canvas.getContext('2d');


const Options = {
  bulletVelocity: 0.2, // pixels / ms
  firingFrequency: 1 / 200, // times / ms
  jumpingVelocity: 0.47, // pixels / ms
  gravity: 0.0015, // pixel / ms / ms
  runningVelocity: 0.08 // pixel / ms
};


class Game {
  constructor(map) {
    this.bullets = [];
    this.characters = [];
    this.colliders = [];
    this.map = map;

    for (let collider of map.colliders) {
      this.colliders.push(collider);
    }
  }

  render(ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.map.render(ctx);

    for (let bullet of this.bullets) {
      bullet.render(ctx);
    }

    for (let collider of this.colliders) {
      ctx.beginPath();
      ctx.rect(collider.x, collider.y, collider.width, collider.height);
      ctx.strokeStyle = '#ff0000';
      ctx.stroke();
    }

    for (let character of this.characters) {
      character.render(ctx);
    }
  }

  update(dt) {
    for (let bullet of this.bullets) {
      bullet.update(dt);
    }

    for (let character of this.characters) {
      character.update(dt);
    }
  }
}


class Character {
  constructor(options, game) {
    this.options = options;
    this.game = game;

    this.dirLeft = true;
    this.grounded = false;
    this.lastFireTime = 0;
    this.position = { x: 100, y: 90 };
    this.velocity = { x: 0, y: 0 };
    this.size = { width: 20, height: 20 };

    this.currentTileset = this.options.idleTileset;

    this._ = null;
  }

  get box() {
    return {
      ...this.position,
      ...this.size
    };
  }


  render(ctx) {
    /* ctx.beginPath();
    ctx.rect(this.position.x, this.position.y, this.size.width, this.size.height);
    ctx.fill(); */

    let imageIndex = Math.round(Date.now() / 100) % this.currentTileset.length;

    /* ctx.translate(this.position.x, this.position.y);
    ctx.scale(-1, 1);
    ctx.translate(-this.position.x - this.size.width, -this.position.y); */
    this.currentTileset[imageIndex](ctx, this.position, { width: this.size.width, height: this.size.height }, /* flip */ this.dirLeft);


    if (this._) {
      ctx.beginPath();
      ctx.rect(this._.x, this._.y, this._.width, this._.height);
      ctx.strokeStyle = 'blue';
      ctx.stroke();
    }
  }

  setIdle() {
    this.currentTileset = this.options.idleTileset;
    this.velocity.x = 0;
  }

  setJumping() {
    if (this.grounded) {
      this.velocity.y += -Options.jumpingVelocity;
    }
  }

  setRunning(left) {
    this.currentTileset = this.options.runTileset;
    this.dirLeft = left;
    this.velocity.x = Options.runningVelocity * (left ? -1 : 1);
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
    let delta = {
      x: this.velocity.x * dt,
      y: this.velocity.y * dt
    };

    let box = this.box;

    this.position.x += delta.x;
    this.position.y += delta.y;


    let groundHit = null;
    let minHit = null;

    for (let collider of this.game.colliders) {
      let hit = aabbSweep(collider, box, delta);

      if (hit) {
        // if (window.yy) console.log(box, delta);

        if ((!minHit || hit.time < minHit.time) && (!this.grounded || hit.side !== Side.Top)) {
          minHit = hit;
        }

        if (hit.side === Side.Top) {
          groundHit = hit;
          this._ = collider;
        }
      }

      /* if (hit && (!minHit || hit.time < minHit.time)) {
        minHit = hit;
        this._ = collider;
      } */
    }

    if (!groundHit) {
      this._ = null;
    }

    /* console.log(minHit, groundHit); */
    //console.log(!!minHit, !!groundHit);

    // if (delta.x ** 2 + delta.y ** 2 > 0) {
      this.grounded = groundHit !== null;
    // }
    //

    // console.log(!!minHit, !!groundHit, minHit && minHit.side);

    // if (!groundHit && minHit) console.log(minHit.side);

    if (/* delta.x ** 2 + delta.y ** 2 > 0 && */ minHit) {
      this.position = {
        x: minHit.intersection.x + 1e-10 * (minHit.side === Side.Left ? -1 : 1),
        y: minHit.intersection.y
      };

      if (minHit.side === Side.Left || minHit.side === Side.Right) {
        this.velocity.x = 0;
      }

      if (minHit.side === Side.Top || minHit.side === Side.Bottom) {
        this.velocity.y = 0;
      }
    }

    if (!this.grounded) {
      this.velocity.y += Options.gravity * dt;
    }

    /* if (minHit) {
      if (this.grounded) {
        return;
      }

      this.grounded = true;

      // this.position = minHit.intersection;
      this.position = {
        x: minHit.intersection.x,
        y: minHit.intersection.y // - 1e-10
      };

      if (minHit.side === Side.Left || minHit.side === Side.Bottom) {
        this.velocity.x = 0;
      }

      if (minHit.side === Side.Top || minHit.side === Side.Bottom) {
        this.velocity.y = 0;
      }

      // console.log(minHit);
    } else {
      this.grounded = false;

      this._ = null;
      this.velocity.y += Options.gravity * dt;
    } */


    /* let oldPosition = {
      x: this.position.x,
      y: this.position.y
    };

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt; */

    /* let colliderTop = null;

    for (let collider of this.game.colliders) {
      if (aabb2(collider, this.box)) {
        let sides = aabb2Side(collider, this.box);

        if ((sides & Side.Top) > 0 /* && topCollider.y > ... *) {
          colliderTop = collider;
        }
      }
    }

    this.grounded = colliderTop !== null;

    if (colliderTop) {
      if (this.velocity.y > 0) {
        this.position.y = colliderTop.y - this.size.height;
      }

      this.velocity.y = 0;
    } else {
      this.velocity.y += Options.gravity * dt;
    } */


    /* for (let collider of this.game.colliders) {
      if (aabb2(collider, this.box)) {
        let sides2 = aabb2Side2(collider, this.box, oldPosition);

        if ((sides2 & Side.Bottom) > 0) {
          this.position.y = collider.y + collider.height;
          this.velocity.y = 0;

          break;
        }
      }
    }

    if (0) {
      if (this.velocity.x > 0) {
        this.position.x = colliderLeft.x - this.size.width;
      }

      this.velocity.x = 0;
    } */


    let time = Date.now();

    if (this.firing && time - this.lastFireTime > 1 / Options.firingFrequency) {
      this.lastFireTime = time;
      this.fire();
    }
  }
}


class Bullet {
  constructor(options, game) {
    this.options = options;
    this.game = game;

    this.position = options.position;
    this.velocity = options.velocity;
  }

  render(ctx) {
    let image = this.options.image;

    ctx.drawImage(image,
      0, 0,
      image.width,
      image.height,
      this.position.x - image.width / 2,
      this.position.y - image.height / 2,
      image.width,
      image.height
    );

    /* ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, 1, 0, Math.PI * 2);
    ctx.fill(); */
  }

  update(dt) {
    let origin = {
      x: this.position.x,
      y: this.position.y
    };

    let delta = {
      x: this.velocity.x * dt,
      y: this.velocity.y * dt
    };

    this.position.x += delta.x;
    this.position.y += delta.y;

    for (let collider of game.colliders) {
      let hit = aabbSegment(collider, origin, delta);

      if (hit) {
        /* this.position.x = hit.intersection.x;
        this.position.y = hit.intersection.y;
        this.velocity = { x: 0, y: 0 }; */

        this.game.bullets.splice(this.game.bullets.indexOf(this), 1);
        return;
      }
    }
  }
}


class Map {
  constructor(data, options) {
    // this.data = data;
    this.options = options;

    this.colliderLayer = data.layers.find((layer) => layer.name === 'colliders');
    this.tilemapLayer = data.layers.find((layer) => layer.name === 'tilemap');

    this.size = {
      width: data.width * data.tilewidth,
      height: data.height * data.tileheight
    };
  }

  get colliders() {
    /* let colliders = [];

    for (let y = 0; y < this.tilemapLayer.height; y++) {
      for (let x = 0; x < this.tilemapLayer.width; x++) {
        let index = y * this.tilemapLayer.width + x;
        let value = this.tilemapLayer.data[index];

        if (value === 1) {
          colliders.push({
            x: x * 20,
            y: y * 20,
            width: 20,
            height: 20
          });
        }
      }
    }

    return colliders; */

    let colliders = [];

    // tmp
    let tileWidth = 20;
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
          if (startX >= 0 && x - startX > 0 /* 1 */) {
            colliders.push({
              x: startX * tileWidth,
              y: y * tileHeight,
              width: (x - startX) * tileWidth,
              height: tileHeight
            });
          }

          startX = -1;
        }
      }
    }

    return colliders;

    return this.colliderLayer.objects.map((object) => ({
      x: object.x,
      y: object.y,
      width: object.width,
      height: object.height
    }));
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
  }
}





(async () => {
  let res = await fetch('./assets/map.json');
  let mapData = await res.json();

  let map = new Map(mapData, {
    blockImage: await loadImage('./assets/block.png')
  });

  let game = new Game(map);
  window.game = game;

  let player = new Character({
    bulletImage: await loadImage('./assets/bullet.png'),
    idleTileset: tileset(await loadImage('./assets/character_idle.png'), { width: 20, height: 20 }),
    runTileset: tileset(await loadImage('./assets/character_run.png'), { width: 20, height: 20 })
  }, game);

  game.characters.push(player);


  // ----

  let mapRatio = map.size.width / map.size.height;
  let windowRatio = window.innerWidth / window.innerHeight;

  let scale = mapRatio < windowRatio
    ? window.innerHeight / map.size.height
    : window.innerWidth / map.size.width;

  scale = Math.floor(scale);

  if (1) {
    canvas.width = map.size.width * scale;
    canvas.height = map.size.height * scale;
    ctx.scale(scale, scale);
  } else {
    canvas.width = map.size.width;
    canvas.height = map.size.height;
    canvas.style.transform = `scale(${scale})`;
  }

  ctx.imageSmoothingEnabled = false;

  // ----



  let time = Date.now();

  window.intv = setInterval(() => {
    let dt = Date.now() - time;
    time += dt;

    game.update(Math.min(dt, 1e3 / 30));
  }, 1e3 / 60);


  let render = () => {
    stats.begin();
    game.render(ctx);
    stats.end();

    requestAnimationFrame(render);
  };

  requestAnimationFrame(render);


  let shooting = false;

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

})().catch((err) => {
  console.error(err);
});



/* collider, box */
function aabb2(a, b) {
  let collides = (b.x <= a.x + a.width)
    && (b.x + b.width >= a.x)
    && (b.y <= a.y + a.height)
    && (b.y + b.height >= a.y);

  if (!collides) {
    return null;
  }

  let collider = a, box = b;
  let side;

  if (box.x === collider.x + collider.width) {
    side = Side.Right;
  }

  if (box.x + box.width === collider.x) {
    side = Side.Left;
  }

  if (box.y === collider.y + collider.height) {
    side = Side.Bottom;
  }

  if (box.y + box.height === collider.y) {
    side = Side.Top;
  }

  return { side };
}


let Side = {
  Left: 1,
  Right: 2,
  Top: 4,
  Bottom: 8
};

function aabb2Side(collider, box) {
  let result = 0;

  if (box.y <= collider.y && box.y + box.height >= collider.y) {
    result |= Side.Top;
  }

  if (box.x <= collider.x && box.x + box.width >= collider.x) {
    result |= Side.Left;
  }

  return result;
}

function aabb2Side2(collider, box, oldPosition) {
  let result = 0;

  if (oldPosition.y > collider.y + collider.height && box.y < collider.y + collider.height) {
    result |= Side.Bottom;
  }

  return result;
}


function aabbPoint(collider, point) {
  return point.x >= collider.x
    && point.x <= collider.x + collider.width
    && point.y >= collider.y
    && point.y <= collider.y + collider.height;
}

function aabbSegment(collider, origin, delta, padding = { x: 0, y: 0 }) {
  if (delta.x === 0 && delta.y === 0) {
    return aabbPoint(collider, origin)
      ? {
        intersection: origin,
        time: 0
      }
      : null;
  }

  let signX = sign(delta.x);
  let signY = sign(delta.y);

  let nearTimeX = (collider.x + collider.width / 2 - signX * (collider.width / 2 + padding.x) - origin.x) / delta.x;
  let nearTimeY = (collider.y + collider.height / 2 - signY * (collider.height / 2 + padding.y) - origin.y) / delta.y;
  let farTimeX = (collider.x + collider.width / 2 + signX * (collider.width / 2 + padding.x) - origin.x) / delta.x;
  let farTimeY = (collider.y + collider.height / 2 + signY * (collider.height / 2 + padding.y) - origin.y) / delta.y;

  /* if (delta.x === 0) {
    if (nearTimeY >= 1 || farTimeY <= 0) return;

    let time = clamp(nearTimeY, 0, 1);

    let hitDelta = {
      x: 0,
      y: (1 - time) * -delta.y
    };
  } */

  let nearTime = Math.max(nearTimeX, nearTimeY);
  let farTime = Math.min(farTimeX, farTimeY);

  /* if (delta.x === 0) {
    nearTime = nearTimeY;
    // farTime = farTimeY;
  } else if (delta.y === 0) {
    nearTime = nearTimeX;
    // farTime = farTimeX;
  } else */ if (nearTimeX > farTimeY || nearTimeY > farTimeX) {
    return null;
  }

  if (nearTime !== nearTime) nearTime = isNaN(nearTimeX) ? nearTimeY : nearTimeX;
  if (farTime !== farTime) farTime = isNaN(farTimeX) ? farTimeY : farTimeX;

  if (nearTime >= 1 || farTime <= 0) {
    return null;
  }

  let time = clamp(nearTime, 0, 1);

  /* if (time !== time) {
    console.log('->', collider, origin, delta, padding);
    console.log('-->', nearTimeX, nearTimeY, farTimeX, farTimeY);
  } */

  let normal = nearTimeX > nearTimeY
    ? { x: -signX, y: 0 }
    : { x: 0, y: -signY };

  let hitDelta = {
    x: (1 - time) * -delta.x,
    y: (1 - time) * -delta.y
  };

  let intersection = {
    x: origin.x + delta.x * time,
    y: origin.y + delta.y * time
  };


  let side;

  if (nearTimeX > nearTimeY) {
    if (origin.x + hitDelta.x <= collider.x - padding.x) {
      side = Side.Left;
    }

    if (origin.x + hitDelta.x >= collider.x + collider.width + padding.x) {
      side = Side.Right;
    }

    /* if (!side) {
      console.warn(origin.x + hitDelta.x, collider.x - padding.x)
    } */
  } else {
    if (origin.y + hitDelta.y <= collider.y - padding.y) {
      side = Side.Top;
    }

    if (origin.y + hitDelta.y >= collider.y + collider.height + padding.y) {
      side = Side.Bottom;
    }
  }

  // if (!side) console.warn(delta.x, delta.y)
//  if (!side) throw new Error('No.');

  return {
    delta: hitDelta,
    intersection,
    normal,
    side,
    time
  };
}


function aabbSweep(collider, box, delta) {
  if (delta.x === 0 && delta.y === 0) {
    let hit = aabb2(collider, box);

    return hit ? {
      intersection: { x: box.x, y: box.y },
      side: hit.side,
      time: 0
    } : null;
  }

  let hit = aabbSegment(collider, {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2
  }, delta, {
    x: box.width / 2,
    y: box.height / 2
  });

  if (!hit) {
    return null;
  }

  let intersection = {
    x: hit.intersection.x - box.width / 2,
    y: hit.intersection.y - box.height / 2
  };

  /* let direction = normalize(delta);

  let intersection = {
    x: clamp(hit.intersection.x + direction.x * box.width / 2, collider.x, collider.x + collider.width),
    y: clamp(hit.intersection.y + direction.y * box.height / 2, collider.y, collider.y + collider.height)
  }; */

  return {
    intersection,
    side: hit.side,
    time: hit.time
  };
}


function loadImage(url) {
  let image = new Image();
  image.src = url;

  return new Promise((resolve) => {
    image.addEventListener('load', () => {
      resolve(image);
    });
  });
}


function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalize(vec) {
  let length = Math.sqrt(vec.x ** 2 + vec.y ** 2);

  return {
    x: vec.x / length,
    y: vec.y / length
  };
}

function sign(x) {
  return x < 0 ? -1 : 1;
  // return x === 0 ? 0 : (x < 0 ? -1 : 1);
}


function tileset(image, tileSize) {
  let numWidth = image.width / tileSize.width;
  let numHeight = image.height / tileSize.height;

  let funcs = [];

  for (let tileY = 0; tileY < numHeight; tileY++) {
    for (let tileX = 0; tileX < numWidth; tileX++) {
      funcs.push((ctx, position, outSize = tileSize, flip = false) => {
        if (flip) {
          ctx.save();
          ctx.translate(position.x, position.y);
          ctx.scale(-1, 1);
          ctx.translate(-position.x - outSize.width, -position.y);
        }

        ctx.drawImage(image,
          tileX * tileSize.width,
          tileY * tileSize.height,
          tileSize.width,
          tileSize.height,
          position.x,
          position.y,
          outSize.width,
          outSize.height
        );

        if (flip) {
          ctx.restore();
        }
      });
    }
  }

  return funcs;
}

