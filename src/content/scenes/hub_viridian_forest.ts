import type { StorySceneMap } from '../../game/types/story';

export const hubViridianForestSceneId = 'hub:viridian_forest';

export const hubViridianForestScenes: StorySceneMap = {
  [hubViridianForestSceneId]: {
    id: hubViridianForestSceneId,
    paragraphs: [
      'A Viridian Forest é densa e úmida, com raios de sol atravessando a copa das árvores.',
      'Insetos se movem pela grama alta, e um treinador observa atento.',
    ],
    choices: [
      {
        id: 'explore-forest-grass',
        label: 'Explorar a grama',
        nextSceneId: hubViridianForestSceneId,
        effects: [
          {
            type: 'rollWildEncounter',
            locationId: 'viridian_forest',
            enemyReturnSceneId: hubViridianForestSceneId,
            noEncounterNextSceneId: 'hub:viridian_forest:no-encounter',
          },
        ],
      },
      {
        id: 'fight-bugcatcher',
        label: 'Enfrentar o Bug Catcher',
        nextSceneId: hubViridianForestSceneId,
        effects: [
          {
            type: 'startTrainerBattle',
            trainerId: 'viridian_forest_bugcatcher_1',
            returnSceneIdWin: hubViridianForestSceneId,
          },
        ],
      },
      {
        id: 'pickup-forest-item',
        label: 'Pegar o item no chão',
        nextSceneId: hubViridianForestSceneId,
        effects: [
          { type: 'giveItem', itemId: 'potion', qty: 1, onceFlag: 'picked_forest_potion' },
        ],
      },
      {
        id: 'return-viridian',
        label: 'Voltar para Viridian City',
        nextSceneId: 'hub:viridian',
        effects: [{ type: 'goToLocation', locationId: 'viridian', nextSceneId: 'hub:viridian' }],
      },
    ],
  },
  'hub:viridian_forest:no-encounter': {
    id: 'hub:viridian_forest:no-encounter',
    paragraphs: ['Você espera por alguns instantes, mas nada aparece na grama.'],
    choices: [
      {
        id: 'back-to-forest',
        label: 'Continuar pela floresta',
        nextSceneId: hubViridianForestSceneId,
      },
    ],
  },
};
