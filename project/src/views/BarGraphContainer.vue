
<script setup>
import data from '../../data';
import {computed} from 'vue';
import BarGraphComponent from './BarGraphComponent.vue';

const props = defineProps({
    get: Array,
    title: String
})
const source_data  = computed(() => {
    return Object.fromEntries(
        (props.get ?? []).map(key => ([key, data[key] ]))
    )
})

</script>

<template>
      <BarGraphComponent
          :title="props.title"
          :source-data="source_data" />
</template>
