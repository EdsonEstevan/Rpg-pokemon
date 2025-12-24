<template>
  <main class="page page--home">
    <section class="hero">
      <h1>Pokemon Text RPG</h1>
      <p>Guie sua campanha escolhendo cada ação com cuidado.</p>
      <button type="button" class="hero__cta" @click="startCampaign">Nova Campanha</button>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

const startCampaign = () => {
  router.push({ name: 'game' });
};
</script>

<style scoped>
.page {
  padding: 2rem;
  display: grid;
  place-items: center;
}

.hero {
  text-align: center;
  background: #ffffff;
  padding: 2.5rem;
  border-radius: 1rem;
  box-shadow: 0 15px 40px rgba(15, 23, 42, 0.08);
}

.hero__cta {
  margin-top: 1.5rem;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 999px;
  background: #ff4f64;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}
</style>
