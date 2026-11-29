"use client";

import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type PointerEvent as Pointer,
} from "react";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameLoop } from "@/hooks/useGameLoop";
import { getPlayerId } from "@/lib/auth";
import { useGameBoot } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { frontierKey, readJSON, writeJSON } from "@/lib/storage";
import { createSceneLayer, type Layer } from "../../sky/sceneLayer";
import { box, type Mesh, type Point } from "../../sky/geometry";
import { playFrontierSound } from "./audio";
import {
  PARTS,
  freshFrontier,
  restoreFrontier,
  harvest,
  harvestInfo,
  makeTool,
  placePart,
  removePart,
  toggleDoor,
  type CraftResult,
  type FrontierState,
  type ToolId,
} from "./craft";
import {
  aimAt,
  buildCell,
  createScene,
  createWalker,
  eye,
  jumpWalker,
  nearbyResource,
  playerIntersects,
  poseOf,
  updateWalker,
  type Hit,
  type Pose,
} from "./movement";
import { FOREST_THEME, landscapeMesh, objectMesh, targetMesh } from "./scenery";
import { groundAt, type Part, type ResourceKind } from "./terrain";
import FrontierBook, {
  DESTINATIONS,
  locate,
  type BuildMode,
  type Destination,
} from "./FrontierBook";
import FrontierHand from "./FrontierHand";
import "./frontier.css";

const resources: Record<ResourceKind, string> = {
  tree: "Çam ağacı",
  stone: "Kaya",
  copper: "Bakır damarı",
  iron: "Demir damarı",
};
const edges = ["Kuzey", "Doğu", "Güney", "Batı"];
const clamp = (v: number, low: number, high: number) =>
  Math.max(low, Math.min(high, v));
