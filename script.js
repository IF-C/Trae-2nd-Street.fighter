const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game variables
const canvasWidth = canvas.width;
const canvasHeight = canvas.height;
const gravity = 0.6;
let gameOver = false;
let gameTime = 0; // Timer for game events

// Load images
const backgroundImage = new Image();
backgroundImage.src = 'background.png';

const playerRightImage = new Image();
playerRightImage.src = 'player right.png';

const playerLeftImage = new Image();
playerLeftImage.src = 'player left.png';

const enemyRightImage = new Image();
enemyRightImage.src = 'dino right.png'; // Changed from 'enemy right.png'

const enemyLeftImage = new Image();
enemyLeftImage.src = 'dino left.png'; // Changed from 'enemy left.png'

const bulletImage = new Image();
bulletImage.src = 'bullet.gif';

const enemyBulletImage = new Image(); // New image for enemy bullet
enemyBulletImage.src = 'Enemy bullet.png'; // Changed from .gif to .png

const tileImage = new Image();
tileImage.src = 'tile.png';
let tilePattern;

tileImage.onload = () => {
    tilePattern = ctx.createPattern(tileImage, 'repeat');
};

// Player
const player = {
    name: 'Mushmush',
    x: 100,
    y: canvasHeight - 160, // Adjusted for ground
    width: 60,
    height: 80,
    health: 100,
    speed: 5,
    velocityY: 0,
    isJumping: false,
    onPlatform: false,
    direction: 'right'
};

// Enemy
const enemy = {
    name: 'Dino', // Changed name
    x: canvasWidth - 150,
    y: canvasHeight - 125, // Adjusted for ground
    width: 65, // Adjusted size for dino
    height: 65, // Adjusted size for dino
    health: 100,
    speed: 2, // Slightly faster
    direction: 'left',
    shootCooldown: 120, // 2 seconds
    velocityY: 0,
    isJumping: false,
    onPlatform: false,
    jumpCooldown: 120, // 2 seconds at 60fps
    jumpTimer: 0,
    searchCooldown: 60, // Search every 1 second (60 frames)
    searchTimer: 0,
    targetX: 0,
    targetY: 0,
    aiMode: 'defensive' // Initial AI mode
};

// Bullets
const bullets = [];
const enemyBullets = [];

// Platforms
const platforms = [
    { x: 0, y: canvasHeight - 50, width: canvasWidth, height: 50 }, // Ground
    { x: canvasWidth / 2 - 150, y: canvasHeight - 200, width: 300, height: 40 }, // Middle platform
    { x: 100, y: canvasHeight - 350, width: 200, height: 40 }, // New fixed platform 1
    { x: canvasWidth - 300, y: canvasHeight - 450, width: 200, height: 40 } // New fixed platform 2
];

// Keyboard input
const keys = {};
document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyW' && !player.isJumping) {
        player.velocityY = -16;
        player.isJumping = true;
        player.onPlatform = false;
    }
    if (e.code === 'Space') {
        shootBullet();
    }
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });

function shootBullet() {
    bullets.push({
        x: player.x + (player.direction === 'right' ? player.width - 20 : 0),
        y: player.y + player.height / 2 - 10,
        width: 20,
        height: 20,
        speed: 7,
        direction: player.direction
    });
}

function enemyShoot() {
    enemyBullets.push({
        x: enemy.x + (enemy.direction === 'right' ? enemy.width : 0),
        y: enemy.y + enemy.height / 2,
        width: 25, // Adjusted for new asset
        height: 25,
        speed: 5,
        direction: enemy.direction
    });
}

function drawPlayer() {
    const currentImage = player.direction === 'right' ? playerRightImage : playerLeftImage;
    ctx.drawImage(currentImage, player.x, player.y, player.width, player.height);
}

function drawEnemy() {
    const currentImage = enemy.direction === 'right' ? enemyRightImage : enemyLeftImage;
    ctx.drawImage(currentImage, enemy.x, enemy.y, enemy.width, enemy.height);
}

