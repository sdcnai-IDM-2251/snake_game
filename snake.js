
// Simple Snake with levels, walls, and localStorage high scores
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const levelSelect = document.getElementById('levelSelect');
const scoreEl = document.getElementById('score');
const speedEl = document.getElementById('speed');
const levelEl = document.getElementById('level');
const highList = document.getElementById('highList');
const clearScoresBtn = document.getElementById('clearScores');

const CELL = 16;
const COLS = canvas.width / CELL;
const ROWS = canvas.height / CELL;

let snake, dir, food, walls, score, speed, level, running, loopId, paused;

function init(levelNumber=1){
  snake = [{x: Math.floor(COLS/2), y: Math.floor(ROWS/2)}];
  dir = {x:1,y:0};
  score = 0;
  level = levelNumber;
  running = true;
  paused = false;
  walls = generateWalls(level);
  placeFood();
  speed = Math.max(4, 8 - level); // smaller is faster; we'll compute interval from this
  updateHUD();
  if(loopId) cancelAnimationFrame(loopId);
  tick();
}

function generateWalls(level){
  const w = [];
  if(level === 1) return w; // no walls
  if(level === 2){
    // border walls
    for(let x=0;x<COLS;x++){ w.push({x,y:0}) }
    for(let x=0;x<COLS;x++){ w.push({x,y:ROWS-1}) }
    for(let y=1;y<ROWS-1;y++){ w.push({x:0,y}) }
    for(let y=1;y<ROWS-1;y++){ w.push({x:COLS-1,y}) }
    // a couple inner blocks
    for(let x=6;x<10;x++) w.push({x,y:8});
    return w;
  }
  if(level === 3){
    // thicker borders + pillars
    for(let x=0;x<COLS;x++){ w.push({x,y:0}) ; w.push({x,y:ROWS-1}) }
    for(let y=1;y<ROWS-1;y++){ w.push({x:0,y}) ; w.push({x:COLS-1,y})}
    for(let y=4;y<ROWS-4;y+=4){
      for(let x=4;x<8;x++) w.push({x,y});
      for(let x=COLS-9;x<COLS-5;x++) w.push({x,y});
    }
    return w;
  }
  if(level === 4){
    // Maze-ish walls
    for(let x=0;x<COLS;x++){ w.push({x,y:0}) ; w.push({x,y:ROWS-1}) }
    for(let y=1;y<ROWS-1;y++){ w.push({x:0,y}) ; w.push({x:COLS-1,y})}
    for(let y=2;y<ROWS-2;y++){
      if(y%2===0){
        for(let x=2;x<COLS-2;x+=3) w.push({x,y});
      }
    }
    return w;
  }
  return w;
}

function placeFood(){
  while(true){
    const fx = Math.floor(Math.random()*COLS);
    const fy = Math.floor(Math.random()*ROWS);
    if(!cellOccupied(fx,fy)) { food = {x:fx,y:fy}; break; }
  }
}

function cellOccupied(x,y){
  if(snake.some(s=>s.x===x && s.y===y)) return true;
  if(walls.some(w=>w.x===x && w.y===y)) return true;
  return false;
}

let lastTime=0;
let tickAccum=0;
function tick(ts){
  if(!running) return;
  if(paused){ loopId = requestAnimationFrame(tick); return; }
  if(!lastTime) lastTime = ts;
  const delta = ts - lastTime;
  lastTime = ts;
  // speed controls how often we move; target moves per second:
  const movesPerSecond = 2 + (6 - (speed)); // speed small => faster
  const msPerMove = 1000 / movesPerSecond;
  tickAccum += delta;
  if(tickAccum >= msPerMove){
    tickAccum -= msPerMove;
    step();
  }
  draw();
  loopId = requestAnimationFrame(tick);
}

