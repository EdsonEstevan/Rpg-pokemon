import type { StorySceneMap } from '../../game/types/story';
import { viridianMartParcelSceneId } from './viridian_mart_parcel';
import { hubViridianForestSceneId } from './hub_viridian_forest';

export const hubViridianSceneId = 'hub:viridian';

export const hubViridianScenes: StorySceneMap = {
  [hubViridianSceneId]: {
    id: hubViridianSceneId,
    paragraphs: [
      'Viridian recebe viajantes com ruas tranquilas e a floresta ao oeste.',
      'Por enquanto, você pode apenas decidir voltar ou explorar visualmente a cidade.',
    ],
    choices: [
      {
        id: 'travel-route1-south',
        label: 'Voltar para a Rota 1',
        nextSceneId: 'hub:route1',
        effects: [{ type: 'goToLocation', locationId: 'route1', nextSceneId: 'hub:route1' }],
      },
      {
        id: 'stay-viridian',
        label: 'Circular pela praça e pensar',
        nextSceneId: hubViridianSceneId,
      },
      {
        id: 'enter-forest',
        label: 'Entrar na Viridian Forest',
        nextSceneId: hubViridianForestSceneId,
        requiresFlag: 'canProceed',
        blockedText: 'O guarda barra a passagem até você concluir a entrega para Oak.',
        effects: [
          { type: 'goToLocation', locationId: 'viridian_forest', nextSceneId: hubViridianForestSceneId },
        ],
      },
      {
        id: 'talk-mart-clerk',
        label: 'Visitar atendente do Mart',
        nextSceneId: viridianMartParcelSceneId,
        requiresFlag: 'oakParcelQuestStarted',
        blockedText: 'O atendente não tem nada para você agora.',
      },
    ],
  },
};
