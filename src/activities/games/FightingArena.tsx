"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { spawnBurst, updateParticles, type Particle } from "@/lib/particles";
import { createGameJuice } from "@/lib/gameJuice";
import { useGameActive, useGameBoot } from "@/lib/gameSession";
import { useGameRunning } from "@/hooks/useGameRunning";
import { sounds } from "@/lib/sounds";
import { haptic } from "@/lib/haptics";
import { playActionCue } from "./actionAudio";
import { getPlayerId } from "@/lib/auth";
import { useGameScore } from "@/hooks/useGameScore";
import { ScoreHud } from "@/components/ScoreHud";
import { FightPad } from "./fighting/FightPad";
import { GameTouchBar } from "@/components/GameTouchBar";
import {
  ATTACKS,
  CHARS,
  FLOOR_Y,
  chooseOpponent,
  fighterJump,
  FPS,
  GRAVITY,
  JUMP_V,
  ROUND_TIME,
  STAGE_H,
  STAGE_W,
  THROW_RANGE,
  WALK_SPD,
  distFighters,
  getHitbox,
  hurtbox,
  isBlocking,
  makeFighter,
  overlap,
  startAttack,
  readGuard,
  takePerfectGuard,
  startThrow,
  type AttackId,
  type CharacterId,
  type Fighter,
  type Projectile,
} from "./fighting/engine";
import { paintArena, paintFighter } from "./fighting/arenaArt";
import { canvasFont } from "@/lib/canvasFont";
import { prefersKeyboardHints } from "./keyboardHints";
import "./fighting-arena.css";

const GAME_SLUG = "dovus-arenasi";
const KEY_LP = "KeyZ";
const KEY_HP = "KeyX";
const KEY_LK = "KeyC";
const KEY_HK = "KeyV";
const KEY_THROW = "KeyB";

const roundAnnounce = (r: number) => `${r}. RAUNT — BAŞLA!`;

type FloatText = { x: number; y: number; text: string; color: string; life: number; scale: number };
type ImpactRing = { x: number; y: number; life: number; maxLife: number; color: string; maxR: number };
type KoCinematic = {
  active: boolean;
  t: number;
  maxT: number;
  victimId: "p1" | "cpu";
  zoom: number;
};

