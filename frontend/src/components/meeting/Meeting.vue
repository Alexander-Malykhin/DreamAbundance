<script setup>
import CafeMap from './CafeMap.vue';
import Contacts from './Contacts.vue';
import MeetingHeading from './MeetingHeading.vue';
import MainContainer from '@ui/MainContainer.vue';
</script>

<template>
    <section
        id="contacts"
        class="border-t border-border-subtle bg-background-soft py-16 md:py-20 xl:py-24"
        aria-labelledby="contacts-title"
    >
        <MainContainer>
            <MeetingHeading data-reveal />
            <div
                class="grid grid-cols-1 overflow-hidden rounded-3xl border border-border-subtle bg-surface md:grid-cols-2 lg:grid-cols-3"
                data-reveal
            >
                <Contacts />
                <CafeMap class="lg:col-span-2" />
            </div>
        </MainContainer>
    </section>
</template>
