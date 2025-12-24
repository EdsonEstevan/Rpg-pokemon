<template>
  <section class="dialogue-box" @click="revealAll">
    <p
      v-for="(paragraph, index) in displayedParagraphs"
      :key="index"
      class="dialogue-box__text"
    >
      {{ paragraph }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    paragraphs?: string[];
    textSpeed?: 'slow' | 'mid' | 'fast';
  }>(),
  {
    paragraphs: () => ['...'],
    textSpeed: 'mid',
  },
);

const displayedParagraphs = ref<string[]>([...props.paragraphs]);
let timer: number | null = null;

const speeds: Record<'slow' | 'mid' | 'fast', number> = {
  slow: 55,
  mid: 35,
  fast: 18,
};

const clearTimer = () => {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
};

const revealAll = () => {
  clearTimer();
  displayedParagraphs.value = [...(props.paragraphs ?? [])];
};

const tick = () => {
  const target = props.paragraphs ?? [];
  const current = displayedParagraphs.value;

  for (let i = 0; i < target.length; i += 1) {
    const t = target[i] ?? '';
    const c = current[i] ?? '';
    if (c.length < t.length) {
      current[i] = t.slice(0, c.length + 1);
      displayedParagraphs.value = [...current];
      return;
    }
  }

  clearTimer();
};

const startTypewriter = () => {
  clearTimer();
  const target = props.paragraphs ?? [];
  displayedParagraphs.value = target.map(() => '');
  if (!target.length) {
    return;
  }
  const interval = speeds[props.textSpeed] ?? speeds.mid;
  timer = window.setInterval(tick, interval);
};

watch(
  () => [props.paragraphs?.join('|') ?? '', props.textSpeed],
  () => startTypewriter(),
  { immediate: true },
);

onBeforeUnmount(() => clearTimer());
</script>

<style scoped>
.dialogue-box {
  padding: 1.5rem;
  border: 1px solid #dddddd;
  border-radius: 0.5rem;
  background-color: #ffffff;
}

.dialogue-box__text {
  margin: 0;
}
</style>
