<script setup>
import { contacts } from '@/data/contacts.js';
import BaseText from '@ui/BaseText.vue';
</script>

<template>
    <div
        class="flex w-full flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between"
    >
        <BaseText size="small">Мы в соцсетях</BaseText>

        <div class="flex flex-wrap gap-3">
            <a
                v-for="contact in contacts"
                :key="contact.id"
                :href="contact.link"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface px-4 py-3 text-xs font-medium text-white transition-colors duration-300 hover:border-pink hover:bg-pink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
            >
                <img
                    :src="contact.icon"
                    alt=""
                    aria-hidden="true"
                    width="18"
                    height="18"
                    decoding="async"
                    class="size-4 shrink-0 object-contain"
                />

                {{ contact.name }}
            </a>
        </div>
    </div>
</template>
