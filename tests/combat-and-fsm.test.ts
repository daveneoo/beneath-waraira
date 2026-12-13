import { describe, expect, it } from 'vitest';
import { COMBAT_CONSTANTS, TIMESTEP } from '../src/config/physicsConstants';
import { EventBus, type GameEventMap } from '../src/core/EventBus';
import { HitstopManager } from '../src/core/HitstopManager';
import type { InputSnapshot } from '../src/core/Types';
import enemiesData from '../src/data/enemies.json';
import { HollowedFSM, type HollowedStepContext } from '../src/fsm/HollowedFSM';
import { PlayerFSM, type PlayerStepContext } from '../src/fsm/PlayerFSM';
import { RiverFaunaFSM, type RiverFaunaStepContext } from '../src/fsm/RiverFaunaFSM';
import { InputBuffer } from '../src/input/InputBuffer';
import { UnifiedInputManager } from '../src/input/UnifiedInputManager';
import { CombatSystem, type CombatTargetEnemy } from '../src/systems/CombatSystem';
import { LampLightSystem } from '../src/systems/LampLightSystem';
import { StaminaSystem } from '../src/systems/StaminaSystem';

const DT_MS = TIMESTEP.FIXED_DT_MS;

function makeInput(overrides: Partial<InputSnapshot> = {}): InputSnapshot {
  return {
    moveX: 0,
    moveY: 0,
    jumpPressed: false,
    jumpHeld: false,
    jumpJustReleased: false,
    attackPressed: false,
    attackHeld: false,
    attackJustReleased: false,
    attackHoldMs: 0,
    dodgeParryPressed: false,
    lampPressed: false,
    lampHeld: false,
    lampHoldMs: 0,
    healTriggered: false,
    interactPressed: false,
    pausePressed: false,
    activeInputCount: 0,
    ...overrides
  };
}

function makePlayerCtx(
  stamina: StaminaSystem,
  buffer: InputBuffer,
  combat: CombatSystem,
  overrides: Partial<PlayerStepContext> = {}
): PlayerStepContext {
  return {
    input: makeInput(),
    buffer,
    stamina,
    weapon: combat.getWeaponFrameData('weapon_forged_rebar'),
    isGrounded: true,
    onLadder: false,
    canRiposte: false,
    thermosCharges: 3,
    hp: 100,
    maxHp: 100,
    lampOn: false,
    dtMs: DT_MS,
    ...overrides
  };
}

