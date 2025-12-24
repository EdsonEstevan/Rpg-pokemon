<template>
  <section class="panel panel--progress">
    <header class="panel__header">
      <div>
        <p class="panel__eyebrow">Ferramenta de teste</p>
        <h2>Progress Lab</h2>
      </div>
      <button type="button" class="panel__close" @click="$emit('back')">Voltar</button>
    </header>

    <div class="section">
      <div class="section__header">
        <h3>Badges</h3>
        <div class="section__actions">
          <button type="button" class="button button--ghost" @click="$emit('grantAllBadges')">Dar todas as badges</button>
          <button type="button" class="button button--ghost" @click="$emit('removeAllBadges')">Remover todas as badges</button>
        </div>
      </div>
      <div class="grid">
        <article v-for="badge in badges" :key="badge.id" class="card">
          <div class="card__main">
            <strong>{{ badge.name }}</strong>
            <span :class="['pill', badge.obtained ? 'pill--on' : 'pill--off']">
              {{ badge.obtained ? 'Obtida' : 'Não obtida' }}
            </span>
          </div>
          <div class="card__actions">
            <button type="button" class="button" @click="$emit('grantBadge', badge.id)">Conceder</button>
            <button type="button" class="button button--secondary" @click="$emit('removeBadge', badge.id)">Remover</button>
          </div>
        </article>
      </div>
    </div>

    <div class="section">
      <div class="section__header">
        <h3>Key Items</h3>
        <div class="section__actions">
          <button type="button" class="button button--ghost" @click="$emit('grantAllRods')">Dar todas as varas</button>
          <button type="button" class="button button--ghost" @click="$emit('removeAllRods')">Remover todas as varas</button>
        </div>
      </div>
      <div class="grid">
        <article v-for="item in keyItems" :key="item.id" class="card">
          <div class="card__main">
            <strong>{{ item.name }}</strong>
            <span :class="['pill', item.obtained ? 'pill--on' : 'pill--off']">
              {{ item.obtained ? 'Possui' : 'Não possui' }}
            </span>
          </div>
          <div class="card__actions">
            <button type="button" class="button" @click="$emit('grantKeyItem', item.id)">Conceder</button>
            <button type="button" class="button button--secondary" @click="$emit('removeKeyItem', item.id)">Remover</button>
          </div>
        </article>
      </div>
    </div>

    <div class="section">
      <div class="section__header">
        <h3>HMs</h3>
        <div class="section__actions">
          <span class="helper">Use para testar gating</span>
        </div>
      </div>
      <div class="grid grid--hm">
        <article v-for="hm in hms" :key="hm.id" class="card card--hm">
          <div class="card__main">
            <strong>{{ hm.label }}</strong>
            <p class="status" :class="hm.ok ? 'status--ok' : 'status--warn'">{{ hm.status }}</p>
          </div>
          <div class="card__actions card__actions--hm">
            <button type="button" class="button" @click="$emit('useHm', hm.id)">Testar usar</button>
            <button type="button" class="button button--secondary" @click="$emit('teachHm', hm.id)">
              (DEBUG) Ensinar ao 1º Pokémon
            </button>
          </div>
        </article>
      </div>
    </div>

    <div class="section">
      <div class="section__header">
        <h3>Itens de evolução</h3>
      </div>
      <div class="shortcuts">
        <button type="button" class="button" @click="$emit('addItem', 'fire-stone')">(DEBUG) +1 Fire Stone</button>
        <button type="button" class="button" @click="$emit('addItem', 'water-stone')">(DEBUG) +1 Water Stone</button>
        <button type="button" class="button" @click="$emit('addItem', 'thunder-stone')">(DEBUG) +1 Thunder Stone</button>
        <button type="button" class="button" @click="$emit('addItem', 'leaf-stone')">(DEBUG) +1 Leaf Stone</button>
        <button type="button" class="button" @click="$emit('addItem', 'moon-stone')">(DEBUG) +1 Moon Stone</button>
      </div>
    </div>

    <div class="section">
      <div class="section__header">
        <h3>Níveis (DEBUG)</h3>
      </div>
      <div class="shortcuts">
        <button type="button" class="button" @click="$emit('levelUpFirst')">(DEBUG) +1 level no 1º Pokémon</button>
        <button type="button" class="button" @click="$emit('setLevelFirst', 36)">(DEBUG) Set 1º Pokémon para 36</button>
        <button type="button" class="button" @click="$emit('setLevelFirst', 37)">(DEBUG) Set 1º Pokémon para 37</button>
      </div>
    </div>

    <div class="section">
      <div class="section__header">
        <h3>Atalhos</h3>
      </div>
      <div class="shortcuts">
        <button type="button" class="button" @click="$emit('openHmMenu')">Abrir HM Menu</button>
        <button type="button" class="button" @click="$emit('openEncounterLab')">Abrir Encounter Lab</button>
        <button type="button" class="button button--danger" @click="$emit('resetProgress')">Resetar Progresso (Badges + Key Items)</button>
      </div>
      <p class="helper">Logs aparecem no painel principal.</p>
    </div>

    <div class="section">
      <div class="section__header">
        <h3>Machines (DEBUG)</h3>
      </div>
      <div class="shortcuts">
        <button
          v-for="machine in machineShortcuts"
          :key="machine.id"
          type="button"
          class="button"
          @click="$emit('addMachine', machine.id)"
        >
          (DEBUG) +1 {{ machine.label }}
        </button>
      </div>
      <p class="helper">TM consome; HM permanece.</p>
    </div>

    <p v-if="message" class="helper helper--message">{{ message }}</p>
  </section>
