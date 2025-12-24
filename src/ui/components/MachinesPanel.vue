<template>
  <div class="machines">
    <header class="machines__header">
      <div>
        <p class="machines__eyebrow">Mochila · TM/HM</p>
        <h2 class="machines__title">Ensinar golpes</h2>
        <p class="machines__hint">Escolha uma TM/HM e selecione o Pokémon.</p>
      </div>
      <button type="button" class="machines__back" @click="$emit('back')">Voltar</button>
    </header>

    <div v-if="!machines.length" class="machines__empty">
      <p>Você não possui TMs ou HMs.</p>
    </div>

    <div v-else class="machines__grid">
      <section class="machines__list">
        <h3>Machines</h3>
        <ul class="machines__items">
          <li
            v-for="machine in machines"
            :key="machine.itemId"
            :class="['machines__item', { 'machines__item--active': machine.itemId === selectedMachineId } ]"
            @click="selectedMachineId = machine.itemId"
          >
            <div>
              <strong>{{ machine.name }}</strong>
              <p class="machines__item-move">Golpe: {{ moveName(machine.moveId) }}</p>
              <p class="machines__item-meta">{{ machine.kind === 'hm' ? 'HM permanente' : `TM x${machine.qty}` }}</p>
            </div>
            <span class="machines__pill">{{ machine.kind.toUpperCase() }}</span>
          </li>
        </ul>
      </section>

      <section class="machines__party" v-if="selectedMachine">
        <div class="machines__party-header">
          <div>
            <p class="machines__eyebrow">Golpe</p>
            <h3>{{ moveName(selectedMachine.moveId) }}</h3>
            <p class="machines__move-meta">{{ moveMeta }}</p>
          </div>
          <div class="machines__note">
            <p v-if="selectedMachine.kind === 'hm'">HM não é consumida.</p>
            <p v-else>TM será consumida ao ensinar.</p>
          </div>
        </div>

        <ul class="machines__party-list">
          <li
            v-for="(mon, idx) in partyEntries"
            :key="mon.mon.id"
            class="machines__party-row"
          >
            <div>
              <strong>{{ mon.mon.speciesName }}</strong>
              <p class="machines__party-meta">Lv. {{ mon.mon.level }} · {{ monStatus(mon) }}</p>
            </div>
            <div class="machines__party-actions">
              <span :class="['machines__tag', tagClass(mon)]">{{ tagLabel(mon) }}</span>
              <button type="button" :disabled="!mon.canTeach" @click="emitTeach(idx)">Ensinar</button>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { MachineId } from '@/game/types/machines';
import type { PartyPokemon } from '@/game/types/pokemon';
import { getMove, getMachineCompatibility } from '@/data/firered/dexDB';

const props = defineProps<{
  machines: Array<{ itemId: MachineId; name: string; moveId: string; kind: 'tm' | 'hm'; qty: number }>;
  party: PartyPokemon[];
}>();

const emit = defineEmits<{
  (e: 'teach', machineId: MachineId, partyIndex: number): void;
  (e: 'back'): void;
}>();

const selectedMachineId = ref<MachineId | null>(props.machines[0]?.itemId ?? null);

const selectedMachine = computed(() => props.machines.find((m) => m.itemId === selectedMachineId.value));

const moveData = computed(() => (selectedMachine.value ? getMove(selectedMachine.value.moveId) : null));
const moveMeta = computed(() => {
  const data = moveData.value;
  if (!data) return '—';
  const parts: string[] = [data.type, data.category];
  if (data.power) parts.push(`${data.power} de poder`);
  return parts.join(' · ');
});

const moveName = (moveId: string) => getMove(moveId)?.name ?? moveId;

const partyEntries = computed(() => {
  return props.party.map((mon) => {
    if (!selectedMachine.value) {
      return { mon, canTeach: false, already: false, compatible: false };
    }
    const compat = getMachineCompatibility(mon.speciesId);
    const allowed = selectedMachine.value.kind === 'tm'
      ? compat.tm.includes(selectedMachine.value.itemId)
      : compat.hm.includes(selectedMachine.value.itemId);
    const already = mon.moves.some((slot) => slot.id === selectedMachine.value?.moveId);
    return {
      mon,
      compatible: allowed,
      already,
      canTeach: allowed && !already,
    };
  });
});

