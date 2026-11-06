import type { CharacterModelId } from '../types';

export interface CharacterModelDefinition {
  jsonUrl: string;
  atlasUrl: string;
  idle: string;
  attack: string;
  damage: string;
  win: string;
  dead: string;
  roleSkills: Record<'WARRIOR' | 'HEALER' | 'GUARDIAN', string>;
  ultimate: string;
}

const CHARACTER_MODELS: Record<CharacterModelId, CharacterModelDefinition> = {
  zoro: {
    jsonUrl: '/assets/zoro/Hero_69.json',
    atlasUrl: '/assets/zoro/Hero_69.atlas.atlas',
    idle: 'idling',
    attack: 'swipe',
    damage: 'damage',
    win: 'win',
    dead: 'dead',
    roleSkills: { WARRIOR: 'skill1', HEALER: 'skill3', GUARDIAN: 'skill2' },
    ultimate: 'skill5',
  },
};

export function getCharacterModel(characterId: CharacterModelId): CharacterModelDefinition {
  return CHARACTER_MODELS[characterId] ?? CHARACTER_MODELS.zoro;
}
