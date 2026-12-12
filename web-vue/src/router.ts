import { createRouter, createWebHistory } from 'vue-router'

import { basePath } from './api/client'
import AuthenticatedView from './views/AuthenticatedView.vue'
import LoginView from './views/LoginView.vue'
import SecurityView from './views/SecurityView.vue'
import TotpView from './views/TotpView.vue'

export const router = createRouter({
  history: createWebHistory(basePath || '/'),
  routes: [
    { path: '/', name: 'login', component: LoginView },
    { path: '/2fa/one-time-password', name: 'totp', component: TotpView },
    { path: '/authenticated', name: 'authenticated', component: AuthenticatedView },
    { path: '/settings', redirect: '/settings/security' },
    { path: '/settings/security', name: 'security', component: SecurityView },
  ],
})