function step(){
  const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
  // wrap? We'll block at walls/out-of-bounds (collision)
  if(head.x<0 || head.x>=COLS || head.y<0 || head.y>=ROWS) return gameOver();
  if(walls.some(w=>w.x===head.x && w.y===head.y)) return gameOver();
  if(snake.some(s=>s.x===head.x && s.y===head.y)) return gameOver();
  snake.unshift(head);
  if(head.x===food.x && head.y===food.y){
    score += 10;
    // small chance of level up
    if(score % 50 === 0 && level < 4){
      level++;
      walls = generateWalls(level);
      alert('Level up! Now level ' + level);
      document.getElementById('levelSelect').value = level;
    }
    placeFood();
  } else {
    snake.pop();
  }
  updateHUD();
}

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  // background grid (subtle)
  for(let x=0;x<COLS;x++){
    for(let y=0;y<ROWS;y++){
      ctx.fillStyle = '#031826';
      ctx.fillRect(x*CELL,y*CELL,CELL-1,CELL-1);
    }
  }
  // walls
  walls.forEach(w=>{
    ctx.fillStyle = '#6b8';
    ctx.fillRect(w.x*CELL,w.y*CELL,CELL,CELL);
  });
  // food
  ctx.fillStyle = '#f55';
  ctx.fillRect(food.x*CELL+2, food.y*CELL+2, CELL-4, CELL-4);
  // snake
  snake.forEach((s,i)=>{
    ctx.fillStyle = i===0 ? '#ffdf5e' : '#ffd480';
    ctx.fillRect(s.x*CELL+2, s.y*CELL+2, CELL-4, CELL-4);
  });
}

function gameOver(){
  running = false;
  cancelAnimationFrame(loopId);
  saveHighScore(score);
  alert('Game Over! Score: ' + score);
}

function updateHUD(){
  scoreEl.textContent = score;
  speedEl.textContent = speed;
  levelEl.textContent = level;
  renderHighScores();
}

function changeDirection(newDir){
  // prevent 180 turns
  if((newDir.x === -dir.x && newDir.y === -dir.y)) return;
  dir = newDir;
}

window.addEventListener('keydown', (e)=>{
  const mapping = {
    'ArrowUp': {x:0,y:-1}, 'ArrowDown':{x:0,y:1}, 'ArrowLeft':{x:-1,y:0}, 'ArrowRight':{x:1,y:0},
    'w':{x:0,y:-1}, 's':{x:0,y:1}, 'a':{x:-1,y:0}, 'd':{x:1,y:0},
  };
  const key = e.key;
  if(mapping[key]) changeDirection(mapping[key]);
  if(key===' '){ paused = !paused; }
});

startBtn.addEventListener('click', ()=>{
  const lvl = parseInt(levelSelect.value,10);
  init(lvl);
});

pauseBtn.addEventListener('click', ()=>{
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
});

levelSelect.addEventListener('change', ()=>{
  // change level live
  const lvl = parseInt(levelSelect.value,10);
  level = lvl;
  walls = generateWalls(level);
  updateHUD();
});

// High scores (localStorage)
const HS_KEY = 'snake_high_scores_v1';
function saveHighScore(score){
  let name = prompt('Enter initials for high score (2-3 chars):','YOU');
  if(name === null) name = 'YOU';
  name = String(name).slice(0,3).toUpperCase();
  const hs = JSON.parse(localStorage.getItem(HS_KEY) || '[]');
  hs.push({name,score,date:(new Date()).toISOString()});
  hs.sort((a,b)=>b.score - a.score);
  while(hs.length>10) hs.pop();
  localStorage.setItem(HS_KEY, JSON.stringify(hs));
  renderHighScores();
}

function renderHighScores(){
  const hs = JSON.parse(localStorage.getItem(HS_KEY) || '[]');
  highList.innerHTML = hs.map(h=>`<li>${h.name} — ${h.score}</li>`).join('') || '<li>(none yet)</li>';
}

clearScoresBtn.addEventListener('click', ()=>{
  if(confirm('Clear high scores?')) {
    localStorage.removeItem(HS_KEY);
    renderHighScores();
  }
});

// initialize UI
renderHighScores();
init(1);
