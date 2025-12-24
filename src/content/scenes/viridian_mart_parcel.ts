import type { StorySceneMap } from '../../game/types/story';

export const viridianMartParcelSceneId = 'viridian:mart:parcel';

export const viridianMartParcelScenes: StorySceneMap = {
  [viridianMartParcelSceneId]: {
    id: viridianMartParcelSceneId,
    paragraphs: [
      'O atendente do Mart entrega um pacote embrulhado e pede para levar ao Professor Oak.',
      'Você guarda o pacote com cuidado.',
    ],
    choices: [
      {
        id: 'receive-parcel',
        label: 'Receber o pacote',
        nextSceneId: 'hub:viridian',
        effects: [
          { type: 'setKeyItem', key: 'oak_parcel', value: true },
          { type: 'setFlag', key: 'hasOakParcel', value: true },
        ],
      },
    ],
  },
};
