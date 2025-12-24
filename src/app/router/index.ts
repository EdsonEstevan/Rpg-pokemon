import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('../pages/HomePage.vue'),
  },
  {
    path: '/game',
    name: 'game',
    component: () => import('../pages/GamePage.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

export const appRouter = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default appRouter;
