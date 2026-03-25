<script setup>
import { onMounted, ref, computed } from 'vue';
import Chart from 'chart.js/auto';
import {Column, DataTable} from 'primevue';

const props = defineProps({
    title: String,
    subtitle: String,
    sourceData: Object, // The data sample you provided
    get: Array          // Keys to display, e.g., ['active_users', 'premium_subs']
})

const isVisible = ref(false);
const chartCanvas = ref(null);
let chartInstance = null;

const formatNum = (val) => new Intl.NumberFormat('en-US').format(val);

// 1. Transform the data for Chart.js
const chartData = computed(() => {
    const keys = props.get ?? Object.keys(props.sourceData);
    if (keys.length === 0) return { labels: [], datasets: [] };

    // Use the first category to get the year labels (2019, 2020, etc.)
    const labels = Object.keys(props.sourceData[keys[0]].data);

    const colors = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b']; // Emerald, Blue, Purple, Amber

    const datasets = keys.map((key, index) => ({
        label: props.sourceData[key].name,
        data: Object.values(props.sourceData[key].data),
        backgroundColor: colors[index % colors.length],
        borderRadius: 6,
        borderSkipped: false,
    }));

    return { labels, datasets };
});

// 2. Prepare the mini-table rows (using the first selected category)
const tableRows = computed(() => {
    const firstKey = props.get?.[0] || Object.keys(props.sourceData)[0];
    if (!firstKey) return [];
    return Object.entries(props.sourceData[firstKey].data).map(([year, val], i) => ({
        year,
        val,
        i
    }));
});

onMounted(() => {
    setTimeout(() => { isVisible.value = true; }, 100);

    const ctx = chartCanvas.value.getContext('2d');
    
    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: chartData.value,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                // Staggered grow effect
                delay: (context) => context.dataIndex * 100 + context.datasetIndex * 150,
            },
            plugins: { 
                legend: { 
                    display: true, 
                    position: 'top',
                    align: 'end',
                    labels: { color: '#94a3b8', font: { size: 18, weight: '600' }, boxWidth: 20, padding: 20 }
                },
                tooltip: {
                    padding: 20,
                    titleFont: { size: 20 },
                    bodyFont: { size: 18 },
                    backgroundColor: '#1e293b'
                }
            },
            scales: {
                y: { 
                    grid: { color: 'rgba(255, 255, 255, 0.05)', drawBorder: false },
                    ticks: { color: '#475569', font: { size: 20 }, callback: (v) => formatNum(v) }
                },
                x: { 
                    grid: { display: false },
                    ticks: { color: '#cbd5e1', font: { size: 24, weight: '700' }, padding: 15 }
                }
            }
        }
    });
});
</script>

<template>
    <div class="w-full h-full flex flex-col justify-center overflow-hidden p-10 text-white">
        
        <h1 :class="['mx-auto text-5xl w-10/12 leading-16 transition-all duration-700 ease-out font-bold', 
                     isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10']">
            {{ props.title }}
        </h1>

        <div :class="['mx-auto mt-8 w-10/12 h-[45vh] transition-all duration-1000 delay-300 ease-out', 
                     isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10']">
            <canvas ref="chartCanvas"></canvas>
        </div>

        <div class="mx-auto mt-12 w-10/12 border-t border-slate-800/50 pt-8">

            <DataTable :value="chartData.datasets" class="text-2xl" >
                <Column field="label"></Column>
               <Column v-for="(col, ci) of chartData.labels" :header="col">
               <template #body="{data:{data}}">
                   {{data[ci]}}
               </template>
               </Column> 
            </DataTable>
            <p class="text-center text-slate-600 text-sm mt-4 uppercase tracking-[0.3em]">
            </p>
        </div>

        <h2 v-if="props.subtitle" 
            :class="['mx-auto w-10/12 text-2xl mt-8 transition-all duration-1000 delay-[1500ms]', 
                    isVisible ? 'opacity-60 translate-x-0' : 'opacity-0 -translate-x-10']">
            {{ props.subtitle }}
        </h2>
    </div>
</template>
