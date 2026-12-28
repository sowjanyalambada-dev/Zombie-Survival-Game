const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const scoreText = $("score");
const levelText = $("level");
const timeText = $("time");
const healthText = $("healthText");
const healthBar = $("healthBar");

const startOverlay = $("startOverlay");
const pauseOverlay = $("pauseOverlay");
const gameOverOverlay = $("gameOverOverlay");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

// ---------------- IMAGE LOADING ----------------

const playerImage = new Image();
playerImage.src = document.body.dataset.playerImage;

const zombieImage = new Image();
zombieImage.src = document.body.dataset.zombieImage;

const backgroundImage = new Image();
backgroundImage.src = document.body.dataset.backgroundImage;

// ---------------- GAME VARIABLES ----------------

let player;
let zombies = [];
let bullets = [];

let score = 0;
let elapsed = 0;
let spawnTimer = 0;
let lastFrame = 0;

let state = "menu";

const keys = new Set();

const mouse = {
    x: WIDTH / 2,
    y: HEIGHT / 2
};

// ==================================================
//                 LOUD SOUND SYSTEM
// ==================================================

let audioContext = null;
let masterGain = null;
let musicGain = null;
let musicStarted = false;
let soundEnabled = true;

// Initialize audio
function setupAudio() {
    if (!audioContext) {
        const AudioClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioClass) {
            console.warn("Audio is not supported by this browser.");
            return false;
        }

        audioContext = new AudioClass();

        masterGain = audioContext.createGain();

        // Maximum game audio output
        masterGain.gain.value = soundEnabled ? 1.0 : 0;

        masterGain.connect(audioContext.destination);

        musicGain = audioContext.createGain();
        musicGain.gain.value = 0;

        musicGain.connect(masterGain);
    }

    if (audioContext.state === "suspended") {
        audioContext.resume().catch(console.warn);
    }

    return true;
}

// Loud sound tone
function playTone(
    startFrequency,
    endFrequency,
    duration,
    volume = 0.8,
    type = "sawtooth",
    delay = 0
) {
    if (!soundEnabled || !setupAudio()) return;

    const startTime = audioContext.currentTime + delay;
    const endTime = startTime + duration;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        Math.max(1, startFrequency),
        startTime
    );

    oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, endFrequency),
        endTime
    );

    gain.gain.setValueAtTime(volume, startTime);

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        endTime
    );

    oscillator.connect(gain);
    gain.connect(masterGain);

    oscillator.start(startTime);
    oscillator.stop(endTime + 0.02);
}

