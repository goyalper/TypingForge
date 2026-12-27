// A railway platform at dusk, drawn in code so the poster, the GIF and the site share one picture.
export const COLORS = { sky: '#1b4c96', far: '#2f66b5', near: '#123a78', night: '#0c2850', sun: '#ffe9a8', yellow: '#ffc91f', red: '#d2322a', cream: '#fff4d6', platform: '#dfe8f1', black: '#000000' };
export const LATIN = '"Anek Latin Variable", "Anek Devanagari Variable", sans-serif';

export function fitText(context, text, x, y, maxWidth, size, weight) {
  let fitted = size;
  do { context.font = weight + ' ' + fitted + 'px ' + LATIN; fitted -= 2; } while (context.measureText(text).width > maxWidth && fitted > 16);
  context.fillText(text, x, y);
}

function dome(context, x, base, width) {
  const half = width / 2;
  context.beginPath();
  context.moveTo(x - half * 0.8, base);
  context.bezierCurveTo(x - half * 1.35, base - width * 0.5, x - half * 0.5, base - width * 0.85, x, base - width * 1.12);
  context.bezierCurveTo(x + half * 0.5, base - width * 0.85, x + half * 1.35, base - width * 0.5, x + half * 0.8, base);
  context.fill();
  context.fillRect(x - 1.5, base - width * 1.3, 3, width * 0.25);
}
function arch(context, x, base, width, height) {
  context.beginPath();
  context.moveTo(x - width / 2, base);
  context.lineTo(x - width / 2, base - height * 0.6);
  context.quadraticCurveTo(x - width / 2, base - height * 0.85, x, base - height);
  context.quadraticCurveTo(x + width / 2, base - height * 0.85, x + width / 2, base - height * 0.6);
  context.lineTo(x + width / 2, base);
  context.fill();
}
function taj(context, x, base, color, hole) {
  context.fillStyle = color;
  context.fillRect(x - 190, base - 22, 380, 22);
  context.fillRect(x - 92, base - 112, 184, 92);
  context.fillRect(x - 38, base - 128, 76, 20);
  dome(context, x, base - 126, 92);
  dome(context, x - 62, base - 112, 34);
  dome(context, x + 62, base - 112, 34);
  for (const side of [-1, 1]) for (const offset of [128, 176]) {
    context.fillRect(x + side * offset - 6, base - 158, 12, 140);
    context.fillRect(x + side * offset - 9, base - 100, 18, 4);
    dome(context, x + side * offset, base - 157, 15);
  }
  context.fillStyle = hole;
  arch(context, x, base - 22, 42, 74);
  for (const side of [-1, 1]) { arch(context, x + side * 62, base - 22, 22, 32); arch(context, x + side * 62, base - 62, 22, 32); }
}
function gate(context, x, base, color, hole) {
  context.fillStyle = color;
  context.fillRect(x - 62, base - 150, 124, 150);
  context.fillRect(x - 72, base - 160, 144, 12);
  context.fillRect(x - 48, base - 176, 96, 18);
  context.fillStyle = hole;
  arch(context, x, base, 54, 112);
}
function temple(context, x, base, color) {
  context.fillStyle = color;
  for (let tier = 0; tier < 8; tier += 1) {
    const width = 128 - tier * 13;
    context.fillRect(x - width / 2, base - 40 - tier * 22, width, 18);
    context.fillRect(x - width / 2 + 5, base - 24 - tier * 22, width - 10, 6);
  }
  context.fillRect(x - 70, base - 24, 140, 24);
  dome(context, x, base - 212, 24);
}
function tower(context, x, base, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x - 24, base); context.lineTo(x - 11, base - 236); context.lineTo(x + 11, base - 236); context.lineTo(x + 24, base);
  context.fill();
  for (const [height, half] of [[70, 27], [128, 23], [176, 19], [212, 16]]) context.fillRect(x - half, base - height, half * 2, 6);
  dome(context, x, base - 235, 18);
}
function palm(context, x, base, height, color, sway) {
  context.strokeStyle = color;
  context.lineCap = 'round';
  context.lineWidth = 7;
  const top = base - height;
  context.beginPath();
  context.moveTo(x, base);
  context.quadraticCurveTo(x + 12, base - height / 2, x + 4 + sway, top);
  context.stroke();
  context.lineWidth = 6;
  for (const [dx, dy] of [[-58, 14], [-46, -20], [-18, -38], [22, -36], [50, -16], [60, 18]]) {
    context.beginPath();
    context.moveTo(x + 4 + sway, top);
    context.quadraticCurveTo(x + 4 + sway + dx * 0.6, top + dy - 16, x + 4 + sway * 1.6 + dx, top + dy + 16);
    context.stroke();
  }
}
function kite(context, x, y, size, color, tail, time) {
  const sway = Math.sin(time * Math.PI * 2);
  const left = x + sway * 14;
  const top = y + Math.cos(time * Math.PI * 2) * 8;
  context.strokeStyle = 'rgba(255,255,255,.55)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(left, top);
  context.quadraticCurveTo(left - 30, top + 130, tail, 520);
  context.stroke();
  context.save();
  context.translate(left, top);
  context.rotate(0.3 + sway * 0.12);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, -size); context.lineTo(size * 0.8, 0); context.lineTo(0, size); context.lineTo(-size * 0.8, 0);
  context.fill();
  context.fillStyle = COLORS.cream;
  context.beginPath();
  context.moveTo(0, -size); context.lineTo(size * 0.8, 0); context.lineTo(0, 0);
  context.fill();
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, size * 0.8); context.lineTo(size * 0.3, size * 1.35); context.lineTo(-size * 0.3, size * 1.35);
  context.fill();
  context.restore();
}

