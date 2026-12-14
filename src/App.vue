<script setup lang="ts">
import DataTransfer from './components/DataTransfer.vue'
import WorkHeatmap from './components/WorkHeatmap.vue'
import WorkTimer from './components/WorkTimer.vue'
import { importSessions, sessions } from './timer'
</script>

<template>
  <main>
    <WorkTimer />
    <WorkHeatmap :sessions="sessions" />
    <DataTransfer :sessions="sessions" @import="importSessions" />
  </main>
</template>
