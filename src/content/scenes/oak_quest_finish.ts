import type { StorySceneMap } from '../../game/types/story';

export const oakQuestFinishSceneId = 'oak:quest:finish';

export const oakQuestFinishScenes: StorySceneMap = {
  [oakQuestFinishSceneId]: {
    id: oakQuestFinishSceneId,
    paragraphs: [
      'Você retorna com o pacote. Oak sorri ao ver que você completou a entrega.',
      'Ele agradece e permite que você siga viagem.',
    ],
    choices: [
      {
        id: 'deliver-oak-parcel',
        label: 'Entregar pacote',
        nextSceneId: 'hub:pallet',
        effects: [
          { type: 'setKeyItem', key: 'oak_parcel', value: false },
          { type: 'setFlag', key: 'hasOakParcel', value: false },
          { type: 'setFlag', key: 'oakParcelDelivered', value: true },
          { type: 'setFlag', key: 'oakParcelQuestStarted', value: false },
          { type: 'setFlag', key: 'oakQuestAvailable', value: false },
          { type: 'setFlag', key: 'canProceed', value: true },
        ],
      },
    ],
  },
};
