"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { numberWord } from "@/activities/engine/numbers";
import { SayButton } from "@/components/SayButton";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameRunning } from "@/hooks/useGameRunning";
import { useGameScore } from "@/hooks/useGameScore";
import { getPlayerId } from "@/lib/auth";
import { useGameBoot, useRegisterRestart } from "@/lib/gameSession";
import { haptic } from "@/lib/haptics";
import { praise } from "@/lib/praise";
import { notifyNaturalPause } from "@/lib/sessionClock";
import { sounds } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import { loadCheckpoint, saveCheckpoint } from "./checkpoint";
import { freshControls, readSkyInput, SkyActionPad, SkyStick, useCameraDrag, useSkyKeyboard } from "./controls";
import {
  compareArrows, DELIVERY_VOYAGE_STAGE, FIRST_VOYAGE_STAGE, friendDialogue, GARDEN_ARRIVAL, HARBOR_ARRIVAL, islandMessage,
  KITE_VOYAGE_STAGE, MOON_ARRIVAL, MOON_VOYAGE_STAGE, nearbySign, NORTH_VOYAGE_STAGE, POLAR_ARRIVAL, SEED_VOYAGE_STAGE,
  POST_ARRIVAL, TIDE_ARRIVAL, TIDE_VOYAGE_STAGE, VOYAGE_ENDING, VOYAGE_HOME,
} from "./dialogue";
import { createSkyRenderer } from "./render";
import { routePictureIndex } from "./story";
import { SkyStageSelection } from "./stageSelection";
import { createWorld, isCrystalAvailable, isStoryMarkReady, MAX_HEALTH, STARTING_LIVES, STAGES, stepWorld, type SkyEvent, type SkyWorld } from "./world";
import "./sky.css";

const NEARBY_HINTS = {
  crate: { text: "Sandığı aç", say: "Sandığa yaklaş. Yumruk atınca kristal ortaya çıkar." },
  wall: { text: "Tutamaklara yürü", say: "Tutamaklara doğru yürü. Ayın tırmanacak." },
  spring: { text: "Yana kaç!", say: "Yana kaç!" },
  guardian: { text: "Zıpla!", say: "Zıpla!" },
};

function isAttackHint(hint: keyof typeof NEARBY_HINTS | null) {
  return hint === "spring" || hint === "guardian";
}

function nearbyHint(w: SkyWorld): keyof typeof NEARBY_HINTS | null {
  const p = w.player;
  if (p.climbing || w.won || w.gameOver) return null;
  // The guardian shows its ring for the entire wind-up. Give the jump cue
  // when even an immediate tap will keep the bear above the whole shockwave.
  const threat = w.targets.find(t => t.alive && t.phase === "warn" &&
    (t.kind !== "guardian" || t.phaseTime <= 0.45) &&
    Math.hypot(p.x - t.x, p.z - t.z) < 3.5 && Math.abs(p.y - t.anchor.y) < 2.1);
  if (threat && threat.kind !== "crate") return threat.kind;
  const crate = w.targets.find(t => t.kind === "crate");
  if (crate?.alive && Math.hypot(p.x - crate.x, p.z - crate.z) < 2.4 &&
    Math.abs(p.y - crate.y) < 1.6) return "crate";
  for (const wall of w.stage.walls) {
    const ahead = wall.z - wall.d / 2 - p.z;
    if (ahead > 0 && ahead < 2 && Math.abs(p.x - wall.x) <= wall.w / 2 && p.y < wall.y - 0.3) return "wall";
  }
  return null;
}

function destination(w: SkyWorld): "beacon" | "station" | "crystal" | "story" {
  const { beacon, bridge, station } = w.stage;
  if (w.storyDone.includes(false)) return "story";
  if (w.built === bridge.length) return "beacon";
  const enough = w.inventory + w.built >= bridge.length;
  const lastSpan = bridge[bridge.length - 1];
  if (w.player.z >= lastSpan.z + lastSpan.d / 2 && (!w.beaconCollected || enough)) return "beacon";
  if (enough && Math.abs(w.player.z - beacon.z) < Math.abs(w.player.z - station.z)) return "beacon";
  return enough || (w.nearBuild && w.inventory > 0) ? "station" : "crystal";
}

