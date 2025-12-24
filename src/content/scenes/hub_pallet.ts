import type { StorySceneMap } from '../../game/types/story';
import { pokecenterSceneId } from './pallet_pokecenter';
import { oakQuestStartSceneId } from './oak_quest_start';
import { oakQuestFinishSceneId } from './oak_quest_finish';

export const hubPalletSceneId = 'hub:pallet';

export const hubPalletScenes: StorySceneMap = {
  [hubPalletSceneId]: {
    id: hubPalletSceneId,
    paragraphs: [
      'Pallet segue pacata com o mar ao sul e a trilha da Rota 1 ao norte.',
      'Você pode descansar na cidade ou seguir viagem.',
    ],
    choices: [
      {
        id: 'travel-route1',
        label: 'Seguir para a Rota 1',
        nextSceneId: 'hub:route1',
        effects: [{ type: 'goToLocation', locationId: 'route1', nextSceneId: 'hub:route1' }],
      },
      {
        id: 'visit-pokecenter',
        label: 'Visitar o Poké Center',
        nextSceneId: pokecenterSceneId,
      },
      {
        id: 'stay-pallet',
        label: 'Permanecer em Pallet por agora',
        nextSceneId: hubPalletSceneId,
      },
      {
        id: 'talk-oak-start',
        label: 'Falar com Oak',
        nextSceneId: oakQuestStartSceneId,
        requiresFlag: 'oakQuestAvailable',
      },
      {
        id: 'talk-oak-finish',
        label: 'Entregar o pacote para Oak',
        nextSceneId: oakQuestFinishSceneId,
        requiresFlag: 'hasOakParcel',
        blockedText: 'Você não tem o pacote ainda.',
      },
      {
        id: 'type-test-battle',
        label: 'Teste de efetividade de tipos',
        nextSceneId: 'hub:pallet:type-test',
      },
    ],
  },
  'hub:pallet:type-test': {
    id: 'hub:pallet:type-test',
    paragraphs: [
      'Um instrutor oferece um treino rápido para demonstrar efetividade de tipos.',
      'Use um golpe Normal em Gastly para ver que não afeta, e observe Gust super efetivo contra um alvo Grass.',
    ],
    choices: [
      {
        id: 'start-type-test-battle',
        label: 'Iniciar batalha de teste',
        nextSceneId: hubPalletSceneId,
        effects: [
          { type: 'startTrainerBattle', trainerId: 'type_tester', returnSceneIdWin: hubPalletSceneId },
        ],
      },
      {
        id: 'back-to-pallet',
        label: 'Voltar para Pallet',
        nextSceneId: hubPalletSceneId,
      },
    ],
  },
};
