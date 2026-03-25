<script setup>
import { onMounted, ref, computed } from 'vue';
import Chart from 'chart.js/auto';

const props = defineProps({
    title: String,
    subtitle: String,
    data: Object, // Format: { 2019: 90002, ... }
})

const isVisible = ref(false);
const chartCanvas = ref(null);
let chartInstance = null;

const formatNum = (val) => new Intl.NumberFormat('en-US').format(val);

const tableRows = computed(() => 
    Object.entries(props.data ?? {}).map(([year, val], i) => ({ year, val, i }))
);

onMounted(() => {
    // Sync entrance with the main page timing
    setTimeout(() => {
        isVisible.value = true;
    }, 100);

    const ctx = chartCanvas.value.getContext('2d');
    
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.2)'); 
    gradient.addColorStop(1, 'rgba(16, 185, 129, 0)');

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Object.keys(props.data ?? {}),
            datasets: [{
                data: Object.values(props.data ?? {}),
                borderColor: '#10b981', 
                backgroundColor: gradient,
                fill: true,
                tension: 0.4,
                pointRadius: 6,
                pointBackgroundColor: '#0f172a',
                pointBorderColor: '#10b981',
                pointBorderWidth: 2,
                borderWidth: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            // Match the smooth drawing speed to the table row entrance
            animation: {
                x: { type: 'number', duration: 1200, easing: 'easeOutQuart', from: NaN, delay: (c) => c.index * 100 },
                y: { type: 'number', duration: 1000, easing: 'easeOutQuart' }
            },
            plugins: { legend: { display: false } },
            scales: {
                y: { 
                    grid: { color: 'rgba(255, 255, 255, 0.3)', drawBorder: false },
                    ticks: { color: '#475569', font: { size: 24 } }
                },
                x: { 
                    grid: { display: false },
                    ticks: { color: '#64748b', font: { size: 26, weight: '600' } }
                }
            }
        }
    });
});
</script>

<template>
    <div class="w-full h-full flex flex-col justify-center overflow-hidden p-10 text-white">
        
        <h1 :class="['mx-auto text-5xl w-10/12 leading-16 transition-all duration-700 ease-out', 
                     isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10']">
            {{ props.title }}
        </h1>

        <div :class="['mx-auto mt-10 w-10/12 h-[40vh] transition-all duration-1000 delay-300 ease-out', 
                     isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10']">
            <canvas ref="chartCanvas" class=""></canvas>
        </div>

        <div class="mx-auto mt-12 w-10/12 border-t border-slate-800/50 pt-8">
            <div class="flex flex-row justify-between items-center gap-4">
                <div 
                    v-for="row in tableRows" 
                    :key="row.year"
                    :style="{ transitionDelay: `${row.i * 100 + 800}ms` }"
                    :class="['flex flex-col items-center flex-1 transition-all duration-700 ease-out', 
                             isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4']"
                >
                    <span class="text-2xl uppercase tracking-widest text-slate-500 font-bold mb-2">
                        {{ row.year }}
                    </span>
                    <span class="text-4xl  text-slate-100 font-light">
                        {{ formatNum(row.val) }}
                    </span>
                </div>
            </div>
        </div>

        <h2 v-if="props.subtitle" 
            :class="['mx-auto w-10/12 text-2xl mt-10 transition-all duration-1000 delay-[1500ms]', 
                    isVisible ? 'opacity-60 translate-x-0' : 'opacity-0 -translate-x-10']">
            {{ props.subtitle }}
        </h2>
    </div>
</template>

<style scoped>
/* Ensure high-density display scaling for the canvas */
canvas {
    filter: drop-shadow(0 0 10px rgba(16, 185, 129, 0.1));
}
</style>
