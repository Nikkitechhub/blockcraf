
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const TILE = 30;
const WORLD_W = 150;
const WORLD_H = 42;

const inventoryBox = document.getElementById("inventory");
const message = document.getElementById("message");

const blocks = {
    air: { color: "transparent", icon: "" },
    grass: { color: "#59a83e", icon: "🌱" },
    dirt: { color: "#986238", icon: "🟫" },
    stone: { color: "#858b91", icon: "🪨" },
    wood: { color: "#9b6737", icon: "🪵" },
    leaves: { color: "#318447", icon: "🍃" },
    sand: { color: "#e2ca79", icon: "🟨" }
};

const hotbar = [
    "grass", "dirt", "stone",
    "wood", "leaves", "sand"
];

let world = [];
let selected = 0;

let inventory = {
    grass: 12,
    dirt: 20,
    stone: 8,
    wood: 8,
    leaves: 5,
    sand: 5
};

let keys = {};
let cameraX = 0;
let cameraY = 0;

let player = {
    x: 240,
    y: 200,
    w: 20,
    h: 40,
    vx: 0,
    vy: 0,
    ground: false
};

let mouse = { x: 0, y: 0 };

function showMessage(text) {
    message.textContent = text;
}

function generateWorld() {
    world = Array.from(
        { length: WORLD_H },
        () => Array(WORLD_W).fill("air")
    );

    let surface = 22;

    for (let x = 0; x < WORLD_W; x++) {
        if (Math.random() < 0.28) {
            surface += Math.random() < 0.5 ? -1 : 1;
        }

        surface = Math.max(15, Math.min(27, surface));

        for (let y = surface; y < WORLD_H; y++) {
            if (y === surface) {
                world[y][x] = "grass";
            } else if (y < surface + 4) {
                world[y][x] = "dirt";
            } else {
                world[y][x] = "stone";
            }
        }

        if (Math.random() < 0.09 && x > 3 && x < WORLD_W - 3) {
            const trunk = 4;

            for (let n = 1; n <= trunk; n++) {
                world[surface - n][x] = "wood";
            }

            for (let dy = -trunk - 2; dy <= -trunk; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                    if (
                        Math.abs(dx) +
                        Math.abs(dy + trunk + 1) < 4
                    ) {
                        world[surface + dy][x + dx] = "leaves";
                    }
                }
            }
        }
    }

    player.x = 240;
    player.y = 200;
    player.vx = 0;
    player.vy = 0;

    updateInventory();
    showMessage("New world generated!");
}

function updateInventory() {
    inventoryBox.innerHTML = "";

    hotbar.forEach((type, i) => {
        const slot = document.createElement("div");

        slot.className =
            "slot" + (selected === i ? " selected" : "");

        slot.innerHTML =
            blocks[type].icon +
            `<small>${inventory[type]}</small>`;

        slot.onclick = () => {
            selected = i;
            updateInventory();
        };

        inventoryBox.appendChild(slot);
    });
}

function solidAt(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);

    if (tx < 0 || tx >= WORLD_W || ty >= WORLD_H) {
        return true;
    }

    if (ty < 0) return false;

    return world[ty][tx] !== "air";
}