const empty = new Float32Array();
const controls = () => ({
  stick: -1,
  look: -1,
  action: -1,
  held: "",
  repeat: 0,
  dx: 0,
  dy: 0,
  lx: 0,
  ly: 0,
  drag: 0,
});
function equipment(
  hit: Hit | null,
  world: FrontierState,
  mode: BuildMode,
): ToolId | "hand" | "piece" {
  if (mode && mode !== "remove") return "piece";
  const mining = hit?.kind === "resource" && hit.node.kind !== "tree";
  const choices: ToolId[] = mining
    ? ["copperPick", "pick"]
    : ["ironAxe", "axe"];
  return choices.find((t) => world.tools.includes(t)) ?? "hand";
}
function label(el: HTMLElement | null, value: string) {
  if (el && el.textContent !== value) el.textContent = value;
}
function goalHint(world: FrontierState) {
  if (!world.depleted.length)
    return "Ağaca dokun veya Kes düğmesini basılı tut.";
  if (!world.tools.length)
    return world.bag.stone
      ? "Çantayı aç. Odun ve taşla bir alet yap."
      : "Haritadan taş ocağını bul.";
  if (!world.parts.length) return "Ev kurmak için haritadan arsayı bul.";
  return "Çantadan yeni bir parça seçebilirsin.";
}
function touchAim(
  e: Pointer<HTMLCanvasElement>,
  p: ReturnType<typeof createWalker>,
) {
  const r = e.currentTarget.getBoundingClientRect(),
    f = Math.min(r.height * 0.83, r.width * 0.99);
  const side = (e.clientX - r.left - r.width / 2) / f,
    up = (r.top + r.height / 2 - e.clientY) / f;
  const forward = Math.cos(p.pitch) + up * Math.sin(p.pitch),
    vertical = up * Math.cos(p.pitch) - Math.sin(p.pitch);
  p.yaw += Math.atan2(side, forward);
  p.pitch = clamp(
    Math.atan2(-vertical, Math.hypot(side, forward)),
    -1.22,
    1.29,
  );
}
export default function FrontierGame({ onCoast }: { onCoast: () => void }) {
  const active = useGameRunning();
  const [world, setWorld] = useState(freshFrontier),
    [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<"bag" | "map" | null>(null),
    [mode, setMode] = useState<BuildMode>(null),
    [rotation, setRotation] = useState<Part["rotation"]>(0);
  const [notice, setNotice] = useState(""),
    [guide, setGuide] = useState<Destination | null>(null),
    [handTool, setHandTool] = useState<ReturnType<typeof equipment>>("hand");
  const playing = ready && active && !panel;
  const current = useRef(world),
    walker = useRef(createWalker()),
    live = useRef(false);
  const store = useRef<string | null>(null),
    lastPose = useRef(""),
    poseTimer = useRef(0);
  const scene = useMemo(
    () => createScene(new Set(world.depleted), world.parts),
    [world.depleted, world.parts],
  );
  const objects = useMemo(() => objectMesh(scene), [scene]);
  const layer = useRef<Layer | null>(null),
    land = useRef<Float32Array>(empty),
    reduced = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    stick = useRef<HTMLButtonElement>(null),
    hand = useRef<HTMLDivElement>(null),
    target = useRef<HTMLSpanElement>(null),
    actionText = useRef<HTMLElement>(null),
    actionIcon = useRef<HTMLElement>(null),
    meter = useRef<HTMLSpanElement>(null);
  const arrow = useRef<HTMLElement>(null),
    distance = useRef<HTMLElement>(null);
  const keys = useRef(new Set<string>()),
    input = useRef(controls()),
    swing = useRef(0),
    chips = useRef<{ point: Point; t: number; color: string; big: boolean } | null>(null);
  const viewed = useRef<ReturnType<typeof equipment>>("hand");
  const outline = useRef<{ key: string; mesh: Float32Array }>({
    key: "",
    mesh: empty,
  });
  const [bookPose, setBookPose] = useState<Pose>({
    x: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
  });
  useGameBoot(() => {
    const id = getPlayerId();
    store.current = id ? frontierKey(id) : null;
    const save = store.current
      ? readJSON<{ world?: unknown; pose?: Pose } | null>(store.current, null)
      : null;
    const next = restoreFrontier(save?.world);
    walker.current = createWalker(
      save?.pose,
      createScene(new Set(next.depleted), next.parts),
    );
    current.current = next;
    live.current = true;
    setWorld(next);
    setReady(true);
  });
  function persist(force = false) {
    if (!live.current || !store.current) return;
    const pose = poseOf(walker.current),
      key = JSON.stringify(pose);
    if (!force && lastPose.current === key) return;
    lastPose.current = key;
    writeJSON(store.current, { world: current.current, pose });
  }
  function clear() {
    input.current = controls();
    keys.current.clear();
    walker.current.vx = walker.current.vz = 0;
    stick.current?.style.removeProperty("--dx");
    stick.current?.style.removeProperty("--dy");
  }
  function open(page: "bag" | "map") {
    if (!playing) return;
    setBookPose(poseOf(walker.current));
    persist();
    clear();
    setNotice("");
    setPanel(page);
  }
  function close() {
    clear();
    setPanel(null);
    setNotice("");
  }
  function commit(
    result: CraftResult,
    sound: Parameters<typeof playFrontierSound>[0],
    point?: Point,
  ) {
    if (current.current !== result.state) {
      current.current = result.state;
      setWorld(result.state);
      persist(true);
    }
    setNotice(result.message);
    playFrontierSound(result.ok ? sound : "blocked");
    if (result.ok) {
      haptic(
        result.event === "strike"
          ? "tick"
          : sound === "craft" || sound === "build"
            ? "win"
            : "hit",
      );
      if (point)
        chips.current = {
          point,
          t: 0,
          big: result.event !== "strike",
          color:
            sound === "wood" || sound === "build"
              ? "#e5b376"
              : sound === "ore"
                ? "#e49153"
                : "#a9babc",
        };
    }
    return result;
  }
  function sight(assist: boolean) {
    const hit = aimAt(walker.current, scene);
    return assist && (!hit || hit.kind === "ground")
      ? (nearbyResource(walker.current, scene) ?? hit)
      : hit;
  }
  function plan(): Part | null {
    if (!mode || mode === "remove") return null;
    const cell = buildCell(walker.current, scene);
    return cell ? { ...cell, kind: mode, rotation } : null;
  }
  function act() {
    if (!playing) return;
    const p = walker.current,
      w = current.current,
      hit = sight(!mode);
    swing.current = 1;
    if (mode === "remove") {
      if (hit?.kind === "part")
        commit(removePart(w, hit.part), "remove", hit.point);
      else setNotice("Sökülecek parçaya bak.");
    } else if (mode) {
      const piece = plan();
      if (!piece) setNotice("Haritada ev arsasını seç. Düz toprağa bak.");
      else if (playerIntersects(p, piece))
        setNotice("Bir adım çekil. Parça burada duracak.");
      else commit(placePart(w, piece), "build", hit?.point);
    } else if (hit?.kind === "part" && hit.part.kind === "door") {
      if (playerIntersects(p, { ...hit.part, open: !hit.part.open }))
        setNotice("Kapının önünden bir adım çekil.");
      else commit(toggleDoor(w, hit.part), "door");
    } else if (hit?.kind === "resource") {
      const result = commit(
        harvest(w, hit.id),
        hit.node.kind === "tree"
          ? "wood"
          : hit.node.kind === "stone"
            ? "stone"
            : "ore",
        hit.point,
      );
      return result.event === "strike" ? hit.id : undefined;
    } else setNotice("Yakındaki bir ağaca, kayaya veya kapıya bak.");
  }
  function leap() {
    if (playing && jumpWalker(walker.current)) {
      playFrontierSound("jump");
      haptic("tick");
    }
  }
  function rotate() {
    setRotation((r) => ((r + 1) % 4) as Part["rotation"]);
    haptic("tick");
  }
  function guideTo(id: Destination) {
    const p = walker.current,
      pos = locate(id, p, current.current),
      d = Math.hypot(pos.x - p.x, pos.z - p.z);
    if (d > 0.05) {
      p.yaw = Math.atan2(pos.x - p.x, pos.z - p.z);
      const up =
        id === "tree"
          ? 1.6
          : id === "plot"
            ? 0.08
            : id === "bridge"
              ? 0.5
              : 0.75;
      p.pitch = clamp(
        Math.atan2(eye(p) - groundAt(pos.x, pos.z) - up, d),
        -0.65,
        0.9,
      );
    }
    setGuide(id);
    close();
    setNotice("Ok ileri bakarken çubuğu yukarı it.");
    persist();
  }
  function draw(dt: number) {
    const el = canvas.current,
      renderer = layer.current;
    if (!el || !renderer) return;
    const p = walker.current,
      hit = sight(!mode),
      piece = plan(),
      w = current.current;
    const name =
      mode && mode !== "remove"
        ? `${PARTS[mode].name}${mode === "floor" || mode === "roof" ? "" : ` · ${edges[rotation]}`}`
        : hit?.kind === "resource"
          ? resources[hit.node.kind]
          : hit?.kind === "part"
            ? PARTS[hit.part.kind].name
            : "";
    label(target.current, name);
    const door = hit?.kind === "part" && hit.part.kind === "door",
      tree = hit?.kind === "resource" && hit.node.kind === "tree";
    label(
      actionText.current,
      mode === "remove"
        ? "Sök"
        : mode
          ? "Yerleştir"
          : door
            ? hit.part.open
              ? "Kapat"
              : "Aç"
            : tree
              ? "Kes"
              : hit?.kind === "resource"
                ? "Kaz"
                : "Topla",
    );
    label(
      actionIcon.current,
      mode === "remove"
        ? "↶"
        : mode
          ? PARTS[mode].icon
          : door
            ? "🚪"
            : tree
              ? "🪓"
              : "⛏",
    );
    const info =
      !mode && hit?.kind === "resource" ? harvestInfo(w, hit.id) : null;
    if (meter.current) {
      meter.current.hidden = !info?.hits;
      meter.current.style.setProperty(
        "--progress",
        `${info ? (100 * info.hits) / info.totalHits : 0}%`,
      );
    }
    if (guide && arrow.current && distance.current) {
      const pos = locate(guide, p, w),
        dx = pos.x - p.x,
        dz = pos.z - p.z;
      arrow.current.style.transform = `rotate(${Math.atan2(dx, dz) - p.yaw}rad)`;
      label(distance.current, `${Math.round(Math.hypot(dx, dz))} m`);
    }
    const tool = equipment(hit, w, mode);
    if (viewed.current !== tool) {
      viewed.current = tool;
      setHandTool(tool);
    }
    const bob = reduced.current
      ? 0
      : Math.sin(p.bob * 3.2) * Math.min(3, Math.hypot(p.vx, p.vz) * 0.55);
    swing.current = Math.max(0, swing.current - dt * 3.6);
    const strike = Math.sin(swing.current * Math.PI);
    if (hand.current)
      hand.current.style.transform = `translate(${-8 * strike}px,${bob + 10 * strike}px) rotate(${reduced.current ? 0 : -21 * strike}deg)`;
    const selection = piece ?? (hit?.kind === "part" ? hit.part : null);
    const key = selection
      ? `${piece ? "build" : "part"}:${selection.kind}:${selection.gx}:${selection.gz}:${selection.rotation}:${selection.open ?? false}`
      : hit?.kind === "resource"
        ? hit.id
        : "";
    if (outline.current.key !== key)
      outline.current = { key, mesh: targetMesh(hit, piece) };
    let moving = outline.current.mesh;
    const bits = chips.current;
    if (bits && !reduced.current) {
      bits.t += dt;
      const maxT = bits.big ? 0.54 : 0.42;
      if (bits.t > maxT) chips.current = null;
      else {
        const mesh: Mesh = [],
          [x, y, z] = bits.point,
          t = bits.t,
          count = bits.big ? 14 : 9;
        for (let i = 0; i < count; i++) {
          const size = (bits.big ? 0.105 : 0.082) * (1 - (t / maxT) * 0.45);
          box(
            mesh,
            x + Math.sin(i * 2.399) * t * (bits.big ? 2.1 : 1.5),
            y + t * (1.7 + (i % 4) * 0.28) - 6 * t * t,
            z + Math.cos(i * 2.399) * t * (bits.big ? 2.1 : 1.5),
            size,
            size * 1.15,
            size,
            bits.big && i % 3 === 0 ? "#ffe58f" : bits.color,
          );
        }
        const combined = new Float32Array(moving.length + mesh.length);
        combined.set(moving);
        combined.set(mesh, moving.length);
        moving = combined;
      }
    }
    const width = el.width,
      height = el.height;
    const cameraKick = reduced.current ? 0 : strike * 0.018;
    renderer.draw(
      {
        x: p.x,
        y: eye(p),
        z: p.z,
        sine: Math.sin(p.yaw),
        cosine: Math.cos(p.yaw),
        pitch: p.pitch + cameraKick,
        focal: Math.min(height * 0.83, width * 0.99),
        w: width,
        h: height,
      },
      FOREST_THEME,
      land.current,
      objects,
      moving,
    );
  }
  const paint = useEffectEvent(() => draw(0));
  const reset = useEffectEvent(() => {
    persist();
    clear();
  });
  const keyboard = useEffectEvent((e: KeyboardEvent) => {
    if (!playing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (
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
        "KeyE",
        "KeyQ",
        "KeyB",
        "KeyM",
        "Space",
      ].includes(e.code)
    )
      return;
    if (e.code === "Space" && (e.target as HTMLElement)?.closest("button"))
      return;
    e.preventDefault();
    if (e.type === "keyup") {
      keys.current.delete(e.code);
      return;
    }
    keys.current.add(e.code);
    if (e.repeat) return;
    if (e.code === "Space") leap();
    else if (e.code === "KeyE") act();
    else if (e.code === "KeyQ" && mode) rotate();
    else if (e.code === "KeyB") open("bag");
    else if (e.code === "KeyM") open("map");
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    land.current = landscapeMesh();
    layer.current = createSceneLayer(el);
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    function size() {
      if (!el) return;
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        1000 / Math.max(el.clientWidth, 1),
      );
      el.width = Math.max(1, Math.round(el.clientWidth * ratio));
      el.height = Math.max(1, Math.round(el.clientHeight * ratio));
      reduced.current = pref.matches;
      paint();
    }
    const resize = new ResizeObserver(size);
    resize.observe(el);
    pref.addEventListener("change", size);
    size();
    const hide = () => {
      if (document.hidden) reset();
    };
    window.addEventListener("keydown", keyboard);
    window.addEventListener("keyup", keyboard);
    window.addEventListener("blur", reset);
    window.addEventListener("pagehide", reset);
    document.addEventListener("visibilitychange", hide);
    return () => {
      reset();
      resize.disconnect();
      pref.removeEventListener("change", size);
      layer.current?.dispose();
      layer.current = null;
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("keyup", keyboard);
      window.removeEventListener("blur", reset);
      window.removeEventListener("pagehide", reset);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (!playing) reset();
    paint();
  }, [playing, objects]);
  useGameLoop(playing, (frames, now) => {
    const p = walker.current,
      k = keys.current,
      c = input.current,
      dt = frames / 60;
    p.yaw +=
      (Number(k.has("ArrowRight")) - Number(k.has("ArrowLeft"))) * dt * 1.95;
    p.pitch = clamp(
      p.pitch + (Number(k.has("KeyF")) - Number(k.has("KeyR"))) * dt * 1.5,
      -1.22,
      1.29,
    );
    updateWalker(
      p,
      {
        forward:
          c.dy +
          Number(k.has("KeyW") || k.has("ArrowUp")) -
          Number(k.has("KeyS") || k.has("ArrowDown")),
        strafe: c.dx + Number(k.has("KeyD")) - Number(k.has("KeyA")),
      },
      dt,
      scene,
    );
    if (c.held && (c.repeat -= dt) <= 0) {
      const hit = sight(true);
      c.held =
        hit?.kind === "resource" && hit.id === c.held ? (act() ?? "") : "";
      c.repeat = current.current.tools.length > 0 ? 0.3 : 0.36;
    }
    if (now - poseTimer.current > 650) {
      persist();
      poseTimer.current = now;
    }
    draw(dt);
  });
  function moveStick(e: Pointer<HTMLButtonElement>) {
    const c = input.current;
    if (c.stick !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect(),
      rad = r.width * 0.37,
      dx = (e.clientX - r.left - r.width / 2) / rad,
      dy = (r.top + r.height / 2 - e.clientY) / rad,
      mag = Math.max(1, Math.hypot(dx, dy));
    c.dx = dx / mag;
    c.dy = dy / mag;
    e.currentTarget.style.setProperty("--dx", c.dx * rad * 0.72 + "px");
    e.currentTarget.style.setProperty("--dy", -c.dy * rad * 0.72 + "px");
  }
  function stopStick(e: Pointer<HTMLButtonElement>) {
    const c = input.current;
    if (c.stick !== e.pointerId) return;
    c.stick = -1;
    c.dx = c.dy = 0;
    e.currentTarget.style.removeProperty("--dx");
    e.currentTarget.style.removeProperty("--dy");
    persist();
  }
  function stopLook(e: Pointer<HTMLCanvasElement>, tap: boolean) {
    const c = input.current;
    if (c.look !== e.pointerId) return;
    c.look = -1;
    if (playing && tap && c.drag < 6) {
      touchAim(e, walker.current);
      act();
    }
    persist();
  }
  function stopAction(e: Pointer<HTMLButtonElement>) {
    const c = input.current;
    if (c.action === e.pointerId) {
      c.action = -1;
      c.held = "";
    }
  }
  return (
    <section className="gf-forest" aria-label="Orman Vadisi">
      <div className="gf-fr-stage">
        <canvas
          tabIndex={0}
          className="gf-fr-world"
          ref={canvas}
          aria-label="Orman Vadisi. Etrafına bakmak için sürükle, yakındaki kaynağa dokun."
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            const c = input.current;
            if (!playing || c.look !== -1 || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            Object.assign(c, {
              look: e.pointerId,
              lx: e.clientX,
              ly: e.clientY,
              drag: 0,
            });
          }}
          onPointerMove={(e) => {
            const c = input.current;
            if (!playing || c.look !== e.pointerId) return;
            const dx = e.clientX - c.lx,
              dy = e.clientY - c.ly;
            c.drag += Math.abs(dx) + Math.abs(dy);
            walker.current.yaw += dx * 0.008;
            walker.current.pitch = clamp(
              walker.current.pitch + dy * 0.006,
              -1.22,
              1.29,
            );
            c.lx = e.clientX;
            c.ly = e.clientY;
          }}
          onPointerUp={(e) => stopLook(e, true)}
          onPointerCancel={(e) => stopLook(e, false)}
          onLostPointerCapture={(e) => stopLook(e, false)}
        />
        <div className="gf-fr-hand" aria-hidden ref={hand}>
          <FrontierHand tool={handTool} />
        </div>
        <div className="gf-fr-hud">
          <button
            type="button"
            className="gf-fr-nav"
            aria-label="Harita"
            onClick={() => open("map")}
          >
            <i aria-hidden>◈</i>Harita
          </button>
          {guide && (
            <div className="gf-fr-bearing">
              <i ref={arrow} aria-hidden>
                ↑
              </i>
              <span>
                {DESTINATIONS[guide].name}
                <b ref={distance} />
              </span>
            </div>
          )}
          <button
            type="button"
            className="gf-fr-nav"
            aria-label="Çanta"
            onClick={() => open("bag")}
          >
            <i aria-hidden>🎒</i>Çanta
          </button>
        </div>
        <div className="gf-fr-bag-strip" aria-hidden>
          <span>🪵 {world.bag.wood}</span>
          <span>🪨 {world.bag.stone}</span>
          {world.bag.copper > 0 && <span>🟠 {world.bag.copper}</span>}
          {world.bag.iron > 0 && <span>⚙️ {world.bag.iron}</span>}
        </div>
        <div className="gf-fr-reticle" aria-hidden>
          <i />
          <span ref={target} />
          <b hidden ref={meter} />
        </div>
        <button
          ref={stick}
          className="gf-fr-stick"
          type="button"
          aria-label="Hareket çubuğu"
          onPointerDown={(e) => {
            const c = input.current;
            if (!playing || c.stick !== -1) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            c.stick = e.pointerId;
            moveStick(e);
          }}
          onPointerMove={moveStick}
          onPointerUp={stopStick}
          onPointerCancel={stopStick}
          onLostPointerCapture={stopStick}
        >
          <i aria-hidden />
        </button>
        {mode && (
          <div className="gf-fr-build-tools">
            {mode !== "remove" && (
              <button
                type="button"
                aria-label="Parçayı döndür"
                onClick={rotate}
              >
                <i aria-hidden>⟳</i>Döndür
              </button>
            )}
            <button
              type="button"
              aria-label="Yapı modundan çık"
              onClick={() => {
                setMode(null);
                setNotice("Kaynak toplamaya döndün.");
              }}
            >
              <i aria-hidden>✓</i>Bitir
            </button>
          </div>
        )}
        <div className="gf-fr-actions">
          <button
            type="button"
            aria-label="Zıpla"
            onPointerDown={leap}
            onClick={(e) => {
              if (e.detail === 0) leap();
            }}
          >
            <i aria-hidden>↥</i>Zıpla
          </button>
          <button
            type="button"
            aria-label="Eylem"
            className="gf-fr-action"
            onPointerDown={(e) => {
              const c = input.current;
              if (!playing || c.action !== -1) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              c.action = e.pointerId;
              c.held = act() ?? "";
              c.repeat = 0.43;
            }}
            onPointerUp={stopAction}
            onPointerCancel={stopAction}
            onLostPointerCapture={stopAction}
            onClick={(e) => {
              if (e.detail === 0) act();
            }}
          >
            <i ref={actionIcon} aria-hidden>
              🪓
            </i>
            <span ref={actionText}>Kes</span>
          </button>
        </div>
      </div>
      <p className="gf-fr-message" role="status">
        {notice || goalHint(world)}
      </p>
      {panel && active && (
        <FrontierBook
          page={panel}
          world={world}
          player={bookPose}
          place={guide}
          mode={mode}
          notice={notice}
          close={close}
          coast={() => {
            persist(true);
            onCoast();
          }}
          guide={guideTo}
          craft={(id) => commit(makeTool(current.current, id), "craft")}
          choosePart={(id) => {
            setMode(id);
            close();
            if (id && id !== "remove") setNotice(PARTS[id].hint);
            else
              setNotice(
                id
                  ? "Sökmek istediğin parçaya bak."
                  : "Yakındaki ağaca veya kayaya bak.",
              );
          }}
        />
      )}
    </section>
  );
}
