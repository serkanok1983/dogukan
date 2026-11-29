"use client";
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  type PointerEvent as ReactPointer,
} from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { haptic } from "@/lib/haptics";
import { sounds } from "@/lib/sounds";
import { createSceneLayer, type Layer } from "../sky/sceneLayer";
import { skySound } from "../sky/skySounds";
import { box, type Mesh } from "../sky/geometry";
import {
  cellAt,
  eye,
  jump,
  poseOf,
  sight,
  spawnWalker,
  stepWalker,
  trailScene,
  workAtSight,
} from "./trail";
import {
  plans,
  portal,
  type Blueprint,
  type Tool,
  type Valley,
} from "./valley";
import {
  targetFrame,
  timberBricks,
  trailTheme,
  valleyLandscape,
} from "./trailMesh";

type Props = {
  world: Valley;
  running: boolean;
  plan: Blueprint;
  onMap: () => void;
  onPlans: () => void;
  onAction: (next: Valley, say: string, tool: Tool, id: number) => void;
  onPose: (next: Valley) => void;
  onVoyage: () => void;
  onForest: () => void;
};
const labels = {
  grass: "Çimen",
  sand: "Kum",
  rock: "Kaya",
  ore: "Mavi kristal",
  tree: "Ağaç",
  quarry: "Taş ocağı",
  bridge: "Köprü",
  workshop: "Atölye",
  crane: "Vinç",
  stairs: "Merdiven",
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function Pickaxe() {
  return (
    <svg aria-hidden="true" viewBox="0 0 180 180" className="gf-valley-pick">
      <path fill="#95663e" d="m48 151 12 10 62-107-13-9z" />
      <path fill="#d3a565" d="m48 151 5 2 61-106-5-3z" />
      <path
        fill="#384e50"
        d="M55 36 80 24l41 10 24 17 14 31-18-20-26-11-27-8-34 8z"
      />
      <path
        fill="#72a3a3"
        d="m54 37 24-17 45 10 25 23 11 29-20-30-23-10-36-9z"
      />
      <path fill="#b5d4c2" d="m54 37 24-17 45 10 17 15-24-9-37-10z" />
      <path fill="#865e40" d="m102 38 12 4-5 16-11-5z" />
      <path fill="#dec389" d="m105 37 12 5-2 5-12-5z" />
      <path fill="#653f32" d="m53 123 22 6-6 21 13 13-19 17H31l8-31z" />
      <path fill="#d7a675" d="m41 125 14-12 18 4 7 12-11 11-14-6-10 14-12-8z" />
      <path fill="#47766f" d="m27 139 24 8 17 24-7 9H10z" />
      <path fill="#88a597" d="m27 139 22 7 4 8-31-9z" />
    </svg>
  );
}

export function ValleyTrail({
  world,
  running,
  plan,
  onMap,
  onPlans,
  onAction,
  onPose,
  onVoyage,
  onForest,
}: Props) {
  const { cells, bricks, level, won, crystals } = world;
  const terrain = useMemo(
    () => valleyLandscape({ cells, level, won, crystals }),
    [cells, level, won, crystals],
  );
  const building = useMemo(() => timberBricks({ bricks }), [bricks]);
  const scene = useMemo(() => trailScene({ cells, bricks }), [cells, bricks]);
  const canvas = useRef<HTMLCanvasElement>(null),
    layer = useRef<Layer | null>(null),
    stick = useRef<HTMLButtonElement>(null);
  const jumpButton = useRef<HTMLButtonElement>(null);
  const dockButton = useRef<HTMLButtonElement>(null);
  const target = useRef<HTMLSpanElement>(null),
    hand = useRef<HTMLDivElement>(null);
  const p = useRef(spawnWalker(world, scene)),
    current = useRef(world),
    collision = useRef(scene);
  useEffect(() => {
    current.current = world;
    collision.current = scene;
  }, [world, scene]);
  const control = useRef({
    side: 0,
    ahead: 0,
    stick: -1,
    look: -1,
    sx: 0,
    sy: 0,
    lx: 0,
    ly: 0,
    drag: 0,
    action: -1,
  });
  const keys = useRef(new Set<string>()),
    held = useRef<"dig" | "build" | null>(null),
    repeat = useRef(0);
  const currentTool = useRef<"dig" | "build">("dig"),
    swing = useRef(0),
    lastPose = useRef(0),
    reduced = useRef(false);
  const chips = useRef<{
    x: number;
    y: number;
    z: number;
    ink: string;
    age: number;
  } | null>(null);
  function save() {
    const w = current.current,
      a = p.current,
      id = cellAt(a.x, a.z);
    if (!a.grounded || !running || (w.won && !w.freeBuild)) return;
    const pilot = w.cells[id]?.h ? id : w.pilot;
    const old = w.explorer;
    if (
      pilot === w.pilot &&
      old &&
      Math.abs((old.y ?? a.y) - a.y) < 0.035 &&
      Math.abs(old.x - a.x) < 0.035 &&
      Math.abs(old.z - a.z) < 0.035 &&
      Math.abs(old.yaw - a.yaw) < 0.015 &&
      Math.abs(old.pitch - a.pitch) < 0.015
    )
      return;
    const lit = id === portal && w.crystals === 2 && !w.won;
    const next = {
      ...w,
      pilot,
      explorer: poseOf(a),
      won: w.won || lit,
      moves: w.moves + Number(w.pilot !== pilot),
    };
    current.current = next;
    if (lit) onAction(next, "İki kristal feneri yaktı.", "walk", id);
    else onPose(next);
  }
  function clear() {
    p.current.vx = 0;
    p.current.vz = 0;
    keys.current.clear();
    currentTool.current = held.current ?? currentTool.current;
    Object.assign(control.current, {
      side: 0,
      ahead: 0,
      stick: -1,
      look: -1,
      action: -1,
    });
    held.current = null;
    stick.current?.style.removeProperty("--pad-x");
    stick.current?.style.removeProperty("--pad-y");
  }
  function perform(which: "dig" | "build") {
    if (!running) return;
    const w = current.current,
      actor = p.current;
    const hit = sight(w, collision.current, actor);
    const result = workAtSight(w, collision.current, actor, hit, which, plan);
    const next =
      result.world === w ? w : { ...result.world, explorer: poseOf(actor) };
    if (next !== w) {
      current.current = next;
      collision.current = trailScene(next);
      if (hit)
        chips.current = {
          x: hit.point[0],
          y: hit.point[1],
          z: hit.point[2],
          ink:
            which === "build"
              ? "#ebc180"
              : hit.solid.brick
                ? "#d7a96d"
                : next.crystals > w.crystals
                  ? "#9bfff1"
                  : "#bab18a",
          age: 0,
        };
    }
    currentTool.current = which;
    swing.current = 1;
    onAction(next, result.say, which, hit?.solid.id ?? -1);
  }
  function leap() {
    if (running && jump(p.current)) {
      sounds.jump();
      haptic("tick");
    }
  }
  function draw() {
    const el = canvas.current,
      renderer = layer.current;
    if (!el || !renderer) return;
    const w = el.width,
      h = el.height,
      a = p.current,
      hit = sight(current.current, collision.current, a);
    if (jumpButton.current) jumpButton.current.disabled = !a.grounded;
    if (dockButton.current) {
      const near = a.z >= 2.0 && a.z < 8.1 && a.x >= 15.0;
      const open =
        near &&
        (current.current.won ||
          Object.keys(current.current.islands ?? {}).length > 0);
      dockButton.current.hidden = !open;
    }
    const label = hit
      ? hit.solid.fixture
        ? "İskele"
        : hit.solid.brick
          ? "Yapı bloğu"
          : hit.solid.id === portal
            ? "Fener"
            : hit.solid.water
              ? "Su"
              : labels[current.current.cells[hit.solid.id].cap]
      : "";
    if (target.current && target.current.textContent !== label)
      target.current.textContent = label;
    const dynamic: Mesh = targetFrame(
      hit,
      currentTool.current === "build" && plan === "block",
    );
    const chip = chips.current;
    if (chip && !reduced.current) {
      for (let i = 0; i < 11; i++) {
        const t = chip.age,
          s = 0.098 * (1 - t / 0.45),
          angle = i * 2.399;
        box(
          dynamic,
          chip.x + Math.cos(angle) * t * (0.9 + (i % 4) * 0.25),
          chip.y + t * (1.95 + (i % 3) * 0.42) - 6 * t * t,
          chip.z + Math.sin(angle) * t * (0.9 + (i % 4) * 0.25),
          s,
          s,
          s,
          chip.ink === "#9bfff1" && i % 2 === 0 ? "#ffe694" : chip.ink,
        );
      }
    }
    const strikeKick = reduced.current ? 0 : Math.sin(swing.current * Math.PI) * 0.016;
    renderer.draw(
      {
        x: a.x,
        y: eye(a),
        z: a.z,
        sine: Math.sin(a.yaw),
        cosine: Math.cos(a.yaw),
        pitch: a.pitch + strikeKick,
        focal: Math.min(h * 0.83, w * 0.99),
        w,
        h,
      },
      trailTheme(level),
      terrain,
      building,
      new Float32Array(dynamic),
    );
    if (hand.current) {
      hand.current.dataset.tool = currentTool.current;
      const bob = reduced.current
        ? 0
        : Math.sin(a.bob * 3.4) * Math.min(2.6, Math.hypot(a.vx, a.vz) * 0.55);
      const strike = Math.sin(swing.current * Math.PI);
      hand.current.style.transform = `translate(${(-9 * strike).toFixed(1)}px,${(bob + 12 * strike).toFixed(1)}px) rotate(${(reduced.current ? 0 : -20 * strike).toFixed(1)}deg)`;
    }
  }
  const paint = useEffectEvent(draw);
  const resetInput = useEffectEvent(() => {
    save();
    clear();
  });
  const keyboard = useEffectEvent((e: KeyboardEvent) => {
    const code = e.code;
    if (
      !running ||
      ![
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "KeyR",
        "KeyF",
        "Space",
        "KeyE",
        "KeyQ",
      ].includes(code) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (
      code === "Space" &&
      (e.target as HTMLElement)?.closest("button") &&
      document.activeElement !== stick.current
    )
      return;
    e.preventDefault();
    if (e.type === "keyup") {
      keys.current.delete(code);
      return;
    }
    keys.current.add(code);
    if (e.repeat) return;
    if (code === "Space") leap();
    if (code === "KeyE") perform("dig");
    if (code === "KeyQ") perform("build");
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    layer.current = createSceneLayer(el);
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const size = () => {
      const d = Math.min(
        window.devicePixelRatio || 1,
        1.6,
        900 / Math.max(1, el.clientWidth),
      );
      el.width = Math.max(1, Math.round(el.clientWidth * d));
      el.height = Math.max(1, Math.round(el.clientHeight * d));
      reduced.current = pref.matches;
      paint();
    };
    const observer = new ResizeObserver(size);
    observer.observe(el);
    size();
    const hide = () => {
      if (document.hidden) resetInput();
    };
    window.addEventListener("keydown", keyboard);
    window.addEventListener("keyup", keyboard);
    window.addEventListener("blur", resetInput);
    window.addEventListener("pagehide", resetInput);
    document.addEventListener("visibilitychange", hide);
    pref.addEventListener("change", size);
    return () => {
      observer.disconnect();
      pref.removeEventListener("change", size);
      layer.current?.dispose();
      layer.current = null;
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("keyup", keyboard);
      window.removeEventListener("blur", resetInput);
      window.removeEventListener("pagehide", resetInput);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (!running) clear();
    paint();
  }, [running, terrain, building]);
  useGameLoop(running, (frames, now) => {
    const dt = frames / 60,
      c = control.current,
      k = keys.current,
      a = p.current;
    a.yaw +=
      (Number(k.has("ArrowRight")) - Number(k.has("ArrowLeft"))) * dt * 1.95;
    a.pitch = clamp(
      a.pitch + (Number(k.has("KeyF")) - Number(k.has("KeyR"))) * dt * 1.45,
      -0.92,
      1.2,
    );
    const wasGround = a.grounded;
    const event = stepWalker(
      current.current,
      collision.current,
      a,
      c.side + Number(k.has("KeyD")) - Number(k.has("KeyA")),
      c.ahead +
        Number(k.has("KeyW") || k.has("ArrowUp")) -
        Number(k.has("KeyS") || k.has("ArrowDown")),
      dt,
    );
    if (event === "splash") {
      sounds.pop();
      onAction(
        current.current,
        "Kıyıya döndün. Suyu geçmek için köprü kur.",
        "walk",
        -1,
      );
    } else if (!wasGround && a.grounded) skySound("land");
    swing.current = Math.max(0, swing.current - dt * 3.8);
    if (chips.current) {
      chips.current.age += dt;
      if (chips.current.age >= 0.43) chips.current = null;
    }
    if (held.current && (repeat.current -= dt) <= 0) {
      perform(held.current);
      repeat.current = 0.46;
    }
    if (
      now - lastPose.current > 420 ||
      (a.grounded && current.current.pilot !== cellAt(a.x, a.z))
    ) {
      save();
      lastPose.current = now;
    }
    draw();
  });
  function dragPad(e: ReactPointer<HTMLButtonElement>) {
    const c = control.current;
    if (c.stick !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect(),
      radius = r.width * 0.36;
    const dx = (e.clientX - r.left - r.width / 2) / radius,
      dy = (r.top + r.height / 2 - e.clientY) / radius,
      mag = Math.max(1, Math.hypot(dx, dy));
    c.side = dx / mag;
    c.ahead = dy / mag;
    e.currentTarget.style.setProperty("--pad-x", c.side * radius * 0.72 + "px");
    e.currentTarget.style.setProperty(
      "--pad-y",
      -c.ahead * radius * 0.72 + "px",
    );
  }
  function dropPad(e: ReactPointer<HTMLButtonElement>) {
    const c = control.current;
    if (c.stick !== e.pointerId) return;
    c.stick = -1;
    c.ahead = c.side = 0;
    e.currentTarget.style.removeProperty("--pad-x");
    e.currentTarget.style.removeProperty("--pad-y");
    save();
  }
  function releaseLook(e: ReactPointer<HTMLCanvasElement>, mayAct: boolean) {
    const c = control.current;
    if (c.look !== e.pointerId) return;
    c.look = -1;
    if (mayAct && c.drag < 5) {
      const rect = e.currentTarget.getBoundingClientRect(),
        f = Math.min(rect.height * 0.83, rect.width * 0.99),
        a = p.current;
      const side = (e.clientX - rect.left - rect.width / 2) / f,
        up = (rect.top + rect.height / 2 - e.clientY) / f;
      const forward = Math.cos(a.pitch) + up * Math.sin(a.pitch),
        vertical = up * Math.cos(a.pitch) - Math.sin(a.pitch);
      a.yaw += Math.atan2(side, forward);
      a.pitch = clamp(
        Math.atan2(-vertical, Math.hypot(side, forward)),
        -0.92,
        1.2,
      );
      perform(currentTool.current);
    }
    save();
  }
  function actionButton(which: "dig" | "build", name: string, icon: string) {
    return (
      <button
        aria-label={name}
        title={which === "build" ? plans[plan].name : undefined}
        className={"gf-valley-action-" + which}
        type="button"
        onPointerDown={(e) => {
          if (!running || control.current.action !== -1) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          control.current.action = e.pointerId;
          held.current = which;
          repeat.current = 0.54;
          perform(which);
        }}
        onLostPointerCapture={(e) => {
          if (control.current.action === e.pointerId) {
            held.current = null;
            control.current.action = -1;
          }
        }}
        onPointerCancel={(e) => {
          if (control.current.action === e.pointerId) {
            held.current = null;
            control.current.action = -1;
          }
        }}
        onPointerUp={(e) => {
          if (control.current.action === e.pointerId) {
            held.current = null;
            control.current.action = -1;
          }
        }}
        onClick={(e) => {
          if (e.detail === 0) perform(which);
        }}
      >
        <i aria-hidden>{icon}</i>
        {name}
      </button>
    );
  }
  return (
    <div className="gf-valley-explore">
      <canvas
        aria-label="Vadiye bak. Ekranı sürükleyerek etrafına dön."
        tabIndex={0}
        ref={canvas}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          const c = control.current;
          if (!running || c.look !== -1 || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          Object.assign(c, {
            look: e.pointerId,
            lx: e.clientX,
            ly: e.clientY,
            drag: 0,
          });
        }}
        onPointerMove={(e) => {
          const c = control.current;
          if (c.look !== e.pointerId || !running) return;
          const dx = e.clientX - c.lx,
            dy = e.clientY - c.ly;
          c.drag += Math.abs(dx) + Math.abs(dy);
          p.current.yaw += dx * 0.008;
          p.current.pitch = clamp(p.current.pitch + dy * 0.006, -0.92, 1.2);
          c.lx = e.clientX;
          c.ly = e.clientY;
        }}
        onPointerUp={(e) => releaseLook(e, true)}
        onPointerCancel={(e) => releaseLook(e, false)}
        onLostPointerCapture={(e) => releaseLook(e, false)}
      />
      <div aria-hidden className="gf-valley-hand" ref={hand}>
        <Pickaxe />
        <svg
          viewBox="0 0 180 180"
          aria-hidden="true"
          className="gf-valley-hand-block"
        >
          <path fill="#95704c" d="m48 68 50 19v62l-50-22z" />
          <path fill="#b78857" d="m98 87 43-29v66l-43 25z" />
          <path fill="#dcaf74" d="m48 68 42-29 51 19-43 29z" />
          <path
            fill="none"
            stroke="#896348"
            strokeWidth="3"
            d="m49 84 49 19 42-28m-91 29 49 20 42-26"
          />
          <path fill="#dca778" d="m114 133 23-16 11 6-9 28-23 5-17-10z" />
          <path fill="#416b61" d="m121 150 21-14 28 44h-44l-15-25z" />
        </svg>
      </div>
      <div className="gf-valley-sight" aria-hidden>
        +
      </div>
      <span className="gf-valley-target" ref={target} />
      <button
        type="button"
        ref={dockButton}
        hidden
        className="gf-valley-board"
        onClick={() => {
          save();
          onVoyage();
        }}
      >
        ⛵ İskele
      </button>
      <div className="gf-valley-trail-nav">
        <button
          type="button"
          onClick={() => {
            save();
            onMap();
          }}
          aria-label="Üstten bak"
        >
          <i aria-hidden>▦</i>Harita
        </button>
        <button type="button" aria-label="Orman Vadisi’ne git" onClick={() => { save(); onForest(); }}>
          <i aria-hidden>🌲</i>Orman
        </button>
        <button
          type="button"
          onClick={() => {
            save();
            onPlans();
          }}
          aria-label="Yapı planları"
        >
          <i aria-hidden>▤</i>Planlar
        </button>
      </div>
      <button
        className="gf-valley-stick"
        type="button"
        ref={stick}
        aria-label="Hareket çubuğu"
        onPointerDown={(e) => {
          if (!running || control.current.stick !== -1) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          control.current.stick = e.pointerId;
          dragPad(e);
        }}
        onPointerMove={dragPad}
        onPointerUp={dropPad}
        onPointerCancel={dropPad}
        onLostPointerCapture={dropPad}
      >
        <i aria-hidden />
      </button>
      <div className="gf-valley-tools gf-valley-trail-tools">
        <button
          type="button"
          ref={jumpButton}
          className="gf-valley-leap"
          aria-label="Zıpla"
          onPointerDown={leap}
          onClick={(e) => {
            if (e.detail === 0) leap();
          }}
        >
          <i aria-hidden>⇧</i>Zıpla
        </button>
        {actionButton("dig", "Kaz", "⛏")}
        {actionButton("build", "Kur", "▰")}
      </div>
    </div>
  );
}
