import { createApp } from 'vue'
import { createPinia } from 'pinia'
import VueApexCharts from 'vue3-apexcharts'

import App from './App.vue'
import router from './router'
import './style.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
app.use(VueApexCharts as any)

app.mount('#app')
