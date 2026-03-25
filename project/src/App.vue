<script setup>
import {onMounted, ref} from 'vue';
import {RouterView} from 'vue-router';

const show = ref(false)
onMounted(()=> {
    setTimeout(() => {show.value = true}, 2000)
})

</script>

<template>
    <RouterView v-if="show" ></RouterView>
</template>

<style scoped></style>