describe('Combat, FSMs, Lamp Stealth & Mobile Controls', () => {
  it('loads all 3 distinct starter weapons with differentiated 60Hz frame data and El Silbón moveset', () => {
    const combat = new CombatSystem(new HitstopManager());
    const rebar = combat.getWeaponFrameData('weapon_forged_rebar');
    const machete = combat.getWeaponFrameData('weapon_notched_machete');
    const pipe = combat.getWeaponFrameData('weapon_heavy_pipe');

    expect(rebar.name).toBe('Cabilla Forjada');
    expect(rebar.light1.reachPx).toBe(34);
    expect(rebar.heavy.reachPx).toBe(38);

    // Distinct speed, stamina, reach and poise profiles across the 3 weapons
    expect(machete.light1.startupFrames).toBeLessThan(rebar.light1.startupFrames);
    expect(rebar.light1.startupFrames).toBeLessThan(pipe.light1.startupFrames);
    expect(machete.light1.staminaCost).toBeLessThan(rebar.light1.staminaCost);
    expect(rebar.light1.staminaCost).toBeLessThan(pipe.light1.staminaCost);
    expect(machete.light1.reachPx).toBe(32);
    expect(pipe.light1.reachPx).toBe(40);
    expect(pipe.heavy.maxChargeDamage).toBe(84);
    expect(pipe.heavy.maxChargePoiseDamage).toBeGreaterThan(rebar.heavy.maxChargePoiseDamage!);

    // El Silbón boss definition (with boss_machinist compatibility key)
    const silbon = enemiesData.enemies.boss_silbon;
    const compat = enemiesData.enemies.boss_machinist;
    expect(silbon.displayName).toBe('EL SILBÓN');
    expect(compat.displayName).toBe('EL SILBÓN');
    expect(silbon.phase2HpRatio).toBe(0.5);
    expect(silbon.moveset.phase1.every((m) => m.parryable)).toBe(true);
    const ambush = silbon.moveset.phase2.find((m) => m.id === 'inverted_whistle_ambush');
    const slam = silbon.moveset.phase2.find((m) => m.id === 'bone_sack_slam');
    expect(ambush?.parryable).toBe(true);
    expect(slam?.parryable).toBe(false);
    expect(slam?.shockwaveRadiusPx).toBeGreaterThan(0);
  });

  it('executes successful Parry -> 10f hitstop, 96f stagger on Hollowed, stamina refund, and Riposte critical', () => {
    const hitstop = new HitstopManager();
    const events = new EventBus<GameEventMap>();
    const combat = new CombatSystem(hitstop, events);
    const stamina = new StaminaSystem(100);
    const buffer = new InputBuffer();
    const playerFSM = new PlayerFSM('Idle');
    const lamp = new LampLightSystem(true);

    const commuterCfg = enemiesData.enemies.hollowed_commuter;
    const hollowedFSM = new HollowedFSM(commuterCfg, -1);

    let parryEvents = 0;
    let riposteEvents = 0;
    events.on('combat:parrySuccess', (payload) => {
      parryEvents += 1;
      expect(payload.hitstopFrames).toBe(COMBAT_CONSTANTS.PARRY_HITSTOP_FRAMES);
    });
    events.on('combat:riposte', () => {
      riposteEvents += 1;
    });

    // Trigger neutral Parry (moveX === 0, dodgeParryPressed === true)
    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        input: makeInput({ dodgeParryPressed: true, moveX: 0 })
      })
    );
    expect(playerFSM.getState()).toBe('Parry');
    expect(stamina.getCurrent()).toBe(88);

    // Advance 4 frames into active parry window (f4..f14)
    for (let i = 0; i < 4; i += 1) {
      playerFSM.step(makePlayerCtx(stamina, buffer, combat));
    }
    expect(playerFSM.isParryActive()).toBe(true);

    const hollowedCtx: HollowedStepContext = {
      enemyX: 120,
      enemyY: 100,
      patrolMinX: 80,
      patrolMaxX: 160,
      playerX: 100,
      playerY: 100,
      playerAlive: true,
      playerCrouching: false,
      playerInShallowWater: false,
      hasLineOfSight: true,
      lampSystem: lamp,
      dtMs: DT_MS
    };

    const resolution = combat.resolveEnemyAttackOnPlayer({
      attack: {
        attackerId: 'vaciado_1',
        swingId: 1,
        hitbox: { x: 94, y: 88, w: 28, h: 24 },
        originX: 120,
        damage: commuterCfg.damage,
        poiseDamage: commuterCfg.poiseDamage,
        parryable: true
      },
      playerHurtbox: { x: 94, y: 86, w: 12, h: 28 },
      playerHp: 100,
      playerFSM,
      playerStepCtx: makePlayerCtx(stamina, buffer, combat),
      stamina,
      onEnemyParried: (frames) => hollowedFSM.enterParryStagger(hollowedCtx, frames)
    });

    expect(resolution.outcome).toBe('parried');
    expect(resolution.damageTaken).toBe(0);
    expect(resolution.hitstopFrames).toBe(10);
    expect(resolution.parryStaggerFrames).toBe(96);
    expect(hitstop.getRemainingFrames()).toBe(10);
    expect(parryEvents).toBe(1);
    expect(hollowedFSM.getState()).toBe('Staggered');
    expect(hollowedFSM.getStaggerRemainingFrames()).toBe(96);
    expect(hollowedFSM.isOpenForRiposte()).toBe(true);
    // Stamina refunded (+25 ST clamped to 100)
    expect(stamina.getCurrent()).toBeGreaterThanOrEqual(99);

    // Now trigger Riposte on staggered Hollowed
    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        canRiposte: hollowedFSM.isOpenForRiposte(),
        input: makeInput({ attackPressed: true })
      })
    );
    expect(playerFSM.getState()).toBe('Riposte');

    // Step to active frame of Riposte (startup 6f -> f7 active)
    const rebar = combat.getWeaponFrameData('weapon_forged_rebar');
    for (let f = 0; f < 7; f += 1) {
      playerFSM.step(makePlayerCtx(stamina, buffer, combat));
    }
    const activeMove = playerFSM.getActiveAttackMove(rebar);
    expect(activeMove?.id).toBe('riposte');

    const enemyTarget: CombatTargetEnemy = {
      id: 'vaciado_1',
      hurtbox: { x: 108, y: 86, w: 14, h: 30 },
      hp: commuterCfg.hp,
      poise: commuterCfg.poiseMax,
      poiseMax: commuterCfg.poiseMax,
      isParriedStaggered: true
    };

    const riposteHit = combat.resolvePlayerAttackOnEnemy({
      weaponId: 'weapon_forged_rebar',
      move: activeMove!,
      swingId: playerFSM.getSwingId(),
      maxCharged: false,
      playerOrigin: { x: 100, y: 100 },
      playerFacing: 1,
      enemy: enemyTarget
    });

    expect(riposteHit.hit).toBe(true);
    expect(riposteHit.critical).toBe(true);
    expect(riposteHit.damage).toBe(68);
    expect(riposteHit.hitstopFrames).toBe(12);
    expect(riposteEvents).toBe(1);
    expect(enemyTarget.hp).toBe(commuterCfg.hp - 68);
  });

  it('grants 14f DodgeRoll i-frames (f3..f16) and exposes vulnerable recovery (f17..f26)', () => {
    const hitstop = new HitstopManager();
    const combat = new CombatSystem(hitstop);
    const stamina = new StaminaSystem(100);
    const buffer = new InputBuffer();
    const playerFSM = new PlayerFSM('Idle');

    // Directional input + Dodge button => DodgeRoll
    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        input: makeInput({ moveX: 1, dodgeParryPressed: true })
      })
    );
    expect(playerFSM.getState()).toBe('DodgeRoll');
    expect(stamina.getCurrent()).toBe(78);

    // f1..f2 startup -> not yet invulnerable
    playerFSM.step(makePlayerCtx(stamina, buffer, combat));
    playerFSM.step(makePlayerCtx(stamina, buffer, combat));
    expect(playerFSM.isInvulnerable()).toBe(false);

    // f3..f16 -> 14 consecutive i-frames
    let iframeCount = 0;
    for (let i = 0; i < 14; i += 1) {
      playerFSM.step(makePlayerCtx(stamina, buffer, combat));
      if (playerFSM.isInvulnerable()) {
        iframeCount += 1;
      }
      if (i === 5) {
        const res = combat.resolveEnemyAttackOnPlayer({
          attack: {
            attackerId: 'caiman_1',
            swingId: 9,
            hitbox: { x: 90, y: 80, w: 30, h: 30 },
            originX: 120,
            damage: 32,
            poiseDamage: 40,
            parryable: false
          },
          playerHurtbox: { x: 94, y: 86, w: 12, h: 28 },
          playerHp: 100,
          playerFSM,
          playerStepCtx: makePlayerCtx(stamina, buffer, combat),
          stamina
        });
        expect(res.outcome).toBe('dodged');
        expect(res.damageTaken).toBe(0);
      }
    }
    expect(iframeCount).toBe(14);

    // f17 -> vulnerable recovery
    playerFSM.step(makePlayerCtx(stamina, buffer, combat));
    expect(playerFSM.getState()).toBe('DodgeRoll');
    expect(playerFSM.isInvulnerable()).toBe(false);
  });

  it('enforces Lamp ON vs OFF aggro radii, secret reveal, and caiman behavior', () => {
    const lamp = new LampLightSystem(false);

    // Verify exact aggro table
    expect(lamp.getVaciadoAggroRadiusPx(false, false)).toBe(64);
    expect(lamp.getVaciadoAggroRadiusPx(true, false)).toBe(36);
    expect(lamp.getVaciadoAggroRadiusPx(true, true)).toBe(16);
    expect(lamp.getState().haloRadiusPx).toBe(34);
    expect(lamp.canSeeFragilePlank({ x: 0, y: 0 }, 1, { x: 80, y: 0 })).toBe(false);

    lamp.setOn(true);
    expect(lamp.getVaciadoAggroRadiusPx(false, false)).toBe(160);
    expect(lamp.getVaciadoAggroRadiusPx(false, true)).toBe(88);
    expect(lamp.getState().haloRadiusPx).toBe(96);
    expect(lamp.getState().coneRangePx).toBe(152);
    expect(lamp.canSeeFragilePlank({ x: 0, y: 0 }, 1, { x: 110, y: 0 })).toBe(true);

    // Secret requires >= 300 ms exposure within 112 px with Lamp ON
    expect(lamp.updateSecretExposure('secret_1', { x: 0, y: 0 }, 1, { x: 100, y: 0 }, 200)).toBe(false);
    expect(lamp.updateSecretExposure('secret_1', { x: 0, y: 0 }, 1, { x: 100, y: 0 }, 150)).toBe(true);

    // HollowedFSM at 120 px: OFF stays in Trance, ON transitions to Alert -> Chase
    const commuterCfg = enemiesData.enemies.hollowed_commuter;
    const hollowedOff = new HollowedFSM(commuterCfg, -1);
    const lampOff = new LampLightSystem(false);
    for (let i = 0; i < 60; i += 1) {
      hollowedOff.step({
        enemyX: 220,
        enemyY: 100,
        patrolMinX: 220,
        patrolMaxX: 220,
        playerX: 100,
        playerY: 100,
        playerAlive: true,
        playerCrouching: false,
        playerInShallowWater: false,
        hasLineOfSight: true,
        lampSystem: lampOff,
        dtMs: DT_MS
      });
    }
    expect(hollowedOff.getState()).toBe('Trance');

    const hollowedOn = new HollowedFSM(commuterCfg, -1);
    for (let i = 0; i < 45; i += 1) {
      hollowedOn.step({
        enemyX: 220,
        enemyY: 100,
        patrolMinX: 220,
        patrolMaxX: 220,
        playerX: 100,
        playerY: 100,
        playerAlive: true,
        playerCrouching: false,
        playerInShallowWater: false,
        hasLineOfSight: true,
        lampSystem: lamp,
        dtMs: DT_MS
      });
    }
    expect(hollowedOn.getState()).toBe('Chase');

    // RiverFaunaFSM: Lamp ON attracts patrol and delays close ambush (+180 ms photophobia)
    const caiman = new RiverFaunaFSM(enemiesData.enemies.river_caiman, 1);
    const baseFaunaCtx: RiverFaunaStepContext = {
      faunaX: 160,
      faunaY: 220,
      waterSurfaceY: 200,
      patrolMinX: 80,
      patrolMaxX: 240,
      playerX: 130,
      playerY: 195,
      playerFacing: 1,
      playerAlive: true,
      playerInWaterOrLowScaffold: true,
      lampSystem: lamp,
      dtMs: DT_MS
    };
    const first = caiman.step(baseFaunaCtx);
    expect(first.state).toBe('SurfaceAmbush');
    expect(first.ambushWarnJustStarted).toBe(true);

    // 450 ms (27 frames) would normally trigger Lunge, but photophobia adds +180 ms (630 ms total)
    for (let i = 0; i < 28; i += 1) {
      caiman.step(baseFaunaCtx);
    }
    expect(caiman.getState()).toBe('SurfaceAmbush');

    for (let i = 0; i < 15; i += 1) {
      caiman.step(baseFaunaCtx);
    }
    expect(caiman.getState()).toBe('Lunge');
    expect(caiman.isAttackActive()).toBe(true);
  });

  it('enforces stamina negative debt, exhaustion penalty, and regeneration curve', () => {
    const stamina = new StaminaSystem(100);
    expect(stamina.consume(90)).toBe(true);
    expect(stamina.getCurrent()).toBe(10);
    expect(stamina.isExhausted()).toBe(false);

    // "Last breath" rule allows spending 25 ST when 10 ST remain (dips to -15 ST -> exhausted)
    expect(stamina.consume(25)).toBe(true);
    expect(stamina.getCurrent()).toBe(-15);
    expect(stamina.isExhausted()).toBe(true);
    expect(stamina.canPerformAction()).toBe(false);

    // After 500 ms (< 950 ms exhaustion delay), still not regenerating
    stamina.update(500, 'idle');
    expect(stamina.getCurrent()).toBe(-15);

    // After remaining 450 ms + 1000 ms regen (24 ST/s while exhausted -> +24 ST -> +9 ST, still exhausted < 25)
    stamina.update(450, 'idle');
    stamina.update(1000, 'idle');
    expect(stamina.getCurrent()).toBeCloseTo(9, 2);
    expect(stamina.isExhausted()).toBe(true);

    // Another 1000 ms -> +24 ST = 33 ST (>= 25 -> exhaustion cleared)
    stamina.update(1000, 'idle');
    expect(stamina.isExhausted()).toBe(false);
    expect(stamina.canPerformAction()).toBe(true);
  });

  it('strictly enforces <= 4 simultaneous active inputs and last-input-wins combat buffer', () => {
    const manager = new UnifiedInputManager();

    // Feed 7 simultaneous inputs at once
    manager.setTestRawState({
      moveX: 1,
      moveY: -1,
      dodgeParryHeld: true,
      attackHeld: true,
      jumpHeld: true,
      lampHeld: true,
      interactHeld: true
    });

    const snap = manager.sample(DT_MS, true);
    expect(snap.activeInputCount).toBeLessThanOrEqual(4);
    expect(snap.activeInputCount).toBe(4);
    // Highest priority inputs survive (moveX, moveY, dodgeParry, attack), lower-priority dropped
    expect(snap.moveX).toBe(1);
    expect(snap.dodgeParryPressed).toBe(true);
    expect(snap.attackPressed).toBe(true);
    expect(snap.jumpHeld).toBe(false);
    expect(snap.lampHeld).toBe(false);

    // Test InputBuffer coyote time (120 ms) & last-input-wins combat buffer (167 ms)
    const buffer = new InputBuffer();
    buffer.update(DT_MS, true);
    buffer.update(100, false); // walked off ledge 100 ms ago -> coyote still valid
    expect(buffer.canCoyoteJump()).toBe(true);
    buffer.update(30, false); // 130 ms total -> expired
    expect(buffer.canCoyoteJump()).toBe(false);

    buffer.bufferCombat('lightAttack', 0);
    buffer.bufferCombat('dodge', 1); // last-input-wins overrides attack with dodge
    expect(buffer.peekCombat()?.action).toBe('dodge');
    buffer.update(180, true);
    expect(buffer.peekCombat()).toBeNull();
  });

  it('applies Termo de Brasa at f23 and refunds charge if interrupted before f23', () => {
    const combat = new CombatSystem(new HitstopManager());
    const stamina = new StaminaSystem(100);
    const buffer = new InputBuffer();
    const playerFSM = new PlayerFSM('Idle');

    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        hp: 50,
        maxHp: 100,
        thermosCharges: 3,
        input: makeInput({ healTriggered: true })
      })
    );
    expect(playerFSM.getState()).toBe('Heal');

    // Step 10 frames (before f23) and interrupt with damage -> no charge wasted
    for (let i = 0; i < 10; i += 1) {
      const ev = playerFSM.step(makePlayerCtx(stamina, buffer, combat, { hp: 50 }));
      expect(ev.healApplied).toBe(false);
    }
    const { healInterruptedBeforeApply } = playerFSM.triggerHurt(
      makePlayerCtx(stamina, buffer, combat, { hp: 30 }),
      false
    );
    expect(healInterruptedBeforeApply).toBe(true);

    // Recover and complete full Heal to f23
    for (let i = 0; i < 20; i += 1) {
      playerFSM.step(makePlayerCtx(stamina, buffer, combat, { hp: 30 }));
    }
    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        hp: 30,
        thermosCharges: 3,
        input: makeInput({ healTriggered: true })
      })
    );
    let applied = false;
    for (let f = 0; f < 25; f += 1) {
      const ev = playerFSM.step(makePlayerCtx(stamina, buffer, combat, { hp: 30 }));
      if (ev.healApplied) {
        applied = true;
      }
    }
    expect(applied).toBe(true);
  });

  it('exits Climb cleanly via exitClimb() or horizontal movement when grounded at ladder top/bottom', () => {
    const combat = new CombatSystem(new HitstopManager());
    const stamina = new StaminaSystem(100);
    const buffer = new InputBuffer();
    const playerFSM = new PlayerFSM('Idle');

    // Enter Climb by pressing Up on a ladder
    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        onLadder: true,
        isGrounded: true,
        input: makeInput({ moveY: -1 })
      })
    );
    expect(playerFSM.getState()).toBe('Climb');

    // Case 1: Horizontal input while grounded at top/bottom of ladder exits Climb -> Run
    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        onLadder: true,
        isGrounded: true,
        input: makeInput({ moveX: 1 })
      })
    );
    expect(playerFSM.getState()).toBe('Run');
    expect(playerFSM.getFacing()).toBe(1);

    // Re-enter Climb and verify explicit exitClimb() transitions Climb -> Idle
    playerFSM.step(
      makePlayerCtx(stamina, buffer, combat, {
        onLadder: true,
        isGrounded: true,
        input: makeInput({ moveY: -1 })
      })
    );
    expect(playerFSM.getState()).toBe('Climb');

    playerFSM.exitClimb(makePlayerCtx(stamina, buffer, combat, { onLadder: true, isGrounded: true }));
    expect(playerFSM.getState()).toBe('Idle');
  });
});
