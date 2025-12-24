import type { StorySceneMap } from '../../game/types/story';

export const pokecenterSceneId = 'pallet-pokecenter:lobby';

export const pokecenterScenes: StorySceneMap = {
  [pokecenterSceneId]: {
    id: pokecenterSceneId,
    paragraphs: [
      'Você entra no Poké Center de Pallet. A enfermeira sorri atrás do balcão e há um PC e um Mart disponíveis.',
    ],
    choices: [
      {
        id: 'heal-party',
        label: 'Curar no balcão',
        nextSceneId: 'pallet-pokecenter:healed',
        effects: [{ type: 'healParty' }],
      },
      {
        id: 'access-pc',
        label: 'Acessar PC',
        nextSceneId: pokecenterSceneId,
        effects: [{ type: 'openPC', returnSceneId: pokecenterSceneId }],
      },
      {
        id: 'go-mart',
        label: 'Ir ao Mart',
        nextSceneId: pokecenterSceneId,
        effects: [{ type: 'openMart', returnSceneId: pokecenterSceneId }],
      },
      {
        id: 'leave-center',
        label: 'Sair',
        nextSceneId: 'hub:pallet',
        effects: [{ type: 'goToLocation', locationId: 'pallet', nextSceneId: 'hub:pallet' }],
      },
    ],
  },
  'pallet-pokecenter:healed': {
    id: 'pallet-pokecenter:healed',
    paragraphs: ['Sua equipe foi totalmente curada. A enfermeira deseja boa sorte!'],
    choices: [
      {
        id: 'heal-again',
        label: 'Curar no balcão',
        nextSceneId: 'pallet-pokecenter:healed',
        effects: [{ type: 'healParty' }],
      },
      {
        id: 'access-pc-healed',
        label: 'Acessar PC',
        nextSceneId: 'pallet-pokecenter:healed',
        effects: [{ type: 'openPC', returnSceneId: pokecenterSceneId }],
      },
      {
        id: 'go-mart-healed',
        label: 'Ir ao Mart',
        nextSceneId: 'pallet-pokecenter:healed',
        effects: [{ type: 'openMart', returnSceneId: pokecenterSceneId }],
      },
      {
        id: 'leave-center-healed',
        label: 'Sair',
        nextSceneId: 'hub:pallet',
        effects: [{ type: 'goToLocation', locationId: 'pallet', nextSceneId: 'hub:pallet' }],
      },
    ],
  },
};