function update() {
    if (gameOver) return;

    // Switch to aggressive AI after 10 seconds
    if (gameTime < 601) {
        gameTime++;
        if (gameTime === 600) {
            enemy.aiMode = 'aggressive';
        }
    }

    // Player movement
    let player_dx = 0;
    if (keys['KeyA']) {
        player_dx = -player.speed;
        player.direction = 'left';
    }
    if (keys['KeyD']) {
        player_dx = player.speed;
        player.direction = 'right';
    }
    handleHorizontalCollision(player, player_dx);

    // Player gravity and platform collision
    handleVerticalCollision(player);

    // Enemy AI and physics
    updateEnemyAI();
    handleVerticalCollision(enemy);

    // Update bullets
    bullets.forEach((bullet, index) => {
        bullet.x += (bullet.direction === 'right' ? bullet.speed : -bullet.speed);
        if (bullet.x > canvasWidth || bullet.x < 0) bullets.splice(index, 1);

        // Collision with enemy
        if (bullet.x < enemy.x + enemy.width && bullet.x + bullet.width > enemy.x &&
            bullet.y < enemy.y + enemy.height && bullet.y + bullet.height > enemy.y) {
            enemy.health -= 10;
            bullets.splice(index, 1);
            if (enemy.health <= 0) {
                gameOver = true;
                alert('You Win! Refresh to play again.');
            }
        }
    });

    // Update enemy bullets
    enemyBullets.forEach((bullet, index) => {
        bullet.x += (bullet.direction === 'right' ? bullet.speed : -bullet.speed);
        if (bullet.x > canvasWidth || bullet.x < 0) {
            enemyBullets.splice(index, 1);
        } else if (bullet.x < player.x + player.width && bullet.x + bullet.width > player.x &&
            bullet.y < player.y + player.height && bullet.y + bullet.height > player.y) {
            player.health -= 5;
            enemyBullets.splice(index, 1);
            if (player.health <= 0) {
                gameOver = true;
                alert('You Lose! Refresh to play again.');
            }
        }
    });
}

function handleHorizontalCollision(character, dx) {
    let nextX = character.x + dx;
    let collided = false;
    platforms.forEach(platform => {
        if (nextX < platform.x + platform.width &&
            nextX + character.width > platform.x &&
            character.y < platform.y + platform.height &&
            character.y + character.height > platform.y) {
            
            if (dx > 0) { // Moving right
                character.x = platform.x - character.width;
            } else if (dx < 0) { // Moving left
                character.x = platform.x + platform.width;
            }
            collided = true;
        }
    });
    if (!collided) {
        character.x = nextX;
    }
}

function handleVerticalCollision(character) {
    // Apply gravity
    if (!character.onPlatform) {
        character.velocityY += gravity;
    }

    let nextY = character.y + character.velocityY;
    character.onPlatform = false;

    platforms.forEach(platform => {
        // Check for top collision (landing)
        if (character.velocityY >= 0 &&
            character.y + character.height <= platform.y &&
            nextY + character.height >= platform.y &&
            character.x < platform.x + platform.width &&
            character.x + character.width > platform.x) {
            
            nextY = platform.y - character.height;
            character.velocityY = 0;
            character.isJumping = false;
            character.onPlatform = true;
        }

        // Check for bottom collision (hitting head)
        if (character.velocityY < 0 &&
            character.y >= platform.y + platform.height &&
            nextY <= platform.y + platform.height &&
            character.x < platform.x + platform.width &&
            character.x + character.width > platform.x) {
            
            nextY = platform.y + platform.height;
            character.velocityY = 0;
        }
    });
    character.y = nextY;
}

function updateEnemyAI() {
    if (enemy.jumpTimer > 0) enemy.jumpTimer--;
    if (enemy.shootCooldown > 0) enemy.shootCooldown--;

    if (enemy.aiMode === 'aggressive') {
        // --- AGGRESSIVE AI (after 10 seconds) ---
        const target = player;
        const xDiff = target.x - enemy.x;
        const yDiff = target.y - enemy.y;

        // Horizontal movement: always move towards the player
        let enemy_dx = 0;
        if (Math.abs(xDiff) > 15) { // Stop when very close
            if (xDiff > 0) {
                enemy_dx = enemy.speed;
                enemy.direction = 'right';
            } else {
                enemy_dx = -enemy.speed;
                enemy.direction = 'left';
            }
        }
        handleHorizontalCollision(enemy, enemy_dx);

        // Jumping logic: if player is higher, try to jump up
        if (yDiff < -50 && enemy.onPlatform && !enemy.isJumping && enemy.jumpTimer <= 0) {
            enemy.velocityY = -16;
            enemy.isJumping = true;
            enemy.onPlatform = false;
            enemy.jumpTimer = enemy.jumpCooldown;
        }
    } else {
        // --- DEFENSIVE AI (first 10 seconds) ---
        // Search for player every second
        if (enemy.searchTimer > 0) {
            enemy.searchTimer--;
        } else {
            enemy.targetX = player.x;
            enemy.targetY = player.y;
            enemy.searchTimer = enemy.searchCooldown;
        }

        const preferredDistance = 250;
        const xDiff = enemy.targetX - enemy.x;
        const yDiff = enemy.targetY - enemy.y;

        // Horizontal movement to maintain distance
        let enemy_dx = 0;
        if (Math.abs(xDiff) > preferredDistance + 20) {
            if (xDiff > 0) {
                enemy_dx = enemy.speed;
                enemy.direction = 'right';
            } else {
                enemy_dx = -enemy.speed;
                enemy.direction = 'left';
            }
        } else if (Math.abs(xDiff) < preferredDistance - 20) {
            if (xDiff > 0) {
                enemy_dx = -enemy.speed;
                enemy.direction = 'left';
            } else {
                enemy_dx = enemy.speed;
                enemy.direction = 'right';
            }
        }
        handleHorizontalCollision(enemy, enemy_dx);

        // Jumping logic
        if (yDiff < -50 && enemy.onPlatform && !enemy.isJumping && enemy.jumpTimer <= 0) {
            enemy.velocityY = -16;
            enemy.isJumping = true;
            enemy.onPlatform = false;
            enemy.jumpTimer = enemy.jumpCooldown;
        }
    }

    // Shooting logic (always uses real-time player position)
    const realYDiff = player.y - enemy.y;
    const realXDiff = player.x - enemy.x;
    const canSeePlayer = Math.abs(realYDiff) < 50;
    if (canSeePlayer && Math.abs(realXDiff) < 400 && enemy.shootCooldown <= 0) {
        enemyShoot();
        enemy.shootCooldown = Math.random() * 60 + 120;
    }
}

