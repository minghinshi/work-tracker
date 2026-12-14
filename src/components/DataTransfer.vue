<script setup lang="ts">
import { ref } from 'vue'
import { exportJson, parseImport } from '../storage'
import type { Session } from '../types'

const props = defineProps<{ sessions: Session[] }>()

const emit = defineEmits<{ import: [sessions: Session[]] }>()

const fileInput = ref<HTMLInputElement | null>(null)

function download(): void {
  const blob = new Blob([exportJson(props.sessions)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `work-tracker-${new Date().toISOString().slice(0, 10)}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

function chooseFile(): void {
  fileInput.value?.click()
}

async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // Reset so selecting the same file again still fires a change event.
  input.value = ''
  if (file === undefined) return

  let imported: Session[]
  try {
    imported = parseImport(await file.text())
  } catch (err) {
    window.alert(`Import failed: ${(err as Error).message}`)
    return
  }

  const confirmed = window.confirm(
    `Import will REPLACE all ${props.sessions.length} existing sessions with ` +
      `${imported.length} imported sessions. This cannot be undone. Continue?`,
  )
  if (confirmed) emit('import', imported)
}
</script>

<template>
  <section class="data-transfer">
    <button type="button" @click="download">Export JSON</button>
    <button type="button" @click="chooseFile">Import JSON</button>
    <input
      ref="fileInput"
      type="file"
      accept=".json,application/json"
      hidden
      @change="onFileChange"
    />
  </section>
</template>

<style scoped>
.data-transfer {
  display: flex;
  gap: 0.75rem;
}
</style>