</template>

<script setup lang="ts">
import type { BadgeId } from '../../game/progress/badges';
import type { KeyItemId } from '../../game/progress/keyItems';
import type { HMId } from '../../game/progress/hms';
import type { ItemId } from '../../game/types/items';

withDefaults(
  defineProps<{
    badges: { id: BadgeId; name: string; obtained: boolean }[];
    keyItems: { id: KeyItemId; name: string; obtained: boolean }[];
    hms: { id: HMId; label: string; status: string; ok: boolean }[];
    machineShortcuts?: { id: string; label: string }[];
    message?: string;
  }>(),
  {
    machineShortcuts: () => [],
    message: '',
  },
);

defineEmits<{
  (e: 'back'): void;
  (e: 'grantBadge', id: BadgeId): void;
  (e: 'removeBadge', id: BadgeId): void;
  (e: 'grantAllBadges'): void;
  (e: 'removeAllBadges'): void;
  (e: 'grantKeyItem', id: KeyItemId): void;
  (e: 'removeKeyItem', id: KeyItemId): void;
  (e: 'grantAllRods'): void;
  (e: 'removeAllRods'): void;
  (e: 'useHm', id: HMId): void;
  (e: 'teachHm', id: HMId): void;
  (e: 'openHmMenu'): void;
  (e: 'openEncounterLab'): void;
  (e: 'resetProgress'): void;
  (e: 'addItem', id: ItemId): void;
  (e: 'levelUpFirst'): void;
  (e: 'setLevelFirst', level: number): void;
  (e: 'addMachine', id: string): void;
}>();
</script>

<style scoped>
.panel--progress {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel__eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
  font-size: 0.8rem;
}

.panel__close {
  border: 1px solid #cbd5e1;
  background: transparent;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  color: #0f172a;
  cursor: pointer;
}

.section {
  border: 1px solid #e2e8f0;
  border-radius: 0.85rem;
  padding: 0.85rem;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.section__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.section__actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0.65rem;
}

.grid--hm {
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
}

.card {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 0.75rem;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.card--hm {
  justify-content: space-between;
}

.card__main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.6rem;
}

.card__actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.card__actions--hm {
  justify-content: flex-start;
}

.button {
  padding: 0.5rem 0.75rem;
  border: none;
  border-radius: 0.6rem;
  background: #2563eb;
  color: #ffffff;
  cursor: pointer;
  font-weight: 700;
  font-size: 0.9rem;
}

.button--secondary {
  background: #e2e8f0;
  color: #0f172a;
  border: 1px solid #cbd5e1;
}

.button--ghost {
  background: #f1f5f9;
  color: #0f172a;
  border: 1px solid #cbd5e1;
}

.button--danger {
  background: #ef4444;
  border-color: #ef4444;
}

.pill {
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-weight: 600;
  font-size: 0.8rem;
}

.pill--on {
  background: #dcfce7;
  color: #15803d;
}

.pill--off {
  background: #fee2e2;
  color: #b91c1c;
}

.status {
  margin: 0.25rem 0 0;
}

.status--ok {
  color: #15803d;
}

.status--warn {
  color: #b91c1c;
}

.shortcuts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.helper {
  margin: 0;
  color: #475569;
  font-size: 0.9rem;
}

.helper--message {
  font-weight: 600;
}
</style>
