import { type Citadel, type PrismPulse } from "./citadel";

type Ctx = CanvasRenderingContext2D;
type Camera = {
  x: number; y: number; dx: number; dy: number;
  center: number; horizon: number; focal: number;
  depths: Float32Array; stripe: number;
};

function screen(camera: Camera, x: number, y: number, height: number) {
  const rx = x - camera.x, ry = y - camera.y;
  const z = rx * camera.dx + ry * camera.dy;
  if (z < 0.045) return null;
  const scale = camera.focal / z;
  const sx = camera.center + (-rx * camera.dy + ry * camera.dx) * scale;
  const wall = camera.depths[Math.floor(sx / camera.stripe)];
  if (wall === undefined || z > wall + 0.012) return null;
  return { x: sx, y: camera.horizon + (0.5 - height) * scale, scale, depth: z };
}

function cropLight(c: Ctx, camera: Camera, x: number, radius: number, depth: number) {
  const first = Math.max(0, Math.floor((x - radius) / camera.stripe));
  const end = Math.min(camera.depths.length, Math.ceil((x + radius) / camera.stripe));
  c.beginPath();
  let start = -1;
  for (let col = first; col <= end; col++) {
    if (col < end && depth <= camera.depths[col] + .012) {
      if (start < 0) start = col;
    } else if (start >= 0) {
      c.rect(start * camera.stripe, 0, (col - start) * camera.stripe, c.canvas.height);
      start = -1;
    }
  }
  c.clip();
}

function glow(c: Ctx, x: number, y: number, radius: number, color: string) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color + "c4");
  gradient.addColorStop(0.22, color + "72");
  gradient.addColorStop(1, color + "00");
  c.fillStyle = gradient;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

let fracture: HTMLCanvasElement | undefined;
function crackedStone() {
  if (fracture) return fracture;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const c = tile.getContext("2d")!;
  glow(c, 32, 32, 31, "#362638");
  c.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39, length = 14 + (i * 7) % 15;
    c.strokeStyle = i % 2 ? "#321e22e0" : "#1c2834eb";
    c.lineWidth = 2.5 - (i % 3) * 0.5;
    c.beginPath();
    c.moveTo(32, 32);
    c.lineTo(32 + Math.cos(a + .16) * 9, 32 + Math.sin(a + .16) * 9);
    c.lineTo(32 + Math.cos(a - .13) * length * .7, 32 + Math.sin(a - .13) * length * .7);
    c.lineTo(32 + Math.cos(a) * length, 32 + Math.sin(a) * length);
    c.stroke();
  }
  glow(c, 32, 32, 11, "#ffb571");
  fracture = tile;
  return tile;
}

// Use the struck wall's own texture coordinate so the crack foreshortens
// around corners with the masonry and can never spill onto the next face.
export function drawWallScars(c: Ctx, shots: PrismPulse[], time: number,
  hit: { side: boolean; gx: number; gy: number; face: number }, x: number,
  stripe: number, height: number, horizon: number) {
  for (const shot of shots) {
    if (shot.kind !== "wall" || time < shot.fired + shot.flight) continue;
    const { normal } = shot;
    if (hit.side !== (normal.y !== 0)) continue;
    const along = hit.side ? hit.gx + hit.face : hit.gy + hit.face;
    const face = hit.side ? hit.gy + Number(normal.y > 0) : hit.gx + Number(normal.x > 0);
    const axis = hit.side ? shot.hit.y : shot.hit.x;
    const delta = along - (hit.side ? shot.hit.x : shot.hit.y);
    if (Math.abs(face - axis) > .001 || Math.abs(delta) >= .12) continue;
    c.globalAlpha = Math.min(1, Math.max(0, (shot.expires - time) / .45));
    c.drawImage(crackedStone(), Math.min(63, Math.floor((delta + .12) / .24 * 64)), 0, 1, 64,
      x, horizon - .12 * height, stripe, .24 * height);
    c.globalAlpha = 1;
  }
}