const emitTeach = (partyIndex: number) => {
  if (!selectedMachine.value) return;
  emit('teach', selectedMachine.value.itemId, partyIndex);
};

const monStatus = (entry: (typeof partyEntries.value)[number]) => {
  if (entry.already) return 'Já conhece o golpe';
  if (!entry.compatible) return 'Não compatível';
  return 'Compatível';
};

const tagClass = (entry: (typeof partyEntries.value)[number]) => {
  if (entry.already) return 'machines__tag--warn';
  if (!entry.compatible) return 'machines__tag--off';
  return 'machines__tag--ok';
};

const tagLabel = (entry: (typeof partyEntries.value)[number]) => {
  if (entry.already) return 'Já conhece';
  if (!entry.compatible) return 'Incompatível';
  return 'Pode aprender';
};
</script>

<style scoped>
.machines {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.machines__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.machines__eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.8rem;
  color: #6b7280;
}

.machines__title {
  margin: 0.15rem 0;
}

.machines__hint {
  margin: 0;
  color: #475569;
}

.machines__back {
  border: 1px solid #cbd5e1;
  background: #0b1220;
  color: #e2e8f0;
  padding: 0.5rem 0.8rem;
  border-radius: 0.65rem;
  cursor: pointer;
}

.machines__empty {
  border: 1px dashed #cbd5e1;
  border-radius: 0.75rem;
  padding: 1rem;
  background: #f8fafc;
}

.machines__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.machines__list,
.machines__party {
  background: #0f172a;
  color: #e2e8f0;
  border: 1px solid #1f2937;
  border-radius: 0.9rem;
  padding: 1rem;
  box-shadow: 0 15px 40px rgba(15, 23, 42, 0.25);
}

.machines__items {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.machines__item {
  border: 1px solid #1f2937;
  border-radius: 0.75rem;
  padding: 0.8rem;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(14, 165, 233, 0.08));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  cursor: pointer;
  transition: border-color 120ms ease, transform 120ms ease;
}

.machines__item--active {
  border-color: #38bdf8;
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(56, 189, 248, 0.15);
}

.machines__item-move,
.machines__item-meta {
  margin: 0.15rem 0 0;
  color: #cbd5e1;
}

.machines__pill {
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  background: #38bdf8;
  color: #0b1220;
  font-weight: 800;
  font-size: 0.85rem;
}

.machines__party-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}

.machines__note {
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.4);
  padding: 0.6rem 0.75rem;
  border-radius: 0.65rem;
  color: #bae6fd;
}

.machines__move-meta {
  margin: 0.2rem 0 0;
  color: #cbd5e1;
}

.machines__party-list {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.machines__party-row {
  border: 1px solid #1f2937;
  border-radius: 0.75rem;
  padding: 0.75rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  background: rgba(255, 255, 255, 0.02);
}

.machines__party-meta {
  margin: 0.2rem 0 0;
  color: #cbd5e1;
  font-size: 0.9rem;
}

.machines__party-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.machines__tag {
  padding: 0.35rem 0.55rem;
  border-radius: 0.6rem;
  font-size: 0.8rem;
  font-weight: 700;
}

.machines__tag--ok {
  background: rgba(74, 222, 128, 0.18);
  color: #bbf7d0;
  border: 1px solid rgba(74, 222, 128, 0.45);
}

.machines__tag--warn {
  background: rgba(248, 113, 113, 0.15);
  color: #fecdd3;
  border: 1px solid rgba(248, 113, 113, 0.4);
}

.machines__tag--off {
  background: rgba(148, 163, 184, 0.15);
  color: #e2e8f0;
  border: 1px solid rgba(148, 163, 184, 0.35);
}

button {
  padding: 0.55rem 0.85rem;
  border-radius: 0.65rem;
  border: 1px solid #38bdf8;
  background: #0ea5e9;
  color: #0b1220;
  font-weight: 700;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
