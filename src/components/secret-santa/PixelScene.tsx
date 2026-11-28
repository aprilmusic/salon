import { useEffect, useRef } from "react";

const W = 320;
const H = 180;

const APRIL = [
    "........RRRR..........",
    ".......RRRRRR.........",
    "......RRWWWWWR........",
    "........KKKKKK........",
    "......KKKKKKKKKK......",
    ".....KKKKKKKKKKKK.....",
    ".....KKSSSSSSSSKK.....",
    "....KKSSSSSSSSSSKK....",
    "....KKSSEESSSEESK.....",
    "....KKSSSSSSSSSSK.....",
    ".....KSSBBSSBBSSK.....",
    ".....KSSSTTTTSSSK.....",
    "......KSSSSSSSSK......",
    ".......PPPPPPPP.......",
    ".....PPPPPPPPPPPP.....",
    "....PPPHPPPPPPPPPP....",
    "...PPPPCCPPPPPPPPPP...",
    "...PPPPFFHPPPPPPPPP...",
    "....PPPPPPPPPPPPPPP...",
    "....PPPQPPPQQPPPPP....",
    ".....PPPPPPPPPPPP.....",
    ".....PPPPPPPPPPPP.....",
    "......PPPPPPPPP.......",
    "......PP....PP........",
    "......PP....PP........",
    "......KK....KK........",
];

const APRIL_BLINK = APRIL.map((row) => row.replaceAll("E", "S"));

const AIVANT = [
    ".......KKKKKKKK.......",
    ".....KKKKKKKKKKKK.....",
    "....KKKKKKKKKKKKKK....",
    "...KKKKKKKKKKKKKKKK...",
    "...KKKNNEEEEENNEEK....",
    "...KKNNNNNNNNNNNKK....",
    "....KNNNBBBBBBBNNK....",
    "....KNNNTTTTTTNNNK....",
    ".....KNNNNNNNNNNK.....",
    ".......GGGGGGGG.......",
    ".....GGGGGGGGGGGGG....",
    "....GGGYGGGGGGGGGG....",
    "...GGGGCCGGGGGGGGGG...",
    "...GGGGFFYGGGGGGGGG...",
    "....GGGGGGGGGGGGGGG...",
    "....GGgGGGGGGGGGGG....",
    ".....GGGGGGGGGGGG.....",
    "......GG......GG......",
    "......GG......GG......",
    "......KK......KK......",
];

const AIVANT_HAT = [
    "........RRRR..........",
    ".......RRRRRR.........",
    "......RRWWWWWR........",
];

const PALETTE: Record<string, string> = {
    R: "#d3262f",
    W: "#f7fbff",
    K: "#1a1210",
    S: "#f0c3a0",
    N: "#c68642",
    E: "#1a1210",
    T: "#fff6ea",
    P: "#c43d93",
    Q: "#8d2468",
    G: "#8b9098",
    g: "#3c4148",
    H: "#e0b08a",
    Y: "#c17a45",
    C: "#f4efe4",
    F: "#c4a574",
    B: "#e4897a",
};

type Flake = { x: number; y: number; s: number; v: number; drift: number };

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function sprite(ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number, scale = 1) {
    rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++) {
            const color = PALETTE[row[dx]];
            if (color) px(ctx, x + dx * scale, y + dy * scale, color, scale, scale);
        }
    });
}

function drawSky(ctx: CanvasRenderingContext2D) {
    const bands = ["#071426", "#0c2244", "#14325f", "#1c4c78", "#2a6a86", "#3d7f90"];
    const bandHeight = Math.ceil((H * 0.62) / bands.length);
    bands.forEach((color, index) => {
        px(ctx, 0, index * bandHeight, color, W, bandHeight + 1);
    });
}

function drawStars(ctx: CanvasRenderingContext2D, frame: number) {
    const stars = [
        [12, 14], [36, 24], [58, 10], [84, 30], [112, 16], [140, 8],
        [168, 26], [196, 12], [228, 22], [260, 10], [292, 28], [304, 16],
        [24, 42], [150, 38], [210, 44],
    ];
    stars.forEach(([x, y], index) => {
        if ((frame + index * 9) % 36 > 8) px(ctx, x, y, "#f7fbff");
    });
    px(ctx, 292, 14, "#f4e7b0", 8, 12);
    px(ctx, 290, 16, "#f4e7b0", 12, 8);
}

