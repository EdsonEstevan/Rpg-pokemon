import type { StoryScene, StorySceneMap } from '../../game/types/story';
import { pokecenterScenes, pokecenterSceneId } from './pallet_pokecenter';
import { hubPalletSceneId, hubPalletScenes } from './hub_pallet';
import { hubRoute1SceneId, hubRoute1Scenes } from './hub_route1';
import { hubViridianScenes } from './hub_viridian';
import { hubViridianForestScenes } from './hub_viridian_forest';
import { oakQuestStartScenes } from './oak_quest_start';
import { oakQuestFinishScenes } from './oak_quest_finish';
import { viridianMartParcelScenes } from './viridian_mart_parcel';

export const palletTownStartingSceneId = 'pallet-town:intro';

export const palletTownScenes: StorySceneMap = {
  'pallet-town:intro': {
    id: 'pallet-town:intro',
    paragraphs: [
      'Você acorda em seu quarto em Pallet, pronto para começar a jornada.',
      'O Professor Oak pediu para você passar no laboratório antes de sair.',
    ],
    choices: [
      {
        id: 'visit-oak',
        label: 'Ir ao laboratório do Professor Oak',
        nextSceneId: 'pallet-town:lab_intro',
        effects: [
          { type: 'set-flag', flag: 'metOak', value: true },
          { type: 'startQuest', questId: 'oak_parcel' },
        ],
      },
      {
        id: 'explore-town',
        label: 'Explorar a praça de Pallet Town',
        nextSceneId: 'pallet-town:square',
      },
    ],
  },
  'pallet-town:square': {
    id: 'pallet-town:square',
    paragraphs: [
      'A praça central está tranquila e alguns vizinhos desejam boa sorte.',
      'Há uma trilha que leva diretamente ao laboratório e outra que volta para casa.',
    ],
    choices: [
      {
        id: 'go-lab',
        label: 'Seguir para o laboratório de Oak',
        nextSceneId: 'pallet-town:lab_intro',
      },
      {
        id: 'go-home',
        label: 'Dar meia-volta e refletir em casa',
        nextSceneId: 'pallet-town:intro',
      },
    ],
  },
  'pallet-town:lab_intro': {
    id: 'pallet-town:lab_intro',
    paragraphs: [
      'Oak sorri ao ver você chegar e aponta para três Pokébolas bem polidas.',
      'Ele lembra que a decisão precisa ser sábia e que a aventura começa agora.',
    ],
    choices: [
      {
        id: 'see-balls',
        label: 'Aproximar-se das três Pokébolas',
        nextSceneId: 'pallet-town:lab_chooseStarter',
      },
      {
        id: 'return-square',
        label: 'Voltar para a praça e pensar mais um pouco',
        nextSceneId: 'pallet-town:square',
      },
    ],
  },
  'pallet-town:lab_chooseStarter': {
    id: 'pallet-town:lab_chooseStarter',
    paragraphs: [
      'Bulbasaur, Charmander e Squirtle olham curiosos de dentro das Pokébolas.',
      'Oak pede para você escolher seu parceiro inicial.',
    ],
    choices: [
      {
        id: 'starter-bulbasaur',
        label: 'Escolher Bulbasaur',
        nextSceneId: 'pallet-town:after_starter:bulbasaur',
        effects: [
          { type: 'giveStarter', speciesId: 1 },
          { type: 'goToLocation', locationId: 'route1', nextSceneId: 'route1:wild_intro' },
        ],
      },
      {
        id: 'starter-charmander',
        label: 'Escolher Charmander',
        nextSceneId: 'pallet-town:after_starter:charmander',
        effects: [
          { type: 'giveStarter', speciesId: 4 },
          { type: 'goToLocation', locationId: 'route1', nextSceneId: 'route1:wild_intro' },
        ],
      },
      {
        id: 'starter-squirtle',
        label: 'Escolher Squirtle',
        nextSceneId: 'pallet-town:after_starter:squirtle',
        effects: [
          { type: 'giveStarter', speciesId: 7 },
          { type: 'goToLocation', locationId: 'route1', nextSceneId: 'route1:wild_intro' },
        ],
      },
    ],
  },
  'pallet-town:after_starter:bulbasaur': {
    id: 'pallet-town:after_starter:bulbasaur',
    paragraphs: [
      'Você ergue a Pokébola de Bulbasaur e sente a energia da natureza ao seu lado.',
      'Oak deseja boa sorte e recomenda seguir para a Rota 1.',
    ],
    choices: [
      {
        id: 'continue-route1',
        label: 'Seguir viagem pela Rota 1',
        nextSceneId: 'route1:wild_intro',
        effects: [{ type: 'goToLocation', locationId: 'route1', nextSceneId: 'route1:wild_intro' }],
      },
    ],
  },
  'pallet-town:after_starter:charmander': {
    id: 'pallet-town:after_starter:charmander',
    paragraphs: [
      'Charmander pisca a chama da cauda com confiança quando você o escolhe.',
      'Oak recomenda que você treine antes de partir para a Rota 1.',
    ],
    choices: [
      {
        id: 'continue-route1-charm',
        label: 'Agradecer Oak e seguir viagem',
        nextSceneId: 'route1:wild_intro',
        effects: [{ type: 'goToLocation', locationId: 'route1', nextSceneId: 'route1:wild_intro' }],
      },
    ],
  },
  'pallet-town:after_starter:squirtle': {
    id: 'pallet-town:after_starter:squirtle',
    paragraphs: [
      'Squirtle dá um salto para fora da Pokébola e faz pose de combate.',
      'Oak avisa que você já tem companhia suficiente para começar a aventura.',
    ],
    choices: [
      {
        id: 'continue-route1-squirtle',
        label: 'Despedir-se e sair do laboratório',
        nextSceneId: 'route1:wild_intro',
        effects: [{ type: 'goToLocation', locationId: 'route1', nextSceneId: 'route1:wild_intro' }],
      },
    ],
  },
  'route1:wild_intro': {
    id: 'route1:wild_intro',
    paragraphs: [
      'Na saída de Pallet, as folhas se movem e um Pokémon selvagem aparece!',
      'Esta é sua chance de testar o novo parceiro.',
    ],
    choices: [
      {
        id: 'face-first-wild',
        label: 'Enfrentar o Pokémon selvagem',
        nextSceneId: null,
        effects: [
          {
            type: 'startWildBattle',
            enemySpeciesId: 16,
            enemyLevel: 2,
            returnSceneId: 'route1:after_first_battle',
          },
        ],
      },
    ],
  },
  'route1:after_first_battle': {
    id: 'route1:after_first_battle',
    paragraphs: [
      'Vitória! Seu Pokémon respirou forte, mas provou o próprio valor.',
      'Com o caminho livre, você pode seguir rumo à Rota 1.',
    ],
    choices: [
      {
        id: 'continue-journey',
        label: 'Seguir pela Rota 1',
        nextSceneId: hubRoute1SceneId,
        effects: [{ type: 'goToLocation', locationId: 'route1', nextSceneId: hubRoute1SceneId }],
      },
      {
        id: 'return-pallet',
        label: 'Voltar para Pallet e descansar',
        nextSceneId: hubPalletSceneId,
        effects: [{ type: 'goToLocation', locationId: 'pallet', nextSceneId: hubPalletSceneId }],
      },
      {
        id: 'test-leech-seed-trainer',
        label: 'Enfrentar o botânico que usa Leech Seed',
        nextSceneId: null,
        effects: [
          {
            type: 'startTrainerBattle',
            trainerId: 'route1_seed_tester',
            returnSceneIdWin: 'route1:after_first_battle',
          },
        ],
      },
    ],
  },
  ...pokecenterScenes,
  ...hubPalletScenes,
  ...hubRoute1Scenes,
  ...hubViridianScenes,
  ...hubViridianForestScenes,
  ...oakQuestStartScenes,
  ...oakQuestFinishScenes,
  ...viridianMartParcelScenes,
};

const introScene = palletTownScenes[palletTownStartingSceneId];

export const palletTownIntro: StoryScene =
  introScene ?? {
    id: palletTownStartingSceneId,
    paragraphs: ['Cena não encontrada.'],
    choices: [],
  };
