import { toast } from 'audhumla'
import { createRouter, createWebHistory } from 'vue-router'

import { basePath } from './api/client'
import AuthenticatedView from './views/AuthenticatedView.vue'
import CompletionView from './views/CompletionView.vue'
import ConsentView from './views/ConsentView.vue'
import DeviceView from './views/DeviceView.vue'
import LoginView from './views/LoginView.vue'
import LogoutView from './views/LogoutView.vue'
import PasswordView from './views/PasswordView.vue'
import ResetFinishView from './views/ResetFinishView.vue'
import ResetStartView from './views/ResetStartView.vue'
import RevokeView from './views/RevokeView.vue'
import TotpView from './views/TotpView.vue'
import WebAuthnView from './views/WebAuthnView.vue'

export const router = createRouter({
  history: createWebHistory(basePath || '/'),
  routes: [
    { path: '/', name: 'login', component: LoginView },
    { path: '/2fa/password', name: 'password', component: PasswordView },
    { path: '/2fa/one-time-password', name: 'totp', component: TotpView },
    { path: '/2fa/webauthn', name: 'webauthn', component: WebAuthnView },
    { path: '/authenticated', name: 'authenticated', component: AuthenticatedView },
    { path: '/reset-password/step1', name: 'reset', component: ResetStartView },
    { path: '/reset-password/step2', name: 'reset-finish', component: ResetFinishView },
    { path: '/logout', name: 'logout', component: LogoutView },
    { path: '/revoke/one-time-code', name: 'revoke-code', component: RevokeView, meta: { kind: 'one-time-code' } },
    { path: '/revoke/reset-password', name: 'revoke-reset', component: RevokeView, meta: { kind: 'reset-password' } },
    { path: '/consent/openid/decision', name: 'consent', component: ConsentView },
    { path: '/consent/openid/device-authorization', name: 'device', component: DeviceView },
    { path: '/consent/completion', name: 'completion', component: CompletionView },
    {
      path: '/settings',
      component: () => import('./views/settings/SettingsLayout.vue'),
      redirect: { name: 'security' },
      children: [
        { path: 'security', name: 'security', component: () => import('./views/settings/SecurityView.vue') },
        { path: 'two-factor-authentication', name: 'twofactor', component: () => import('./views/settings/TwoFactorView.vue') },
      ],
    },
    { path: '/:rest(.*)*', redirect: { name: 'login' } },
  ],
})

router.afterEach((to, from) => {
  if (to.name !== from.name) toast.dismiss('auth')
})
