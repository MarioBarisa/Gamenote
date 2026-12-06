<template>
  <RouterLink v-if="!preview" class="link link-hover rounded-sm" :to="{ name: 'game-details', params: { id: game.id } }">
    {{ game.title }}
  </RouterLink>
  <span v-else>{{ game.title }}</span>
</template>

<script setup>
defineProps({ game: { type: Object, required: true }, preview: Boolean });
</script>