function drawBridge(ctx: CanvasRenderingContext2D) {
    const x = 248;
    const top = 46;
    px(ctx, 230, 78, "#1a4a62", 90, 16);
    px(ctx, x, top, "#e07030", 6, 36);
    px(ctx, x + 46, top, "#e07030", 6, 36);
    px(ctx, x - 1, top, "#f2c14e", 8, 3);
    px(ctx, x + 45, top, "#f2c14e", 8, 3);
    for (let i = 0; i <= 46; i++) {
        const sag = Math.round(Math.sin((i / 46) * Math.PI) * 8);
        px(ctx, x + 3 + i, top + 8 + sag, "#f3d2a4");
        if (i % 6 === 0) {
            px(ctx, x + 3 + i, top + 8 + sag, "#f3d2a4", 1, 26 - sag);
        }
    }
    px(ctx, x - 6, top + 32, "#c45c26", 64, 3);
}

function drawHouses(ctx: CanvasRenderingContext2D, frame: number) {
    const houses = [
        { x: 8, color: "#c4556a", w: 34, h: 46 },
        { x: 44, color: "#e6c878", w: 30, h: 54 },
        { x: 76, color: "#7f9b8a", w: 32, h: 42 },
        { x: 110, color: "#d4784a", w: 28, h: 50 },
        { x: 140, color: "#8e6a9a", w: 30, h: 40 },
    ];
    houses.forEach((house, index) => {
        const base = 148;
        px(ctx, house.x, base - house.h, house.color, house.w, house.h);
        px(ctx, house.x - 2, base - house.h - 5, "#4a3038", house.w + 4, 5);
        for (let wy = base - house.h + 8; wy < base - 12; wy += 12) {
            for (let wx = house.x + 4; wx < house.x + house.w - 8; wx += 9) {
                const lit = (frame + index * 3 + wx) % 48 > 10;
                px(ctx, wx, wy, lit ? "#ffd56a" : "#2c2418", 5, 6);
            }
        }
        px(ctx, house.x + Math.floor(house.w / 2) - 3, base - 12, "#3a2420", 7, 12);
        const lights = ["#e23d3d", "#3dbb6a", "#f2c14e", "#7ec8ff"];
        for (let lx = house.x; lx < house.x + house.w; lx += 5) {
            const color = lights[(lx + Math.floor(frame / 8) + index) % lights.length];
            px(ctx, lx, base - house.h - 8, color, 2, 2);
        }
    });
    px(ctx, 18, 92, "#1e6b3a", 10, 10);
    px(ctx, 16, 100, "#d3262f", 14, 4);
    px(ctx, 21, 96, "#d3262f", 4, 8);
}

function drawTree(ctx: CanvasRenderingContext2D, frame: number) {
    const x = 146;
    const y = 96;
    px(ctx, x + 10, y + 40, "#6b3a22", 4, 10);
    px(ctx, x, y + 28, "#17633a", 24, 14);
    px(ctx, x + 3, y + 16, "#1e7a42", 18, 14);
    px(ctx, x + 6, y + 6, "#24924c", 12, 12);
    const starOn = frame % 24 < 16;
    px(ctx, x + 11, y, starOn ? "#ffe27a" : "#fff8ea", 3, 3);
    px(ctx, x + 9, y + 1, starOn ? "#ffe27a" : "#fff8ea", 7, 1);
    const ornaments: Array<[number, number, string]> = [
        [x + 6, y + 22, "#e23d3d"],
        [x + 14, y + 30, "#f2c14e"],
        [x + 8, y + 34, "#7ec8ff"],
        [x + 16, y + 18, "#f7fbff"],
    ];
    ornaments.forEach(([ox, oy, color], index) => {
        if ((frame + index * 6) % 22 > 4) px(ctx, ox, oy, color, 2, 2);
    });
    px(ctx, x - 2, y + 48, "#b4233a", 8, 6);
    px(ctx, x + 8, y + 50, "#1f7a45", 8, 6);
    px(ctx, x + 16, y + 46, "#f2c14e", 7, 6);
}

