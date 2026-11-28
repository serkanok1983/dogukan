import { FLOOR_Y, STAGE_H, STAGE_W, type Fighter } from "./engine";

type Ctx = CanvasRenderingContext2D;
function shape(c: Ctx, points: number[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}
export function paintArena(
  c: Ctx,
  round: number,
  frame: number,
  final: boolean,
  windTemple = false,
) {
  const accent = ["#e89c76", "#95d3d8", "#d69aee"][(round - 1) % 3];
  const sky = c.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, final ? "#292239" : "#17263b");
  sky.addColorStop(0.67, final ? "#7b4444" : "#585571");
  sky.addColorStop(1, accent);
  c.fillStyle = sky;
  c.fillRect(-80, -80, STAGE_W + 160, STAGE_H + 160);
  const xSun = 94 + round * 33,
    ySun = 205;
  const glow = c.createRadialGradient(xSun, ySun, 20, xSun, ySun, 91);
  glow.addColorStop(0, accent);
  glow.addColorStop(1, "#f5bf9600");
  c.fillStyle = glow;
  c.fillRect(xSun - 91, ySun - 91, 182, 182);
  c.fillStyle = "#ffe2bb";
  c.beginPath();
  c.arc(xSun, ySun, 34, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 35; i++) {
    c.fillStyle = "#fff6df77";
    c.fillRect((i * 113 + 19) % 360, 65 + ((i * 59) % 100), 1.5, 1.5);
  }
  for (let layer = 0; layer < 2; layer++) {
    const offset = layer ? 9 : 0,
      color = layer ? "#344054" : "#535368";
    for (let i = -1; i < 22; i++) {
      const x = i * 20 + offset,
        base = 267 + layer * 40,
        h = 14 + (((i + 2) * 43 + layer * 31) % 72);
      c.fillStyle = color;
      c.fillRect(x, base - h, 16 + (i % 3) * 3, h);
      c.fillRect(x + 5, base - h - 4, 8, 5);
      if (i % 4 === 1) {
        c.fillRect(x + 8, base - h - 16, 1.5, 13);
      }
      for (let j = 0; j < h / 12; j++) {
        c.fillStyle = j % 3 === 1 ? "#ebe1b047" : "#a4e5dc44";
        c.fillRect(x + 3, base - h + 7 + j * 9, 6 + (j % 2) * 3, 1.5);
      }
    }
  }
  if (windTemple) {
    const breeze = Math.sin(frame * 0.027);
    for (const x of [37, 146, 267]) {
      const y = 259 + (x % 3) * 8;
      shape(
        c,
        [x - 37, y, x + 39, y, x + 33, y + 8, x + 15, y + 32, x - 14, y + 26],
        "#6e817d",
      );
      shape(
        c,
        [
          x - 38,
          y,
          x - 15,
          y - 5,
          x + 29,
          y - 5,
          x + 41,
          y,
          x + 25,
          y + 4,
          x - 20,
          y + 4,
        ],
        "#c1c6a4",
      );
      c.fillStyle = "#6a685e";
      c.fillRect(x - 2, y - 62, 3, 62);
      shape(
        c,
        [
          x + 1,
          y - 59,
          x + 24 + breeze * 4,
          y - 50,
          x + 39,
          y - 54 + breeze * 3,
          x + 24,
          y - 39,
          x + 1,
          y - 45,
        ],
        "#77bcaa",
      );
      shape(
        c,
        [
          x - 5,
          y - 21,
          x - 22,
          y - 21,
          x - 7,
          y - 38,
          x + 6,
          y - 38,
          x + 23,
          y - 21,
        ],
        "#4e7771",
      );
      c.fillStyle = "#a5ad8e";
      c.fillRect(x - 12, y - 20, 4, 17);
      c.fillRect(x + 10, y - 20, 4, 17);
    }
  }
  // The lit pylons and suspended stands sit on a separate plane behind the ring.
  for (const px of [22, 331]) {
    shape(c, [px - 6, 330, px + 1, 216, px + 6, 216, px + 10, 330], "#243446");
    c.fillStyle = "#8bd8d0";
    c.fillRect(px + 2, 221, 2, 59);
    c.fillStyle = accent;
    c.fillRect(px - 5, 216, 17, 3);
    c.strokeStyle = "#47566a";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(px, 238);
    c.quadraticCurveTo(180, 324, 180, 281);
    c.stroke();
  }
  c.fillStyle = "#283445";
  c.fillRect(0, 305, 360, 38);
  for (let i = 0; i < 52; i++) {
    const x = i * 7,
      head = 307 + ((i * 19) % 5);
    c.fillStyle = i % 3 ? "#1d2939" : "#455060";
    c.beginPath();
    c.arc(x, head, 2.8, 0, Math.PI * 2);
    c.fill();
    c.fillRect(x - 2.8, head, 5.6, 7);
    if (i % 5 === 1) {
      c.fillStyle = accent;
      c.fillRect(x + 1, head - 4, 1.8, 2);
    }
  }
  c.fillStyle = "#88c3bc";
  c.fillRect(0, 321, 360, 2);
  c.fillStyle = "#101e2c";
  c.fillRect(0, 323, 360, 5);
  const floor = c.createLinearGradient(0, 329, 0, 480);
  floor.addColorStop(0, "#425566");
  floor.addColorStop(0.7, "#313c50");
  floor.addColorStop(1, "#1b283a");
  c.fillStyle = floor;
  c.fillRect(-80, 329, STAGE_W + 160, STAGE_H - 249);
  c.strokeStyle = "#8ba5ab62";
  c.lineWidth = 1;
  for (let i = -6; i <= 6; i++) {
    c.beginPath();
    c.moveTo(180 + i * 18, 329);
    c.lineTo(180 + i * 104, 480);
    c.stroke();
  }
  for (const y of [338, 351, 372, 404, 453]) {
    c.fillStyle = "#12233388";
    c.fillRect(0, y, 360, 2);
    c.fillStyle = "#92aaaa44";
    c.fillRect(0, y + 2, 360, 1);
  }
  c.strokeStyle = "#b8bb9c88";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(180, 397, 140, 28, 0, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = "#7acbc777";
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(180, 397, 127, 24, 0, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i === Math.floor(frame / 18) % 9 ? "#e0ffee" : "#7ca7a6";
    c.fillRect(i * 44, 331, 21, 2);
  }
}
function limb(
  c: Ctx,
  points: number[],
  width: number,
  color: string,
  shine: string,
) {
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const [size, tint, offset] of [
    [width + 3, "#202738", 0],
    [width, color, 0],
    [Math.max(1, width * 0.26), shine, -2],
  ] as const) {
    c.strokeStyle = tint;
    c.lineWidth = size;
    c.beginPath();
    c.moveTo(points[0], points[1] + offset);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1] + offset);
    c.stroke();
  }
}
/** Arena fighters wear two different suits; their silhouettes follow the attack and guard states. */
export function paintFighter(c: Ctx, f: Fighter, frame: number) {
  c.save();
  const cool = f.charId === "dogukan",
    metal = f.charId === "lalin" ? "#589e8e" : cool ? "#518cac" : "#bc7250",
    light = f.charId === "lalin" ? "#d3ffe0" : cool ? "#a9f4ea" : "#ffdd96";
  const dark = f.charId === "lalin" ? "#385a68" : cool ? "#304a68" : "#63424c",
    charge =
      f.attackPhase === "active"
        ? 1
        : f.attackPhase === "recovery"
          ? 0.55
          : 0.2;
  const a = f.state === "attack" ? f.attack : null,
    guarded = f.state === "block",
    crouch = f.state === "crouch";
  const step = f.state === "walk" ? Math.sin(frame * 0.24) * 6 : 0;
  const bob =
    f.onGround && f.state === "idle" ? Math.sin(frame * 0.09) * 1.1 : 0;
  if (f.state === "thrown") c.rotate(Math.sin(frame * 0.17) * 0.8);
  if (f.state === "ko") {
    c.translate(0, -8);
    c.rotate(-1.2);
  }
  if (f.state === "hitstun") c.rotate(-0.18);
  c.translate(0, bob + (crouch ? 9 : 0));
  const kick = a === "lk" || a === "hk",
    punch = a === "lp" || a === "hp" || a === "fireball";
  const h = crouch ? 7 : 0;
  const backFoot = f.onGround ? -2 : -8;
  limb(
    c,
    [-4, -31, -11 - step, -19 + h, -14 - step, backFoot],
    10,
    dark,
    metal,
  );
  const footX = kick ? 15 + charge * (a === "hk" ? 32 : 24) : 12 + step;
  const footY = kick
    ? -15 - charge * (a === "hk" ? 25 : 8)
    : f.onGround
      ? -2
      : -10;
  limb(c, [3, -31, 12 + step, -18 + h, footX, footY], 10, metal, light);
  shape(
    c,
    [
      footX - 4,
      footY - 4,
      footX + 2,
      footY - 5,
      footX + 8,
      footY,
      footX + 7,
      footY + 2,
      footX - 5,
      footY + 2,
    ],
    "#252b3b",
  );
  shape(
    c,
    [-12, -52, -3, -59, 8, -57, 14, -46, 6, -26, -7, -26, -14, -42],
    dark,
  );
  shape(c, [-10, -52, 0, -56, 10, -51, 7, -42, 1, -37, -7, -40], metal);
  shape(c, [-8, -52, 0, -54, 8, -50, 5, -46, 0, -49, -7, -47], light);
  c.fillStyle = "#152739";
  c.fillRect(-7, -31, 15, 4);
  c.fillStyle = light;
  c.fillRect(-1, -31, 4, 4);
  const rearY = f.state === "win" ? -76 : -43;
  limb(c, [-10, -48, -18, -37, -13, rearY], 7, dark, metal);
  const fx = guarded
    ? 7
    : punch
      ? 15 + 35 * charge
      : f.state === "throwing"
        ? 33
        : 16;
  const fy =
    f.state === "win"
      ? -78
      : guarded
        ? -59
        : a === "hp"
          ? -45 - 9 * charge
          : -43;
  limb(c, [7, -50, 16, -42, fx, fy], 8, metal, light);
  shape(
    c,
    [
      fx - 5,
      fy - 3,
      fx + 1,
      fy - 6,
      fx + 7,
      fy - 4,
      fx + 8,
      fy + 1,
      fx + 1,
      fy + 4,
      fx - 4,
      fy + 2,
    ],
    light,
  );
  shape(
    c,
    [-8, -56, -12, -66, -7, -74, 3, -76, 10, -71, 13, -64, 9, -56, 0, -53],
    "#263344",
  );
  shape(
    c,
    [-10, -67, -6, -73, 3, -74, 10, -70, 11, -65, 2, -63, -5, -63],
    metal,
  );
  shape(c, [-5, -64, 11, -68, 12, -64, 8, -60, 0, -60], light);
  if (f.charId === "lalin") {
    shape(
      c,
      [-9, -70, -24, -84, -13, -81, -17, -89, -2, -77, 7, -71],
      "#a6e3ca",
    );
    shape(c, [-9, -52, -24, -50, -30, -37, -15, -42, -4, -48], "#6db9ad");
    shape(
      c,
      [-14, -42, -22, -35, -35, -37, -29, -33, -18, -32, -6, -44],
      "#ccebc4",
    );
  } else if (cool)
    shape(c, [-10, -66, -13, -75, -6, -73, 1, -77, 4, -73, -4, -68], light);
  else shape(c, [-9, -68, -15, -67, -13, -60, -10, -64, -5, -65], light);
  c.restore();
}