const COACH = 330;
function train(context, front, ground) {
  const base = ground - 26;
  for (let coach = 0; coach < 4; coach += 1) {
    const x = front - (coach + 1) * COACH;
    context.fillStyle = COLORS.red;
    context.beginPath();
    if (coach === 0) {
      context.moveTo(x, base); context.lineTo(x, base - 128); context.lineTo(x + 215, base - 128);
      context.bezierCurveTo(x + 280, base - 124, x + 322, base - 56, x + 326, base);
    } else context.roundRect(x, base - 128, COACH - 10, 128, [10, 10, 0, 0]);
    context.fill();
    context.fillStyle = COLORS.cream;
    context.fillRect(x, base - 40, COACH - (coach ? 10 : 12), 12);
    if (coach) { context.fillStyle = COLORS.black; context.fillRect(x + COACH - 12, base - 24, 14, 12); }
    context.fillStyle = COLORS.sun;
    for (let index = 0; index < (coach ? 5 : 3); index += 1) { context.beginPath(); context.roundRect(x + 26 + index * 57, base - 100, 38, 42, 5); context.fill(); }
    if (!coach) {
      context.beginPath();
      context.moveTo(x + 214, base - 104); context.lineTo(x + 240, base - 104); context.quadraticCurveTo(x + 272, base - 90, x + 286, base - 60); context.lineTo(x + 214, base - 60);
      context.fill();
    }
    for (const wheel of [48, 92, COACH - 104, COACH - 60]) {
      context.fillStyle = COLORS.black;
      context.beginPath(); context.arc(x + wheel, base + 8, 17, 0, Math.PI * 2); context.fill();
      context.strokeStyle = COLORS.platform;
      context.lineWidth = 3;
      const turn = front / 17;
      context.beginPath();
      context.moveTo(x + wheel - Math.cos(turn) * 11, base + 8 - Math.sin(turn) * 11);
      context.lineTo(x + wheel + Math.cos(turn) * 11, base + 8 + Math.sin(turn) * 11);
      context.stroke();
    }
  }
}

// time runs 0 to 1 and loops without a jump: the train enters after the start and has left by the end.
export function drawScene(context, { width, ground, time }) {
  const middle = width / 2;
  context.fillStyle = COLORS.sky;
  context.fillRect(0, 0, width, ground);
  context.fillStyle = COLORS.sun;
  context.beginPath(); context.arc(middle, ground - 270, 170, 0, Math.PI * 2); context.fill();
  const base = ground - 118;
  context.fillStyle = COLORS.far;
  for (let x = middle - Math.ceil(middle / 260) * 260; x < width + 260; x += 260) { context.beginPath(); context.ellipse(x, base + 30, 220, 86, 0, 0, Math.PI * 2); context.fill(); }
  const sway = Math.sin(time * Math.PI * 2) * 5;
  taj(context, middle, base, COLORS.near, COLORS.far);
  for (const side of [-1, 1]) for (let block = 0; block * 620 < middle; block += 1) {
    const x = middle + side * (300 + block * 620);
    if (side < 0) { tower(context, x, base, COLORS.near); gate(context, x - 150, base, COLORS.near, COLORS.far); } else { temple(context, x, base, COLORS.near); tower(context, x + 340, base, COLORS.near); }
    palm(context, x + side * 235, base + 6, 128, COLORS.night, sway);
    palm(context, x - side * 78, base + 6, 96, COLORS.night, -sway);
  }
  context.fillStyle = COLORS.night;
  context.fillRect(0, base, width, ground - base);
  kite(context, middle - 330, ground - 440, 40, COLORS.red, middle - 420, time);
  kite(context, middle + 350, ground - 470, 32, COLORS.yellow, middle + 420, time + 0.4);
  if (width > 1500) { kite(context, middle - 760, ground - 400, 30, COLORS.yellow, middle - 820, time + 0.7); kite(context, middle + 800, ground - 420, 36, COLORS.red, middle + 860, time + 0.2); }
  context.fillStyle = '#7f93ad';
  context.fillRect(0, ground - 6, width, 6);
  train(context, time * (width + COACH * 4 + 40), ground);
}

export function drawBoard(context, x, y, width, height, legs) {
  context.fillStyle = '#51657e';
  context.fillRect(x + 90, y + height - 10, 26, legs + 10);
  context.fillRect(x + width - 116, y + height - 10, 26, legs + 10);
  context.fillStyle = COLORS.yellow;
  context.beginPath(); context.roundRect(x, y, width, height, 14); context.fill();
  context.strokeStyle = COLORS.black;
  context.lineWidth = 7;
  context.beginPath(); context.roundRect(x + 16, y + 16, width - 32, height - 32, 6); context.stroke();
}