function movePlayer(dt) {
    const speed = 190;
    const acceleration = 1500;

    if (keys.a || keys.arrowleft) {
        player.vx -= acceleration * dt;
    }

    if (keys.d || keys.arrowright) {
        player.vx += acceleration * dt;
    }

    if (!(keys.a || keys.d || keys.arrowleft || keys.arrowright)) {
        player.vx *= Math.pow(0.0008, dt);
    }

    player.vx = Math.max(
        -speed,
        Math.min(speed, player.vx)
    );

    if (
        (keys[" "] || keys.w || keys.arrowup) &&
        player.ground
    ) {
        player.vy = -440;
        player.ground = false;
    }

    player.vy += 1100 * dt;
    player.vy = Math.min(player.vy, 700);

    // Horizontal collision
    player.x += player.vx * dt;

    if (
        player.vx > 0 &&
        (
            solidAt(player.x + player.w / 2, player.y) ||
            solidAt(
                player.x + player.w / 2,
                player.y + player.h - 2
            )
        )
    ) {
        player.x =
            Math.floor(
                (player.x + player.w / 2) / TILE
            ) * TILE - player.w / 2;

        player.vx = 0;
    }

    if (
        player.vx < 0 &&
        (
            solidAt(player.x - player.w / 2, player.y) ||
            solidAt(
                player.x - player.w / 2,
                player.y + player.h - 2
            )
        )
    ) {
        player.x =
            (Math.floor(
                (player.x - player.w / 2) / TILE
            ) + 1) * TILE + player.w / 2;

        player.vx = 0;
    }

    // Vertical collision
    player.y += player.vy * dt;
    player.ground = false;

    if (
        player.vy > 0 &&
        (
            solidAt(player.x - 7, player.y + player.h) ||
            solidAt(player.x + 7, player.y + player.h)
        )
    ) {
        player.y =
            Math.floor(
                (player.y + player.h) / TILE
            ) * TILE - player.h;

        player.vy = 0;
        player.ground = true;
    }

    if (
        player.vy < 0 &&
        (
            solidAt(player.x - 7, player.y) ||
            solidAt(player.x + 7, player.y)
        )
    ) {
        player.y =
            (Math.floor(player.y / TILE) + 1) * TILE;

        player.vy = 0;
    }

    if (player.y > WORLD_H * TILE) {
        player.x = 240;
        player.y = 200;
        player.vy = 0;
    }

    cameraX = Math.max(
        0,
        Math.min(
            WORLD_W * TILE - canvas.width,
            player.x - canvas.width / 2
        )
    );

    cameraY = Math.max(
        0,
        Math.min(
            WORLD_H * TILE - canvas.height,
            player.y - canvas.height / 2
        )
    );
}

function drawBlock(type, x, y) {
    if (type === "air") return;

    const px = x * TILE - cameraX;
    const py = y * TILE - cameraY;

    ctx.fillStyle = blocks[type].color;
    ctx.fillRect(px, py, TILE, TILE);

    ctx.strokeStyle = "rgba(0,0,0,.15)";
    ctx.strokeRect(px, py, TILE, TILE);

    if (type === "grass") {
        ctx.fillStyle = "#80cf4d";
        ctx.fillRect(px, py, TILE, 6);
    }

    if (type === "stone") {
        ctx.fillStyle = "#aeb4b9";
        ctx.fillRect(px + 5, py + 7, 5, 3);
        ctx.fillRect(px + 19, py + 19, 6, 3);
    }

    if (type === "wood") {
        ctx.fillStyle = "#bd8950";
        ctx.fillRect(px + 7, py, 4, TILE);
        ctx.fillRect(px + 20, py, 3, TILE);
    }
}

function draw() {
    const sky = ctx.createLinearGradient(0, 0, 0, 540);

    sky.addColorStop(0, "#63b8e8");
    sky.addColorStop(1, "#d5f0ff");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const startX = Math.max(0, Math.floor(cameraX / TILE));
    const endX = Math.min(
        WORLD_W,
        Math.ceil((cameraX + canvas.width) / TILE) + 1
    );

    const startY = Math.max(0, Math.floor(cameraY / TILE));
    const endY = Math.min(
        WORLD_H,
        Math.ceil((cameraY + canvas.height) / TILE) + 1
    );

    for (let y = startY; y < endY; y++) {
        for (let x = startX; x < endX; x++) {
            drawBlock(world[y][x], x, y);
        }
    }

    const px = player.x - cameraX;
    const py = player.y - cameraY;

    // Player
    ctx.fillStyle = "#2456a6";
    ctx.fillRect(px - 10, py + 15, 20, 25);

    ctx.fillStyle = "#f1c49a";
    ctx.fillRect(px - 9, py, 18, 17);

    ctx.fillStyle = "#593b2b";
    ctx.fillRect(px - 10, py - 2, 20, 6);

    ctx.fillStyle = "#222";
    ctx.fillRect(px + 3, py + 7, 3, 3);

    ctx.fillStyle = "#263d59";
    ctx.fillRect(px - 9, py + 38, 7, 7);
    ctx.fillRect(px + 2, py + 38, 7, 7);

    ctx.fillStyle = "#10202d";
    ctx.font = "13px Arial";
    ctx.fillText(
        `Position: ${Math.floor(player.x / TILE)}`,
        14,
        24
    );

    // Target highlight
    const tx = Math.floor((mouse.x + cameraX) / TILE);
    const ty = Math.floor((mouse.y + cameraY) / TILE);

    ctx.strokeStyle = "#fff4a3";
    ctx.lineWidth = 2;
    ctx.strokeRect(
        tx * TILE - cameraX,
        ty * TILE - cameraY,
        TILE,
        TILE
    );
}

