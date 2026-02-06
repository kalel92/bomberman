const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 48;
const GRID_WIDTH = 15;
const GRID_HEIGHT = 11;
const MOVE_SPEED = 4;
const ENEMY_SPEED = 2;

canvas.width = TILE_SIZE * GRID_WIDTH;
canvas.height = TILE_SIZE * GRID_HEIGHT;

let currentLevel = 1;
let keyPosition = null, doorPosition = null, lifePosition = null;
let hasKey = false, doorRevealed = false;
let lives = 3, gameRunning = true;

const gameOverScreen = document.getElementById('game-over-screen');
const restartBtn = document.getElementById('restart-btn');

const MAP_TEMPLATE = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1],
    [1, 0, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 0, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 0, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 0, 1],
    [1, 0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

let MAP = JSON.parse(JSON.stringify(MAP_TEMPLATE));

class PowerUp {
    constructor(gx, gy, type) {
        this.gridX = gx; this.gridY = gy; this.type = type;
        this.timer = 0; this.color = type === 'range' ? '#fbbf24' : (type === 'key' ? '#a855f7' : '#ec4899');
    }
    update() { this.timer += 0.05; }
    draw() {
        const x = this.gridX * TILE_SIZE + TILE_SIZE / 2, y = this.gridY * TILE_SIZE + TILE_SIZE / 2, h = Math.sin(this.timer) * 5;
        ctx.save(); ctx.shadowBlur = 15; ctx.shadowColor = this.color; ctx.fillStyle = this.color;
        if (this.type === 'key') { ctx.beginPath(); ctx.arc(x, y - 8 + h, 6, 0, Math.PI * 2); ctx.rect(x - 2, y + h, 4, 12); ctx.fill(); }
        else if (this.type === 'life') {
            ctx.beginPath(); ctx.arc(x - 5, y + h, 5, 0, Math.PI, true); ctx.arc(x + 5, y + h, 5, 0, Math.PI, true); ctx.lineTo(x, y + 10 + h); ctx.fill();
        } else { ctx.beginPath(); ctx.moveTo(x, y - 12 + h); ctx.lineTo(x + 10, y + h); ctx.lineTo(x, y + 12 + h); ctx.lineTo(x - 10, y + h); ctx.fill(); }
        ctx.restore();
    }
}

class Enemy {
    constructor(gx, gy) {
        this.gridX = gx; this.gridY = gy;
        this.pixelX = gx * TILE_SIZE; this.pixelY = gy * TILE_SIZE;
        this.targetX = this.pixelX; this.targetY = this.pixelY;
        this.moving = false; this.dir = { x: 1, y: 0 };
    }
    update() {
        if (!this.moving) {
            const dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
            if (MAP[this.gridY + this.dir.y][this.gridX + this.dir.x] !== 0) this.dir = dirs[Math.floor(Math.random() * 4)];
            if (MAP[this.gridY + this.dir.y][this.gridX + this.dir.x] === 0) {
                this.targetX = (this.gridX + this.dir.x) * TILE_SIZE; this.targetY = (this.gridY + this.dir.y) * TILE_SIZE;
                this.moving = true;
            }
        } else {
            if (this.pixelX < this.targetX) this.pixelX += ENEMY_SPEED; else if (this.pixelX > this.targetX) this.pixelX -= ENEMY_SPEED;
            if (this.pixelY < this.targetY) this.pixelY += ENEMY_SPEED; else if (this.pixelY > this.targetY) this.pixelY -= ENEMY_SPEED;
            if (this.pixelX === this.targetX && this.pixelY === this.targetY) {
                this.moving = false; this.gridX = this.pixelX / TILE_SIZE; this.gridY = this.pixelY / TILE_SIZE;
            }
        }
        if (Math.abs(this.pixelX - player.pixelX) < 32 && Math.abs(this.pixelY - player.pixelY) < 32) die();
    }
    draw() {
        ctx.save(); ctx.translate(this.pixelX + TILE_SIZE / 2, this.pixelY + TILE_SIZE / 2);
        ctx.fillStyle = '#ef4444'; ctx.shadowBlur = 10; ctx.shadowColor = '#ef4444';
        ctx.beginPath(); ctx.roundRect(-12, -12, 24, 24, 4); ctx.fill(); ctx.restore();
    }
}

class Player {
    constructor(x, y) {
        this.gridX = x; this.gridY = y; this.pixelX = x * TILE_SIZE; this.pixelY = y * TILE_SIZE;
        this.targetX = this.pixelX; this.targetY = this.pixelY;
        this.moving = false; this.bombRange = 1; this.invincible = 0;
    }
    update() {
        if (this.invincible > 0) this.invincible--;
        if (this.pixelX < this.targetX) this.pixelX += MOVE_SPEED; else if (this.pixelX > this.targetX) this.pixelX -= MOVE_SPEED;
        if (this.pixelY < this.targetY) this.pixelY += MOVE_SPEED; else if (this.pixelY > this.targetY) this.pixelY -= MOVE_SPEED;
        if (this.pixelX === this.targetX && this.pixelY === this.targetY) {
            this.moving = false; this.gridX = this.pixelX / TILE_SIZE; this.gridY = this.pixelY / TILE_SIZE;
            this.handleCollection();
        }
    }
    handleCollection() {
        for (let i = powerUps.length - 1; i >= 0; i--) {
            if (powerUps[i].gridX === this.gridX && powerUps[i].gridY === this.gridY) {
                if (powerUps[i].type === 'key') { hasKey = true; document.getElementById('key-status').innerText = 'YES'; }
                else if (powerUps[i].type === 'life') { lives++; document.getElementById('lives-count').innerText = lives; }
                else { this.bombRange++; document.getElementById('range-count').innerText = this.bombRange; }
                powerUps.splice(i, 1);
            }
        }
        if (doorRevealed && hasKey && this.gridX === doorPosition.x && this.gridY === doorPosition.y) nextLevel();
    }
    move(dx, dy) {
        if (this.moving) return;
        const nx = this.gridX + dx, ny = this.gridY + dy;
        if (MAP[ny] && MAP[ny][nx] === 0) { this.targetX = nx * TILE_SIZE; this.targetY = ny * TILE_SIZE; this.moving = true; }
    }
    draw() {
        if (this.invincible > 0 && Math.floor(this.invincible / 5) % 2 === 0) return;
        ctx.save(); ctx.translate(this.pixelX + TILE_SIZE / 2, this.pixelY + TILE_SIZE / 2);
        ctx.shadowBlur = 15; ctx.shadowColor = '#38bdf8'; ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.roundRect(-14, -20, 28, 32, 8); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-10, -12, 20, 6); ctx.restore();
    }
}