function readHud(w: SkyWorld) {
  const p = w.player;
  const motion = p.climbing ? "climb" : p.flying ? "fly" : p.gliding ? "glide" : p.grounded ? "ground" : "air";
  return {
    index: w.stageIndex, inventory: w.inventory, built: w.built, beaconCollected: w.beaconCollected,
    destination: destination(w),
    near: w.nearBuild, won: w.won, motion, fuel: Math.ceil(p.fuel * 10), hint: nearbyHint(w),
    health: w.health, lives: w.lives, gameOver: w.gameOver, storyCount: w.storyDone.filter(Boolean).length, routeCount: w.routeCount,
  };
}

function objective(hud: ReturnType<typeof readHud>) {
  if (hud.won) return "Fener yanıyor!";
  const story = STAGES[hud.index].story;
  if (story && hud.destination === "story") return friendDialogue(story, hud.storyCount, hud.routeCount).goal;
  if (hud.destination === "beacon") return hud.beaconCollected ? "Fenere dön" : "Fener elmasını al";
  if (hud.destination === "station") return hud.near ? "Köprüyü kur" : "Köprü başına git";
  return "Kristalleri topla";
}

function instruction(w: SkyWorld) {
  const remaining = w.stage.bridge.length - w.built;
  return `${w.stage.name}. Ayının ${numberWord(w.health)} kalbi ve ${numberWord(w.lives)} canı var. Çantanda ${numberWord(w.inventory)} kristal var. ${remaining
    ? `Köprüye ${numberWord(remaining)} parça gerek.` : "Köprü hazır."} ${objective(readHud(w))}.`;
}

function aimAt(w: SkyWorld, goal: ReturnType<typeof destination>) {
  if (goal === "beacon") return w.stage.beacon;
  if (goal === "station") return w.stage.station;
  const distance = (x: number, z: number) => (x - w.player.x) ** 2 + (z - w.player.z) ** 2;
  const marks = w.stage.story?.marks;
  if (goal === "story" && marks) {
    const ready = marks.filter((_, index) => isStoryMarkReady(w, index));
    if (w.stageIndex >= MOON_VOYAGE_STAGE && ready[0]) {
      // Guide the crossing. On this bank the player reads the arrows and dots.
      const mark = ready[0];
      return w.stage.platforms.find(p => p.kind === "island" && p.y === mark.y &&
        Math.abs(mark.x - p.x) <= p.w / 2 && Math.abs(mark.z - p.z) <= p.d / 2) ?? mark;
    }
    return ready.reduce((best, m) => distance(m.x, m.z) < distance(best.x, best.z) ? m : best, ready[0] ?? w.stage.station);
  }
  let nearest = Infinity;
  let target = w.stage.station;
  for (const [index, crystal] of w.stage.crystals.entries()) {
    const d = distance(crystal.x, crystal.z);
    if (d < nearest && isCrystalAvailable(w, index)) {
      nearest = d;
      target = crystal;
    }
  }
  return target;
}

const TOUCH_HELP = "Çubukla yürü. Sarı düğme zıplatır. Basılı tutarsan uçarsın. Turkuaz düğmeyle yumruk at.";
const KEY_HELP = "Yön tuşlarıyla yürü. A ile zıpla, basılı tutarak uç. Be tuşuyla yumruk at. Köprüyü E tuşuyla kur.";
const GLIDE_TIP = "Havadayken bir kez daha bas, kanadını aç!";
const ICE_TIP = "Buzda ayakların kayar. Kenara yaklaşırken yavaşla!";
const RETRY_TITLE = "Canların bitti";
const RETRY_BUTTON = "Adayı tekrar dene";
const RETRY_TIP = "Bu adaya üç canla yeniden başlayabilirsin.";

function stageTip(index: number) {
  if (index === 2) return ICE_TIP;
  if (index === 1) return GLIDE_TIP;
  return window.matchMedia("(pointer: coarse)").matches ? TOUCH_HELP : KEY_HELP;
}

function stageGreeting(w: SkyWorld) {
  const story = w.stage.story;
  if (!story) return `${instruction(w)} ${stageTip(w.stageIndex)}`;
  const friend = friendDialogue(story, w.storyDone.filter(Boolean).length, w.routeCount);
  return `${w.stage.name}. ${friend.intro} ${friend.hint}`;
}

