<script setup>
import LineGraphComponent from './LineGraphComponent.vue';
import data from '../../data';
import {computed} from 'vue';

const props = defineProps({
    get: String
})
const GET_THIS  = computed(() => props.get ?? "active_users")

</script>

<template>
      <LineGraphComponent
          :title="data[GET_THIS].name"
          :data="data[GET_THIS].data" />
</template>