// Loud impact/noise sound
function playNoise(duration = 0.12, volume = 0.8) {
    if (!soundEnabled || !setupAudio()) return;

    const sampleRate = audioContext.sampleRate;
    const frameCount = Math.max(
        1,
        Math.floor(sampleRate * duration)
    );

    const buffer = audioContext.createBuffer(
        1,
        frameCount,
        sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < frameCount; i++) {
        const fade = 1 - i / frameCount;
        data[i] = (Math.random() * 2 - 1) * fade;
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();

    source.buffer = buffer;

    filter.type = "lowpass";
    filter.frequency.value = 3000;

    gain.gain.setValueAtTime(
        volume,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    source.start();
    source.stop(audioContext.currentTime + duration);
}

// ---------------- GAME SOUNDS ----------------

function playStartSound() {
    playTone(300, 600, 0.25, 0.75, "sine");
    playTone(450, 900, 0.3, 0.65, "triangle", 0.2);
}

// Loud gunshot
function playShootSound() {
    playNoise(0.16, 0.95);

    playTone(180, 38, 0.17, 0.9, "sawtooth");
    playTone(90, 35, 0.12, 0.65, "square", 0.02);
}

// Zombie hit
function playHitSound() {
    playNoise(0.12, 0.75);
    playTone(420, 90, 0.14, 0.7, "square");
}

// Zombie killed
function playKillSound() {
    playNoise(0.18, 0.8);

    playTone(280, 550, 0.15, 0.8, "triangle");
    playTone(550, 950, 0.2, 0.75, "sine", 0.12);
}

// Player attacked
function playDamageSound() {
    playNoise(0.2, 0.9);

    playTone(150, 35, 0.28, 0.95, "sawtooth");
    playTone(90, 40, 0.2, 0.7, "square", 0.04);
}

// Game over
function playGameOverSound() {
    playTone(350, 180, 0.35, 0.85, "triangle");
    playTone(180, 75, 0.45, 0.85, "sawtooth", 0.3);
    playTone(100, 35, 0.6, 0.75, "sine", 0.7);
}

// Background horror music
function startMusic() {
    if (!soundEnabled || !setupAudio()) return;

    if (!musicStarted) {
        const notes = [55, 82.41, 110];

        notes.forEach((frequency, index) => {
            const oscillator = audioContext.createOscillator();
            const noteGain = audioContext.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = frequency;

            noteGain.gain.value = index === 0 ? 0.45 : 0.15;

            oscillator.connect(noteGain);
            noteGain.connect(musicGain);

            oscillator.start();
        });

        musicStarted = true;
    }

    musicGain.gain.setTargetAtTime(
        0.08,
        audioContext.currentTime,
        0.4
    );
}

function stopMusic() {
    if (audioContext && musicGain) {
        musicGain.gain.setTargetAtTime(
            0,
            audioContext.currentTime,
            0.15
        );
    }
}

// ---------------- SOUND BUTTON ----------------

const soundButton = document.createElement("button");

soundButton.id = "soundButton";
soundButton.type = "button";
soundButton.textContent = "SOUND: ON";

document.querySelector(".controls").appendChild(soundButton);

function updateSoundButton() {
    soundButton.textContent = soundEnabled
        ? "🔊 SOUND: ON"
        : "🔇 SOUND: OFF";
}

soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    if (soundEnabled) {
        setupAudio();

        masterGain.gain.setTargetAtTime(
            1.0,
            audioContext.currentTime,
            0.05
        );

        if (state === "playing") {
            startMusic();
        }
    } else if (audioContext) {
        masterGain.gain.setTargetAtTime(
            0,
            audioContext.currentTime,
            0.05
        );
    }

    updateSoundButton();
});

updateSoundButton();

// ==================================================
//                    GAME LOGIC
// ==================================================

// ---------------- HUD ----------------

function updateHUD() {
    scoreText.textContent = score;

    levelText.textContent =
        1 + Math.floor(score / 100);

    timeText.textContent =
        Math.floor(elapsed) + "s";

    healthText.textContent =
        player.health + " / 100";

    healthBar.style.width = player.health + "%";

    healthBar.style.background =
        player.health <= 35 ? "#ff4242" : "#26db75";
}

// ---------------- RESET GAME ----------------

function resetGame() {
    player = {
        x: WIDTH / 2,
        y: HEIGHT / 2,
        radius: 22,
        speed: 270,
        health: 100,
        lastShot: 0,
        damageCooldown: 0
    };

    zombies = [];
    bullets = [];

    score = 0;
    elapsed = 0;
    spawnTimer = 0;

    keys.clear();

    state = "playing";

    startOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");

    $("pauseButton").textContent = "PAUSE";

    updateHUD();
}

function beginGame() {
    setupAudio();
    resetGame();

    playStartSound();
    startMusic();
}

// ---------------- SPAWN ZOMBIES ----------------

function spawnZombie() {
    const side = Math.floor(Math.random() * 4);

    let x;
    let y;

    if (side === 0) {
        x = Math.random() * WIDTH;
        y = 5;
    } else if (side === 1) {
        x = WIDTH - 5;
        y = 65 + Math.random() * (HEIGHT - 65);
    } else if (side === 2) {
        x = Math.random() * WIDTH;
        y = HEIGHT - 5;
    } else {
        x = 5;
        y = 65 + Math.random() * (HEIGHT - 65);
    }

    const level = 1 + Math.floor(score / 100);

    zombies.push({
        x,
        y,
        radius: 23,
        speed: 55 + level * 7,
        health: 1 + Math.floor((level - 1) / 3),
        damageTimer: 0,
        dead: false
    });
}

// ---------------- SHOOTING ----------------