export function drawPulseEffects(c: Ctx, world: Citadel, camera: Camera, reduced: boolean) {
  for (const shot of world.shots) {
    const elapsed = world.time - shot.fired;
    const age = elapsed - shot.flight;
    const { origin, hit, normal, kind } = shot;
    const tint = kind === "wall" ? "#ffbb74" : kind === "wisp" ? world.realm.glow : world.realm.bright;
    if (age < 0) {
      if (reduced) continue;
      const scale = gauntletScale(c);
      const sideways = ((c.canvas.width * .71 - 8 * scale) - camera.center) * shot.near / camera.focal;
      const launchX = origin.x - Math.sin(shot.yaw) * sideways, launchY = origin.y + Math.cos(shot.yaw) * sideways;
      const launchZ = .5 - (c.canvas.height - 116 * scale - camera.horizon) * shot.near / camera.focal;
      const place = (t: number) => screen(camera, launchX + (hit.x - launchX) * t,
        launchY + (hit.y - launchY) * t, launchZ + (.5 - launchZ) * t);
      const t = elapsed / shot.flight;
      const head = place(t);
      if (!head) continue;
      const tail = place(Math.max(0, t - .24)) ?? head;
      const r = Math.min(9, Math.max(1.3, .018 * head.scale));
      c.save();
      c.lineCap = "round";
      c.lineWidth = r * 2;
      c.strokeStyle = world.realm.bright + "c5";
      c.beginPath(); c.moveTo(tail.x, tail.y); c.lineTo(head.x, head.y); c.stroke();
      glow(c, head.x, head.y, r * 3.6, world.realm.bright);
      c.fillStyle = "#f3fffd";
      c.beginPath(); c.arc(head.x, head.y, r * .65, 0, Math.PI * 2); c.fill();
      c.restore();
      continue;
    }
    if (age >= .53) continue;
    // The particles issue from the visible side of the surface.
    const px = hit.x + normal.x * .014, py = hit.y + normal.y * .014;
    const center = screen(camera, px, py, .5);
    c.save();
    if (center && age < .23) {
      const strength = 1 - age / .23;
      const radius = Math.min(85, Math.max(4, center.scale * .24));
      c.save();
      cropLight(c, camera, center.x, radius, center.depth);
      c.globalAlpha = (reduced ? .40 : .79) * strength;
      glow(c, center.x, center.y, radius, tint);
      c.strokeStyle = "#fff6c8";
      c.lineWidth = Math.max(1, Math.min(3, center.scale * .014));
      const ring = Math.min(62, Math.max(2, center.scale * (reduced ? .10 : .03 + .17 * (1 - strength))));
      c.beginPath(); c.ellipse(center.x, center.y, ring, ring * (kind === "wall" ? .73 : 1), 0, 0, Math.PI * 2); c.stroke();
      c.restore();
      if (!reduced) {
        const floor = screen(camera, px + normal.x * .16, py + normal.y * .16, .005);
        if (floor) {
          c.save();
          const spread = Math.min(100, floor.scale * .42);
          cropLight(c, camera, floor.x, spread, floor.depth);
          c.translate(floor.x, floor.y);
          c.scale(1, .22);
          c.globalAlpha = strength * .30;
          glow(c, 0, 0, spread, tint);
          c.restore();
        }
      }
    }
    if (!reduced) for (let i = 0; i < 9; i++) {
      const a = i * 2.39996 + shot.fired * .67;
      const tangent = Math.cos(a) * (.50 + (i % 3) * .29);
      const speed = .19 + (i % 4) * .09;
      const vx = normal.x * speed - normal.y * tangent;
      const vy = normal.y * speed + normal.x * tangent;
      const vz = .22 + (Math.sin(a) * .5 + .5) * 1.19;
      const project = (t: number) => screen(camera, px + vx * t, py + vy * t,
        .5 + vz * t - 2.1 * t * t);
      const tip = project(age);
      if (!tip) continue;
      const tail = project(Math.max(0, age - .045)) ?? tip;
      const radius = Math.min(4.2, Math.max(.9, tip.scale * .013));
      c.globalAlpha = Math.max(0, 1 - age / .53);
      c.lineWidth = radius;
      c.strokeStyle = i % 3 ? tint : "#fff3b0";
      c.beginPath(); c.moveTo(tail.x, tail.y); c.lineTo(tip.x, tip.y); c.stroke();
      if (kind !== "wall") {
        c.fillStyle = i % 2 ? tint : "#e7fffa";
        c.save(); c.translate(tip.x, tip.y); c.rotate(a + age * 6);
        c.fillRect(-radius, -radius * .55, radius * 2, radius * 1.1); c.restore();
      }
    }
    c.restore();
  }
}

