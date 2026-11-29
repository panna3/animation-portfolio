let balls = [];
let panna;
let grid = 50;
let canvas;
let ballColor;
let score = 0;
let level = 1;
let pointsToNextLevel = 100;
let cones = 3;
let state = 'title';          // 'title' | 'play' | 'over'
let combo = 0;
let flashText = '', flashUntil = 0;
let hud, overlay;

// ---------- sound (soft tones, no high bells) ----------
let AC = null;
function beep(freq, delay = 0, dur = 0.15, vol = 0.12, type = 'triangle') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq; o.connect(g); g.connect(AC.destination);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) {}
}
const sCatch = () => beep(330, 0, 0.1, 0.08);
const sMatch = () => { beep(392, 0); beep(523, 0.08); beep(659, 0.16, 0.25); };
const sLevel = () => { [392, 523, 659, 784].forEach((f, i) => beep(f, i * 0.1, 0.2)); };
const sLose = () => { beep(220, 0, 0.25, 0.12, 'sine'); beep(165, 0.15, 0.35, 0.12, 'sine'); };
const sOver = () => { [330, 262, 196].forEach((f, i) => beep(f, i * 0.2, 0.4, 0.12, 'sine')); };

// ---------- colors get added as the level goes up ----------
function colorsFor(lv) {
  const c = [color('pink'), color('lightblue')];
  if (lv >= 3) c.push(color('palegreen'));
  if (lv >= 5) c.push(color('plum'));
  return c;
}

function setup() {
  canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('sketch-container');
  canvas.elt.tabIndex = "1";
  noStroke();
  textFont('sans-serif');

  hud = createDiv('');
  hud.id('hud');
  overlay = createDiv('');
  overlay.id('overlay');
  resetGame();
  showTitle();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  panna.y = height - grid * 1.5;
  panna.h = panna.y - panna.attachedBalls.length * grid;
}

function resetGame() {
  balls = [];
  score = 0; level = 1; cones = 3; combo = 0;
  ballColor = colorsFor(level);
  panna = new Panna(width / 2, height - grid * 1.5, grid, height - grid * 1.5);
}

function showTitle() {
  overlay.html(`
    <h1>Panna the Catcher</h1>
    <p>Catch the falling scoops on Panna's cone.<br>
    Stack <b>3 of the same color</b> in a row and they disappear!</p>
    <p class="small">← / → keys (or press the left / right side of the screen) to move</p>
    <button id="startBtn">START</button>`);
  overlay.style('display', 'flex');
  select('#startBtn').mousePressed(startGame);
}

function startGame() {
  resetGame();
  state = 'play';
  overlay.hide();
  beep(392, 0, 0.12); beep(523, 0.1, 0.18);
  canvas.elt.focus();
}

function keyPressed() {
  if ((key === ' ' || keyCode === ENTER) && state !== 'play') { startGame(); return false; }
}

function flash(t, ms = 1000) { flashText = t; flashUntil = millis() + ms; }

function draw() {
  background(225, 235, 245);
  fill(205, 220, 235); rect(0, height - grid * 0.6, width, grid);   // ground

  if (state === 'play') {
    canvas.elt.focus();
    checkLifeLoss();

    if (state === 'play') {
      if (score >= level * pointsToNextLevel) {
        level++;
        ballColor = colorsFor(level);
        flash(level === 3 || level === 5 ? 'LEVEL UP!  New color!' : 'LEVEL UP!', 1300);
        sLevel();
      }
      if (balls.length <= 10 && (score <= level * pointsToNextLevel)) {
        balls.push(new Ball(random(25, width - 25), -random(height)));
      }
      if (keyIsDown(LEFT_ARROW)) panna.move(-1);
      else if (keyIsDown(RIGHT_ARROW)) panna.move(1);
      else if (mouseIsPressed) panna.move(mouseX < width / 2 ? -1 : 1);
    }
  }

  panna.show();
  for (let b of balls) {
    if (state === 'play' && !b.attached) {
      let d = dist(b.x, b.y, panna.x, panna.h);
      if (d < grid) {
        panna.attach(b);
        panna.update(b);
        b.attached = true;
        sCatch();
        if (panna.attachedBalls.length > 2) {
          let matched = panna.checkColor(b);
          if (matched) {
            panna.detach(matched);
            combo++;
            sMatch();
            if (combo >= 2) { score += combo * 5; flash('COMBO x' + combo + '!', 700); }
          }
        }
      } else {
        b.update();
      }
    }
    b.show();
  }

  if (millis() < flashUntil) {   // big message in the middle
    textAlign(CENTER, CENTER); textStyle(BOLD); textSize(min(48, width / 12));
    fill(255); text(flashText, width / 2 + 2, height / 3 + 2);
    fill(240, 120, 150); text(flashText, width / 2, height / 3);
  }

  hud.html(`Score <b>${score}</b> &nbsp; Level <b>${level}</b> &nbsp; ${'🍦'.repeat(Math.max(0, cones))}`);
}

function checkLifeLoss() {
  for (let b of panna.attachedBalls) {
    if (b.y <= grid) {   // the stack reached the top
      cones--;
      combo = 0;
      balls = [];
      panna.attachedBalls = [];
      panna.h = panna.y;
      if (cones > 0) { sLose(); flash('Oops! ' + cones + ' left', 1200); }
      break;
    }
  }
  if (cones <= 0 && state === 'play') {
    state = 'over';
    sOver();
    overlay.html(`
      <h1>GAME OVER</h1>
      <p>Score <b>${score}</b>　Level <b>${level}</b></p>
      <button id="againBtn">PLAY AGAIN</button>
      <p class="small">or press Space</p>`);
    overlay.style('display', 'flex');
    select('#againBtn').mousePressed(startGame);
  }
}