function shoot(targetX, targetY) {
    const now = performance.now();

    if (now - player.lastShot < 250) {
        return;
    }

    player.lastShot = now;

    const dx = targetX - player.x;
    const dy = targetY - player.y;

    const distance = Math.hypot(dx, dy) || 1;

    bullets.push({
        x: player.x,
        y: player.y,
        dx: dx / distance,
        dy: dy / distance,
        speed: 620,
        radius: 6,
        alive: true
    });

    playShootSound();
}

// ---------------- UPDATE ----------------

function update(dt) {
    elapsed += dt;

    player.damageCooldown = Math.max(
        0,
        player.damageCooldown - dt
    );

    let dx = 0;
    let dy = 0;

    if (keys.has("w") || keys.has("arrowup")) dy--;
    if (keys.has("s") || keys.has("arrowdown")) dy++;
    if (keys.has("a") || keys.has("arrowleft")) dx--;
    if (keys.has("d") || keys.has("arrowright")) dx++;

    const distance = Math.hypot(dx, dy);

    if (distance > 0) {
        dx /= distance;
        dy /= distance;
    }

    player.x = Math.max(
        player.radius,
        Math.min(
            WIDTH - player.radius,
            player.x + dx * player.speed * dt
        )
    );

    player.y = Math.max(
        65 + player.radius,
        Math.min(
            HEIGHT - player.radius,
            player.y + dy * player.speed * dt
        )
    );

    // Spawn timer
    spawnTimer += dt;

    const spawnInterval = Math.max(
        0.45,
        1.4 - elapsed * 0.008
    );

    if (spawnTimer >= spawnInterval) {
        spawnTimer = 0;
        spawnZombie();
    }

    // Zombie movement and attack
    for (const zombie of zombies) {
        const zx = player.x - zombie.x;
        const zy = player.y - zombie.y;

        const distance = Math.hypot(zx, zy);

        if (distance > 0) {
            zombie.x += zx / distance * zombie.speed * dt;
            zombie.y += zy / distance * zombie.speed * dt;
        }

        zombie.damageTimer -= dt;

        if (
            distance < player.radius + zombie.radius &&
            zombie.damageTimer <= 0 &&
            player.damageCooldown <= 0
        ) {
            player.health = Math.max(
                0,
                player.health - 10
            );

            zombie.damageTimer = 0.65;
            player.damageCooldown = 0.45;

            playDamageSound();
        }
    }

    // Bullet and zombie collision
    for (const bullet of bullets) {
        if (!bullet.alive) continue;

        bullet.x += bullet.dx * bullet.speed * dt;
        bullet.y += bullet.dy * bullet.speed * dt;

        if (
            bullet.x < 0 ||
            bullet.x > WIDTH ||
            bullet.y < 0 ||
            bullet.y > HEIGHT
        ) {
            bullet.alive = false;
            continue;
        }

        for (const zombie of zombies) {
            if (!bullet.alive || zombie.dead) continue;

            const distance = Math.hypot(
                bullet.x - zombie.x,
                bullet.y - zombie.y
            );

            if (distance < bullet.radius + zombie.radius) {
                bullet.alive = false;
                zombie.health--;

                if (zombie.health <= 0) {
                    zombie.dead = true;
                    score += 10;

                    playKillSound();
                } else {
                    playHitSound();
                }

                break;
            }
        }
    }

    bullets = bullets.filter(bullet => bullet.alive);
    zombies = zombies.filter(zombie => !zombie.dead);

    if (player.health <= 0) {
        player.health = 0;
        endGame();
    }

    updateHUD();
}

// ==================================================
//                      DRAW GAME
// ==================================================

function drawBackground() {
    if (backgroundImage.complete && backgroundImage.naturalWidth > 0) {
        const scale = Math.max(
            WIDTH / backgroundImage.naturalWidth,
            HEIGHT / backgroundImage.naturalHeight
        );

        const bgWidth = backgroundImage.naturalWidth * scale;
        const bgHeight = backgroundImage.naturalHeight * scale;

        const x = (WIDTH - bgWidth) / 2;
        const y = (HEIGHT - bgHeight) / 2;

        ctx.drawImage(
            backgroundImage,
            x,
            y,
            bgWidth,
            bgHeight
        );
    } else {
        ctx.fillStyle = "#121d29";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        ctx.strokeStyle = "rgba(120, 150, 180, 0.12)";
        ctx.lineWidth = 1;

        for (let x = 0; x < WIDTH; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, HEIGHT);
            ctx.stroke();
        }

        for (let y = 0; y < HEIGHT; y += 40) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(WIDTH, y);
            ctx.stroke();
        }
    }
}