function nextButton(index: number) {
  if (index === FIRST_VOYAGE_STAGE - 1) return "Pera ile uç";
  if (index === NORTH_VOYAGE_STAGE - 1) return "Lila ile yola çık";
  if (index === SEED_VOYAGE_STAGE - 1) return "Mavi ile deltaya git";
  if (index === MOON_VOYAGE_STAGE - 1) return "Kıvıl ile koruya git";
  if (index === TIDE_VOYAGE_STAGE - 1) return "Kıskaç ile iskeleye git";
  if (index === KITE_VOYAGE_STAGE - 1) return "Püskül ile çayıra git";
  if (index === DELIVERY_VOYAGE_STAGE - 1) return "İpek ile koya git";
  return index === STAGES.length - 1 ? "Yeniden oyna" : "Sıradaki adaya uç";
}

function moveFeedback(events: SkyEvent[], w: SkyWorld): string {
  if (events.includes("release")) return "Sandık açıldı!";
  if (events.includes("slam")) return "Yer sarsıldı!";
  if (events.includes("uppercut")) return "Yükselen yumruk!";
  if (events.includes("dive")) return "Dalış vuruşu!";
  if (events.includes("wallJump")) return "Duvardan sıçra!";
  if (events.includes("dash")) return "İleri atıl!";
  if (events.includes("climb")) return "Tırman!";
  if (events.includes("fly")) return "Kanat çırp!";
  if (events.includes("punch")) {
    if (w.player.action === "punch3") return "Üçlü yumruk!";
    return w.player.action === "punch2" ? "İkinci yumruk!" : "Yumruk!";
  }
  return "";
}

function combatFeedback(events: SkyEvent[], w: SkyWorld) {
  if (events.includes("gameOver")) return { text: RETRY_TITLE, say: `${RETRY_TITLE}. ${RETRY_TIP} ${RETRY_BUTTON}.`, sound: sounds.gameOver };
  if (events.includes("lifeLost")) return { text: "Bir can kaybettin", say: `Güvenli adaya döndün. Kalan canın ${numberWord(w.lives)}.`, sound: sounds.softWrong };
  if (events.includes("hurt")) return { text: "Bir kalp eksildi", say: `Bir kalp eksildi. Ayının ${numberWord(w.health)} kalbi kaldı.`, sound: sounds.softWrong };
  if (events.includes("heal")) return { text: "Bir kalp doldu!", say: `Bir kalp doldu. Şimdi ${numberWord(w.health)} kalbin var.`, sound: sounds.honey };
  if (events.includes("defeat")) return { text: "Yaratığı yendin!", say: "Yaratığı yendin!", sound: sounds.star };
  return null;
}

export function SkyIslands() {
  const selected = useContext(SkyStageSelection);
  if (selected !== null && Number.isInteger(selected) && STAGES[selected] && getPlayerId() === "serkan") {
    return <SkyGame startStage={selected} />;
  }
  return <SavedSkyRun />;
}

function SavedSkyRun() {
  const score = useGameScore("gok-adalari");
  return <SkyGame startStage={0} score={score} />;
}