export function FightingArena() {
  const active = useGameActive();
  const running = useGameRunning();
  const actionWindow = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [announce, setAnnounce] = useState("Karakter seç");
  const [over, setOver] = useState(false);
  const [endText, setEndText] = useState("");
  const [p1Char, setP1Char] = useState<CharacterId>("dogukan");
  const [charLocked, setCharLocked] = useState(false);
  const scoreGame = useGameScore(GAME_SLUG);
  const submitted = useRef(false);

  const p1 = useRef<Fighter>(makeFighter("p1", "dogukan", 90, 1, true));
  const cpu = useRef<Fighter>(makeFighter("cpu", "serkan", STAGE_W - 130, -1, false));
  const projectiles = useRef<Projectile[]>([]);
  const particles = useRef<Particle[]>([]);
  const floatTexts = useRef<FloatText[]>([]);
  const impactRings = useRef<ImpactRing[]>([]);
  const juiceRef = useRef(createGameJuice());
  const scoreRef = useRef(0);
  const roundRef = useRef(1);
  const timerRef = useRef(ROUND_TIME);
  const hitStopRef = useRef(0);
  const announceRef = useRef(roundAnnounce(1));
  const announceTRef = useRef(0);
  const roundActiveRef = useRef(false);
  const overRef = useRef(false);
  const charLockedRef = useRef(false);
  const koCinematic = useRef<KoCinematic>({ active: false, t: 0, maxT: 110, victimId: "cpu", zoom: 1 });
  const comboDisplay = useRef(0);
  const comboShow = useRef(0);
  const frame = useRef(0);
  const shakeRef = useRef({ t: 0, amp: 0 });

  const keys = useRef({ left: false, right: false, down: false, up: false, lp: false, hp: false, lk: false, hk: false });
  const downFrames = useRef(0);
  const fireballReady = useRef(false);
  const pendingAtk = useRef<AttackId | null>(null);
  const pendingAtkFrames = useRef(0);
  const pendingThrow = useRef(false);

  const spawnFloat = (x: number, y: number, text: string, color = "#fde047", scale = 1) => {
    floatTexts.current.push({ x, y, text, color, life: 55, scale });
  };
  const spawnImpactRing = (x: number, y: number, color: string, maxR = 70, life = 16) => {
    impactRings.current.push({ x, y, color, maxR, life, maxLife: life });
  };

  const triggerShake = (amp: number, duration = 8) => {
    shakeRef.current.amp = Math.max(shakeRef.current.amp, amp);
    shakeRef.current.t = Math.max(shakeRef.current.t, duration);
  };

  const setupFighters = useCallback((playerChar: CharacterId, r: number) => {
    const cpuChar: CharacterId = chooseOpponent(playerChar, r);
    const hp = 100 + (r - 1) * 8;
    p1.current = makeFighter("p1", playerChar, 90, 1, true);
    cpu.current = makeFighter("cpu", cpuChar, STAGE_W - 130, -1, false);
    p1.current.maxHp = hp;
    p1.current.hp = hp;
    cpu.current.maxHp = Math.floor(hp + 12);
    cpu.current.hp = cpu.current.maxHp;
  }, []);

  const resetRound = useCallback(
    (r: number, playerChar: CharacterId, keepScore = true) => {
      setupFighters(playerChar, r);
      projectiles.current = [];
      floatTexts.current = [];
      impactRings.current = [];
      timerRef.current = ROUND_TIME;
      hitStopRef.current = 0;
      shakeRef.current = { t: 0, amp: 0 };
      koCinematic.current = { active: false, t: 0, maxT: 110, victimId: "cpu", zoom: 1 };
      comboDisplay.current = 0;
      announceRef.current = roundAnnounce(r);
      announceTRef.current = 90;
      roundActiveRef.current = false;
      if (!keepScore) {
        scoreRef.current = 0;
        setScore(0);
        roundRef.current = 1;
        setRound(1);
      }
      setAnnounce(announceRef.current);
    },
    [setupFighters],
  );

  const pickChar = useCallback(
    (c: CharacterId) => {
      setP1Char(c);
      charLockedRef.current = true;
      setCharLocked(true);
      resetRound(1, c, false);
    },
    [resetRound],
  );

  const reset = useCallback(() => {
    const logged = getPlayerId();
    const def: CharacterId = logged === "serkan" ? "serkan" : "dogukan";
    setP1Char(def);
    charLockedRef.current = false;
    setCharLocked(false);
    setAnnounce("Karakter seç");
    overRef.current = false;
    setOver(false);
    submitted.current = false;
    scoreGame.resetMilestones();
  }, [scoreGame]);

  useGameBoot(() => {
    const logged = getPlayerId();
    if (logged && !charLockedRef.current) pickChar(logged);
  });

  useEffect(() => {
    if (over && !submitted.current) {
      submitted.current = true;
      void scoreGame.submitFinal(score);
    }
  }, [over, score, scoreGame]);

  const spawnFireball = (f: Fighter) => {
    projectiles.current.push({
      x: f.x + f.w / 2 + f.facing * 37 - 18,
      y: f.y + f.h - 55,
      vx: f.facing * 5.5 * f.spdMult,
      w: 36,
      h: 22,
      owner: f.id,
      charId: f.charId,
      life: 120,
      trail: [],
    });
  };

  const triggerKoCinematic = (victim: Fighter, winner: Fighter) => {
    victim.state = "ko";
    winner.state = "win";
    koCinematic.current = {
      active: true,
      t: 0,
      maxT: 110,
      victimId: victim.id,
      zoom: 1,
    };
    hitStopRef.current = 8;
    triggerShake(10, 16);
    juiceRef.current.shakeScreen(14);
    juiceRef.current.flashScreen(0.45);
    haptic(winner.isPlayer ? "win" : "fail");
    spawnFloat(STAGE_W / 2, STAGE_H / 2 - 30, "K.O.!", "#ef4444", 2.2);
    spawnImpactRing(victim.x + victim.w / 2, victim.y + victim.h * 0.45, "#ef4444", 120, 24);
    for (let i = 0; i < 5; i++) {
      spawnBurst(particles.current, victim.x + victim.w / 2, victim.y - 20, 22, [
        "#fde047",
        "#f97316",
        "#ef4444",
        "#fff",
      ]);
    }
    sounds.gameOver();
  };

  const applyHit = (atk: AttackId, attacker: Fighter, defender: Fighter, blocked: boolean) => {
    const a = ATTACKS[atk];
    if (blocked && takePerfectGuard(defender, attacker)) {
      if (atk !== "fireball") {
        attacker.hitstun = 18;
        attacker.state = "hitstun";
        attacker.attack = null;
      }
      defender.vx = 0;
      scoreRef.current += 35;
      setScore(scoreRef.current);
      spawnFloat(defender.x + defender.w / 2, defender.y - 35, "TAM BLOK +35", "#c0fff4");
      spawnImpactRing(defender.x + defender.w / 2, defender.y + defender.h / 2, "#9cffe7", 48, 18);
      playActionCue("riposte");
      if (defender.isPlayer) haptic("tick");
      comboDisplay.current = 0;
      return;
    }
    if (blocked) {
      defender.hitstun = a.blockstun;
      defender.state = "block";
      defender.vx = -attacker.facing * 2.5;
      playActionCue("guard");
      juiceRef.current.burst(defender.x + defender.w / 2, defender.y - 30, "#94a3b8", 8);
      spawnFloat(defender.x, defender.y - 50, "BLOK", "#94a3b8");
      comboDisplay.current = 0;
    } else {
      const dmg = Math.floor(a.damage * attacker.dmgMult * (1 + roundRef.current * 0.02));
      defender.hp = Math.max(0, defender.hp - dmg);
      defender.hitstun = a.hitstun;
      defender.state = "hitstun";
      defender.vx = attacker.facing * a.knockback;
      defender.vy = atk === "hk" ? -4 : -2;
      attacker.comboCount++;
      comboDisplay.current = attacker.isPlayer ? (comboShow.current > 0 ? comboDisplay.current + 1 : 1) : 0;
      comboShow.current = attacker.isPlayer ? 48 : 0;
      hitStopRef.current = atk === "hk" || atk === "throw" ? 7 : atk === "hp" ? 5 : 3;
      triggerShake(atk === "hk" ? 7.5 : atk === "hp" ? 5.5 : 3.5, atk === "hk" ? 10 : 7);
      juiceRef.current.shakeScreen(atk === "hk" ? 12 : atk === "throw" ? 10 : 6);
      juiceRef.current.popScore(defender.x, defender.y - 40, `${dmg}!`);
      spawnBurst(particles.current, defender.x + defender.w / 2, defender.y - 36, 16, [
        attacker.accent,
        "#fde047",
        "#fff",
      ]);
      spawnImpactRing(
        defender.x + defender.w / 2,
        defender.y + defender.h * 0.42,
        atk === "hk" ? "#f97316" : atk === "hp" ? "#ef4444" : "#fde047",
        atk === "hk" ? 110 : atk === "hp" ? 88 : 68,
        atk === "hk" ? 20 : 14,
      );
      if (comboDisplay.current >= 3) {
        spawnFloat(STAGE_W / 2, 80, `${comboDisplay.current} VURUŞ SERİSİ!`, "#f472b6", 1.3);
        juiceRef.current.flashScreen(0.15);
      }
      if (attacker.isPlayer || defender.isPlayer) haptic("hit");
      playActionCue("arenaStrike", atk === "hp" || atk === "hk" ? .78 : 1.12);
    }
    if (defender.hp <= 0 && !koCinematic.current.active) {
      triggerKoCinematic(defender, attacker);
    }
  };

  const applyThrow = (attacker: Fighter, defender: Fighter) => {
    const dmg = Math.floor(24 * attacker.dmgMult);
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.vx = attacker.facing * 9;
    defender.vy = -5;
    defender.state = "hitstun";
    defender.hitstun = 28;
    attacker.comboCount++;
    hitStopRef.current = 10;
    triggerShake(8.5, 12);
    juiceRef.current.shakeScreen(12);
    juiceRef.current.flashScreen(0.3);
    spawnFloat(defender.x, defender.y - 55, "FIRLAT!", "#a78bfa", 1.4);
    spawnFloat(defender.x, defender.y - 30, `-${dmg}`, "#f97316");
    spawnBurst(particles.current, defender.x + defender.w / 2, defender.y - 30, 20, [
      "#a78bfa",
      "#fde047",
      "#fff",
    ]);
    spawnImpactRing(defender.x + defender.w / 2, defender.y + defender.h * 0.46, "#a78bfa", 95, 18);
    playActionCue("arenaStrike", .67);
    attacker.state = "idle";
    attacker.attack = null;
    attacker.throwPartner = null;
    defender.throwPartner = null;
    if (defender.hp <= 0 && !koCinematic.current.active) {
      triggerKoCinematic(defender, attacker);
    }
  };

  const tryAttack = useCallback((f: Fighter, atk: AttackId) => {
    if (!startAttack(f, atk)) return;
    playActionCue(atk === "fireball" ? "plasma" : "swing");
  }, []);

  const tryThrow = useCallback((f: Fighter, other: Fighter) => {
    if (!f.onGround || other.state === "ko") return;
    if (distFighters(f, other) > THROW_RANGE) return;
    if (startThrow(f, other)) {
      sounds.spring();
      spawnFloat(f.x, f.y - 60, "YAKALADI!", "#c4b5fd");
    }
  }, []);

  const updateThrow = (attacker: Fighter, defender: Fighter) => {
    attacker.stateT++;
    const t = attacker.stateT;
    const midX = attacker.x + attacker.facing * 28;
    defender.x += (midX - defender.x) * 0.35;
    defender.y += (attacker.y - 8 - defender.y) * 0.25;
    if (t === 8) {
      juiceRef.current.burst(midX, defender.y - 20, "#a78bfa", 12);
    }
    if (t >= 14 && !attacker.landedHit) {
      attacker.landedHit = true;
      applyThrow(attacker, defender);
    }
    if (t >= 38) {
      attacker.state = "idle";
      attacker.attack = null;
      attacker.throwPartner = null;
    }
  };

  const updateFighter = (f: Fighter, other: Fighter, isCpu: boolean) => {
    if (f.state === "ko" || f.state === "win") return;
    if (koCinematic.current.active) return;

    if (f.state === "throwing" && f.throwPartner) {
      const partner = f.id === "p1" ? cpu.current : p1.current;
      updateThrow(f, partner);
      return;
    }
    if (f.state === "thrown") return;

    if (f.hitstun > 0) {
      f.hitstun--;
      f.state = f.hitstun > 0 ? "hitstun" : "idle";
    }

    if (f.state === "attack" && f.attack) {
      const a = ATTACKS[f.attack];
      f.stateT++;
      if (f.attackPhase === "startup" && f.stateT >= a.startup) {
        f.attackPhase = "active";
        f.stateT = 0;
        if (f.attack === "fireball") spawnFireball(f);
      } else if (f.attackPhase === "active" && f.stateT >= a.active) {
        f.attackPhase = "recovery";
        f.stateT = 0;
      } else if (f.attackPhase === "recovery" && f.stateT >= a.recovery) {
        f.state = "idle";
        f.attack = null;
        f.attackPhase = null;
        f.stateT = 0;
      }
      const hit = getHitbox(f);
      if (hit && f.attack && !f.landedHit && overlap(hit, hurtbox(other))) {
        applyHit(f.attack, f, other, isBlocking(other, f));
        f.landedHit = true;
        f.attackPhase = "recovery";
        f.stateT = 0;
      }
      return;
    }

    if (!isCpu) {
      const k = keys.current;
      const awayFrom = (other.x > f.x && k.left) || (other.x < f.x && k.right);
      readGuard(f, awayFrom && !k.up);
      if (f.blockHeld && other.state === "attack" && !k.lp && !k.hp && !k.lk && !k.hk) {
        f.state = "block";
        f.vx = 0;
        return;
      }

      if (k.down && f.onGround) {
        f.state = "crouch";
        f.vx = 0;
        downFrames.current++;
        if (downFrames.current > 8) fireballReady.current = true;
      } else {
        if (f.state === "crouch") f.state = "idle";
        downFrames.current = 0;
        if (fireballReady.current && (k.lp || k.hp)) {
          fireballReady.current = false;
          tryAttack(f, "fireball");
          return;
        }
        fireballReady.current = false;
      }

      if (f.onGround && f.state !== "crouch") {
        const spd = WALK_SPD * f.spdMult * (f.blockHeld ? .7 : 1);
        if (k.left) {
          f.vx = -spd;
          f.facing = -1;
          f.state = "walk";
        } else if (k.right) {
          f.vx = spd;
          f.facing = 1;
          f.state = "walk";
        } else {
          f.vx *= 0.6;
          f.state = "idle";
        }
      }

      if (fighterJump(f, k.up)) {
        if (f.airJumpUsed) {
          playActionCue("servo", 1.25);
          spawnFloat(f.x + f.w / 2, f.y - 8, "Rüzgâr!", "#abf4d3", 0.8);
        }
        sounds.jump();
        juiceRef.current.burst(f.x + f.w / 2, f.y + f.h, "#fff", 5, 2);
      }

      if (pendingThrow.current) {
        tryThrow(f, other);
        pendingThrow.current = false;
      }
      if (pendingAtk.current) {
        tryAttack(f, pendingAtk.current);
        if (f.state === "attack" || pendingAtkFrames.current <= 1) {
          pendingAtk.current = null;
          pendingAtkFrames.current = 0;
        } else {
          pendingAtkFrames.current -= 1;
        }
      }
    }

    if (f.state === "idle" || f.state === "walk") {
      f.facing = other.x + other.w / 2 > f.x + f.w / 2 ? 1 : -1;
    }

    const wasOnGround = f.onGround;
    const preLandVy = f.vy;
    f.vy += GRAVITY;
    f.x += f.vx;
    f.y += f.vy;

    if (f.y + f.h >= FLOOR_Y) {
      f.y = FLOOR_Y - f.h;
      f.vy = 0;
      f.onGround = true;
      if (!wasOnGround && preLandVy > 2.2) {
        const landX = f.x + f.w / 2;
        const heavy = preLandVy > 5.2;
        spawnBurst(particles.current, landX, FLOOR_Y - 2, heavy ? 16 : 10, ["#d6d3d1", "#a8a29e", "#fff"]);
        spawnImpactRing(landX, FLOOR_Y - 4, "rgba(245,245,244,0.9)", heavy ? 80 : 52, heavy ? 14 : 10);
        if (heavy) triggerShake(3.8, 7);
      }
    } else {
      f.onGround = false;
      if (f.state !== "attack" && f.state !== "hitstun") f.state = "jump";
    }

    f.x = Math.max(16, Math.min(STAGE_W - f.w - 16, f.x));
    if (!f.onGround) f.vx *= 0.98;
    else f.vx *= 0.75;
  };

  const cpuAI = (f: Fighter, other: Fighter) => {
    if (f.state === "ko" || f.state === "win" || f.hitstun > 0 || koCinematic.current.active) return;
    if (f.state === "attack" || f.state === "throwing") return;

    f.blockHeld = false;
    const dist = distFighters(f, other);
    const aggro = 0.38 + roundRef.current * 0.1;

    if (dist < THROW_RANGE && f.onGround && other.onGround && Math.random() < 0.035 * aggro) {
      tryThrow(f, other);
      return;
    }

    if (dist < 57 && Math.random() < 0.045 * aggro) {
      const picks: AttackId[] = ["lp", "lk", "hp", "hk"];
      startAttack(f, picks[Math.floor(Math.random() * picks.length)]!);
      return;
    }

    if (dist > 120 && Math.random() < 0.025) {
      startAttack(f, "fireball");
      return;
    }

    if (other.state === "attack" && dist < 85 && Math.random() < 0.18) {
      f.blockHeld = true;
      f.state = "block";
      return;
    }

    const distSigned = other.x - f.x;
    if (dist > 49) {
      f.vx = distSigned > 0 ? WALK_SPD * 0.88 * f.spdMult : -WALK_SPD * 0.88 * f.spdMult;
      f.facing = distSigned > 0 ? 1 : -1;
      f.state = "walk";
    } else if (Math.random() < 0.025) {
      f.vy = JUMP_V;
      f.onGround = false;
    } else {
      f.vx = 0;
      f.state = "idle";
    }
  };

  const finishRound = () => {
    if (cpu.current.state === "ko") {
      const perfect = p1.current.hp >= p1.current.maxHp;
      scoreRef.current += 100 + roundRef.current * 50 + (perfect ? 80 : 0);
      setScore(scoreRef.current);
      void scoreGame.checkMilestone(scoreRef.current);
      sounds.win();
      if (perfect) spawnFloat(STAGE_W / 2, STAGE_H / 2, "TAM CAN!", "#fde047", 1.5);
      if (roundRef.current >= 3) {
        overRef.current = true;
        setOver(true);
        announceRef.current = "KAZANDIN!";
        setEndText(announceRef.current);
      } else {
        roundRef.current++;
        setRound(roundRef.current);
        resetRound(roundRef.current, p1Char, true);
      }
    } else {
      overRef.current = true;
      setOver(true);
      announceRef.current = "MAÇ BİTTİ";
      setEndText(announceRef.current);
    }
    koCinematic.current.active = false;
  };

  // Döngü en güncel kapanışları effect event üzerinden çağırır; efekt bunlar yüzünden yeniden kurulmaz.
  useEffect(() => {
    if (!running || !charLocked) {
      for (const key of Object.keys(keys.current) as (keyof typeof keys.current)[]) keys.current[key] = false;
    }
  }, [running, charLocked]);
  const finishRoundEvent = useEffectEvent(finishRound);
  const updateFighterEvent = useEffectEvent(updateFighter);
  const cpuAIEvent = useEffectEvent(cpuAI);
  const applyHitEvent = useEffectEvent(applyHit);
  const triggerKoCinematicEvent = useEffectEvent(triggerKoCinematic);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!running || !canvas || !charLocked) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const keyHints = prefersKeyboardHints();
    const scenery = document.createElement("canvas");
    scenery.width = STAGE_W;
    scenery.height = STAGE_H;
    const painter = scenery.getContext("2d");
    if (!painter) return;
    let lastScenery = "";
    let stage = { width: STAGE_W, height: STAGE_H, ratio: 1, scale: 1, left: 0, top: 0, hudTop: 0, hudHeight: STAGE_H };
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(width, height));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const sidePads = window.matchMedia("(orientation: landscape) and (max-height: 550px)").matches;
      const reach = sidePads ? Math.max(width * .55, width - 315) : width;
      const clear = actionWindow.current?.getBoundingClientRect();
      const hudTop = sidePads || !clear ? 0 : clear.top - canvas.getBoundingClientRect().top;
      const hudHeight = sidePads || !clear ? height : clear.height;
      const scale = Math.min(reach / STAGE_W, hudHeight / 256);
      const floor = hudTop + hudHeight * (sidePads ? .72 : .90);
      stage = { width, height, ratio, scale, left: (width - STAGE_W * scale) / 2, top: floor - FLOOR_Y * scale, hudTop, hudHeight };
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (actionWindow.current) observer.observe(actionWindow.current);
    resize();

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const m = keys.current;
      if (e.code === "ArrowLeft" || e.code === "KeyA") m.left = down;
      if (e.code === "ArrowRight" || e.code === "KeyD") m.right = down;
      if (e.code === "ArrowDown" || e.code === "KeyS") m.down = down;
      if (e.code === "ArrowUp" || e.code === "KeyW") m.up = down;
      if (e.code === KEY_LP) m.lp = down;
      if (e.code === KEY_HP) m.hp = down;
      if (e.code === KEY_LK) m.lk = down;
      if (e.code === KEY_HK) m.hk = down;
      if (down && !e.repeat && roundActiveRef.current && !overRef.current && !koCinematic.current.active) {
        if (e.code === KEY_THROW || (e.code === KEY_HP && m.down)) {
          pendingThrow.current = true;
        } else if (fireballReady.current && e.code === KEY_LP) {
          pendingAtk.current = "fireball";
          pendingAtkFrames.current = 6;
          fireballReady.current = false;
        } else if (e.code === KEY_LP) {
          pendingAtk.current = "lp";
          pendingAtkFrames.current = 6;
        } else if (e.code === KEY_HP) {
          pendingAtk.current = "hp";
          pendingAtkFrames.current = 6;
        } else if (e.code === KEY_LK) {
          pendingAtk.current = "lk";
          pendingAtkFrames.current = 6;
        } else if (e.code === KEY_HK) {
          pendingAtk.current = "hk";
          pendingAtkFrames.current = 6;
        }
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    let raf = 0;
    let acc = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (!running) return;
      acc += Math.min(50, Math.max(0, now - last));
      last = now;
      const slow = koCinematic.current.active;
      const stepMs = (1000 / FPS) * (slow ? 0.28 : 1);

      while (acc >= stepMs) {
        acc -= stepMs;
        if (hitStopRef.current > 0) {
          hitStopRef.current--;
        } else if (!overRef.current) {
          frame.current++;
          if (slow) {
            koCinematic.current.t++;
            koCinematic.current.zoom = 1 + koCinematic.current.t * 0.004;
            if (koCinematic.current.t >= koCinematic.current.maxT) {
              finishRoundEvent();
            }
          } else if (announceTRef.current > 0) {
            announceTRef.current--;
            if (announceTRef.current === 0) {
              roundActiveRef.current = true;
              playActionCue("bumper", 1.35);
            }
          } else {
            timerRef.current = Math.max(0, timerRef.current - 1 / FPS);
            updateFighterEvent(p1.current, cpu.current, false);
            cpuAIEvent(cpu.current, p1.current);
            updateFighterEvent(cpu.current, p1.current, true);

            for (const pr of projectiles.current) {
              pr.x += pr.vx;
              pr.life--;
              pr.trail.push({ x: pr.x, y: pr.y });
              if (pr.trail.length > 8) pr.trail.shift();
              const target = pr.owner === "p1" ? cpu.current : p1.current;
              if (overlap({ x: pr.x, y: pr.y, w: pr.w, h: pr.h }, hurtbox(target))) {
                applyHitEvent(
                  "fireball",
                  pr.owner === "p1" ? p1.current : cpu.current,
                  target,
                  isBlocking(target, pr.owner === "p1" ? p1.current : cpu.current),
                );
                pr.life = 0;
              }
            }
            projectiles.current = projectiles.current.filter(
              (p) => p.life > 0 && p.x > -40 && p.x < STAGE_W + 40,
            );

            if (comboShow.current > 0) comboShow.current--;

            if (cpu.current.state === "ko" && !koCinematic.current.active) {
              triggerKoCinematicEvent(cpu.current, p1.current);
            } else if (p1.current.state === "ko" && !koCinematic.current.active) {
              triggerKoCinematicEvent(p1.current, cpu.current);
            } else if (p1.current.state === "ko" || timerRef.current <= 0) {
              if (timerRef.current <= 0 && p1.current.state !== "ko") {
                cpu.current.state = "win";
                p1.current.state = "ko";
                triggerKoCinematicEvent(p1.current, cpu.current);
              }
            }
          }
        }
      }

      const fx = juiceRef.current;
      updateParticles(particles.current);
      for (let i = floatTexts.current.length - 1; i >= 0; i--) {
        const ft = floatTexts.current[i];
        ft.life--;
        ft.y -= 0.6;
        if (ft.life <= 0) floatTexts.current.splice(i, 1);
      }
      for (let i = impactRings.current.length - 1; i >= 0; i--) {
        const ring = impactRings.current[i];
        ring.life--;
        if (ring.life <= 0) impactRings.current.splice(i, 1);
      }

      const slowMo = koCinematic.current.active;
      const victim = koCinematic.current.victimId === "p1" ? p1.current : cpu.current;
      const zoom = slowMo ? koCinematic.current.zoom : 1;
      if (shakeRef.current.t > 0) {
        shakeRef.current.t--;
        shakeRef.current.amp *= 0.88;
      } else {
        shakeRef.current.amp = 0;
      }

      const { width, height, ratio, scale, left, top } = stage;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = "#17263b";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#1b283a";
      ctx.fillRect(0, Math.max(0, top + FLOOR_Y * scale), width, height);
      ctx.translate(left, top);
      ctx.scale(scale, scale);
      ctx.save();
      if (shakeRef.current.amp > 0.2) {
        const sx = (Math.random() * 2 - 1) * shakeRef.current.amp;
        const sy = (Math.random() * 2 - 1) * shakeRef.current.amp * 0.7;
        ctx.translate(sx, sy);
      }
      if (slowMo) {
        const zx = victim.x + victim.w / 2;
        const zy = victim.y + victim.h / 2;
        ctx.translate(STAGE_W / 2, (height * .51 - top) / scale);
        ctx.scale(zoom, zoom);
        ctx.translate(-zx, -zy);
      }

      // Extend the skyline into the side fields while the ring and fighters retain their scale.
      const sceneKey = [roundRef.current, Math.floor(frame.current / 5), slowMo, p1.current.charId, cpu.current.charId].join("/");
      if (sceneKey !== lastScenery) {
        paintArena(painter, roundRef.current, frame.current, slowMo, p1.current.charId === "lalin" || cpu.current.charId === "lalin");
        lastScenery = sceneKey;
      }
      const wings = Math.ceil(width / (STAGE_W * scale) / 2);
      for (let i = -wings; i <= wings; i++) {
        ctx.save();
        const mirror = Math.abs(i) % 2 === 1;
        ctx.translate((i + Number(mirror)) * STAGE_W, 0);
        if (mirror) ctx.scale(-1, 1);
        ctx.drawImage(scenery, 0, 0);
        ctx.restore();
      }
      for (const f of [p1.current, cpu.current]) {
        const altitude = Math.max(0, FLOOR_Y - f.y - f.h);
        ctx.fillStyle = "rgba(13,25,39,0.45)";
        ctx.beginPath();
        ctx.ellipse(f.x+f.w/2, FLOOR_Y+2, Math.max(10,24-altitude*.09), 5, 0, 0, Math.PI*2);
        ctx.fill();
      }

      const drawAttackVfx = (f: Fighter) => {
        if (f.state !== "attack" || !f.attack) return;
        const ph = f.attackPhase;
        const t = f.stateT;

        if (f.attack === "fireball") {
          const a = ATTACKS.fireball;
          const charge =
            ph === "startup" ? Math.min(1, t / Math.max(1, a.startup)) : ph === "active" ? 1 : 0.45;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const warm = f.charId === "dogukan";
          const c1 = warm ? "rgba(251,146,60," : "rgba(56,189,248,";
          const c2 = warm ? "rgba(234,88,12," : "rgba(14,165,233,";
          const r = 10 + charge * 26;
          ctx.fillStyle = `${c1}${0.35 + charge * 0.35})`;
          ctx.shadowColor = warm ? "#f97316" : "#0ea5e9";
          ctx.shadowBlur = 18 + charge * 12;
          ctx.beginPath();
          ctx.arc(14, -32, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `${c2}${0.5 + charge * 0.25})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(14, -32, r + 6, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 6; i++) {
            const ang = (frame.current * 0.12 + i / 6) * Math.PI * 2;
            ctx.globalAlpha = 0.35 * charge;
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(14 + Math.cos(ang) * (r * 0.4), -32 + Math.sin(ang) * (r * 0.4));
            ctx.lineTo(14 + Math.cos(ang) * (r + 18), -32 + Math.sin(ang) * (r + 18));
            ctx.stroke();
          }
          ctx.restore();
          return;
        }

        const atk = f.attack;
        const pulse =
          ph === "active" ? 0.85 + Math.sin(frame.current * 0.8) * 0.15 : ph === "startup" ? 0.35 + t * 0.04 : 0.4;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        if (atk === "lp" || atk === "hp") {
          ctx.strokeStyle =
            atk === "hp" ? `rgba(248,113,113,${pulse})` : `rgba(253,224,71,${pulse})`;
          ctx.lineWidth = atk === "hp" ? 7 : 4;
          ctx.shadowColor = atk === "hp" ? "#ef4444" : "#fbbf24";
          ctx.shadowBlur = atk === "hp" ? 18 : 10;
          ctx.beginPath();
          ctx.arc(8, -36, atk === "hp" ? 56 : 38, -0.45, 1.15);
          ctx.stroke();
          ctx.shadowBlur = 0;
          for (let i = 0; i < 5; i++) {
            ctx.globalAlpha = 0.25 * pulse;
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(22 + i * 6, -22 - i * 5);
            ctx.lineTo(44 + i * 10, -48 - i * 3);
            ctx.stroke();
          }
        } else if (atk === "lk") {
          ctx.strokeStyle = `rgba(52,211,153,${pulse})`;
          ctx.lineWidth = 5;
          ctx.shadowColor = "#22c55e";
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(-6, -6);
          ctx.quadraticCurveTo(38, 12, 54, -12);
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (atk === "hk") {
          ctx.strokeStyle = `rgba(251,191,36,${pulse})`;
          ctx.lineWidth = 9;
          ctx.shadowColor = "#ea580c";
          ctx.shadowBlur = 20;
          ctx.beginPath();
          ctx.arc(-4, -26, 64, -0.15 * Math.PI, 1.2 * Math.PI);
          ctx.stroke();
          ctx.fillStyle = `rgba(239,68,68,${pulse * 0.45})`;
          ctx.beginPath();
          ctx.arc(52, -32, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      };

      const drawThrowVfx = (f: Fighter) => {
        if (f.state !== "throwing") return;
        ctx.save();
        ctx.strokeStyle = "rgba(167,139,250,0.9)";
        ctx.lineWidth = 4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, -32, 48, 0, Math.PI * 1.6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      };

      const drawFighter = (f: Fighter) => {
        const flash = f.state === "hitstun" && frame.current % 4 < 2;
        if (flash) ctx.globalAlpha = 0.55;
        ctx.save();
        ctx.translate(f.x + f.w / 2, f.y + f.h);
        ctx.scale(f.facing, 1);
        let scale = 1;
        if (f.state === "crouch") scale = 0.85;
        if (f.state === "attack") scale = 1.1;
        if (f.state === "throwing" || f.state === "thrown") scale = 1.05;
        if (slowMo && f.id === koCinematic.current.victimId) scale *= 1.15;
        ctx.scale(scale, scale);
        drawAttackVfx(f);
        drawThrowVfx(f);
        paintFighter(ctx, f, frame.current);
        ctx.restore();
        ctx.globalAlpha = 1;
      };

      drawFighter(p1.current);
      drawFighter(cpu.current);

      for (const pr of projectiles.current) {
        ctx.globalAlpha = 0.35;
        for (const tr of pr.trail) {
          ctx.font = "16px serif";
          ctx.fillText(CHARS[pr.charId].fireEmoji, tr.x, tr.y + pr.h);
        }
        ctx.globalAlpha = 1;
        ctx.font = "24px serif";
        ctx.fillText(CHARS[pr.charId].fireEmoji, pr.x, pr.y + pr.h);
      }
      for (const ring of impactRings.current) {
        const t = 1 - ring.life / ring.maxLife;
        const r = 18 + ring.maxR * t;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.max(0, 1 - t) * 0.65;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 6 * (1 - t) + 1.2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = Math.max(0, 1 - t) * 0.24;
        ctx.fillStyle = ring.color;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, r * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (hitStopRef.current > 0) {
        const cx = (p1.current.x + p1.current.w / 2 + cpu.current.x + cpu.current.w / 2) / 2;
        const cy = (p1.current.y + p1.current.h * 0.38 + cpu.current.y + cpu.current.h * 0.38) / 2;
        const hs = hitStopRef.current;
        const k = Math.min(1, hs / 10);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const rad = 36 + (10 - hs) * 10;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, `rgba(255,255,255,${0.45 * k})`);
        g.addColorStop(0.35, `rgba(253,224,71,${0.35 * k})`);
        g.addColorStop(0.65, `rgba(248,113,113,${0.2 * k})`);
        g.addColorStop(1, "rgba(239,68,68,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.35 * k})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2 + frame.current * 0.05;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14);
          ctx.lineTo(cx + Math.cos(ang) * rad * 0.92, cy + Math.sin(ang) * rad * 0.92);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();

      fx.update();
      fx.draw(ctx, STAGE_W, STAGE_H);

      for (const ft of floatTexts.current) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life / 40);
        ctx.fillStyle = ft.color;
        ctx.font = canvasFont(`bold ${18 * ft.scale}px var(--font-nunito), sans-serif`);
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(0,0,0,0.5)";
        ctx.lineWidth = 3;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      const hudScale = Math.min(1.3, width / STAGE_W);
      const hudWidth = width / hudScale, hudHeight = stage.hudHeight / hudScale;
      ctx.setTransform(ratio * hudScale, 0, 0, ratio * hudScale, 0, stage.hudTop * ratio);
      if (comboShow.current > 0 && comboDisplay.current >= 2) {
        ctx.fillStyle = "#f472b6";
        ctx.font = canvasFont("bold 16px var(--font-nunito), sans-serif");
        ctx.textAlign = "center";
        ctx.fillText(`${comboDisplay.current}x SERİ`, hudWidth / 2, 72);
      }

      const barW = Math.min(144, hudWidth * .34);
      const drawHp = (f: Fighter, x: number, align: "left" | "right") => {
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillRect(x, 22, barW, 8);
        const pct = f.hp / f.maxHp;
        ctx.fillStyle = pct < 0.25 ? "#ef4444" : f.accent;
        const w = barW * pct;
        if (align === "right") ctx.fillRect(x + barW - w, 22, w, 8);
        else ctx.fillRect(x, 22, w, 8);
        ctx.fillStyle = "#fff";
        ctx.font = canvasFont("bold 18px var(--font-nunito), sans-serif");
        ctx.textAlign = align;
        ctx.fillText(`${f.emoji} ${f.name}`, x + (align === "left" ? 0 : barW), 18);
      };
      drawHp(p1.current, 12, "left");
      drawHp(cpu.current, hudWidth - barW - 12, "right");

      if (p1.current.hp / p1.current.maxHp < 0.3) {
        const v = ctx.createRadialGradient(hudWidth / 2, hudHeight / 2, 80, hudWidth / 2, hudHeight / 2, hudWidth / 1.1);
        v.addColorStop(0, "transparent");
        v.addColorStop(1, "rgba(220,38,38,0.25)");
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, hudWidth, hudHeight);
      }

      ctx.fillStyle = "#fde047";
      ctx.font = canvasFont("bold 20px var(--font-nunito), sans-serif");
      ctx.textAlign = "center";
      ctx.fillText(String(Math.ceil(timerRef.current)), hudWidth / 2, 28);

      if (announceTRef.current > 0) {
        const p = announceTRef.current / 90;
        const intro = 1 - p;
        const scale = 0.9 + Math.min(1, intro * 2.8) * 0.2;
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(0, hudHeight / 2 - 50, hudWidth, 100);
        ctx.save();
        ctx.translate(hudWidth / 2, hudHeight / 2 + 8);
        ctx.scale(scale, scale);
        ctx.globalAlpha = 0.75 + Math.min(1, intro * 2) * 0.25;
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 4;
        ctx.font = canvasFont(`bold ${24 + Math.round((1 - Math.min(1, intro * 2)) * 10)}px var(--font-nunito), sans-serif`);
        ctx.strokeText(announceRef.current, 0, 0);
        ctx.fillText(announceRef.current, 0, 0);
        ctx.restore();
      }

      if (slowMo) {
        const pulse = 1 + Math.sin(frame.current * 0.2) * 0.08;
        ctx.save();
        ctx.translate(hudWidth / 2, hudHeight / 2 - 20);
        ctx.scale(pulse * 1.8, pulse * 1.8);
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 4;
        ctx.font = canvasFont("bold 42px var(--font-nunito), sans-serif");
        ctx.textAlign = "center";
        ctx.strokeText("K.O.", 0, 0);
        ctx.fillText("K.O.", 0, 0);
        ctx.restore();
      }

      if (keyHints) {
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.font = canvasFont("10px var(--font-nunito), sans-serif");
        ctx.textAlign = "center";
        ctx.fillText("Z/X/C/V vur · B yakala · ↓+Z ateş", hudWidth / 2, hudHeight - 8);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [running, charLocked, p1Char, resetRound, scoreGame, tryAttack, tryThrow]);

  return (
    <div className="game-panel canvas-game fighting-game">
      <ScoreHud
        score={score}
        selfHigh={scoreGame.selfHigh}
        rivalHigh={scoreGame.rivalHigh}
        rivalName={scoreGame.rivalName}
        playerName={scoreGame.playerName}
      />
      {!charLocked && <p className="round-label">Dövüş Arenası · Üç raunt</p>}
      {!active && (
        <p className="game-waiting">ℹ️ Başla&apos;ya basınca dövüş başlar</p>
      )}

      {!charLocked && (
        <div className="fight-char-select">
          <p>Kimi oynayacaksın?</p>
          <div className="fight-char-btns">
            <button type="button" className="btn-primary fight-char-btn" onClick={() => pickChar("dogukan")}>
              🥋 Doğukan
            </button>
            <button type="button" className="btn-primary fight-char-btn fight-char-serkan" onClick={() => pickChar("serkan")}>
              🦸 Serkan
            </button>
            <button
              type="button"
              className="btn-primary fight-char-btn fight-char-lalin"
              onClick={() => pickChar("lalin")}
            >
              🪶 Lalin · Çift zıpla
            </button>
          </div>
        </div>
      )}

      {charLocked && (
        <div className="fight-roster-bar">
          <p className="round-label">
            {CHARS[p1Char].name} · Raunt {round} · {announce}
          </p>
          {!over && (
            <button type="button" aria-label="Dövüşçü seç" onClick={reset}>
              🥋 Seç
            </button>
          )}
        </div>
      )}

      <div className="gf-fight-window" ref={actionWindow} aria-hidden />
      <div className="fight-stage">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          className="game-canvas touch-canvas fighting-canvas"
        />
      </div>
      {charLocked && !over && <GameTouchBar gameId="dovus-arenasi" directionPad={<FightPad />} />}
      {over && (
        <div className="game-over">
          <p>🥋 {endText} Skor: {score}</p>
          <button type="button" className="btn-primary" onClick={reset}>
            Tekrar oyna
          </button>
        </div>
      )}
    </div>
  );
}