function drawGround(ctx: CanvasRenderingContext2D) {
    px(ctx, 0, 150, "#d5e4ee", W, 30);
    px(ctx, 0, 150, "#f7fbff", W, 4);
    for (let x = 0; x < W; x += 22) {
        px(ctx, x + 2, 154, "#ffffff", 12, 3);
    }
}

function drawCableCar(ctx: CanvasRenderingContext2D, frame: number) {
    const x = 10 + (frame % 80);
    const y = 146;
    px(ctx, x, y, "#b4332a", 22, 10);
    px(ctx, x + 2, y + 2, "#f4e2a0", 4, 4);
    px(ctx, x + 8, y + 2, "#f4e2a0", 4, 4);
    px(ctx, x + 14, y + 2, "#f4e2a0", 4, 4);
    px(ctx, x + 3, y + 10, "#22262c", 4, 3);
    px(ctx, x + 14, y + 10, "#22262c", 4, 3);
}

function drawSteam(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number) {
    [0, 8, 16].forEach((offset, index) => {
        const age = (frame + offset) % 26;
        ctx.globalAlpha = Math.max(0, 1 - age / 26) * 0.8;
        px(ctx, x + (index % 2), y - age, "#f7fbff", 2, 2);
        ctx.globalAlpha = 1;
    });
}

function drawScene(ctx: CanvasRenderingContext2D, frame: number, snow: Flake[]) {
    ctx.clearRect(0, 0, W, H);
    drawSky(ctx);
    drawStars(ctx, frame);
    px(ctx, 0, 96, "#163a32", W, 28);
    drawBridge(ctx);
    drawHouses(ctx, frame);
    drawTree(ctx, frame);
    drawGround(ctx);
    drawCableCar(ctx, frame);

    const scale = 2;
    const bob = Math.floor(frame / 28) % 2;
    const aprilBlink = frame % 190 < 8;
    const aivantBlink = (frame + 70) % 210 < 8;
    const aprilY = 150 - APRIL.length * scale + bob;
    const userY = 150 - (AIVANT.length + 2) * scale + bob;
    sprite(ctx, aprilBlink ? APRIL_BLINK : APRIL, 168, aprilY, scale);
    sprite(ctx, aivantBlink ? AIVANT.map((row) => row.replaceAll("E", "N")) : AIVANT, 214, userY + scale * 2, scale);
    sprite(ctx, AIVANT_HAT, 222, userY, scale);
    px(ctx, 206, aprilY + 18, "#e23d3d", 2, 2);

    drawSteam(ctx, 186, aprilY + 34, frame);
    drawSteam(ctx, 232, userY + 28, frame + 6);

    snow.forEach((flake) => {
        px(ctx, flake.x, flake.y, "#f7fbff", flake.s, flake.s);
    });
}

function makeSnow(): Flake[] {
    return Array.from({ length: 70 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        s: Math.random() < 0.75 ? 1 : 2,
        v: 0.35 + Math.random() * 0.85,
        drift: Math.random() * Math.PI * 2,
    }));
}

export function PixelScene() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;

        const snow = makeSnow();
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let frame = 0;
        let raf = 0;

        const tick = () => {
            if (!reduced) {
                frame += 1;
                snow.forEach((flake) => {
                    flake.y += flake.v;
                    flake.x += Math.sin(frame / 20 + flake.drift) * 0.15;
                    if (flake.y > H) {
                        flake.y = -2;
                        flake.x = Math.random() * W;
                    }
                    if (flake.x > W) flake.x = 0;
                    if (flake.x < 0) flake.x = W;
                });
            }
            drawScene(ctx, frame, snow);
            if (!reduced) raf = requestAnimationFrame(tick);
        };

        tick();
        return () => cancelAnimationFrame(raf);
    }, []);

    return (
        <canvas
            ref={canvasRef}
            width={W}
            height={H}
            aria-label="Pixel San Francisco in the snow, with April and a friend holding coffee under Santa hats"
        />
    );
}
