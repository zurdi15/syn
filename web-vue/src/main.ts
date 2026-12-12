import '@fontsource-variable/inter'
import './style.css'

import { createApp } from 'vue'

import App from './App.vue'
import { applyScheme } from './composables/scheme'
import { ready } from './i18n'
import { router } from './router'

applyScheme()
await ready
createApp(App).use(router).mount('#root')
