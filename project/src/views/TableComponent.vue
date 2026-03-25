<script setup>
    import { Column, DataTable } from 'primevue';
import { computed, onMounted, ref } from 'vue';

const props = defineProps({
    get: Array,
    title: String,
    subtitle: String,
    data: Array,
    columns: Array
})

const isVisible = ref(false);
const displayMe = computed(() => props.data)

onMounted(() => {
    // Small timeout ensures the DOM is ready for the transition classes
    setTimeout(() => {
        isVisible.value = true;
    }, 100);
});


// Function to provide staggered delay style to each row
const rowStyle = (data) => {
    return isVisible.value 
        ? { transitionDelay: `${data.index * 150 + 300}ms` } 
        : { opacity: 0, transform: 'translateY(20px)' };
};
</script>

<template>
    <div class="w-full h-full flex flex-col justify-center overflow-hidden p-10">

        <h1 :class="['mx-auto text-5xl w-10/12 leading-16 transition-all duration-700 ease-out', 
                    isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10']">
            {{ props.title }}
        </h1>

        <DataTable 
         :value="displayMe" 
         class="mx-auto mt-10 w-10/12 text-4xl"
         >
         <Column v-for="(column, ci) of props.columns ?? []" :header="column.header" :key="ci">
         <template #body="slotProps">
             <div 
                 :style="rowStyle(slotProps.data)"
                 class="transition-all duration-700 ease-out"
                 >
                 <template v-if="typeof column.key === 'string'">
                     {{ slotProps.data[column.key] }}
                 </template>
                 <template v-if="typeof column.key === 'function'">
                    {{column.key(slotProps.data)}}
                 </template>
             </div>
         </template>
         </Column>
        </DataTable>

        <h2 v-if="props.subtitle" 
            :class="['text-2xl mt-5 transition-all duration-1000 delay-1000', 
                    isVisible ? 'opacity-70 translate-x-0' : 'opacity-0 -translate-x-10']">
            {{ props.subtitle }}
        </h2>
    </div>
</template>

<style scoped>
/* Ensure the table doesn't clip the moving rows */
:deep(.p-datatable-tbody > tr) {
    background: transparent !important;
}
</style>
