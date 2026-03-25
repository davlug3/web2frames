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
            increase: (obj.data[2025] - obj.data[2024]).toLocaleString(),
            cagr: ((Math.pow(obj.data[2025] / obj.data[2024], 1 / (2025 - 2024)) - 1) * 100).toFixed(2) + "%"
        }))
})

const columns = computed(() => ([
    {
        header: "YEAR",
        key: "name"
    },
    {
        header: "2024-2025",
        key: (val) => val.display[2024]
    },
    {
        header: "2025-2026",
        key: (val) => val.display[2025]
    },
    {
        header: "NUMERICAL INCREASE FROM PREVIOUS YEAR",
        key: (val) => val.increase
    },
    {
        header: "% INC",
        key: (val) => val.cagr
    }

]))

</script>

<template>
    <TableComponent
         title="Fiscal Year 2024-2025 and 2025 to 2026"
         :data="displayMe"
        :columns="columns"
    />
</template>

