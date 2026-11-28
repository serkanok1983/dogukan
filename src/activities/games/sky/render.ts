import { rgb, type Mesh } from "./geometry";
import { software } from "./software";
import { bridgeMesh, movingWorld, PALETTE, scenery } from "./mesh";
import type { SkyWorld, Stage } from "./world";

export type Camera = {
  x: number;
  y: number;
  z: number;
  sine: number;
  cosine: number;
  pitch: number;
  focal: number;
  w: number;
  h: number;
};
type SkyRenderer = {
  draw: (world: SkyWorld, yaw: number, time: number) => void;
  dispose: () => void;
};
export type Layer = {
  draw: (
    camera: Camera,
    stage: Stage,
    terrain: Float32Array,
    bridges: Float32Array,
    actors: Float32Array,
  ) => void;
  dispose: () => void;
};

// The projection looks down positive Z. Fog reaches the colour of the cloud sea at the far islands.
const worldVertex = `
attribute vec3 aPosition;
attribute vec3 aColor;
uniform vec3 uEye;
uniform vec4 uView;
uniform vec2 uScale;
varying lowp vec3 vColor;
varying mediump float vDepth;
void main(){
  vec3 rel=aPosition-uEye;
  float side=rel.x*uView.y-rel.z*uView.x;
  float forward=rel.x*uView.x+rel.z*uView.y;
  float up=rel.y*uView.w+forward*uView.z;
  float depth=forward*uView.w-rel.y*uView.z;
  gl_Position=vec4(side*uScale.x,up*uScale.y,depth*1.002225-0.400445,depth);
  vDepth=depth;
  vColor=aColor;
}`;
const worldFragment = `
precision mediump float;
varying lowp vec3 vColor;
varying mediump float vDepth;
uniform vec3 uFog;
void main(){
  float haze=smoothstep(12.0,110.0,vDepth)*0.82;
  gl_FragColor=vec4(mix(vColor,uFog,haze),1.0);
}`;
const skyVertex = `
attribute vec2 aPosition;
varying mediump vec2 vScreen;
void main(){vScreen=aPosition; gl_Position=vec4(aPosition,0.999,1.0);}
`;
const skyFragment = `
precision mediump float;
varying mediump vec2 vScreen;
uniform vec4 uView;
uniform vec2 uScale;
uniform vec3 uFog;
uniform vec3 uSky;
uniform float uDusk;
float ridge(float a,float k){
  return 0.5+0.5*(0.55*cos(a*k)+0.28*cos(a*(k+9.0)+1.4)+0.17*cos(a*(k+16.0)-0.8));
}
void main(){
  float up=vScreen.y/uScale.y;
  float side=vScreen.x/uScale.x;
  float f=uView.w+up*uView.z;
  vec3 ray=normalize(vec3(side*uView.y+f*uView.x,up*uView.w-uView.z,f*uView.y-side*uView.x));
  float a=atan(ray.x, ray.z);
  float elevation=ray.y/max(0.01,length(ray.xz));
  vec3 color=mix(uFog,uSky,smoothstep(-0.045,0.20,elevation));
  if (uDusk > 1.5) {
    float curtain=0.16+0.068*sin(3.0*a+0.40)+0.030*sin(7.0*a-0.6);
    float d=elevation-curtain;
    float mint=(1.0-smoothstep(0.0,0.076,abs(d)))*(0.63+0.12*cos(24.0*a));
    float violet=(1.0-smoothstep(0.0,0.11,abs(d-0.087)))*0.33;
    color=mix(color,vec3(0.56,0.54,0.76),violet);
    color=mix(color,vec3(0.38,0.81,0.67),mint);
  }
  float sun=distance(ray,normalize(vec3(-0.51,0.135,0.84)));
  color=mix(color,vec3(1.0,0.88,0.68),0.45*(1.0-smoothstep(0.04,0.36,sun)));
  color=mix(color,vec3(1.0,0.97,0.82),1.0-smoothstep(0.032,0.034,sun));
  float zig=abs(fract(a*2.5465+0.23)-0.5)*2.0;
  float peaks=(ridge(a,9.0)*0.10+zig*0.085)-0.08;
  if(elevation<peaks) color=mix(uFog,vec3(0.40,0.64,0.72),0.37);
  if(elevation<ridge(a+1.73,12.0)*0.11-0.064) color=mix(uFog,vec3(0.37,0.65,0.71),0.48);
  if(elevation<ridge(a+3.0,8.0)*0.055-0.09) color=mix(uFog,vec3(0.56,0.77,0.79),0.67);
  if(elevation< -0.11) color=mix(color,vec3(0.70,0.84,0.84),smoothstep(0.11,0.64,-elevation));
  if (uDusk > 0.5 && elevation<peaks) {
    color=mix(uFog,uSky,0.34);
    if(elevation<ridge(a+1.73,12.0)*0.11-0.064) color=mix(uFog,uSky,0.48);
    if(elevation<ridge(a+3.0,8.0)*0.055-0.09) color=mix(uFog,uSky,0.60);
    if(elevation< -0.11) color=mix(color,uSky,smoothstep(0.11,0.64,-elevation)*0.48);
  }
  gl_FragColor=vec4(color,1.0);
}
`;

