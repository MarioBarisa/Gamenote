// src/views/GameDetails.vue
<template>
  <div class="game-details">
    <div v-if="mutationError && !editMode" role="alert" class="alert alert-error mb-4">{{ mutationError }}</div>
    <div v-if="loading" class="flex justify-center my-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>

    <div v-else-if="error" class="text-center my-8">
      <div class="alert alert-error shadow-lg max-w-md mx-auto">
        <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l-2-2m0 0l-2-2m2 2l2-2m-2 2l-2 2m2-2l2 2" />
        </svg>
        <div>
          <h3 class="font-bold">{{ $t('common.error') }}</h3>
          <div class="text-sm">{{ error }}</div>
        </div>
      </div>
      <router-link to="/library" class="btn btn-primary mt-4">{{ $t('gameDetails.backToLibrary') }}</router-link>
    </div>

    <div v-else-if="!game" class="text-center my-8">
      <p class="text-xl">{{ $t('common.gameNotFound') }}</p>
      <router-link to="/library" class="btn btn-primary mt-4">{{ $t('gameDetails.backToLibrary') }}</router-link>
    </div>

    <div v-else-if="game">
      <!-- 100% Completion Banner -->
      <div v-if="progressPercent === 100" class="mb-6 completion-celebration">
        <div class="alert bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-black shadow-2xl border-4 border-yellow-300 relative overflow-hidden">
  
          <div class="absolute inset-0 shimmer"></div>
          
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 shrink-0 star-bounce z-10" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          <div class="flex-1 z-10">
            <h3 class="font-bold text-xl">{{ $t('gameDetails.congratulations100Complete') }}</h3>
            <div class="text-sm font-semibold">{{ $t('gameDetails.youveCompletedAll') }} {{ progressMode?.defaultUnit || 'zadatke' }} {{ $t('gameDetails.inThisGame') }}</div>
          </div>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 shrink-0 badge-bounce z-10" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
        </div>
      </div>

      <!-- 1. Hero header -->
      <div class="hero min-h-[220px] sm:min-h-[400px] md:min-h-[450px] lg:min-h-[400px] mb-6 rounded-box overflow-hidden relative shadow-xl" 
           :style="`background-image: url(${game.background_image || game.image_url || 'https://placehold.co/1200x400?text=No+Image'}); background-position: center; background-size: cover;`">
        <img v-if="screenshots[0]" :src="screenshots[0]" alt="" class="hidden lg:block absolute inset-0 w-full h-full object-cover" />
        <div class="hero-overlay bg-gradient-to-t from-base-100 to-transparent opacity-90"></div>
        <div class="hero-content text-neutral-content w-full h-full flex flex-col justify-between items-start !p-4 sm:!p-8">
          <div class="flex w-full justify-between items-start">
            <router-link to="/library" class="btn btn-sm btn-ghost bg-black/30 hover:bg-black/50 text-white backdrop-blur-sm">{{ $t('common.back') }}</router-link>
            <button @click="shareGame" class="btn btn-sm btn-ghost bg-black/30 hover:bg-black/50 text-white backdrop-blur-sm gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
              {{ $t('common.share') }}
            </button>
          </div>
          <div class="mt-auto w-full lg:flex lg:items-end lg:gap-5">
            <div v-if="coverImage" class="hidden lg:block shrink-0">
              <img :src="coverImage" :alt="game.title" class="w-[8.2rem] h-[11.4rem] object-cover rounded-lg shadow-xl ring-1 ring-white/20" />
            </div>
            <h1 class="text-3xl sm:text-4xl md:text-5xl font-bold text-white drop-shadow-lg">{{ game.title }}</h1>
          </div>
        </div>
      </div>

      <!-- Main Content Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

        <!-- User Data Card -->
        <div class="card bg-base-200 shadow-xl lg:col-span-2">
          <div class="card-body p-3 sm:p-4 flex flex-col">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 class="card-title text-base m-0">{{ $t('gameDetails.yourData') }}</h2>
                <div class="flex gap-2">
                  <button @click="enterEditMode" class="btn btn-sm btn-outline btn-primary gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Z"/></svg>
                    {{ $t('gameDetails.edit') }}
                  </button>
                  <button @click="confirmDelete" class="btn btn-sm btn-outline btn-error gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4"><path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg>
                    {{ $t('common.delete') }}
                  </button>
                </div>
              </div>

              <div v-if="gameStatus" class="flex flex-wrap items-center gap-2 text-base mb-3">
                <span class="text-xs font-semibold uppercase tracking-wide opacity-60 shrink-0">{{ $t('gameDetails.status') }}</span>
                <span class="badge badge-sm font-semibold whitespace-normal text-center leading-tight h-auto py-1 max-w-full" :class="statusBadgeClass">{{ statusBadgeText }}</span>
              </div>

              <!-- Compact stat tiles -->
              <div class="grid grid-cols-2 gap-2">
                <div class="stat rounded-xl bg-base-300 px-3 py-2.5 min-h-0">
                  <div class="stat-title text-xs uppercase tracking-wide opacity-60 font-semibold mb-1">{{ $t('common.rating') }}</div>
                  <div class="stat-value text-base font-semibold flex items-center gap-1">
                    <span class="flex gap-0.5">
                      <svg v-for="star in 5" :key="star" class="w-4 h-4 sm:w-5 sm:h-5" :class="star <= (game.rating || 0) ? 'text-amber-400' : 'text-base-content/25'" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 0 0 .95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 0 0-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 0 0-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 0 0-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 0 0 .951-.69l1.07-3.292z"/></svg>
                    </span>
                    <span>{{ game.rating || 0 }}/5</span>
                  </div>
                </div>
                <div class="stat rounded-xl bg-base-300 px-3 py-2.5 min-h-0">
                  <div class="stat-title text-xs uppercase tracking-wide opacity-60 font-semibold mb-1">{{ $t('gameDetails.playing') }}</div>
                  <div class="stat-value text-base font-semibold flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 opacity-60 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
                    <span>{{ game.play_time ? `${game.play_time}h` : '—' }}</span>
                  </div>
                </div>
                <div class="stat rounded-xl bg-base-300 px-3 py-2.5 min-h-0 col-span-2">
                  <div class="stat-title text-xs uppercase tracking-wide opacity-60 font-semibold mb-1">{{ $t('gameDetails.period') }}</div>
                  <div class="stat-value text-base font-semibold flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 opacity-60 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg>
                    <span v-if="game.start_date || game.end_date" class="text-sm font-semibold leading-snug">
                      <template v-if="game.start_date">{{ formatDate(game.start_date) }}</template>
                      <template v-if="game.start_date && game.end_date"> – {{ formatDate(game.end_date) }}</template>
                      <template v-else-if="!game.start_date && game.end_date">{{ $t('common.to') }} {{ formatDate(game.end_date) }}</template>
                    </span>
                    <span v-else class="text-sm italic opacity-50">{{ $t('gameDetails.notEntered') }}</span>
                  </div>
                </div>
              </div>

              <!-- Progress -->
              <div v-if="progressMode && (progressMode.kind === 'ratio' || progressMode.kind === 'count') && game.progress_value != null && game.progress_total != null" class="mt-3 space-y-1">
                <div class="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                  <div class="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 h-2 rounded-full transition-all" :style="{ width: `${progressPercent}%` }"></div>
                </div>
                <div class="flex justify-between items-center text-xs">
                  <span class="font-semibold">{{ validatedProgressValue }}/{{ game.progress_total }} {{ progressMode.label }}</span>
                  <span class="opacity-70">{{ progressPercent }}%</span>
                </div>
                <div class="text-xs text-right">
                  <span v-if="remainingCount > 0" class="opacity-50">{{ $t('gameDetails.missing') }} {{ remainingCount }} {{ progressMode.defaultUnit }}</span>
                  <span v-else class="text-success font-semibold">{{ $t('gameDetails.complete') }}</span>
                </div>
              </div>

              <!-- Bilješke -->
              <div v-if="game.notes" class="bg-base-300 rounded-xl p-2.5 mt-3">
                <div class="flex items-center justify-between mb-1">
                  <span class="text-xs opacity-60 font-semibold uppercase tracking-wide">{{ $t('common.notes') }}</span>
                </div>
                <p class="text-sm leading-relaxed whitespace-pre-wrap">{{ notesExcerpt }}</p>
                <button
                  v-if="notesHasMore"
                  @click="showNotesModal = true"
                  class="btn btn-link btn-xs px-0 text-primary no-underline hover:underline gap-0.5 text-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m9 5 7 7-7 7" /></svg>
                  {{ $t('gameDetails.readMore') }}
                </button>
              </div>

              <!-- Modal za bilješke -->
              <AppModal v-if="showNotesModal" :label="$t('common.notes')" @close="showNotesModal = false">
                <div class="modal-box max-w-2xl">
          <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" @click.stop="showNotesModal = false">✕</button>
                  <h3 class="font-bold text-lg mb-4">{{ game.title }} {{ $t('gameDetails.notes') }}</h3>
                  <div class="bg-base-100 p-4 rounded max-h-96 overflow-y-auto">
                    <p class="text-sm whitespace-pre-wrap">{{ game.notes }}</p>
                  </div>

                </div>
                <form method="dialog" class="modal-backdrop" @click="showNotesModal = false"></form>
              </AppModal>

              <!-- Kolekcije -->
              <div class="bg-base-300/50 rounded-xl p-2.5 mt-3">
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-xs opacity-60 font-semibold uppercase tracking-wide">{{ $t('gameDetails.collections') }}</span>
                </div>
                <div v-if="gameGroups.length === 0" class="text-xs opacity-40 italic mb-1.5">{{ $t('gameDetails.thisGameIsntInAny') }}</div>
                <div v-else class="flex flex-wrap gap-1.5 mb-1.5">
                  <span v-for="gg in gameGroups" :key="gg.id" class="badge badge-outline badge-sm py-1.5 pr-1 gap-1.5">
                    <router-link :to="`/groups/${gg.groups?.id}`" class="link link-hover text-xs">{{ gg.groups?.name }}</router-link>
                    <button class="btn btn-xs btn-ghost btn-circle text-error" @click="removeFromGroup(gg.groups?.id)" :aria-label="$t('gameDetails.removeFromCollection')">✕</button>
                  </span>
                </div>
                <div class="join">
                  <select v-model="newGroupId" class="select select-bordered select-sm h-8! join-item max-w-52">
                    <option value="" disabled>{{ $t('gameDetails.addToCollection') }}</option>
                    <option v-for="g in allGroups" :key="g.id" :value="g.id">{{ g.name }}</option>
                  </select>
                  <button class="btn btn-sm btn-primary h-8! min-h-0! min-w-0! py-0! join-item px-3" @click="assignToGroup">+</button>
                </div>
              </div>
            </div>
          </div>


          <!-- Informacije (s tabom Serija igara) -->
          <div class="card bg-base-200 shadow-xl lg:col-span-3 self-stretch">
            <div class="card-body p-3 sm:p-4 flex flex-col">
              <div class="flex flex-col flex-1">
              <div role="tablist" class="tabs tabs-lift" @keydown="handleTabKeys">
                <button role="tab" class="tab tab-lifted gap-1.5" :class="activeInfoTab === 'info' ? 'tab-active [--tab-bg:var(--color-base-300)]!' : 'opacity-60 hover:opacity-100'" :aria-selected="activeInfoTab === 'info'" @click="activeInfoTab = 'info'" :aria-label="$t('common.information')" :id="fieldId + '-tab-info'" :aria-controls="fieldId + '-panel-info'" :tabindex="activeInfoTab === 'info' ? 0 : -1">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.25 11.25l.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" /></svg>
                  <span class="hidden sm:inline font-bold">{{ $t('common.information') }}</span>
                </button>
                <button v-if="seriesGames.length > 0" role="tab" class="tab tab-lifted gap-1.5" :class="activeInfoTab === 'series' ? 'tab-active [--tab-bg:var(--color-base-300)]!' : 'opacity-60 hover:opacity-100'" :aria-selected="activeInfoTab === 'series'" @click="activeInfoTab = 'series'" :aria-label="$t('common.gameSeries')" :id="fieldId + '-tab-series'" :aria-controls="fieldId + '-panel-series'" :tabindex="activeInfoTab === 'series' ? 0 : -1">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6 sm:w-4 sm:h-4"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg>
                  <span class="hidden sm:inline font-bold">{{ $t('common.gameSeries') }}</span>
                </button>
                <button v-if="screenshots.length > 0" role="tab" class="tab tab-lifted gap-1.5" :class="activeInfoTab === 'screens' ? 'tab-active [--tab-bg:var(--color-base-300)]!' : 'opacity-60 hover:opacity-100'" :aria-selected="activeInfoTab === 'screens'" @click="activeInfoTab = 'screens'" :aria-label="$t('common.gameImages')" :id="fieldId + '-tab-screens'" :aria-controls="fieldId + '-panel-screens'" :tabindex="activeInfoTab === 'screens' ? 0 : -1">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6 sm:w-4 sm:h-4"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg>
                  <span class="hidden sm:inline font-bold">{{ $t('common.gameImages') }}</span>
                </button>
              </div>

              <div class="p-4 flex flex-col flex-1 gap-3 bg-base-300 rounded-b-xl rounded-tr-xl" :class="activeInfoTab === 'info' ? 'rounded-tl-none' : 'rounded-tl-xl'">
              <div v-show="activeInfoTab === 'info'" class="flex flex-col gap-3 flex-1" role="tabpanel" :id="fieldId + '-panel-info'" :aria-labelledby="fieldId + '-tab-info'">
                <!-- Platforme -->
                <div v-if="platformList.length > 0" class="flex items-center justify-between gap-2">
                  <span class="flex items-center gap-2 text-sm opacity-70 shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 0 0 2.25-2.25V6.75a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 6.75v10.5a2.25 2.25 0 0 0 2.25 2.25Zm.75-12h9v9h-9v-9Z" /></svg>
                    {{ $t('common.platforms') }}
                  </span>
                  <div class="flex flex-wrap items-center justify-end gap-2">
                    <span v-for="p in platformList" :key="p" class="tooltip tooltip-top flex items-center justify-center" :data-tip="p" :title="p">
                        <PlatformIcon :name="p" class="w-5 h-5 sm:w-6 sm:h-6" />
                      </span>
                  </div>
                </div>

                <!-- Žanr -->
                <div v-if="getGenres()" class="flex items-center justify-between gap-2">
                  <span class="flex items-center gap-2 text-sm opacity-70 shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z" /></svg>
                    {{ $t('common.genre') }}
                  </span>
                  <span class="text-sm font-semibold text-right">{{ getGenres() }}</span>
                </div>

                <!-- Metacritic + ESRB -->
                <div class="flex flex-wrap items-center justify-evenly gap-x-10 gap-y-3 bg-base-300 rounded-xl p-3 w-full">
                  <div v-if="game.metacritic_score" class="flex items-center gap-2">
                    <span class="flex items-center gap-1.5 text-sm opacity-70">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" /></svg>
                      Metacritic
                    </span>
                    <div class="radial-progress font-bold text-lg"
                      :class="getMetacriticColorClass(game.metacritic_score)"
                      :style="`--value:${game.metacritic_score || 0}; --size:4.2rem; --thickness:0.4rem;`"
                      :aria-valuenow="game.metacritic_score"
                      role="progressbar">{{ game.metacritic_score }}</div>
                  </div>
                  <div v-if="game.esrb_rating" class="flex items-center gap-2">
                    <span class="flex items-center gap-1.5 text-sm opacity-70">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" /></svg>
                      ESRB
                    </span>
                    <img v-if="game.esrb_rating === 'Mature'" src="https://www.esrb.org/wp-content/uploads/2019/05/M.svg" alt="M" class="w-12 h-auto" />
                    <img v-else-if="game.esrb_rating === 'Everyone'" src="https://www.esrb.org/wp-content/uploads/2019/05/E.svg" alt="E" class="w-12 h-auto" />
                    <img v-else-if="game.esrb_rating === 'Teen'" src="https://www.esrb.org/wp-content/uploads/2019/05/T.svg" alt="T" class="w-12 h-auto" />
                    <img v-else-if="game.esrb_rating === 'Everyone 10+'" src="https://www.esrb.org/wp-content/uploads/2019/05/E10plus.svg" alt="E10+" class="w-12 h-auto" />
                    <img v-else-if="game.esrb_rating === 'Adults Only'" src="https://www.esrb.org/wp-content/uploads/2019/05/AO.svg" alt="AO" class="w-12 h-auto" />
                    <span v-else class="text-sm">{{ game.esrb_rating }}</span>
                  </div>
                </div>

                <!-- Izdavač -->
                <div v-if="getPublishers()" class="flex items-center justify-between gap-2">
                  <span class="flex items-center gap-2 text-sm opacity-70 shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h1.5c.621 0 1.125.504 1.125 1.125V21" /></svg>
                    {{ $t('common.publisherLabel') }}
                  </span>
                  <span class="text-sm font-semibold text-right">{{ getPublishers() }}</span>
                </div>

                <!-- Opis -->
                <div v-if="game.description">
                  <span class="flex items-center gap-2 text-sm opacity-70 font-semibold mb-1">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>
                    {{ $t('common.description') }}
                  </span>
                  <p ref="descriptionRef" class="text-sm opacity-75 leading-relaxed" :class="showFullDescription ? '' : 'line-clamp-3'">{{ game.description }}</p>
                  <button
                    v-if="descriptionOverflows || showFullDescription"
                    @click="toggleDescription"
                    class="btn btn-link btn-xs px-0 text-primary no-underline hover:underline gap-0.5 text-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m19 9-7 7-7-7" /></svg>
                    {{ showFullDescription ? $t('gameDetails.showLess') : $t('gameDetails.showMore') }}
                  </button>
                </div>
              </div>

              <div v-if="seriesGames.length > 0" v-show="activeInfoTab === 'series'" class="flex flex-col gap-3 flex-1" role="tabpanel" :id="fieldId + '-panel-series'" :aria-labelledby="fieldId + '-tab-series'">
                <!-- Prethodna igra -->
                <div
                  v-if="previousGame"
                  class="card card-side bg-base-300 shadow cursor-pointer hover:shadow-md hover:bg-base-300/70 transition-all"
                  @click="navigateToSeriesGame(previousGame)"
                >
                  <figure class="w-28 shrink-0">
                    <img
                      :src="previousGame.background_image || 'https://placehold.co/160x120?text=No+Image'"
                      :alt="previousGame.name"
                      class="w-full h-full object-cover rounded-l-2xl"
                    />
                  </figure>
                  <div class="card-body p-3 justify-between">
                    <div>
                      <p class="text-xs opacity-50 font-semibold uppercase tracking-wide mb-1">{{ $t('gameDetails.previous') }}</p>
                      <h4 class="font-bold text-sm leading-snug">{{ previousGame.name }}</h4>
                      <p class="text-xs opacity-50 mt-0.5">{{ previousGame.released ? new Date(previousGame.released).getFullYear() : '' }}</p>
                    </div>
                    <span v-if="libraryGameIdMap[previousGame.id]" class="badge badge-sm badge-success self-start">{{ $t('gameDetails.inLibrary') }}</span>
                    <span v-else class="badge badge-sm badge-ghost self-start">API</span>
                  </div>
                </div>

                <!-- Sljedeća igra -->
                <div
                  v-if="nextGame"
                  class="card card-side bg-base-300 shadow cursor-pointer hover:shadow-md hover:bg-base-300/70 transition-all"
                  @click="navigateToSeriesGame(nextGame)"
                >
                  <figure class="w-28 shrink-0">
                    <img
                      :src="nextGame.background_image || 'https://placehold.co/160x120?text=No+Image'"
                      :alt="nextGame.name"
                      class="w-full h-full object-cover rounded-l-2xl"
                    />
                  </figure>
                  <div class="card-body p-3 justify-between">
                    <div>
                      <p class="text-xs opacity-50 font-semibold uppercase tracking-wide mb-1">{{ $t('gameDetails.next') }}</p>
                      <h4 class="font-bold text-sm leading-snug">{{ nextGame.name }}</h4>
                      <p class="text-xs opacity-50 mt-0.5">{{ nextGame.released ? new Date(nextGame.released).getFullYear() : '' }}</p>
                    </div>
                    <span v-if="libraryGameIdMap[nextGame.id]" class="badge badge-sm badge-success self-start">{{ $t('gameDetails.inLibrary') }}</span>
                    <span v-else class="badge badge-sm badge-ghost self-start">API</span>
                  </div>
                </div>

                <div v-if="!previousGame && !nextGame" class="text-xs opacity-50 italic text-center py-2">
                  {{ $t('common.thisIsTheOnlyGame') }}
                </div>
              </div>

              <!-- Slike igre tab -->
              <div v-if="screenshots.length > 0" v-show="activeInfoTab === 'screens'" class="flex flex-col flex-1" role="tabpanel" :id="fieldId + '-panel-screens'" :aria-labelledby="fieldId + '-tab-screens'">
                <div class="flex items-center justify-between mb-3 border-b border-base-300 pb-2">
                  <span class="text-xs opacity-50">{{ (selectedScreenshotIndex ?? 0) + 1 }} / {{ screenshots.length }}</span>
                </div>
                <!-- Main carousel image -->
                <div class="relative rounded-xl overflow-hidden bg-base-300 mx-auto w-full md:w-4/5 lg:w-3/4 max-w-2xl max-h-[350px] flex justify-center">
                  <img
                    :src="screenshots[selectedScreenshotIndex ?? 0]"
                    :alt="`Screenshot ${(selectedScreenshotIndex ?? 0) + 1}`"
                    class="w-full h-auto max-h-[350px] object-cover cursor-pointer hover:opacity-90 transition-opacity"
                    @click="openScreenshotModal(selectedScreenshotIndex ?? 0)"
                  />
                  <button
                    v-if="screenshots.length > 1"
                    @click="previousScreenshot"
                    class="absolute left-2 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-black/50 text-white border-none hover:bg-black/70"
                  >❮</button>
                  <button
                    v-if="screenshots.length > 1"
                    @click="nextScreenshot"
                    class="absolute right-2 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-black/50 text-white border-none hover:bg-black/70"
                  >❯</button>
                </div>
                <!-- Thumbnail strip -->
                <div v-if="screenshots.length > 1" class="flex gap-2 mt-4 overflow-x-auto pb-2 justify-center">
                  <img
                    v-for="(shot, i) in screenshots"
                    :key="i"
                    :src="shot"
                    :alt="`Screenshot ${i + 1}`"
                    class="w-14 h-10 sm:w-16 sm:h-12 object-cover rounded cursor-pointer shrink-0 transition-all hover:scale-105"
                    :class="(selectedScreenshotIndex ?? 0) === i ? 'ring-2 ring-primary opacity-100' : 'opacity-50 hover:opacity-80'"
                    @click="openScreenshotModal(i)"
                  />
                </div>
              </div>
              </div>
              </div>
            </div>
          </div>

      </div>

      <!-- Screenshot modal (keep existing logic) -->
      <AppModal v-if="selectedScreenshotIndex !== null" :label="$t('common.screenshotPreview')" @close="closeScreenshotModal">
        <ScreenshotViewer :images="screenshots" :selected-index="selectedScreenshotIndex" @select="openScreenshotModal" @close="closeScreenshotModal" />
      </AppModal>
    </div>

    <AppModal v-if="editMode" :label="$t('gameDetails.editGame')" :busy="saveLoading" @close="cancelEdit">
      <div class="modal-box max-w-2xl">
          <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" :disabled="saveLoading" @click.stop="cancelEdit">✕</button>
        <h3 class="font-bold text-2xl mb-4">{{ $t('gameDetails.editGame') }}</h3>
        
        <div class="mb-6">
          <div class="flex gap-4 mb-4">
            <img 
              :src="game.background_image || game.image_url || 'https://placehold.co/150x200?text=No+Image'" 
              :alt="game.title" 
              class="w-24 h-32 object-cover rounded"
            />
            <div class="min-w-0">
              <h4 class="text-[1.375rem] font-bold [overflow-wrap:anywhere]">{{ game.title }}</h4>
              <p class="text-sm opacity-70" v-if="game.release_date">{{ formatDate(game.release_date) }}</p>
            </div>
          </div>
        </div>

        <form @submit.prevent="saveGame" class="space-y-6 game-form">
          <div v-if="mutationError" role="alert" class="alert alert-error">{{ mutationError }}</div>
          <div class="grid grid-cols-2 gap-4">
            <div class="form-control col-span-2 sm:col-span-1">
              <label class="label font-medium" :for="fieldId + '-1'">{{ $t('common.name') }}</label>
              <input type="text" v-model="editForm.title" class="input input-bordered" required  :id="fieldId + '-1'" />
            </div>
            
            <div class="form-control col-span-2 sm:col-span-1">
              <label class="label font-medium" :for="fieldId + '-2'">{{ $t('common.platform') }}</label>
              <select v-model="editForm.platform" @change="changePlatform" class="select select-bordered" required :id="fieldId + '-2'">
                <option value="" disabled>{{ $t('common.chooseAPlatform') }}</option>
                <option v-for="platform in platforms" :key="platform" :value="platform">
                  {{ platform }}
                </option>
              </select>
            </div>

            <div class="form-control min-w-0">
              <label class="label font-medium text-sm sm:text-base" :for="fieldId + '-3'">{{ $t('common.playtime') }} <span class="sr-only sm:not-sr-only">{{ $t('common.hoursLabel') }}</span></label>
              <input type="number" v-model.number="editForm.play_time" class="input input-bordered w-full min-w-0 min-h-11 sm:min-h-10" min="0"  :id="fieldId + '-3'" />
            </div>

            <div class="form-control min-w-0">
              <label class="label font-medium text-sm sm:text-base" :for="fieldId + '-4'">{{ $t('common.status') }}</label>
              <select v-model="editForm.status" class="select select-bordered w-full min-w-0 font-semibold" :class="GAME_STATUS_SELECT_CLASS[editForm.status]" :id="fieldId + '-4'" @change="editForm.end_date = endDateForStatus(editForm.status, editForm.end_date)">
                <option value="" disabled class="bg-base-100 text-base-content font-normal">{{ statusPlaceholder }}</option>
                <option v-for="s in GAME_STATUS" :key="s.key" :value="s.key" class="bg-base-100 text-base-content font-normal">{{ s.label }}</option>
              </select>
            </div>

            <div class="form-control col-span-2 flex items-center gap-2">
              <span :id="fieldId + '-rating-label'" class="label font-medium shrink-0">{{ $t('common.rating15') }}</span>
              <div class="rating rating-sm sm:rating-md shrink-0" role="radiogroup" :aria-labelledby="fieldId + '-rating-label'">
                <input type="radio" name="edit-rating" class="mask mask-star-2 bg-orange-400" value="1" v-model.number="editForm.rating"  :aria-label="$t('common.value1OutOf5')" />
                <input type="radio" name="edit-rating" class="mask mask-star-2 bg-orange-400" value="2" v-model.number="editForm.rating"  :aria-label="$t('common.value2OutOf5')" />
                <input type="radio" name="edit-rating" class="mask mask-star-2 bg-orange-400" value="3" v-model.number="editForm.rating"  :aria-label="$t('common.value3OutOf5')" />
                <input type="radio" name="edit-rating" class="mask mask-star-2 bg-orange-400" value="4" v-model.number="editForm.rating"  :aria-label="$t('common.value4OutOf5')" />
                <input type="radio" name="edit-rating" class="mask mask-star-2 bg-orange-400" value="5" v-model.number="editForm.rating"  :aria-label="$t('common.value5OutOf5')" />
              </div>
            </div>
          </div>

          <fieldset class="min-w-0 rounded-box border border-base-300 bg-base-300/30 p-4 space-y-4">
            <legend class="sr-only">{{ $t('common.gameProgress') }}</legend>
            <div class="form-control">
              <label class="label font-medium" :for="fieldId + '-5'">{{ $t('common.progressType') }}</label>
              <select v-model="editForm.progress_mode" class="select select-bordered w-full" :id="fieldId + '-5'">
                <option value="" disabled>{{ $t('common.chooseHowToTrackProgress') }}</option>
                <option v-for="mode in PROGRESS_MODES" :key="mode.key" :value="mode.key">{{ mode.label }}</option>
              </select>
            </div>

            <template v-if="selectedProgressMode">
              <div v-if="selectedProgressMode.key.includes('achievements') || selectedProgressMode.key.includes('trophies')">
                <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_max-content] gap-2 sm:gap-4">
                  <div class="form-control">
                    <label class="label font-medium text-sm" :for="fieldId + '-8'">
                      {{ $t('common.total') }}
                    </label>
                    <input
                      type="number"
                      v-model.number="editForm.progress_total"
                      class="input input-bordered w-full min-w-0 font-bold"
                      min="0"
                      :placeholder="$t('common.eG50')"
                     :id="fieldId + '-8'" />
                  </div>

                  <div class="form-control">
                    <label class="label font-medium text-sm" :for="fieldId + '-9'">
                      {{ $t('common.earned') }}
                    </label>
                    <input
                      type="number"
                      v-model.number="editForm.progress_value"
                      class="input input-bordered w-full min-w-0 font-bold text-success"
                      min="0"
                      :max="editForm.progress_total || undefined"
                      :placeholder="$t('common.eG25')"
                     :id="fieldId + '-9'" />

                  </div>

                  <div class="form-control min-w-0">
                    <label class="label font-medium text-sm" :for="fieldId + '-10'">{{ $t('common.unit') }}</label>
                    <output class="flex min-h-10 items-center text-base-content/70" :id="fieldId + '-10'">
                      <code class="rounded bg-base-300 px-2 py-1 font-mono text-sm">{{ editForm.progress_unit || selectedProgressMode.defaultUnit || '—' }}</code>
                    </output>
                  </div>
                  <div class="col-span-3">
                    <span class="text-xs opacity-70">
                      {{ $t('common.progressLabel') }}
                      <strong v-if="editForm.progress_total > 0">
                        {{ Math.round((editForm.progress_value / editForm.progress_total) * 100) }}%
                      </strong>
                      <span v-else class="text-warning">{{ $t('common.setATotal') }}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div v-else-if="selectedProgressMode.key === 'pokedex'">
                <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_max-content] gap-2 sm:gap-4">
                  <div class="form-control">
                    <label class="label font-medium text-sm" :for="fieldId + '-11'">
                      {{ $t('common.total') }}
                    </label>
                    <input
                      type="number"
                      v-model.number="editForm.progress_total"
                      class="input input-bordered w-full min-w-0 font-bold"
                      min="0"
                      :placeholder="$t('common.eG251')"
                     :id="fieldId + '-11'" />
                  </div>

                  <div class="form-control">
                    <label class="label font-medium text-sm" :for="fieldId + '-12'">
                      {{ $t('common.caught') }}
                    </label>
                    <input
                      type="number"
                      v-model.number="editForm.progress_value"
                      class="input input-bordered w-full min-w-0 font-bold text-success"
                      min="0"
                      :max="editForm.progress_total || undefined"
                      :placeholder="$t('common.eG150')"
                     :id="fieldId + '-12'" />

                  </div>

                  <div class="form-control min-w-0">
                    <label class="label font-medium text-sm" :for="fieldId + '-13'">{{ $t('common.unit') }}</label>
                    <output class="flex min-h-10 items-center text-base-content/70" :id="fieldId + '-13'">
                      <code class="rounded bg-base-300 px-2 py-1 font-mono text-sm">{{ editForm.progress_unit || selectedProgressMode.defaultUnit || '—' }}</code>
                    </output>
                  </div>
                  <div class="col-span-3">
                    <span class="text-xs opacity-70">
                      {{ $t('common.progressLabel') }}
                      <strong v-if="editForm.progress_total > 0">
                        {{ Math.round((editForm.progress_value / editForm.progress_total) * 100) }}%
                      </strong>
                      <span v-else class="text-warning">{{ $t('common.setATotal') }}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div v-else class="grid grid-cols-2 gap-2 sm:gap-4">
                <div class="form-control" v-if="selectedProgressMode.kind === 'count' || selectedProgressMode.kind === 'rank'">
                  <label class="label font-medium text-sm" :for="fieldId + '-14'">{{ $t('common.value') }}</label>
                  <input type="number" v-model.number="editForm.progress_value" class="input input-bordered w-full min-w-0" min="0"  :id="fieldId + '-14'" />
                </div>
                <div class="form-control" v-if="selectedProgressMode.requiresTotal">
                  <label class="label font-medium text-sm" :for="fieldId + '-15'">{{ $t('common.total') }}</label>
                  <input type="number" v-model.number="editForm.progress_total" class="input input-bordered w-full min-w-0" min="0"  :id="fieldId + '-15'" />
                </div>
                <div class="form-control">
                  <label class="label font-medium text-sm" :for="fieldId + '-16'">{{ $t('common.unit') }}</label>
                  <output class="flex min-h-10 items-center text-base-content/70" :id="fieldId + '-16'">
                    <code class="rounded bg-base-300 px-2 py-1 font-mono text-sm">{{ editForm.progress_unit || selectedProgressMode.defaultUnit || '—' }}</code>
                  </output>
                </div>
              </div>
            </template>
          </fieldset>

          <div class="grid grid-cols-2 gap-4">
            <div class="form-control min-w-0">
              <label class="label font-medium text-sm sm:text-base" :for="fieldId + '-6'">{{ $t('common.startDate') }}</label>
              <input type="date" v-model="editForm.start_date" class="input input-bordered w-full min-w-0 px-2 sm:px-3"  :id="fieldId + '-6'" />
            </div>

            <div class="form-control min-w-0">
              <label class="label font-medium text-sm sm:text-base" :for="fieldId + '-7'">{{ $t('common.endDate') }}</label>
              <input type="date" v-model="editForm.end_date" class="input input-bordered w-full min-w-0 px-2 sm:px-3"  :id="fieldId + '-7'" />
            </div>
          </div>


          <!-- Grupe/Kolekcije -->
          <div class="form-control bg-base-200/50 p-4 rounded-box border border-base-300">
            <label class="label cursor-pointer justify-start gap-4 mb-2">
              <input type="checkbox" v-model="showGroupSelector" class="checkbox" />
              <span class="label-text font-medium text-base">{{ $t('common.addToCollections') }}</span>
            </label>

            <div v-if="showGroupSelector" class="mt-2">
              <div v-if="groupsLoading" class="text-sm opacity-70">{{ $t('common.loadingGroups') }}</div>
              <div v-else-if="allGroups.length === 0" class="text-sm opacity-70">{{ $t('common.noGroupsAvailableCreateYour') }}</div>
              <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <label v-for="group in allGroups" :key="group.id" class="flex items-center gap-2 cursor-pointer p-3 rounded-lg border border-base-300 bg-base-100 hover:border-primary transition-colors">
                  <input 
                    type="checkbox" 
                    class="checkbox checkbox-primary checkbox-sm" 
                    :checked="editForm.group_ids.includes(group.id)"
                    @change="toggleGroupId(group.id)"
                  />
                  <span class="text-sm font-medium">{{ group.name }} <span class="opacity-60 font-normal text-xs ml-1">({{ group.type }})</span></span>
                </label>
              </div>
            </div>
          </div>
          
          <div class="form-control">
            <label class="label font-medium" :for="fieldId + '-17'">{{ $t('common.notes') }}</label>
            <textarea v-model="editForm.notes" class="textarea textarea-bordered h-24 w-full" :id="fieldId + '-17'"></textarea>
          </div>
          
          <div class="modal-action">
            <button type="submit" class="btn btn-primary" :disabled="saveLoading">
              <span v-if="saveLoading" class="loading loading-spinner"></span>
              <span v-else>{{ $t('common.saveChanges') }}</span>
            </button>
            <button type="button" @click="cancelEdit" class="btn btn-secondary">
              {{ $t('common.cancel') }}
            </button>
          </div>
        </form>
      </div>
    </AppModal>
    <AppModal v-if="showDeleteModal" :label="$t('common.confirmDeletion')" :busy="deleteLoading" @close="showDeleteModal = false">
      <div class="modal-box">
          <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" :disabled="deleteLoading" @click.stop="showDeleteModal = false">✕</button>
        <h3 class="font-bold text-lg">{{ $t('common.confirmDeletion') }}</h3>
        <p class="py-4">{{ $t('gameDetails.areYouSureYouWant') }}{{ game.title }}"?</p>
        <div class="modal-action">
          <button @click="deleteGame" class="btn btn-error" :disabled="deleteLoading">
            <span v-if="deleteLoading" class="loading loading-spinner"></span>
            <span v-else>{{ $t('common.delete') }}</span>
          </button>
          <button @click="showDeleteModal = false" class="btn">{{ $t('common.cancel') }}</button>
        </div>
      </div>
    </AppModal>
    <div v-if="toast.show" role="status" aria-atomic="true" class="toast toast-top toast-end z-50">
      <div class="alert alert-success shadow-lg">
        <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        <span>{{ toast.message }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { formatLocale, t } from '../i18n/index.js';
import ScreenshotViewer from '../components/ScreenshotViewer.vue';
import { useStatusPlaceholder } from '../composables/useStatusPlaceholder.js';
import { handleTabKeys } from '../services/tabNavigation.js';
import { useId } from 'vue';
import { cardProgress } from '../services/cardProgress.js';
import AppModal from '../components/AppModal.vue';
import { usePageTitle } from '../composables/usePageTitle';
import { createGameForm, buildGameUpdate, progressModeForPlatform, endDateForStatus } from '../services/gameForm';
import { ref, onMounted, onBeforeUnmount, reactive, computed, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { supabase } from '../supabase';
import { invalidateGames } from '../services/libraryCache.js';
import { PROGRESS_MODES, PROGRESS_MODE_MAP } from '../constants/progressModes';
import { GAME_STATUS, GAME_STATUS_SELECT_CLASS, GAME_STATUS_MAP } from '../constants/gameStatus';
import { useUserStore } from '../stores/user';
import { listGroups, listGameGroups, addGameToGroup, removeGameFromGroup } from '../services/groupsApi';
import PlatformIcon from '../components/PlatformIcon.vue';

export default {
  components: { ScreenshotViewer, AppModal, PlatformIcon },
  props: {
    editMode: {
      type: Boolean,
      default: false
    }
  },
  setup(props) {
    const statusPlaceholder = useStatusPlaceholder();
    const fieldId = useId();
    const route = useRoute();
    const router = useRouter();
    const userStore = useUserStore();
    
    const game = ref(null);
    usePageTitle(() => String(game.value?.id) === String(route.params.id) ? game.value?.title : '', ['game-details', 'edit-game']);
    const loading = ref(true);
    const error = ref(null);
    const mutationError = ref('');
    let loadVersion = 0;
    let hydrating = false;
    const saveLoading = ref(false);
    const deleteLoading = ref(false);
    const editMode = ref(props.editMode);
    const showDeleteModal = ref(false);
    const selectedScreenshotIndex = ref(null);
    const allGroups = ref([]);
    const gameGroups = ref([]);
    const newGroupId = ref('');
    const showGroupSelector = ref(false);
    const groupsLoading = ref(false);
    const toast = reactive({ show: false, message: '' });
    const showFullDescription = ref(false);
    const descriptionRef = ref(null);
    const descriptionOverflows = ref(false);
    const activeInfoTab = ref('info');
    const showNotesModal = ref(false);

    const notesSentences = () => {
      const notes = game.value?.notes || '';
      return notes.match(/[^.!?]+[.!?]+(\s|$)/g) || (notes ? [notes] : []);
    };

    const notesExcerpt = computed(() => {
      const notes = game.value?.notes || '';
      if (!notes) return '';
      const sentences = notesSentences();
      if (sentences.length <= 3) return notes;
      return sentences.slice(0, 3).join(' ').trim() + ' …';
    });

    const notesHasMore = computed(() => {
      return notesSentences().length > 3;
    });

    const showToast = (msg) => {
      toast.message = msg;
      toast.show = true;
      setTimeout(() => { toast.show = false; }, 3000);
    };

    const shareGame = async () => {
      if (!game.value) return;
      try {
        const shareUrl = `${window.location.origin}/shared?id=${game.value.game_api_id}`;
        await navigator.clipboard.writeText(shareUrl);
        showToast(t('common.linkCopiedToClipboard'));
      } catch (err) {
        console.error('Failed to copy text: ', err);
      }
    };
    
    const platforms = [
      'PC', 'PlayStation 5', 'PlayStation 4', 'Xbox Series X/S', 'Xbox One', 
      'Nintendo Switch', 'Nintendo Switch 2', 'iOS', 'Android', 'Other'
    ];

    const editForm = reactive(createGameForm());
    const resetForm = async () => {
      hydrating = true;
      Object.assign(editForm, createGameForm(game.value || {}, gameGroups.value.map(link => link.group_id)));
      await nextTick();
      hydrating = false;
    };
    const changePlatform = () => { editForm.progress_mode = progressModeForPlatform(editForm.platform); };

    const selectedProgressMode = computed(() => PROGRESS_MODE_MAP[editForm.progress_mode] || null);
    
    const progressMode = computed(() => {
      return game.value?.progress_mode ? PROGRESS_MODE_MAP[game.value.progress_mode] : null;
    });
    
    const progressPercent = computed(() => game.value ? cardProgress(game.value).percent ?? 0 : 0);
    
    const remainingCount = computed(() => {
      if (!game.value) return 0;
      const total = Number(game.value.progress_total) || 0;
      const earned = Number(game.value.progress_value) || 0;
      return Math.max(0, total - earned);
    });
    
    const validatedProgressValue = computed(() => {
      if (!game.value) return 0;
      const total = Number(game.value.progress_total) || 0;
      const earned = Number(game.value.progress_value) || 0;
      return Math.min(earned, total);
    });

    const gameStatus = computed(() => {
      if (game.value?.status) return game.value.status;
      if (game.value?.currently_playing) return 'playing';
      if (game.value?.end_date) return 'completed';
      return null;
    });

    const statusBadgeText = computed(() => GAME_STATUS_MAP[gameStatus.value]?.label || gameStatus.value);

    const statusBadgeClass = computed(() => {
      const classMap = {
        playing: 'badge-primary',
        paused: 'badge-warning',
        completed: 'badge-success',
        dropped: 'badge-error',
        backlog: 'badge-ghost', wishlist: 'badge-accent'
      };
      return classMap[gameStatus.value] || 'badge-neutral';
    });
    
    
    watch(() => editForm.progress_mode, (newMode) => {
      if (hydrating) return;
      const mode = PROGRESS_MODE_MAP[newMode];
      if (mode && mode.defaultUnit) {
        editForm.progress_unit = mode.defaultUnit;
        editForm.progress_source = editForm.platform || mode.badgeSource || '';
      }
    });

    const fetchGame = async () => {
      const version = ++loadVersion;
      const gameId = route.params.id;
      const userId = userStore.user?.id;
      loading.value = true;
      error.value = null;
      mutationError.value = '';
      game.value = null;
      gameGroups.value = [];
      selectedScreenshotIndex.value = null;
      showDeleteModal.value = false;
      showNotesModal.value = false;
      editMode.value = props.editMode;
      try {
        if (!userId) {
          error.value = t('gameDetails.signInToViewThe');
          return;
        }
        const { data, error: fetchError } = await supabase.from('games').select('*').eq('user_id', userId).eq('id', gameId).single();
        if (fetchError) {
          if (version === loadVersion) error.value = fetchError.message || t('gameDetails.couldntLoadTheGame');
          return;
        }
        const [groups, links] = await Promise.all([listGroups(userId), listGameGroups(gameId, userId)]);
        if (version !== loadVersion || userId !== userStore.user?.id) return;
        game.value = data;
        allGroups.value = groups;
        gameGroups.value = links;
        await resetForm();
        checkDescriptionOverflow();
      } catch (fetchError) {
        if (version === loadVersion) error.value = fetchError.message || t('gameDetails.couldntLoadTheGame');
      } finally {
        if (version === loadVersion) loading.value = false;
      }
    };

    const enterEditMode = async () => {
      mutationError.value = '';
      await resetForm();
      // Osvježi grupe prije nego što uđeš u edit mode
      if (userStore.user?.id && game.value?.id) {
        try {
          groupsLoading.value = true;
          allGroups.value = await listGroups(userStore.user.id);
          gameGroups.value = await listGameGroups(game.value.id, userStore.user.id);
          editForm.group_ids = gameGroups.value.map(gg => gg.group_id) || [];
        } catch (e) {
          mutationError.value = t('gameDetails.groupsCouldntBeLoadedTry');
          return;
        } finally {
          groupsLoading.value = false;
        }
      }
      editMode.value = true;
    };

    const cancelEdit = async () => {
      editMode.value = false;
      mutationError.value = '';
      await resetForm();
    };

    const saveGame = async () => {
      if (saveLoading.value) return;
      mutationError.value = '';
      const userId = userStore.user?.id;
      const gameId = game.value?.id;
      const groupIds = [...editForm.group_ids];
      let gameSaved = false;
      try {
        saveLoading.value = true;
        if (!userId || !gameId) {
          mutationError.value = t('gameDetails.signInToSaveThe');
          return;
        }
        const updateData = buildGameUpdate(editForm);
        const { data, error } = await supabase.from('games').update(updateData).eq('user_id', userId).eq('id', gameId).select('id');
        if (error) {
          mutationError.value = error.message || t('gameDetails.couldntSaveChanges');
          return;
        }
        if (!data?.length) {
          mutationError.value = t('gameDetails.thisGameIsNoLonger');
          return;
        }
        invalidateGames(userId);
        if (gameId !== game.value?.id || userId !== userStore.user?.id) return;
        game.value = { ...game.value, ...updateData };
        gameSaved = true;
        const currentGroups = await listGameGroups(gameId, userId);
        if (userId !== userStore.user?.id || gameId !== game.value?.id) return;
        const oldIds = currentGroups.map(link => link.group_id);
        for (const groupId of oldIds) {
          if (!groupIds.includes(groupId)) await removeGameFromGroup({ user_id: userId, group_id: groupId, game_id: gameId });
        }
        for (const groupId of groupIds) {
          if (!oldIds.includes(groupId)) await addGameToGroup({ user_id: userId, group_id: groupId, game_id: gameId });
        }
        const links = await listGameGroups(gameId, userId);
        if (userId !== userStore.user?.id || gameId !== game.value?.id) return;
        gameGroups.value = links;
        editMode.value = false;
      } catch (error) {
        mutationError.value = (gameSaved ? t('gameDetails.theGameWasSavedBut') : '') + (error.message || t('gameDetails.couldntSaveChanges'));
      } finally {
        saveLoading.value = false;
      }
    };

    const confirmDelete = () => {
      showDeleteModal.value = true;
    };

    const deleteGame = async () => {
      const userId = userStore.user?.id;
      if (!userId) return;
      try {
        deleteLoading.value = true;
        
        const { error } = await supabase
          .from('games')
          .delete()
          .eq('user_id', userId).eq('id', game.value.id);

        if (error) {
          mutationError.value = error.message || t('gameDetails.theGameCouldntBeDeleted');
          return;
        }

        invalidateGames(userId);
        router.push('/library');
      } catch (error) {
        mutationError.value = error.message || t('gameDetails.theGameCouldntBeDeleted');
      } finally {
        deleteLoading.value = false;
        showDeleteModal.value = false;
      }
    };

    const assignToGroup = async () => {
      if (!newGroupId.value || !userStore.user?.id || !game.value?.id) return;
      try {
        await addGameToGroup({ user_id: userStore.user.id, group_id: newGroupId.value, game_id: game.value.id });
        gameGroups.value = await listGameGroups(game.value.id, userStore.user.id);
        newGroupId.value = '';
      } catch (e) {
        mutationError.value = e.message || t('common.theGroupWasntSaved');
      }
    };

    const removeFromGroup = async (groupId) => {
      if (!groupId || !userStore.user?.id || !game.value?.id) return;
      try {
        await removeGameFromGroup({ user_id: userStore.user.id, group_id: groupId, game_id: game.value.id });
        gameGroups.value = await listGameGroups(game.value.id, userStore.user.id);
      } catch (e) {
        mutationError.value = e.message || t('gameDetails.theGroupWasntRemoved');
      }
    };

    const toggleGroupId = (groupId) => {
      const index = editForm.group_ids.indexOf(groupId);
      if (index > -1) {
        editForm.group_ids.splice(index, 1);
      } else {
        editForm.group_ids.push(groupId);
      }
    };

    const screenshots = computed(() => {
      if (!game.value?.screenshot_urls) return [];
      try {
        return JSON.parse(game.value.screenshot_urls);
      } catch {
        return [];
      }
    });

    const coverImage = computed(() => game.value?.image_url || game.value?.background_image || null);

    const seriesGames = computed(() => {
      if (!game.value?.series_games) return [];
      try {
        return JSON.parse(game.value.series_games);
      } catch {
        return [];
      }
    });

    // Mapa apiId -> libraryId za sve igre u seriji
    const libraryGameIdMap = ref({});

    // Dohvati koji su serijski naslovi već u korisnikovoj biblioteci
    const fetchSeriesLibraryStatus = async (games) => {
      if (!userStore.user || games.length === 0) return;
      const apiIds = games.map(g => g.id.toString());
      try {
        const { data } = await supabase
          .from('games')
          .select('id, game_api_id')
          .eq('user_id', userStore.user.id)
          .in('game_api_id', apiIds);
        const map = {};
        if (data) {
          data.forEach(row => {
            map[parseInt(row.game_api_id)] = row.id;
          });
        }
        libraryGameIdMap.value = map;
      } catch (e) {
        console.error('Error fetching series library status:', e);
      }
    };

    // Prati promjene u seriesGames i dohvati status
    watch(seriesGames, (newGames) => {
      if (newGames.length > 0) fetchSeriesLibraryStatus(newGames);
    }, { immediate: true });

    const navigateToSeriesGame = (seriesGame) => {
      const libraryId = libraryGameIdMap.value[seriesGame.id];
      if (libraryId) {
        router.push(`/game/${libraryId}`);
      } else {
        router.push(`/api-games/${seriesGame.id}`);
      }
    };

    const previousGame = computed(() => {
      if (!game.value?.release_date || seriesGames.value.length === 0) return null;
      
      const currentDate = new Date(game.value.release_date);
      const gamesWithDates = seriesGames.value.filter(g => g.released);
      const sortedGames = gamesWithDates.sort((a, b) => new Date(a.released) - new Date(b.released));
      
      let previous = null;
      for (const seriesGame of sortedGames) {
        const gameDate = new Date(seriesGame.released);
        if (gameDate < currentDate) {
          previous = seriesGame;
        } else {
          break;
        }
      }
      
      return previous;
    });

    const nextGame = computed(() => {
      if (!game.value?.release_date || seriesGames.value.length === 0) return null;
      
      const currentDate = new Date(game.value.release_date);
      const gamesWithDates = seriesGames.value.filter(g => g.released);
      const sortedGames = gamesWithDates.sort((a, b) => new Date(a.released) - new Date(b.released));
      
      for (const seriesGame of sortedGames) {
        const gameDate = new Date(seriesGame.released);
        if (gameDate > currentDate) {
          return seriesGame;
        }
      }
      
      return null;
    });
    
    const openScreenshotModal = (index) => {
      selectedScreenshotIndex.value = index;
    };
    
    const closeScreenshotModal = () => {
      selectedScreenshotIndex.value = null;
    };
    
    const previousScreenshot = () => {
      if (selectedScreenshotIndex.value > 0) {
        selectedScreenshotIndex.value--;
      } else {
        selectedScreenshotIndex.value = screenshots.value.length - 1;
      }
    };
    
    const nextScreenshot = () => {
      if (selectedScreenshotIndex.value < screenshots.value.length - 1) {
        selectedScreenshotIndex.value++;
      } else {
        selectedScreenshotIndex.value = 0;
      }
    };

    const PLATFORM_ORDER = [
      'PC', 'PlayStation 5', 'PlayStation 4', 'Xbox Series X/S', 'Xbox One',
      'Nintendo Switch', 'Nintendo Switch 2', 'Steam', 'iOS', 'Android',
      'macOS', 'Linux', 'Other'
    ];

    const platformList = computed(() => {
      let list = [];
      if (game.value?.platforms_list) {
        try {
          const parsed = JSON.parse(game.value.platforms_list);
          if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
        } catch {
          // fallthrough
        }
      }
      if (list.length === 0 && game.value?.platform) {
        list = [game.value.platform];
      }
      return list
        .map(p => p.trim())
        .filter(Boolean)
        .slice()
        .sort((a, b) => {
          const ia = PLATFORM_ORDER.indexOf(a) === -1 ? PLATFORM_ORDER.length : PLATFORM_ORDER.indexOf(a);
          const ib = PLATFORM_ORDER.indexOf(b) === -1 ? PLATFORM_ORDER.length : PLATFORM_ORDER.indexOf(b);
          return ia - ib;
        });
    });

    const getGenres = () => {
      if (!game.value?.genres_list) return game.value?.genre || 'N/A';
      try {
        const genres = JSON.parse(game.value.genres_list);
        return genres.join(', ') || game.value?.genre || 'N/A';
      } catch {
        return game.value?.genre || 'N/A';
      }
    };
    
    const getPublishers = () => {
      if (!game.value?.publishers_list) return game.value?.publisher || 'N/A';
      try {
        const publishers = JSON.parse(game.value.publishers_list);
        return publishers.join(', ') || game.value?.publisher || 'N/A';
      } catch {
        return game.value?.publisher || 'N/A';
      }
    };
    
    const getMetacriticColorClass = (score) => {
      if (!score) return 'text-gray-400 border-gray-300';
      
      if (score >= 90) return 'text-green-700 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-green-900';
      if (score >= 80) return 'text-green-600 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-green-700';
      if (score >= 70) return 'text-green-500 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-green-500';
      if (score >= 60) return 'text-yellow-500 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-yellow-500';
      if (score >= 50) return 'text-yellow-600 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-yellow-600';
      if (score >= 40) return 'text-orange-500 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-orange-500';
      
      return 'text-red-500 [--size:7rem] [--thickness:0.8rem] bg-base-200 border-red-500';
    };
    
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return 'N/A';
      return d.toLocaleDateString(formatLocale.value);
    };

    const checkDescriptionOverflow = () => {
      nextTick(() => {
        const el = descriptionRef.value;
        if (el && !showFullDescription.value) {
          descriptionOverflows.value = el.scrollHeight > el.clientHeight + 1;
        }
      });
    };

    const toggleDescription = () => {
      showFullDescription.value = !showFullDescription.value;
      if (!showFullDescription.value) checkDescriptionOverflow();
    };
    
    // Watch for route parameter changes (when user navigates to different game)
    watch(() => route.params.id, (newId, oldId) => {
      if (newId && newId !== oldId) {
        showFullDescription.value = false;
        fetchGame();
      }
    });
    
    onMounted(fetchGame);
    watch(() => props.editMode, (active) => {
      if (active && game.value) enterEditMode();
      else if (!active) cancelEdit();
    });
    onBeforeUnmount(() => { loadVersion++; });
    
    return { handleTabKeys,  fieldId, endDateForStatus,
      mutationError, changePlatform,
      PROGRESS_MODES,
      statusPlaceholder, GAME_STATUS, GAME_STATUS_SELECT_CLASS,
      selectedProgressMode,
      progressMode,
      progressPercent,
      remainingCount,
      validatedProgressValue,
      game,
      loading,
      error,
      saveLoading,
      deleteLoading,
      editMode,
      showDeleteModal,
      platforms,
      editForm,
      screenshots,
      coverImage,
      seriesGames,
      libraryGameIdMap,
      previousGame,
      nextGame,
      navigateToSeriesGame,
      selectedScreenshotIndex,
      enterEditMode,
      cancelEdit,
      saveGame,
      confirmDelete,
      deleteGame,
      openScreenshotModal,
      closeScreenshotModal,
      previousScreenshot,
      nextScreenshot,
      platformList,
      getGenres,
      getPublishers,
      getMetacriticColorClass,
      formatDate,
      gameStatus,
      statusBadgeText,
      statusBadgeClass,
      allGroups,
      gameGroups,
      newGroupId,
      showGroupSelector,
      groupsLoading,
      assignToGroup,
      removeFromGroup,
      toggleGroupId,
      shareGame,
      toast,
      showFullDescription,
      descriptionOverflows,
      toggleDescription,
      activeInfoTab,
      showNotesModal,
      notesExcerpt,
      notesHasMore
    };
  }
};
</script>

<style scoped>
/* 100% Completion Celebration Animations */
.completion-celebration {
  animation: slideDown 0.5s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Bounce animation for stars */
.star-bounce {
  animation: bounce 1s ease-in-out infinite;
}

.badge-bounce {
  animation: bounce 1s ease-in-out 0.15s infinite;
}

@keyframes bounce {
  0%, 100% {
    transform: translateY(0) scale(1);
  }
  50% {
    transform: translateY(-10px) scale(1.1);
  }
}

/* Shimmer effect */
.shimmer {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.3) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  background-size: 200% 100%;
  animation: shimmer 3s ease-in-out infinite;
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .completion-celebration, .star-bounce, .badge-bounce, .shimmer { animation: none; }
}
</style>
