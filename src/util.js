
export function loadImage(url) {
  let image = new Image();
  image.src = url;

  return new Promise((resolve) => {
    image.addEventListener('load', () => {
      resolve(image);
    });
  });
}


export function tileset(image, tileSize) {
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


export function renderFixture(ctx, fixture, physScale, color = 'rgba(0, 0, 0, 0.2)') {
  let type = fixture.getType();
  let shape = fixture.getShape();

  let pos = fixture.getBody().getPosition();

  if (type === 'polygon') {
    let vertices = shape.m_vertices;

    ctx.save();
    ctx.scale(1 / physScale, 1 / physScale);
    ctx.translate(pos.x, pos.y);

    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);

    for (let index = 1; index < vertices.length; index++) {
      let vertex = vertices[index];
      ctx.lineTo(vertex.x, vertex.y);
    }

    ctx.closePath();

    ctx.lineWidth = 1 * physScale;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.restore();
  }
}