function getTarget(event) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    return {
        tx: Math.floor((x + cameraX) / TILE),
        ty: Math.floor((y + cameraY) / TILE),
        x,
        y
    };
}

function inReach(tx, ty) {
    const dx = tx * TILE + TILE / 2 - player.x;
    const dy = ty * TILE + TILE / 2 -
        (player.y + player.h / 2);

    return Math.hypot(dx, dy) < TILE * 5;
}

canvas.addEventListener("mousemove", e => {
    const p = getTarget(e);
    mouse.x = p.x;
    mouse.y = p.y;
});

canvas.addEventListener("contextmenu", e => {
    e.preventDefault();
});

canvas.addEventListener("mousedown", e => {
    const { tx, ty } = getTarget(e);

    if (
        tx < 0 || tx >= WORLD_W ||
        ty < 0 || ty >= WORLD_H ||
        !inReach(tx, ty)
    ) {
        showMessage("Block is too far away!");
        return;
    }

    if (e.button === 0) {
        const type = world[ty][tx];

        if (type !== "air") {
            world[ty][tx] = "air";
            inventory[type]++;
            updateInventory();
            showMessage("Block mined!");
        }
    }

    if (e.button === 2) {
        const type = hotbar[selected];

        if (world[ty][tx] === "air" && inventory[type] > 0) {
            const overlaps =
                tx * TILE < player.x + player.w / 2 &&
                (tx + 1) * TILE > player.x - player.w / 2 &&
                ty * TILE < player.y + player.h &&
                (ty + 1) * TILE > player.y;

            if (!overlaps) {
                world[ty][tx] = type;
                inventory[type]--;
                updateInventory();
                showMessage("Block placed!");
            }
        }
    }
});

window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();

    if (
        [" ", "arrowup", "arrowleft", "arrowright"].includes(key)
    ) {
        e.preventDefault();
    }

    keys[key] = true;

    if (/^[1-6]$/.test(key)) {
        selected = Number(key) - 1;
        updateInventory();
    }
});

window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    keys = {};
});

function saveGame() {
    const data = {
        world,
        inventory,
        player: {
            x: player.x,
            y: player.y
        },
        selected
    };

    localStorage.setItem(
        "blockcraft-save",
        JSON.stringify(data)
    );

    showMessage("Game Saved!");
}

function loadGame() {
    try {
        const data = JSON.parse(
            localStorage.getItem("blockcraft-save")
        );

        if (!data || !Array.isArray(data.world)) return false;
        if (data.world.length !== WORLD_H) return false;

        world = data.world;
        inventory = data.inventory;
        player.x = data.player.x;
        player.y = data.player.y;
        selected = data.selected || 0;

        updateInventory();
        showMessage("Saved world loaded!");
        return true;
    } catch (error) {
        return false;
    }
}

function gameLoop(time) {
    const dt = Math.min(
        (time - (gameLoop.lastTime || time)) / 1000,
        0.033
    );

    gameLoop.lastTime = time;

    movePlayer(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

if (!loadGame()) {
    generateWorld();
}

updateInventory();

requestAnimationFrame(gameLoop);

// Save with S key
window.addEventListener("keydown", e => {
    if (e.key.toLowerCase() === "s") {
        saveGame();
    }
});
