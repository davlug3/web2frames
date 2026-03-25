<script setup>
import {computed} from 'vue';
import TableComponent from './TableComponent.vue';
import data from '../../data';

const GET_THESE = ['active_users', 'premium_subs', 'avg_session_time']

const displayMe = computed(() => {
    return Object.entries(data)
        .filter(([key, obj]) => (GET_THESE ?? []).includes(key))
        .map(([key, obj], index) => ({
            ...obj,
            index, // Storing index to calculate stagger delay
            display: Object.fromEntries(
                Object.entries(obj.data)
                    .map(([key, val]) => (
                        [key, val.toLocaleString()]
                    ))
            ),
            increase: (obj.data[2025] - obj.data[2019]).toLocaleString(),
            cagr: ((Math.pow(obj.data[2025] / obj.data[2019], 1 / (2025 - 2019 + 1)) - 1) * 100).toFixed(2) + "%"
        }))
})

const columns = computed(() => ([
    {
        header: "KPI",
        key: "name"
    },
    {
        header: "2019",
        key: (val) => val.display[2019]
    },
    {
        header: "FY 2025-2026",
        key: (val) => val.display[2025]
    },
    {
        header: "NUM INCREASE",
        key: (val) => val.increase
    },
    {
        header: "CAGR",
        key: (val) => val.cagr
    }

]))

</script>

<template>
    <TableComponent
         title="GMA 1, GMA 2 AND WSA"
         subtitle="From 2019 to 2nd Qtr of Fiscal Year 2025-2026"
         :data="displayMe"
        :columns="columns"
    />
</template>