function gauntletScale(c: Ctx) {
  return Math.min(c.canvas.width / 325, c.canvas.height / 243, 2.2);
}

export function drawGauntlet(c: Ctx, world: Citadel, reduced: boolean) {
  const width = c.canvas.width, height = c.canvas.height;
  const scale = gauntletScale(c);
  const charge = Math.min(1, Math.max(0, world.pulse / .19));
  const walk = reduced ? 0 : Math.sin(world.stride * .5);
  c.save();
  c.translate(width * .71 + walk * 3.5 * scale, height + (reduced ? 6 : 6 + charge * 9) * scale);
  c.scale(scale, scale);
  if (!reduced) c.rotate(-charge * .065 + walk * .011);
  function facet(points: number[], color: string | CanvasGradient) {
    c.fillStyle = color;
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fill();
  }
  const leather = c.createLinearGradient(-50, 0, 30, -70);
  leather.addColorStop(0, "#152335"); leather.addColorStop(.52, "#394656"); leather.addColorStop(1, "#172535");
  const brass = c.createLinearGradient(-27, -72, 20, -106);
  brass.addColorStop(0, "#574438"); brass.addColorStop(.36, "#be8959"); brass.addColorStop(.56, "#f0c999"); brass.addColorStop(.69, "#97704f"); brass.addColorStop(1, "#4c494d");
  facet([-55,4,-38,-48,-24,-72,5,-79,28,-57,73,4], leather);
  // Riveted wrist band on a stitched articulated glove.
  facet([-45,-22,-34,-48,25,-56,44,-34], brass);
  facet([-42,-24,-38,-32,37,-43,42,-36], "#423d39");
  facet([-29,-44,-24,-68,7,-81,26,-64,26,-54,-6,-42], "#46596a");
  for (let i = 0; i < 3; i++) {
    c.fillStyle = "#f3cc97"; c.beginPath(); c.arc(-28+i*21,-39-i*2.9,1.8,0,Math.PI*2); c.fill();
  }
  facet([-24,-73,-22,-93,-9,-102,5,-99,16,-78,5,-65,-12,-64], brass);
  facet([-16,-78,-19,-94,-9,-100,1,-95,6,-78,-4,-70], "#1e3846");
  // Hinged metal fingers hold the crystal. The facets catch light as it discharges.
  facet([-22,-85,-27,-94,-24,-102,-17,-100,-13,-89], "#6b533f");
  facet([-27,-94,-24,-102,-18,-101,-20,-95], "#dfb486");
  facet([3,-92,5,-104,12,-101,15,-89,9,-79,5,-80], brass);
  facet([-18,-93,-14,-111,-8,-125,2,-111,3,-97,-6,-83], world.realm.dark);
  facet([-17,-95,-8,-122,-7,-101,-8,-89], "#e6fff9");
  facet([-8,-122,0,-111,1,-99,-7,-101], world.realm.bright);
  facet([-7,-101,1,-99,-5,-86,-8,-89], "#458f9a");
  if (charge > 0) {
    c.globalAlpha = reduced ? charge * .35 : charge * .78;
    glow(c, -8, -112, 26 + charge * 11, world.realm.bright);
  }
  c.restore();
}