function program(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const compiled: WebGLShader[] = [];
  const id = gl.createProgram();
  if (!id) return null;
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (shader) {
      compiled.push(shader);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(id, shader);
    }
  }
  gl.linkProgram(id);
  compiled.forEach((shader) => gl.deleteShader(shader));
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
    gl.deleteProgram(id);
    return null;
  }
  return {
    id,
    pos: gl.getAttribLocation(id, "aPosition"),
    color: gl.getAttribLocation(id, "aColor"),
    view: gl.getUniformLocation(id, "uView"),
    scale: gl.getUniformLocation(id, "uScale"),
    fog: gl.getUniformLocation(id, "uFog"),
    sky: gl.getUniformLocation(id, "uSky"),
    dusk: gl.getUniformLocation(id, "uDusk"),
    eye: gl.getUniformLocation(id, "uEye"),
  };
}

function hardware(gl: WebGLRenderingContext): Layer | null {
  const sky = program(gl, skyVertex, skyFragment),
    world = program(gl, worldVertex, worldFragment);
  if (!sky || !world) {
    if (sky) gl.deleteProgram(sky.id);
    if (world) gl.deleteProgram(world.id);
    return null;
  }
  const background = gl.createBuffer(),
    terra = gl.createBuffer(),
    span = gl.createBuffer(),
    actor = gl.createBuffer();
  let uploadedTerrain: Float32Array | undefined,
    uploadedBridge: Float32Array | undefined;
  gl.bindBuffer(gl.ARRAY_BUFFER, background);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  function setView(p: NonNullable<typeof world>, c: Camera, stage: Stage) {
    gl.useProgram(p.id);
    gl.uniform4f(
      p.view,
      c.sine,
      c.cosine,
      Math.sin(c.pitch),
      Math.cos(c.pitch),
    );
    gl.uniform2f(p.scale, (c.focal * 2) / c.w, (c.focal * 2) / c.h);
    gl.uniform3fv(p.fog, rgb(PALETTE[stage.biome].horizon));
  }
  return {
    draw(c, stage, terrain, bridges, actors) {
      gl.viewport(0, 0, c.w, c.h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      setView(sky, c, stage);
      gl.uniform3fv(sky.sky, rgb(PALETTE[stage.biome].sky));
      const skyStyle = PALETTE[stage.biome].skyStyle;
      gl.uniform1f(sky.dusk, skyStyle === "aurora" ? 2 : skyStyle ? 1 : 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, background);
      gl.disableVertexAttribArray(world.color);
      gl.enableVertexAttribArray(sky.pos);
      gl.vertexAttribPointer(sky.pos, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      setView(world, c, stage);
      gl.uniform3f(world.eye, c.x, c.y, c.z);
      gl.enableVertexAttribArray(world.pos);
      gl.enableVertexAttribArray(world.color);
      function batch(
        buffer: WebGLBuffer | null,
        data: Float32Array,
        upload: boolean,
        usage: number,
      ) {
        if (!data.length) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        if (upload) gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        gl.vertexAttribPointer(world!.pos, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(world!.color, 3, gl.FLOAT, false, 24, 12);
        gl.drawArrays(gl.TRIANGLES, 0, data.length / 6);
      }
      batch(terra, terrain, uploadedTerrain !== terrain, gl.STATIC_DRAW);
      batch(span, bridges, uploadedBridge !== bridges, gl.STATIC_DRAW);
      batch(actor, actors, true, gl.DYNAMIC_DRAW);
      uploadedTerrain = terrain;
      uploadedBridge = bridges;
    },
    dispose() {
      for (const buffer of [background, terra, span, actor])
        gl.deleteBuffer(buffer);
      gl.deleteProgram(sky.id);
      gl.deleteProgram(world.id);
    },
  };
}

export function createSkyRenderer(
  canvas: HTMLCanvasElement,
): SkyRenderer | null {
  const gl =
    typeof WebGLRenderingContext === "undefined"
      ? null
      : canvas.getContext("webgl", {
          alpha: false,
          antialias: true,
          depth: true,
          powerPreference: "low-power",
        });
  let spare: HTMLCanvasElement | null = null;
  function releaseOverlay() {
    spare?.remove();
    spare = null;
  }
  function fallback() {
    if (gl && !spare) {
      // A canvas that already owns a WebGL context cannot switch to 2D.
      // Keep the React-owned canvas for input and overlay a fresh drawing surface.
      spare = document.createElement("canvas");
      spare.className = canvas.className;
      spare.style.cssText = canvas.style.cssText;
      spare.style.position = "absolute";
      spare.style.pointerEvents = "none";
      spare.setAttribute("aria-hidden", "true");
      canvas.after(spare);
    }
    const ctx = (spare ?? canvas).getContext("2d", { alpha: false });
    return ctx ? software(ctx) : null;
  }
  let layer = (gl ? hardware(gl) : null) ?? fallback();
  if (!layer) {
    releaseOverlay();
    return null;
  }

  let finaleStartedAt: number | undefined;
  let currentStage: Stage | undefined,
    built = -1,
    lastTime = -1,
    focusY = 0,
    flightFrame = 0,
    cameraReach = 6;
  let terrain: Float32Array = new Float32Array(),
    bridges: Float32Array = new Float32Array();
  // GPU resources cease to exist after a backgrounded mobile browser loses its context.
  const onLost = (event: Event) => {
    event.preventDefault();
    layer?.dispose();
    layer = fallback();
  };
  const onRestored = () => {
    const restored = gl && hardware(gl);
    if (restored) {
      layer?.dispose();
      layer = restored;
      releaseOverlay();
    }
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  return {
    draw(world, yaw, time) {
      if (!layer || !canvas.width || !canvas.height) return;
      if (
        spare &&
        (spare.width !== canvas.width || spare.height !== canvas.height)
      ) {
        spare.width = canvas.width;
        spare.height = canvas.height;
      }
      const stageChanged = currentStage !== world.stage;
      if (
        (world.stage.biome === "chime" ||
          world.stage.biome === "post" ||
          world.stage.biome === "kelp" ||
          world.stage.biome === "falls" ||
          world.stage.biome === "phosphor") &&
        world.storyDone.every(Boolean)
      ) {
        // Keep a restored journey's animals and letters in their final positions.
        if (stageChanged || time < lastTime) finaleStartedAt = time - 30;
        else finaleStartedAt ??= time;
      } else finaleStartedAt = undefined;
      if (stageChanged) {
        currentStage = world.stage;
        terrain = new Float32Array(scenery(world.stage));
        built = -1;
      }
      if (built !== world.built) {
        built = world.built;
        const mesh: Mesh = [];
        world.stage.bridge.slice(0, built).forEach((b) => bridgeMesh(mesh, b));
        bridges = new Float32Array(mesh);
      }
      const p = world.player,
        w = canvas.width,
        h = canvas.height;
      const dt = Math.min(0.12, Math.max(0, time - lastTime));
      if (
        stageChanged ||
        lastTime < 0 ||
        time < lastTime ||
        Math.abs(focusY - p.y) > 4
      )
        focusY = p.y;
      else
        focusY +=
          (p.y - focusY) * (1 - Math.exp(-Math.min(0.12, time - lastTime) * 6));
      lastTime = time;
      const sine = Math.sin(yaw),
        cosine = Math.cos(yaw);
      const airFrame = p.flying ? 1 : p.gliding ? 0.65 : p.climbing ? 0.24 : 0;
      flightFrame = stageChanged
        ? airFrame
        : flightFrame + (airFrame - flightFrame) * (1 - Math.exp(-dt * 6));
      const towerFinale = world.stage.biome === "phosphor";
      let finaleView = 0;
      if (
        (world.stage.biome === "post" || towerFinale) &&
        finaleStartedAt !== undefined
      ) {
        const beacon = world.stage.beacon;
        const dx = beacon.x - p.x,
          dz = beacon.z - p.z;
        const targetX = dx + (towerFinale ? 3.75 : 0),
          targetZ = dz + 8.1;
        const alignment =
          (sine * targetX + cosine * targetZ) /
          (Math.hypot(targetX, targetZ) || 1);
        const facing = Math.min(1, Math.max(0, (alignment - 0.67) / 0.27));
        const approach = Math.min(
          1,
          Math.max(0, (21 - Math.hypot(dx, dz)) / 12),
        );
        const elapsed = time - finaleStartedAt;
        const reveal = towerFinale ? elapsed : (elapsed - 3) / 5;
        finaleView = approach * facing * Math.min(1, Math.max(0, reveal));
      }
      // Keep the bear and the completed landmark in the gap between the mobile controls.
      const towerPullback = w > h ? 2.95 : 1.65;
      const towerTilt = w > h ? 0.191 : 0.113;
      const requested =
        (w < h ? 6.25 : 5.95) +
        flightFrame * 1.2 +
        finaleView * (towerFinale ? towerPullback : w > h ? 4.25 : 1.55);
      const eyeHeight = 3.7 + flightFrame * 0.72;
      let clear = requested;
      // When orbiting a climb, shorten the camera arm before it enters the wall.
      for (const wall of world.stage.walls) {
        for (let step = 1; step <= 12; step++) {
          const distance = (requested * step) / 12;
          const x = p.x - sine * distance,
            z = p.z - cosine * distance;
          const y = p.y + 1 + ((focusY + eyeHeight - p.y - 1) * step) / 12;
          if (
            y < wall.y + 0.16 &&
            y > wall.y - wall.h &&
            Math.abs(x - wall.x) < wall.w / 2 + 0.1 &&
            Math.abs(z - wall.z) < wall.d / 2 + 0.1
          ) {
            clear = Math.min(clear, Math.max(0.2, distance - requested / 12));
            break;
          }
        }
      }
      cameraReach =
        stageChanged || cameraReach > clear
          ? clear
          : cameraReach + (clear - cameraReach) * (1 - Math.exp(-dt * 8));
      const behind = cameraReach,
        retracted = 1 - behind / requested;
      const camera: Camera = {
        x: p.x - sine * behind,
        y: focusY + eyeHeight,
        z: p.z - cosine * behind,
        sine,
        cosine,
        pitch:
          0.31 +
          0.07 * flightFrame +
          retracted * 1.08 -
          finaleView * (towerFinale ? towerTilt : w > h ? 0.405 : 0.235),
        focal: Math.min(h * 0.88, w * 1.14),
        w,
        h,
      };
      layer.draw(
        camera,
        world.stage,
        terrain,
        bridges,
        new Float32Array(
          movingWorld(
            world,
            time,
            yaw,
            finaleStartedAt === undefined ? 0 : time - finaleStartedAt,
          ),
        ),
      );
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      layer?.dispose();
      releaseOverlay();
    },
  };
}
