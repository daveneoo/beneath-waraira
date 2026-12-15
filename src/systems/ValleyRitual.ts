import type { SaveData } from '../core/Types';

export const CANE = 'weapon_cana_bendita';
export const offerings = ['loot_nail', 'loot_saint', 'loot_tear'];
export function hasOfferings(save: SaveData): boolean {
  return offerings.every((id) => save.worldState.collectedWorldItems.includes(id));
}
export function canTake(save: SaveData, id: string, lampOn: boolean): boolean {
  if (id === 'loot_cane')
    return !lampOn && hasOfferings(save) && save.worldState.discoveredSecrets.includes('secret_chapel');
  if (offerings.includes(id) || id === 'loot_fuse' || id === 'loot_wax')
    return save.worldState.discoveredSecrets.includes('secret_' + id);
  return true;
}
export function isGuardian(id: string): boolean {
  return id === 'mini_remachador' || id === 'mini_campanera';
}
