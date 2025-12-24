<template>
  <div v-if="badges.length" class="status-badges">
    <span v-for="badge in badges" :key="badge" class="status-badges__pill">{{ badge }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { BattleVolatiles } from '@/game/types/battle';
import type { StatusName } from '@/game/types/pokemon';
import { getPokemonBadges } from '@/game/ui/statusBadges';

const props = defineProps<{
  status: StatusName;
  volatiles?: BattleVolatiles | null;
  seeded?: boolean;
  seededBy?: unknown;
}>();

const badges = computed(() => {
  return getPokemonBadges({
    status: props.status,
    volatiles: props.volatiles ?? undefined,
    seeded: props.seeded,
    seededBy: props.seededBy,
  });
});
</script>

<style scoped>
.status-badges {
  display: inline-flex;
  gap: 0.25rem;
  align-items: center;
}

.status-badges__pill {
  display: inline-flex;
  align-items: center;
  padding: 0.1rem 0.4rem;
  border-radius: 0.5rem;
  font-size: 0.7rem;
  font-weight: 700;
  background: #e2e8f0;
  color: #0f172a;
  letter-spacing: 0.03em;
}
</style>
