import type { StorySceneMap } from '../../game/types/story';
import { hubViridianForestSceneId } from './hub_viridian_forest';

export const hubRoute1SceneId = 'hub:route1';

export const hubRoute1Scenes: StorySceneMap = {
  [hubRoute1SceneId]: {
    id: hubRoute1SceneId,
    paragraphs: [
      'A Rota 1 liga Pallet ao sul e Viridian ao norte, com campos abertos nas laterais.',
      'Sem distrações, você pode decidir para onde seguir.',
    ],
    choices: [
      {
        id: 'travel-pallet',
        label: 'Retornar para Pallet Town',
        nextSceneId: 'hub:pallet',
        effects: [{ type: 'goToLocation', locationId: 'pallet', nextSceneId: 'hub:pallet' }],
      },
      {
        id: 'travel-viridian',
        label: 'Seguir para Viridian City',
        nextSceneId: 'hub:viridian',
        effects: [{ type: 'goToLocation', locationId: 'viridian', nextSceneId: 'hub:viridian' }],
      },
      {
        id: 'travel-forest',
        label: 'Seguir para Viridian Forest',
        nextSceneId: hubViridianForestSceneId,
        requiresFlag: 'canProceed',
        blockedText: 'Um guarda te impede de passar até você entregar o pacote do Professor Oak.',
        effects: [{ type: 'goToLocation', locationId: 'viridian_forest', nextSceneId: hubViridianForestSceneId }],
      },
      {
        id: 'stay-route1',
        label: 'Observar a trilha mais um pouco',
        nextSceneId: hubRoute1SceneId,
      },
      {
        id: 'explore-grass',
        label: 'Explorar a grama alta',
        nextSceneId: hubRoute1SceneId,
        effects: [
          {
            type: 'rollWildEncounter',
            locationId: 'route1',
            enemyReturnSceneId: hubRoute1SceneId,
            noEncounterNextSceneId: 'hub:route1:no-encounter',
          },
        ],
      },
      {
        id: 'fight-youngster',
        label: 'Enfrentar o Youngster na trilha',
        nextSceneId: hubRoute1SceneId,
        effects: [
          {
            type: 'startTrainerBattle',
            trainerId: 'route1_youngster_1',
            returnSceneIdWin: hubRoute1SceneId,
          },
        ],
      },
    ],
  },
  'hub:route1:no-encounter': {
    id: 'hub:route1:no-encounter',
    paragraphs: ['Você espera alguns instantes, mas nada surge na grama.'],
    choices: [
      {
        id: 'back-to-route1',
        label: 'Voltar para a trilha',
        nextSceneId: hubRoute1SceneId,
      },
    ],
  },
};