function SkyGame({ startStage, score }: { startStage: number; score?: ReturnType<typeof useGameScore> }) {
  const running = useGameRunning();
  const [initialWorld] = useState(() => score ? loadCheckpoint(score.player) : createWorld(startStage));
  const world = useRef(initialWorld);
  const [hud, setHud] = useState(() => readHud(initialWorld));
  const [arrival, setArrival] = useState({ title: "", detail: "" });
  const [moveLine, setMoveLine] = useState("");
  const moveUntil = useRef(0);
  const priorityUntil = useRef(0);
  const heard = useRef(new Set<string>());
  const canvas = useRef<HTMLCanvasElement>(null);
  const compass = useRef<HTMLSpanElement>(null);
  const renderer = useRef<ReturnType<typeof createSkyRenderer>>(null);
  const input = useRef(freshControls());
  const time = useRef(0);
  const active = running && !hud.won && !hud.gameOver;
  useSkyKeyboard(input, active);
  const drag = useCameraDrag(input, active);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const scene = createSkyRenderer(surface);
    if (!scene) throw new Error("Bu cihazda oyun görüntüsü açılamadı.");
    renderer.current = scene;
    const resize = () => {
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 1800 / Math.max(rect.width, rect.height));
      surface.width = Math.max(1, Math.round(rect.width * ratio));
      surface.height = Math.max(1, Math.round(rect.height * ratio));
      scene.draw(world.current, input.current.yaw, time.current);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    return () => { observer.disconnect(); scene.dispose(); renderer.current = null; };
  }, []);

  const beginStage = (next: SkyWorld) => {
    world.current = next;
    input.current = freshControls();
    time.current = 0;
    setMoveLine("");
    moveUntil.current = 0;
    priorityUntil.current = 0;
    setHud(readHud(next));
    setArrival({ title: "", detail: "" });
    if (score) saveCheckpoint(score.player, next);
    speak(stageGreeting(next));
  };
  useGameBoot(() => {
    score?.resetMilestones();
    speak(world.current.gameOver ? `${RETRY_TITLE}. ${RETRY_TIP} ${RETRY_BUTTON}.` :
      stageGreeting(world.current));
  });
  useRegisterRestart(() => { beginStage(createWorld(startStage)); score?.resetMilestones(); });

  useGameLoop(active, dt => {
    const w = world.current;
    const pad = input.current;
    const sec = dt / 60;
    time.current += sec;
    const wasNear = w.nearBuild;
    const lastSafe = w.checkpoint;
    const builtBefore = w.built;
    const events = stepWorld(w, readSkyInput(pad, sec), sec);
    const gotGem = events.includes("beaconCollect");
    const won = events.includes("win");
    const combat = combatFeedback(events, w);
    const learned = events.includes("storyStep");
    const counted = events.includes("routeBeat");
    const misstep = events.includes("storyMiss");
    const story = w.stage.story;
    const dialogue = story && (learned || misstep || counted) ? friendDialogue(story, w.storyDone.filter(Boolean).length, w.routeCount) : null;
    const storyLine = dialogue && (learned ? dialogue.step : dialogue.goal);
    const line = gotGem ? "Fener elmasını aldın!" : combat?.text || storyLine || moveFeedback(events, w);
    if (line && (combat || gotGem || storyLine || time.current >= priorityUntil.current)) {
      setMoveLine(line);
      moveUntil.current = time.current + (gotGem ? 2.5 : combat || storyLine ? 1.7 : 0.95);
      if (combat || storyLine) priorityUntil.current = moveUntil.current;
      if (gotGem && !won) {
        sounds.coin();
        haptic("tick");
        const missing = w.stage.bridge.length - w.built - w.inventory;
        speak(`${line} ${missing > 0 ? `Köprü için ${numberWord(missing)} kristal daha topla.` : objective(readHud(w))}`);
      } else if (!gotGem && !combat && !storyLine && !heard.current.has(line)) {
        heard.current.add(line);
        speak(line);
      }
    } else if (moveUntil.current && time.current >= moveUntil.current) {
      setMoveLine("");
      moveUntil.current = 0;
    }
    if (events.includes("hit") || events.includes("slam")) {
      haptic("hit");
      sounds.pop();
    } else if (events.includes("punch") || events.includes("dash")) sounds.tap();
    if (events.includes("uppercut") || events.includes("wallJump")) sounds.spring();
    if (events.includes("fly")) sounds.boost();
    if (events.includes("jump")) sounds.jump();
    if (events.includes("glide")) sounds.boost();
    if (events.includes("respawn") && !combat) speak("Güvenli adadasın. Yoluna devam et.");
    if (events.includes("collect")) {
      sounds.coin();
      haptic("tick");
      const count = numberWord(w.inventory);
      const spansLeft = w.stage.bridge.length - w.built;
      const bridgeHint = spansLeft > 0 && w.inventory >= spansLeft ? " Köprü için yeterli!" : "";
      speak(`Çantanda ${count} kristal var.${bridgeHint}`);
    }
    if (events.includes("build") && !won) {
      sounds.combo(w.built);
      haptic("hit");
      speak(w.built === w.stage.bridge.length ? "Köprü tamam! Karşıya geçip fener elmasını al." :
        `Bir parça kurdun. Köprüye ${numberWord(w.stage.bridge.length - w.built)} parça daha gerek.`);
    }
    if (!wasNear && w.nearBuild && w.inventory > 0) speak("Köprü başındasın. Kur düğmesine dokun.");
    if (storyLine && !won && !combat) {
      const mark = story?.marks[w.storyContact];
      if (learned) {
        if (story?.friend === "gumbur") sounds.drum(w.storyDone.filter(Boolean).length);
        else if (story?.friend === "yel" || mark?.symbol === "bell" || mark?.symbol === "star" || (story?.friend === "polen" && mark?.route?.action === "punch")) sounds.bell(w.storyContact);
        else sounds.success();
        haptic("tick");
      }
      if (counted) {
        sounds.combo(w.routeCount);
        haptic("tick");
        speak(mark?.route?.pattern ? `${numberWord(w.routeCount)}! ${storyLine}.` : `${numberWord(w.routeCount)}!`);
      } else if (learned) {
        const lastBeat = mark?.route ? `${numberWord(mark.route.count)}! ` : "";
        speak(`${lastBeat}${storyLine} ${dialogue?.hint ?? ""}`);
      } else {
        const comparison = w.stageIndex >= TIDE_VOYAGE_STAGE && story
          ? compareArrows(mark, story.marks[w.storyDone.filter(Boolean).length]) : undefined;
        speak(comparison ?? dialogue?.hint ?? storyLine);
      }
    }
    if (combat && !won) {
      combat.sound();
      haptic(events.includes("hurt") ? "fail" : "tick");
      speak(combat.say);
      if (score && w.gameOver) notifyNaturalPause("card_end");
    }
    if (score && !won && (learned || counted || combat || gotGem || events.includes("collect") || events.includes("build") || events.includes("hit") || lastSafe !== w.checkpoint)) {
      saveCheckpoint(score.player, w);
    }
    if (won) {
      sounds.levelUp();
      haptic("win");
      const last = w.stageIndex === STAGES.length - 1;
      const milestone = {
        [NORTH_VOYAGE_STAGE - 1]: HARBOR_ARRIVAL, [SEED_VOYAGE_STAGE - 1]: POLAR_ARRIVAL,
        [MOON_VOYAGE_STAGE - 1]: GARDEN_ARRIVAL, [TIDE_VOYAGE_STAGE - 1]: MOON_ARRIVAL,
        [KITE_VOYAGE_STAGE - 1]: TIDE_ARRIVAL,
        [DELIVERY_VOYAGE_STAGE - 1]: POST_ARRIVAL,
      }[w.stageIndex];
      const line = last ? VOYAGE_ENDING : milestone ?? `${w.stage.name} feneri yanıyor!`;
      const builtNow = w.built - builtBefore;
      const detail = [gotGem ? "Fener elmasını aldın!" : "",
        builtNow ? `Köprüye ${numberWord(builtNow)} kristal koydun.` : ""].filter(Boolean).join(" ");
      setArrival({ title: line, detail });
      const discovery = last ? VOYAGE_HOME : islandMessage(w.stageIndex);
      speak(`${detail} ${line} ${discovery} ${praise("run_end")} ${nextButton(w.stageIndex)}.`);
      if (score) {
        score.reportLevel(w.stageIndex + 1);
        saveCheckpoint(score.player, last ? createWorld() : createWorld(w.stageIndex + 1, w.lives));
        if (last) void score.submitFinal(STAGES.reduce((sum, s) => sum + s.bridge.length, 0), { level: STAGES.length });
        else notifyNaturalPause("card_end");
      }
    }
    const nextHud = readHud(w);
    if (nextHud.hint && nextHud.hint !== hud.hint) {
      if (isAttackHint(nextHud.hint)) speak(NEARBY_HINTS[nextHud.hint].say);
      else if (!heard.current.has(nextHud.hint)) {
        heard.current.add(nextHud.hint);
        speak(NEARBY_HINTS[nextHud.hint].say, { interrupt: false });
      }
    }
    if (nextHud.inventory !== hud.inventory || nextHud.built !== hud.built || nextHud.near !== hud.near ||
      nextHud.motion !== hud.motion || nextHud.fuel !== hud.fuel || nextHud.hint !== hud.hint ||
      nextHud.destination !== hud.destination || nextHud.health !== hud.health ||
      nextHud.lives !== hud.lives || nextHud.gameOver !== hud.gameOver || learned || counted || gotGem || won) setHud(nextHud);
    const target = aimAt(w, nextHud.destination);
    if (compass.current) {
      const angle = Math.atan2(target.x - w.player.x, target.z - w.player.z) - pad.yaw;
      compass.current.style.transform = `rotate(${angle}rad)`;
    }
    renderer.current?.draw(w, pad.yaw, time.current);
  });

  const stage = STAGES[hud.index];
  const friend = stage.story && friendDialogue(stage.story, hud.storyCount, hud.routeCount);
  const currentRoute = stage.story?.marks[hud.storyCount]?.route;
  const nextPicture = currentRoute ? routePictureIndex(currentRoute, hud.routeCount) : 0;
  const mailTaskDone = hud.index >= KITE_VOYAGE_STAGE && hud.storyCount === stage.story?.marks.length;
  const last = hud.index === STAGES.length - 1;
  const discovery = last ? VOYAGE_HOME : islandMessage(hud.index);
  const canBuild = hud.near && hud.inventory > 0;
  const airborne = !["ground", "climb"].includes(hud.motion);
  const jumpLabel = hud.motion === "fly" ? "Uçuyor" : hud.motion === "glide" ? "Süzülüyor"
    : hud.motion === "climb" ? "Sıçra" : airborne ? (hud.index > 0 ? "Süzül" : "Uç") : "Zıpla";
  const hintText = hud.hint && NEARBY_HINTS[hud.hint].text;
  const feedback = isAttackHint(hud.hint) ? hintText : moveLine || hintText;
  const help = () => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    speak(`${instruction(world.current)} ${touch ? TOUCH_HELP : KEY_HELP} Duraklatıp hareketleri dinleyebilirsin.`);
  };
  return (
    <section className="gf-sky" aria-label="Gök Adaları">
      <canvas className="gf-sky-view" ref={canvas} aria-label="Gök Adaları oyun alanı" {...drag} />
      <div className="gf-sky-shade" aria-hidden />
      <button className="gf-sky-mission" type="button" disabled={!active} onClick={help} aria-label="Görevi ve kontrolleri dinle">
        <span ref={compass} className="gf-sky-compass" aria-hidden>➤</span>
        <span><strong>{stage.name}</strong><span className="gf-sky-task">{objective(hud)}</span></span>
      </button>
      <div className="gf-sky-supplies" role="group" aria-label="Ayının durumu">
        <span className="gf-sky-hearts" role="img" aria-label={`Sağlık: ${hud.health}/${MAX_HEALTH} kalp`}>
          {Array.from({ length: MAX_HEALTH }, (_, i) => (
            <i className="gf-sky-heart" key={i} data-filled={i < hud.health} aria-hidden />
          ))}
        </span>
        <div className="gf-sky-counts">
          <span className="gf-sky-lives" role="img" aria-label={`Kalan can: ${hud.lives}`}>
            <span aria-hidden>🐻</span> ×{hud.lives}
          </span>
          <span className="gf-sky-inventory" aria-label={`${hud.inventory} kristal`}>
            <i className="gf-sky-crystal" aria-hidden />{hud.inventory}
          </span>
        </div>
        <span className="gf-sky-planks" aria-label={`${hud.built} parça kuruldu`}>
          {stage.bridge.map((_, i) => <i key={i} className={i < hud.built ? "gf-sky-filled" : ""} />)}
        </span>
        {hud.fuel < 10 && <meter className="gf-sky-fuel" aria-label="Uçuş gücü" min={0} max={10} value={hud.fuel} />}
      </div>
      {hud.gameOver && <div className="gf-sky-arrival" role="dialog" aria-modal="true" aria-labelledby="gf-sky-retry-title">
        <div className="gf-sky-arrival-card">
          <span className="gf-sky-lantern" aria-hidden>🐻</span>
          <h2 id="gf-sky-retry-title">{RETRY_TITLE}</h2>
          <p>{RETRY_TIP}</p>
          <button type="button" disabled={!running} onClick={() => beginStage(createWorld(hud.index, STARTING_LIVES))}>
            {RETRY_BUTTON} <span aria-hidden>↻</span>
          </button>
        </div>
      </div>}
      {active && <>
        {stage.story && friend && <div className="gf-sky-friend" role="group" aria-label="Arkadaş görevi">
          <button type="button" aria-label="Arkadaşını dinle" onClick={() => {
            const w = world.current;
            const sign = w.stageIndex >= KITE_VOYAGE_STAGE && w.stage.story && currentRoute
              ? nearbySign(w.stage.story, w.player) : undefined;
            speak(sign ? `${sign} Görevimizi hatırlayalım. ${friend.hint}` : `${friend.intro} ${friend.hint}`);
          }}>
            <span className="gf-sky-portrait" aria-hidden>{friend.portrait}</span>
            <span>{friend.name}<span className="gf-sky-ear" aria-hidden> 🔊</span></span>
            <span className="gf-sky-signs" role="img" aria-label={`Görev ilerlemesi: ${hud.storyCount}/${stage.story.marks.length}${currentRoute ? `. Bu işarette ${hud.routeCount}/${currentRoute.count} hareket` : ""}`}>
              {mailTaskDone ? <span aria-hidden>✓</span> : stage.story.marks.map((mark, i) => <b key={i} aria-hidden data-route={mark.route ? true : undefined}
                data-current={hud.index >= TIDE_VOYAGE_STAGE && i === hud.storyCount || undefined} data-lit={i < hud.storyCount}>
                {{ left: "←", right: "→", forward: "↑", back: "↓", bell: "♪", moon: "☾", sun: "☀", one: "⚀", two: "⚁", three: "⚂", star: "★" }[mark.symbol]}
                {mark.route && <span className="gf-sky-beats" data-from={mark.route.readFrom}>
                  {Array.from({ length: mark.route.count }, (_, beat) => <i key={beat} data-lit={i < hud.storyCount || (i === hud.storyCount && beat < hud.routeCount)} />)}
                </span>}
              </b>)}
            </span>
            {currentRoute?.pattern && <span className="gf-sky-pattern" data-from={currentRoute.readFrom}
              data-six={currentRoute.count === 6 && !currentRoute.readFrom || undefined} aria-hidden="true">
              {currentRoute.pattern.map((action, i) => <i key={i} data-action={hud.index >= KITE_VOYAGE_STAGE ? action : undefined}
                data-done={currentRoute.readFrom === "end" ? i > nextPicture : i < nextPicture} data-next={i === nextPicture}>
                {action === "step" ? "👣" : "👊"}
              </i>)}
            </span>}
          </button>
        </div>}
        {feedback && <output className="gf-sky-feedback" aria-live="off">{feedback}</output>}
        <SkyStick input={input} />
        <SkyActionPad input={input} canBuild={canBuild} jumpLabel={jumpLabel} attackLabel={airborne ? "Dal" : "Vur"} />
      </>}
      {hud.won && <div className="gf-sky-arrival" role="dialog" aria-label={arrival.title}>
        <div className="gf-sky-arrival-card">
          <span aria-hidden className="gf-sky-lantern">{hud.index === FIRST_VOYAGE_STAGE - 1 ? "🦉" : hud.index === NORTH_VOYAGE_STAGE - 1 ? "⛴" : "✦"}</span>
          <h2>{arrival.title}</h2>
          {arrival.detail && <p>{arrival.detail}</p>}
          {discovery && <p>{discovery}</p>}
          <div className="gf-sky-arrival-actions">
            {hud.index >= FIRST_VOYAGE_STAGE - 1 && <SayButton size={72} label="Hikâyeyi dinle" disabled={!running}
              text={`${arrival.title} ${discovery} ${nextButton(hud.index)}.`}/>}
            <button type="button" disabled={!running} onClick={() => {
              beginStage(last ? createWorld(startStage) : createWorld(hud.index + 1, hud.lives));
              if (last) score?.resetMilestones();
            }}>{nextButton(hud.index)} <span aria-hidden>➜</span></button>
          </div>
        </div>
      </div>}
    </section>
  );

}