function drawPixelHealthBar(x, y, width, height, health, isPlayer = false) {
    const segmentWidth = 10;
    const segmentHeight = 20;
    const segments = Math.floor(width / segmentWidth);

    // Draw background/border
    ctx.fillStyle = '#333'; // Dark grey for border
    ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
    ctx.fillStyle = isPlayer ? '#555' : '#111'; // Lighter grey for player's empty bar
    ctx.fillRect(x, y, width, height);

    // Draw health segments
    const healthSegments = Math.ceil((health / 100) * segments);
    ctx.fillStyle = health > 50 ? '#00FF00' : (health > 25 ? '#FFFF00' : '#FF0000');
    for (let i = 0; i < healthSegments; i++) {
        ctx.fillRect(x + i * segmentWidth, y, segmentWidth - 2, segmentHeight);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(backgroundImage, 0, 0, canvasWidth, canvasHeight);

    // Draw platforms using individual tiles
    platforms.forEach(platform => {
        const tileWidth = 40; // Assuming each tile is 40px wide
        const numTiles = Math.ceil(platform.width / tileWidth);
        for (let i = 0; i < numTiles; i++) {
            ctx.drawImage(tileImage, 
                platform.x + (i * tileWidth), 
                platform.y, 
                tileWidth, 
                platform.height
            );
        }
    });

    drawPlayer();
    drawEnemy();

    // Draw bullets
    bullets.forEach(b => ctx.drawImage(bulletImage, b.x, b.y, b.width, b.height));
    enemyBullets.forEach(b => {
        if (b.direction === 'right') {
            ctx.save();
            ctx.scale(-1, 1);
            ctx.drawImage(enemyBulletImage, -b.x - b.width, b.y, b.width, b.height);
            ctx.restore();
        } else {
            ctx.drawImage(enemyBulletImage, b.x, b.y, b.width, b.height);
        }
    });

    // UI - Health bars and names
    ctx.font = '20px "Press Start 2P", cursive'; // A good pixel font
    ctx.fillStyle = 'white';
    ctx.textAlign = 'left';
    ctx.fillText(player.name, 10, 30);
    drawPixelHealthBar(10, 40, 200, 20, player.health, true);

    ctx.textAlign = 'right';
    ctx.fillText(enemy.name, canvasWidth - 10, 30);
    drawPixelHealthBar(canvasWidth - 210, 40, 200, 20, enemy.health);
}

function gameLoop() {
    update();
    draw();
    if (!gameOver) {
        requestAnimationFrame(gameLoop);
    }
}

// Wait for all images to load
let imagesLoaded = 0;
const totalImages = 7; // Added enemyBulletImage
[backgroundImage, playerLeftImage, playerRightImage, enemyLeftImage, enemyRightImage, bulletImage, enemyBulletImage, tileImage].forEach(img => {
    img.onload = () => {
        imagesLoaded++;
        if (imagesLoaded === totalImages) {
            if (tileImage.complete) { // Ensure tile pattern is created
                tilePattern = ctx.createPattern(tileImage, 'repeat');
            }
            gameLoop();
        }
    };
    img.onerror = () => console.error(`Failed to load ${img.src}`);
});

// Add a link to Google Fonts in your index.html for the pixel font
// <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">