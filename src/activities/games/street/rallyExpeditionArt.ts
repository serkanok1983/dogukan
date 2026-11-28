import { ellipse, line, polygon, type Brush } from "./art";

export function expeditionCar(
  c: Brush,
  car: "vasak" | "kirlangic",
  paint: string,
  nitro: boolean,
) {
  if (nitro) {
    for (const x of [-15, 15]) {
      polygon(c, "#56d4ff", [x - 6, -7, x + 6, -7, x + 2, 12, x - 3, 19]);
      polygon(c, "#f4ffff", [x - 3, -7, x + 4, -7, x, 7]);
    }
  }
  for (const side of [-1, 1]) {
    const wheel = side * (car === "vasak" ? 46 : 54);
    line(c, "#6b8592", 5, [side * 12, -29, wheel, -12, side * 14, -16]);
    c.fillStyle = "#161c26";
    c.fillRect(wheel - 12, -30, 24, 29);
    c.fillStyle = "#384352";
    c.fillRect(wheel - 10, -28, 20, 5);
    if (car === "vasak") {
      for (let y = -25; y < -4; y += 7)
        line(c, "#4e505c", 3, [wheel - 11, y, wheel + 10, y + 4]);
    }
  }
  if (car === "kirlangic") {
    polygon(
      c,
      "#22263b",
      [
        -41, -17, -37, -33, -22, -40, -14, -52, 0, -63, 15, -52, 22, -40, 37,
        -33, 41, -17, 21, -10, -20, -10,
      ],
    );
    polygon(
      c,
      paint,
      [
        -35, -19, -33, -32, -17, -38, -10, -50, 1, -57, 12, -48, 18, -37, 33,
        -31, 35, -19, 16, -15, -16, -15,
      ],
    );
    ellipse(c, 0, -47, 10, 8, "#343650");
    ellipse(c, 0, -50, 6, 6, "#faeabb");
    line(c, "#d0f8f5", 3, [-11, -44, -10, -53, 0, -59, 10, -53, 11, -44]);
    polygon(c, "#393c57", [-8, -42, 8, -42, 14, -21, -14, -21]);
    line(c, "#ffe8af", 3, [0, -40, 2, -23]);
    for (const x of [-29, 26]) {
      c.fillStyle = "#363344";
      c.fillRect(x, -34, 5, 15);
    }
    polygon(c, "#302b42", [-61, -35, 61, -35, 59, -28, -59, -28]);
    line(c, "#edc8ff", 3, [-60, -35, 60, -35]);
    for (const x of [-63, 57]) {
      c.fillStyle = paint;
      c.fillRect(x, -39, 6, 14);
    }
    ellipse(c, 0, -16, 4, 3, "#ff755d");
  } else {
    polygon(
      c,
      "#292f36",
      [
        -45, -15, -42, -37, -29, -45, -24, -65, -15, -70, 20, -70, 30, -61, 36,
        -44, 46, -33, 43, -15, 29, -10, -29, -10,
      ],
    );
    polygon(
      c,
      paint,
      [
        -42, -32, -29, -43, -20, -38, 23, -38, 33, -43, 45, -31, 38, -22, -35,
        -22,
      ],
    );
    polygon(
      c,
      "#52757d",
      [-24, -49, -18, -63, 16, -65, 25, -50, 14, -42, -17, -42],
    );
    line(
      c,
      "#f5cc79",
      4,
      [-28, -38, -22, -65, -16, -69, 19, -69, 28, -61, 33, -38],
    );
    line(c, "#c49164", 3, [-20, -61, 18, -40]);
    line(c, "#c49164", 3, [20, -61, -17, -40]);
    ellipse(c, 0, -30, 16, 13, "#1d252c");
    ellipse(c, 0, -30, 9, 7, "#98846a");
    ellipse(c, 0, -30, 4, 3, "#344450");
    line(c, "#c7b09a", 4, [-36, -16, -22, -11, 23, -11, 37, -17]);
    for (const x of [-35, 34]) ellipse(c, x, -28, 5, 3, "#ff7561");
  }
}