function drawPlayer() {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(mouse.x, mouse.y);
    ctx.stroke();

    if (playerImage.complete && playerImage.naturalWidth > 0) {
        ctx.drawImage(
            playerImage,
            player.x - 32,
            player.y - 42,
            64,
            84
        );
    } else {
        ctx.fillStyle = "#268cff";
        ctx.beginPath();
        ctx.arc(
            player.x,
            player.y,
            player.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }
}

function drawZombies() {
    for (const zombie of zombies) {
        if (zombieImage.complete && zombieImage.naturalWidth > 0) {
            ctx.drawImage(
                zombieImage,
                zombie.x - 30,
                zombie.y - 37,
                60,
                74
            );
        } else {
            ctx.fillStyle = "#58b947";
            ctx.beginPath();
            ctx.arc(
                zombie.x,
                zombie.y,
                zombie.radius,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }
    }
}

function drawBullets() {
    ctx.save();

    ctx.fillStyle = "#ffd34e";
    ctx.shadowColor = "#ff9b28";
    ctx.shadowBlur = 12;

    for (const bullet of bullets) {
        ctx.beginPath();
        ctx.arc(
            bullet.x,
            bullet.y,
            bullet.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    ctx.restore();
}

function draw() {
    drawBackground();
    drawBullets();
    drawZombies();
    drawPlayer();
}

// ---------------- GAME OVER ----------------

function endGame() {
    if (state === "gameover") return;

    state = "gameover";

    keys.clear();

    $("finalScore").textContent = score;

    gameOverOverlay.classList.remove("hidden");
    pauseOverlay.classList.add("hidden");

    $("pauseButton").textContent = "PAUSE";

    stopMusic();
    playGameOverSound();
}

// ---------------- PAUSE ----------------

function togglePause() {
    if (state === "playing") {
        state = "paused";

        keys.clear();

        pauseOverlay.classList.remove("hidden");
        $("pauseButton").textContent = "RESUME";

        stopMusic();

    } else if (state === "paused") {
        state = "playing";

        pauseOverlay.classList.add("hidden");
        $("pauseButton").textContent = "PAUSE";

        startMusic();
    }
}

// ---------------- MOUSE CONTROLS ----------------

function updateMouse(event) {
    const rect = canvas.getBoundingClientRect();

    mouse.x =
        (event.clientX - rect.left) * WIDTH / rect.width;

    mouse.y =
        (event.clientY - rect.top) * HEIGHT / rect.height;
}

canvas.addEventListener("pointermove", updateMouse);

canvas.addEventListener("pointerdown", event => {
    if (event.button === 0 && state === "playing") {
        updateMouse(event);
        shoot(mouse.x, mouse.y);
    }
});

// ---------------- KEYBOARD CONTROLS ----------------

window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if ([
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        " "
    ].includes(key)) {
        event.preventDefault();
    }

    if (key === "p" && !event.repeat) {
        togglePause();
    }

    if (key === "escape" && !event.repeat && state === "playing") {
        togglePause();
    }

    if (key === "r" && state === "gameover") {
        beginGame();
    }

    keys.add(key);
});

window.addEventListener("keyup", event => {
    keys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => {
    keys.clear();
});

// ---------------- BUTTONS ----------------

$("startButton").addEventListener("click", beginGame);
$("restartButton").addEventListener("click", beginGame);
$("resetButton").addEventListener("click", beginGame);
$("pauseButton").addEventListener("click", togglePause);
$("resumeButton").addEventListener("click", togglePause);

// ---------------- INITIAL GAME ----------------

player = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    radius: 22,
    speed: 270,
    health: 100,
    lastShot: 0,
    damageCooldown: 0
};

updateHUD();

// ---------------- GAME LOOP ----------------

function gameLoop(timestamp) {
    const dt = lastFrame
        ? Math.min((timestamp - lastFrame) / 1000, 0.05)
        : 0;

    lastFrame = timestamp;

    if (state === "playing") {
        update(dt);
    }

    draw();

    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);