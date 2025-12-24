import type { StorySceneMap } from '../../game/types/story';

export const oakQuestStartSceneId = 'oak:quest:start';

export const oakQuestStartScenes: StorySceneMap = {
  [oakQuestStartSceneId]: {
    id: oakQuestStartSceneId,
    paragraphs: [
      'O Professor Oak explica que encomendou um pacote no Mart de Viridian.',
      'Ele pede para você buscá-lo o quanto antes.',
    ],
    choices: [
      {
        id: 'accept-oak-quest',
        label: 'Aceitar a entrega',
        nextSceneId: 'hub:pallet',
        effects: [
          { type: 'startQuest', questId: 'oak_parcel' },
          { type: 'setFlag', key: 'oakParcelQuestStarted', value: true },
          { type: 'setFlag', key: 'oakQuestAvailable', value: false },
        ],
      },
    ],
  },
};