// Distant basalt cones and islands scroll more slowly than the roadside markers.
export function expeditionHorizon(
  c: Brush,
  track: "lav" | "bogaz",
  distance: number,
  horizon: number,
  stage: number,
) {
  const volcanic = track === "lav";
  const period = volcanic ? 306 : 245;
  const shift = (distance * 0.095) % period;
  for (let i = -1; i < 4; i++) {
    const x = i * period - shift + 74;
    if (volcanic) {
      const peak = horizon - 53 - stage * 8;
      polygon(c, "#634159", [
        x - 142,
        horizon,
        x - 62,
        horizon - 25,
        x - 9,
        peak,
        x + 14,
        peak + 2,
        x + 53,
        horizon - 23,
        x + 130,
        horizon,
      ]);
      polygon(c, "#905456", [
        x + 1,
        peak + 4,
        x + 14,
        peak + 2,
        x + 53,
        horizon - 23,
        x + 99,
        horizon - 4,
        x + 35,
        horizon - 22,
      ]);
      line(c, "#ff9861", 3, [
        x - 16,
        peak + 5,
        x - 6,
        peak + 1,
        x + 12,
        peak + 3,
        x + 20,
        peak + 14,
        x + 16,
        peak + 16,
        x + 35,
        peak + 27,
      ]);
    } else {
      polygon(c, "#577d82", [
        x - 90,
        horizon,
        x - 59,
        horizon - 10,
        x - 19,
        horizon - 15,
        x + 2,
        horizon - 26,
        x + 19,
        horizon - 18,
        x + 37,
        horizon - 19,
        x + 80,
        horizon,
      ]);
      const foot = horizon - 12;
      polygon(c, "#efe3bc", [
        x - 6,
        foot,
        x - 3,
        foot - 38,
        x + 3,
        foot - 38,
        x + 7,
        foot,
      ]);
      c.fillStyle = "#ae5a4a";
      c.fillRect(x - 4, foot - 23, 9, 6);
      c.fillRect(x - 6, foot - 40, 12, 4);
      c.fillStyle = "#fff3ac";
      c.fillRect(x - 3, foot - 46, 6, 6);
      polygon(c, "#385163", [x - 7, foot - 46, x, foot - 52, x + 7, foot - 46]);
      for (let k = 0; k <= stage; k++) {
        ellipse(c, x + 49 + k * 45, horizon - 9 - k * 7, 49, 4, "#dfebdf6e");
      }
    }
  }
}

export function expeditionMarker(
  c: Brush,
  zone: number,
  index: number,
  stage: number,
) {
  if (zone === 8) {
    for (let j = -1; j <= 1; j++) {
      const x = j * 16;
      const h = 32 + ((index + j + 3) % 4) * 15 + stage * 5;
      polygon(c, "#4b3f4c", [
        x - 10,
        0,
        x - 10,
        -h,
        x - 3,
        -h - 5,
        x + 9,
        -h,
        x + 9,
        -3,
      ]);
      polygon(c, "#80606b", [
        x - 10,
        -h,
        x - 3,
        -h - 5,
        x + 9,
        -h,
        x + 2,
        -h + 4,
      ]);
      line(c, "#9f6770", 2, [x + 2, -h + 5, x + 2, -11]);
    }
    line(c, "#ff9560", 3, [-25, -2, -12, -9, -4, -7, 7, -5, 21, -8]);
  } else if (stage === 0 && index % 2 === 0) {
    for (let j = -3; j < 4; j++) {
      const x = j * 4;
      const y = -27 - 9 * Math.sin(j * 2 + index);
      line(c, "#486860", 3, [x, 1, x + j * 2, y]);
      ellipse(c, x + j * 2, y, 2, 7, "#986f53");
    }
  } else {
    polygon(
      c,
      "#374f5c",
      [-15, 1, -9, -9, -5, -9, -3, -49, 4, -49, 7, -9, 11, -8, 15, 1],
    );
    polygon(c, "#e6d9b4", [-5, -10, -3, -48, 1, -48, 1, -10]);
    line(c, "#b7614e", 5, [-4, -22, 5, -22]);
    c.fillStyle = "#324350";
    c.fillRect(-8, -51, 16, 4);
    c.fillStyle = "#ffe8a0";
    c.fillRect(-5, -60, 10, 9);
    polygon(c, "#384555", [-9, -60, 0, -67, 9, -60]);
  }
}
