export interface QuestDef {
  id: string;
  name: string;
  description: string;
}

export interface QuestState {
  id: string;
  startedAt: number;
  completedAt?: number;
}
