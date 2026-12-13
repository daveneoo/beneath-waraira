import type { AudioZoneId, HudState, PlayerStateId, SurfaceMaterial, WeaponId } from './Types';

export interface GameEventMap {
  'player:stateChanged': { from: PlayerStateId; to: PlayerStateId };
  'player:footstep': { material: SurfaceMaterial; x: number; y: number };
  'player:lampToggled': { on: boolean; x: number; y: number };
  'player:damaged': { amount: number; hpRemaining: number; sourceX: number };
  'player:healed': { amount: number; chargesRemaining: number };
  'player:died': { x: number; y: number; safeX: number; safeY: number; sectorId: string };
  'combat:swing': { weaponId: WeaponId; heavy: boolean; x: number; y: number };
  'combat:hit': { targetId: string; damage: number; heavy: boolean; critical: boolean; x: number; y: number };
  'combat:parrySuccess': { attackerId: string; x: number; y: number; hitstopFrames: number };
  'combat:riposte': { targetId: string; damage: number; x: number; y: number };
  'world:sectorChanged': { sectorId: string; name: string; subtitle: string; audioZone: AudioZoneId };
  'world:barrelLit': { barrelId: string; sectorId: string; firstTime: boolean };
  'world:barrelRest': { barrelId: string; sectorId: string };
  'world:shortcutUnlocked': { shortcutId: string; unlocksLadderId?: string };
  'world:secretRevealed': { secretId: string };
  'world:itemPickedUp': { pickupId: string; itemIds: string[] };
  'world:ashMarkRecovered': { embersRecovered: number };
  'enemy:alerted': { enemyId: string; x: number; y: number };
  'fauna:ambushWarn': { faunaId: string; x: number; y: number };
  'boss:started': { bossId: string; name: string };
  'boss:phaseChanged': { bossId: string; phase: 2 };
  'boss:defeated': { bossId: string };
  'ui:hudUpdate': HudState;
  'ui:engravingChar': { char: string; length: number };
  'ui:nameConfirmed': { engravedName: string };
  'save:completed': { slotId: number; updatedAt: string };
}

export type EventHandler<T> = (payload: T) => void;

export class EventBus<TEvents extends object = GameEventMap> {
  private readonly listeners = new Map<keyof TEvents, Set<EventHandler<unknown>>>();

  public on<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void {
    let bucket = this.listeners.get(event);
    if (!bucket) {
      bucket = new Set<EventHandler<unknown>>();
      this.listeners.set(event, bucket);
    }
    bucket.add(handler as EventHandler<unknown>);
    return () => {
      this.off(event, handler);
    };
  }

  public once<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void {
    const wrapper: EventHandler<TEvents[K]> = (payload) => {
      this.off(event, wrapper);
      handler(payload);
    };
    return this.on(event, wrapper);
  }

  public off<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): void {
    const bucket = this.listeners.get(event);
    if (!bucket) {
      return;
    }
    bucket.delete(handler as EventHandler<unknown>);
    if (bucket.size === 0) {
      this.listeners.delete(event);
    }
  }

  public emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    const bucket = this.listeners.get(event);
    if (!bucket || bucket.size === 0) {
      return;
    }
    for (const listener of bucket) {
      listener(payload);
    }
  }

  public clear(event?: keyof TEvents): void {
    if (event !== undefined) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  public listenerCount<K extends keyof TEvents>(event: K): number {
    return this.listeners.get(event)?.size ?? 0;
  }
}

export const gameEvents = new EventBus<GameEventMap>();
