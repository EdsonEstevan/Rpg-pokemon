import type { MoveId } from './pokemon';

export type MachineKind = 'tm' | 'hm';

export type MachineId = string;

export interface MachineDef {
  itemId: MachineId;
  name: string;
  moveId: MoveId;
  kind: MachineKind;
}

export interface SpeciesMachineCompatibility {
  tm: MachineId[];
  hm: MachineId[];
}
