function pixelCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d')!;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const disk = (x: number, y: number, radius: number, color: string) => {
    for (let row = -radius; row <= radius; row++) {
      const width = Math.floor(Math.sqrt(radius ** 2 - row ** 2));
      rect(x - width, y + row, width * 2 + 1, 1, color);
    }
  };
  return { canvas, rect, disk };
}

export function cabinArt() {
  const { canvas, rect, disk } = pixelCanvas(320, 200);
  rect(0, 0, 320, 200, '#34242a');
  for (let y = 8; y < 149; y += 12) {
    rect(0, y, 320, 10, y % 24 === 8 ? '#674435' : '#58392e');
    rect(0, y, 320, 1, '#79533d');
    const joint = (y * 7) % 75;
    for (let x = joint; x < 320; x += 75) {
      rect(x, y + 1, 1, 9, '#402c2a');
      rect(x + 3, y + 6, 19, 1, '#79523c');
    }
  }
  rect(0, 145, 320, 55, '#402b2a');
  for (let y = 148; y < 200; y += 8) {
    rect(0, y, 320, 6, y % 16 === 4 ? '#71503b' : '#866044');
    for (let x = (y * 3) % 46; x < 320; x += 46) rect(x, y + 1, 1, 6, '#50362d');
  }
  for (const x of [14, 306]) {
    rect(x - 4, 0, 9, 150, '#38272a');
    rect(x - 3, 5, 2, 141, '#765039');
  }
  for (const x of [66, 160, 254]) {
    disk(x, 35, 20, '#3a2b2b');
    disk(x, 34, 18, '#aa7c50');
    disk(x, 34, 15, '#47332e');
    disk(x, 34, 13, '#68adbc');
    for (let y = 34; y <= 47; y++) {
      const span = Math.floor(Math.sqrt(169 - (y - 34) ** 2));
      rect(x - span, y, span * 2 + 1, 1, y % 4 === 0 ? '#467f97' : '#2d657e');
    }
    rect(x - 8, 30, 8, 1, '#c3dcca');
    rect(x + 1, 37, 8, 1, '#85c2bf');
    for (const [dx, dy] of [[-16, 0], [16, 0], [0, -16], [0, 16]])
      rect(x + dx - 1, 33 + dy, 2, 2, '#f4cd8c');
  }
  for (const x of [111, 209]) {
    disk(x, 28, 24, '#77513a');
    disk(x, 27, 16, '#936340');
    rect(x - 1, 0, 2, 16, '#37282a');
    rect(x - 7, 16, 14, 19, '#493431');
    rect(x - 4, 20, 8, 11, '#edaa62');
    rect(x - 2, 20, 4, 9, '#ffe8a0');
    rect(x - 8, 32, 16, 3, '#614532');
  }
  for (const [x, y, w] of [[8, 149, 33], [20, 136, 23], [279, 145, 32]]) {
    rect(x, y, w, 27, '#3f2a2a');
    rect(x + 2, y + 2, w - 4, 21, '#9b6745');
    rect(x + 6, y + 4, w - 12, 17, '#70503a');
    for (let i = 0; i < 12; i++) rect(x + 6 + i, y + 6 + i, 5, 2, '#9b6745');
  }
  for (const [x, y] of [[54, 177], [265, 171]]) {
    disk(x, y, 11, '#49342a');
    disk(x, y - 2, 10, '#b68b56');
    disk(x, y - 2, 7, '#76583d');
    disk(x, y - 2, 5, '#b68b56');
    disk(x, y - 2, 2, '#614232');
    rect(x - 12, y + 4, 12, 2, '#b68b56');
  }
  return canvas;
}

export function chestArt(coins: number) {
  const { canvas, rect } = pixelCanvas(64, 38);
  rect(5, 31, 54, 5, '#281f23');
  rect(8, 14, 48, 19, '#40262a');
  rect(10, 16, 44, 14, '#a66545');
  rect(12, 4, 40, 13, '#492b2c');
  rect(15, 3, 34, 3, '#78503b');
  rect(14, 7, 36, 6, '#b27a50');
  for (const x of [15, 45]) {
    rect(x, 4, 4, 25, '#ca9c53');
    rect(x + 1, 6, 1, 22, '#f4d08b');
  }
  rect(8, 13, 48, 3, '#d2a05a');
  rect(27, 12, 10, 9, '#efd184');
  rect(31, 14, 2, 4, '#6a4534');
  for (let i = 0; i < coins; i++) {
    const x = [4, 52, 11, 48, 2, 56, 25, 33][i], y = [30, 30, 32, 33, 26, 27, 3, 1][i];
    rect(x, y, 7, 4, '#bb7839');
    rect(x + 1, y, 5, 2, '#ffe28d');
  }
  return canvas;
}

export function lockArt() {
  const { canvas, rect } = pixelCanvas(18, 19);
  rect(4, 2, 10, 9, '#d3a869');
  rect(7, 5, 4, 6, '#2c292d');
  rect(2, 9, 14, 9, '#9e744e');
  rect(3, 10, 12, 6, '#e5bb74');
  rect(8, 11, 2, 4, '#54382d');
  return canvas;
}
