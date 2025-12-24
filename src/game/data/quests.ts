import type { QuestDef } from '../types/quest';

export const questDefs: QuestDef[] = [
  {
    id: 'oak_parcel',
    name: 'Entrega para o Oak',
    description: 'Leve o pacote do Mart de Viridian para o Professor Oak em Pallet.',
  },
];

export const questDefsById = questDefs.reduce<Record<string, QuestDef>>((acc, quest) => {
  acc[quest.id] = quest;
  return acc;
}, {});