class Explosion {
    constructor(gx, gy) { this.gridX = gx; this.gridY = gy; this.timer = 25; }
    update() {
        this.timer--;
        const px = player.pixelX + TILE_SIZE / 2, py = player.pixelY + TILE_SIZE / 2;
        const exBox = { x: this.gridX * TILE_SIZE, y: this.gridY * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE };
        if (px > exBox.x && px < exBox.x + exBox.w && py > exBox.y && py < exBox.y + exBox.h) die();
        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (e && e.gridX === this.gridX && e.gridY === this.gridY) enemies.splice(i, 1);
        }
        return this.timer > 0;
    }
    draw() {
        ctx.save(); ctx.globalAlpha = this.timer / 25; ctx.fillStyle = '#fb7185';
        ctx.fillRect(this.gridX * TILE_SIZE + 4, this.gridY * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8); ctx.restore();
    }
}

class Bomb {
    constructor(gx, gy, r) { this.gridX = gx; this.gridY = gy; this.range = r; this.timer = 90; }
    update() {
        this.timer--;
        if (this.timer <= 0) {
            explosions.push(new Explosion(this.gridX, this.gridY));
            [{ x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }].forEach(d => {
                for (let i = 1; i <= this.range; i++) {
                    const tx = this.gridX + d.x * i, ty = this.gridY + d.y * i;
                    if (MAP[ty] === undefined || MAP[ty][tx] === undefined || MAP[ty][tx] === 1) break;
                    explosions.push(new Explosion(tx, ty));
                    if (MAP[ty][tx] === 2) { MAP[ty][tx] = 0; checkSecret(tx, ty); break; }
                }
            });
            return false;
        }
        return true;
    }
    draw() {
        ctx.save(); ctx.shadowBlur = 15; ctx.shadowColor = '#fb7185'; ctx.fillStyle = '#fb7185';
        ctx.beginPath(); ctx.arc(this.gridX * TILE_SIZE + TILE_SIZE / 2, this.gridY * TILE_SIZE + TILE_SIZE / 2, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
}

function die() {
    if (player.invincible > 0 || !gameRunning) return;
    lives--; document.getElementById('lives-count').innerText = lives;
    explosions.length = 0;
    for (let k in keys) keys[k] = false; // Reset keys
    if (lives <= 0) { gameRunning = false; gameOverScreen.classList.remove('hidden'); }
    else {
        player.gridX = 1; player.gridY = 1;
        player.pixelX = TILE_SIZE; player.pixelY = TILE_SIZE;
        player.targetX = TILE_SIZE; player.targetY = TILE_SIZE;
        player.moving = false; player.invincible = 120;
    }
}

function initLevel() {
    MAP = JSON.parse(JSON.stringify(MAP_TEMPLATE));
    bombs.length = 0; explosions.length = 0; powerUps.length = 0; enemies.length = 0;
    hasKey = false; doorRevealed = false;
    player.gridX = 1; player.gridY = 1; player.pixelX = TILE_SIZE; player.pixelY = TILE_SIZE;
    player.targetX = TILE_SIZE; player.targetY = TILE_SIZE; player.invincible = 0;
    document.getElementById('level-count').innerText = currentLevel;
    document.getElementById('key-status').innerText = 'NO';
    const bks = [];
    for (let y = 0; y < GRID_HEIGHT; y++) for (let x = 0; x < GRID_WIDTH; x++) if (MAP[y][x] === 2) bks.push({ x, y });
    bks.sort(() => Math.random() - 0.5);
    keyPosition = bks[0]; doorPosition = bks[1]; lifePosition = bks[2];
    enemies.push(new Enemy(13, 1), new Enemy(13, 9), new Enemy(1, 9));
}

function checkSecret(gx, gy) {
    if (gx === keyPosition.x && gy === keyPosition.y) powerUps.push(new PowerUp(gx, gy, 'key'));
    else if (gx === doorPosition.x && gy === doorPosition.y) doorRevealed = true;
    else if (gx === lifePosition.x && gy === lifePosition.y) powerUps.push(new PowerUp(gx, gy, 'life'));
    else if (Math.random() < 0.2) powerUps.push(new PowerUp(gx, gy, 'range'));
}

function nextLevel() { currentLevel++; initLevel(); }

restartBtn.addEventListener('click', () => {
    currentLevel = 1; lives = 3; player.bombRange = 1;
    document.getElementById('lives-count').innerText = lives;
    document.getElementById('range-count').innerText = 1;
    gameOverScreen.classList.add('hidden'); gameRunning = true; initLevel();
});

const player = new Player(1, 1);
const bombs = [], explosions = [], powerUps = [], enemies = [], keys = {};
initLevel();

window.addEventListener('keydown', e => {
    if (!gameRunning) return;
    keys[e.code] = true;
    if (e.code === 'Space') {
        const gx = Math.round(player.pixelX / TILE_SIZE), gy = Math.round(player.pixelY / TILE_SIZE);
        if (!bombs.some(b => b.gridX === gx && b.gridY === gy)) bombs.push(new Bomb(gx, gy, player.bombRange));
    }
});
window.addEventListener('keyup', e => keys[e.code] = false);

function update() {
    if (!gameRunning) return;
    if (!player.moving) {
        if (keys['ArrowUp']) player.move(0, -1); else if (keys['ArrowDown']) player.move(0, 1);
        else if (keys['ArrowLeft']) player.move(-1, 0); else if (keys['ArrowRight']) player.move(1, 0);
    }
    player.update();
    enemies.forEach(e => e && e.update());
    powerUps.forEach(p => p && p.update());
    for (let i = bombs.length - 1; i >= 0; i--) if (bombs[i] && !bombs[i].update()) bombs.splice(i, 1);
    for (let i = explosions.length - 1; i >= 0; i--) if (explosions[i] && !explosions[i].update()) explosions.splice(i, 1);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            if (MAP[y][x] === 1) { ctx.fillStyle = '#1e293b'; ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE); }
            else if (MAP[y][x] === 2) { ctx.fillStyle = '#475569'; ctx.fillRect(x * TILE_SIZE + 2, y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4); }
        }
    }
    if (doorRevealed) {
        ctx.fillStyle = hasKey ? 'rgba(56,189,248,0.4)' : 'rgba(255,255,255,0.1)';
        ctx.fillRect(doorPosition.x * TILE_SIZE + 8, doorPosition.y * TILE_SIZE + 8, TILE_SIZE - 16, TILE_SIZE - 8);
    }
    powerUps.forEach(p => p && p.draw());
    explosions.forEach(exp => exp && exp.draw());
    enemies.forEach(e => e && e.draw());
    bombs.forEach(b => b && b.draw());
    player.draw();
    requestAnimationFrame(() => { update(); draw(); });
}
draw();
