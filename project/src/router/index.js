import BarGraphContainer from '@/views/BarGraphContainer.vue'
import LineGraphGMACat1 from '@/views/LineGraphGMACat1.vue'
import MyTable1View from '@/views/MyTable1View.vue'
import MyTable2View from '@/views/MyTable2View.vue'
import MyTable3View from '@/views/MyTable3View.vue'
import MyTable4View from '@/views/MyTable4View.vue'
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
     {
         path: '/table1',
         component: MyTable1View
     },
     {
         path: '/table2',
         component: MyTable2View
     },
     {
         path: '/table3',
         component: MyTable3View
     },
     {
         path: '/table4',
         component: MyTable4View
     },
     {
         path: '/line/:get',
         component: LineGraphGMACat1,
         props: true
     },
     {
         path: '/multibar/:get',
         component: BarGraphContainer,
         props: route => ({
             get: (route.params.get ?? '').split(","),
             title: route.query.title
         })
     },
  ],
})

export default router
