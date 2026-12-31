// src/views/GameDetails.vue
<template>
  <div class="game-details flow-root">
    <span role="status" aria-atomic="true" class="sr-only">{{ saveAnnouncement }}</span>
    <div v-if="mutationError && !editMode" role="alert" class="alert alert-error mb-4">{{ mutationError }}</div>
    <div v-if="loading" class="flex min-h-screen justify-center pt-8">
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
      <button class="btn mt-4 mr-2" @click="fetchGame">{{ $t('common.tryAgain') }}</button>
      <router-link to="/library" class="btn btn-primary mt-4">{{ $t('gameDetails.backToLibrary') }}</router-link>
    </div>

    <div v-else-if="!game" class="text-center my-8">
      <p class="text-xl">{{ $t('common.gameNotFound') }}</p>
      <router-link to="/library" class="btn btn-primary mt-4">{{ $t('gameDetails.backToLibrary') }}</router-link>
    </div>

    <div v-else-if="game">
      <div v-if="progress.complete" class="completion-banner mb-3 flex items-center gap-2 rounded-box bg-warning px-3 py-2 text-warning-content sm:mb-6 sm:gap-3 sm:p-4">
        <AchievementIcon name="trophy" class="size-5 shrink-0 sm:size-7" />
        <h3 class="text-sm font-bold sm:text-lg">{{ $t('gameDetails.congratulations100Complete') }}</h3>
        <AchievementIcon name="check" class="ml-auto size-5 shrink-0" />
      </div>

      <!-- 1. Hero header -->
      <div class="hero min-h-[220px] sm:min-h-[300px] md:min-h-[350px] lg:min-h-[clamp(25rem,34vw,38rem)] mb-6 rounded-box overflow-hidden relative shadow-xl">
        <img :src="gallery[0] || game.background_image || game.image_url || '/game-placeholder.svg'" alt="" class="absolute inset-0 w-full h-full object-cover object-center lg:object-[50%_20%]" fetchpriority="high" />
        <div class="hero-overlay relative bg-gradient-to-t from-black/80 to-transparent"></div>
        <div class="hero-content relative text-neutral-content w-full h-full flex flex-col justify-between items-start !p-4 sm:!p-8">
          <div class="flex w-full justify-between items-start">
            <router-link to="/library" class="btn btn-sm btn-ghost bg-black/65 hover:bg-black/80 text-white backdrop-blur-sm">{{ $t('common.back') }}</router-link>
            <button @click="shareGame" class="btn btn-sm btn-ghost bg-black/65 hover:bg-black/80 text-white backdrop-blur-sm gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
              {{ $t('common.share') }}
            </button>
          </div>
          <div class="mt-auto w-full lg:flex lg:items-end lg:gap-5">
            <div v-if="coverImage" class="hidden lg:block shrink-0">
              <img :src="coverImage" :alt="game.title" class="w-40 xl:w-48 aspect-[5/7] object-cover rounded-lg shadow-xl ring-1 ring-white/20" />
            </div>
            <h1 class="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white drop-shadow-lg [overflow-wrap:anywhere]">{{ game.title }}</h1>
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
                  <button @click="enterEditMode()" :disabled="groupsLoading" class="btn btn-sm btn-primary gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Z"/></svg>
                    {{ $t('gameDetails.edit') }}
                  </button>
                  <button @click="confirmDelete" class="btn btn-sm btn-outline btn-error gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4"><path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg>
                    {{ $t('common.delete') }}
                  </button>
                </div>
              </div>

              <div v-if="gameStatus" class="flex flex-wrap items-center justify-center gap-2 text-base mb-3">
                <span class="text-xs font-semibold uppercase tracking-wide opacity-60 lg:opacity-80 shrink-0">{{ $t('gameDetails.status') }}</span>
                <button type="button" ref="statusBadge"
                  class="badge badge-md min-h-8 max-lg:text-sm! max-lg:px-3! lg:text-base lg:px-3.5 relative cursor-pointer font-semibold whitespace-normal text-center leading-tight h-auto py-1 max-w-full
                    motion-safe:transition-colors has-[.local-effect]:duration-0 has-[.local-effect]:bg-transparent
                    has-[.local-effect]:border-transparent has-[.local-effect]:text-transparent"
                  :class="statusBadgeClass" @click="enterEditMode('status')">
                  <span>{{ statusBadgeText }}</span>
                </button>
              </div>

              <!-- Compact stat tiles -->
              <div class="grid grid-cols-2 gap-2">
                <button type="button" @click="enterEditMode('rating')" class="stat lg:border-0 min-w-0 text-left cursor-pointer hover:bg-base-300/70 rounded-xl bg-base-300 px-3 py-2.5 min-h-0">
                  <span class="stat-title text-xs uppercase tracking-wide opacity-80 font-semibold mb-1">{{ $t('common.rating') }}</span>
                  <span class="stat-value min-w-0 text-base lg:text-lg lg:leading-6 tabular-nums font-semibold flex items-center gap-1">
                    <span class="flex gap-0.5 min-w-0 max-[360px]:gap-0">
                      <svg v-for="star in 5" :key="star" class="w-4 h-4 sm:w-5 sm:h-5" :class="star <= (game.rating || 0) ? 'text-amber-400' : 'text-base-content/25'" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 0 0 .95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 0 0-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 0 0-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 0 0-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 0 0 .951-.69l1.07-3.292z"/></svg>
                    </span>
                    <span>{{ game.rating || 0 }}/5</span>
                  </span>
                </button>
                <button type="button" @click="enterEditMode('hours')" class="stat lg:border-0 min-w-0 text-left cursor-pointer hover:bg-base-300/70 rounded-xl bg-base-300 px-3 py-2.5 min-h-0">
                  <span class="stat-title text-xs uppercase tracking-wide opacity-80 font-semibold mb-1">{{ $t('gameDetails.playing') }}</span>
                  <span class="stat-value min-w-0 text-base lg:text-lg lg:leading-6 tabular-nums font-semibold flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 opacity-80 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
                    <span>{{ game.play_time != null ? `${game.play_time}h` : '—' }}</span>
                  </span>
                </button>
                <button type="button" @click="enterEditMode('start')" class="stat lg:border-0 min-w-0 text-left cursor-pointer hover:bg-base-300/70 rounded-xl bg-base-300 px-3 py-2.5 min-h-0 col-span-2">
                  <span class="stat-title text-xs uppercase tracking-wide opacity-80 font-semibold mb-1">{{ $t('gameDetails.period') }}</span>
                  <span class="stat-value min-w-0 text-base lg:text-lg lg:leading-6 tabular-nums font-semibold flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 opacity-80 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg>
                    <span v-if="game.start_date || game.end_date" class="text-sm font-semibold leading-snug whitespace-normal">
                      <template v-if="game.start_date">{{ formatDate(game.start_date) }}</template>
                      <template v-if="game.start_date && game.end_date"> – {{ formatDate(game.end_date) }}</template>
                      <template v-else-if="!game.start_date && game.end_date">{{ $t('common.to') }} {{ formatDate(game.end_date) }}</template>
                    </span>
                    <span v-else class="text-sm italic opacity-50">{{ $t('gameDetails.notEntered') }}</span>
                  </span>
                </button>
              </div>

              <!-- Progress -->
              <button type="button" @click="enterEditMode('progress')" v-if="progressMode && progressMode.kind !== 'rank' && game.progress_value != null && game.progress_total > 0" class="mt-3 w-full cursor-pointer space-y-1 rounded-lg text-left hover:bg-base-300/50">
                <span class="block w-full bg-base-content/15 rounded-full h-2 overflow-hidden">
                  <span class="block bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 h-full rounded-full motion-safe:transition-all" :style="{ width: `${progressPercent}%` }"></span>
                </span>
                <span class="flex justify-between items-center text-xs lg:text-sm">
                  <span class="font-semibold">{{ validatedProgressValue }}/{{ game.progress_total }} {{ progressMode.label }}</span>
                  <span class="opacity-70 lg:opacity-100 lg:font-bold">{{ progressPercent }}%</span>
                </span>
                <span class="block text-xs text-right">
                  <span v-if="remainingCount > 0" class="opacity-50 lg:opacity-75">{{ $t('gameDetails.missing') }} {{ remainingCount }} {{ progressMode.defaultUnit }}</span>
                  <span v-else-if="progress.complete" class="text-success font-semibold">{{ $t('gameDetails.complete') }}</span>
                </span>
              </button>

              <!-- Bilješke -->
              <div v-if="game.notes" class="bg-base-300 rounded-xl p-2.5 mt-3">
                <div class="flex items-center justify-between mb-1">
                  <span class="text-xs opacity-60 lg:opacity-75 font-semibold uppercase tracking-wide">{{ $t('common.notes') }}</span>
                </div>
                <p class="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{{ notesExcerpt }}</p>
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
                  <span class="text-xs opacity-60 lg:opacity-75 font-semibold uppercase tracking-wide">{{ $t('gameDetails.collections') }}</span>
                </div>
                <div v-if="gameGroups.length === 0" class="text-xs opacity-75 italic mb-1.5">{{ $t('gameDetails.thisGameIsntInAny') }}</div>
                <div v-else class="flex flex-wrap gap-1.5 mb-1.5">
                  <span v-for="gg in gameGroups" :key="gg.id" class="badge badge-outline badge-sm py-1.5 pr-1 gap-1.5">
                    <router-link :to="`/groups/${gg.groups?.id}`" class="link link-hover text-xs">{{ gg.groups?.name }}</router-link>
                    <button class="btn btn-xs btn-ghost btn-circle text-error" @click="removeFromGroup(gg.groups?.id)" :aria-label="$t('gameDetails.removeFromCollection')">✕</button>
                  </span>
                </div>
                <div class="join max-w-full">
                  <select v-model="newGroupId" :aria-label="$t('gameDetails.addToCollection')" class="select select-bordered select-sm h-11 min-w-0 join-item max-w-52">
                    <option value="" disabled>{{ $t('gameDetails.addToCollection') }}</option>
                    <option v-for="g in allGroups" :key="g.id" :value="g.id">{{ g.name }}</option>
                  </select>
                  <button type="button" class="btn btn-square btn-primary size-11 shrink-0 join-item" :aria-label="$t('gameDetails.addToCollection')" @click="assignToGroup">+</button>
                </div>
              </div>
            </div>
          </div>


          <!-- Informacije (s tabom Serija igara) -->
          <div class="card bg-base-200 shadow-xl lg:col-span-3 self-stretch">
            <div class="card-body p-3 sm:p-4 flex flex-col">
              <div class="flex flex-col flex-1">
              <GameInfoTabs v-model="activeInfoTab" :field-id="fieldId" :screens="screenshots.length > 0" :series="seriesGames.length > 0" :additional="!!catalogId" :similar="!!catalogId" />

              <div class="p-3 sm:p-4 flex flex-col flex-1 gap-3 bg-base-300 rounded-box" :class="{ 'rounded-tl-none': activeInfoTab === 'info' }">
                <div v-if="catalogId" v-show="activeInfoTab === 'additional'" role="tabpanel" :id="fieldId + '-panel-additional'" :aria-labelledby="fieldId + '-tab-additional'">
                  <CatalogPanel :key="'additional-' + catalogId" :id="catalogId" :active="activeInfoTab === 'additional'" />
                </div>
                <div v-if="catalogId" v-show="activeInfoTab === 'similar'" role="tabpanel" :id="fieldId + '-panel-similar'" :aria-labelledby="fieldId + '-tab-similar'">
                  <CatalogPanel :key="'similar-' + catalogId" :id="catalogId" :active="activeInfoTab === 'similar'" similar />
                </div>
              <div v-show="activeInfoTab === 'info'" class="flex flex-col gap-3 flex-1" role="tabpanel" :id="fieldId + '-panel-info'" :aria-labelledby="fieldId + '-tab-info'">
                <!-- Metacritic + ESRB -->
                <div v-if="game.metacritic_score || game.esrb_rating" class="@container flex flex-wrap items-center justify-evenly gap-4 bg-base-200 rounded-box p-3">
                  <div v-if="game.metacritic_score" class="flex items-center gap-2 @max-[19.5rem]:flex-col @max-[19.5rem]:text-center">
                    <span class="flex items-center gap-1.5 text-sm opacity-70">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" /></svg>
                      Metacritic
                    </span>
                    <div class="radial-progress font-bold text-lg"
                      :class="getMetacriticColorClass(game.metacritic_score)"
                      :style="`--value:${game.metacritic_score || 0}; --size:4.2rem; --thickness:0.4rem;`"
                      :aria-valuenow="game.metacritic_score"
                      aria-label="Metacritic" role="progressbar">{{ game.metacritic_score }}</div>
                  </div>
                  <div v-if="game.esrb_rating" class="flex items-center gap-2 @max-[19.5rem]:flex-col @max-[19.5rem]:text-center">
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

                <GameFacts :platforms="platformList" :genres="getGenres()" :publisher="getPublishers()" :released="formatDate(game.release_date)" />

                <CatalogDescription v-if="game.description" :key="game.id" :text="game.description" />
              </div>

              <div v-if="seriesGames.length > 0" v-show="activeInfoTab === 'series'" class="flex flex-col gap-3 flex-1" role="tabpanel" :id="fieldId + '-panel-series'" :aria-labelledby="fieldId + '-tab-series'">
                <!-- Prethodna igra -->
                <button type="button"
                  v-if="previousGame"
                  class="card card-side bg-base-200 text-left cursor-pointer hover:ring-2 hover:ring-primary"
                  @click="navigateToSeriesGame(previousGame)"
                >
                  <span class="w-16 sm:w-24 shrink-0 self-center ml-3 my-3">
                    <img
                      :src="previousGame.background_image || '/game-placeholder.svg'"
                      alt=""
                      class="w-full aspect-[2/3] object-contain rounded-lg"
                    />
                  </span>
                  <span class="card-body min-w-0 p-3 justify-center wrap-anywhere">
                    <span>
                      <span class="block text-xs text-base-content/75 font-semibold uppercase tracking-wide mb-1">{{ $t('gameSeriesSection.previousGame') }}</span>
                      <span class="block font-bold text-sm leading-snug">{{ previousGame.name }}</span>
                      <span class="block text-xs text-base-content/75 mt-0.5">{{ previousGame.released ? new Date(previousGame.released).getFullYear() : '' }}</span>
                    </span>
                    <span v-if="libraryGameIdMap[previousGame.id]" class="badge badge-sm badge-success self-start">{{ $t('gameDetails.inLibrary') }}</span>
                    <span v-else class="badge badge-sm badge-ghost self-start">API</span>
                  </span>
                </button>

                <!-- Sljedeća igra -->
                <button type="button"
                  v-if="nextGame"
                  class="card card-side bg-base-200 text-left cursor-pointer hover:ring-2 hover:ring-primary"
                  @click="navigateToSeriesGame(nextGame)"
                >
                  <span class="w-16 sm:w-24 shrink-0 self-center ml-3 my-3">
                    <img
                      :src="nextGame.background_image || '/game-placeholder.svg'"
                      alt=""
                      class="w-full aspect-[2/3] object-contain rounded-lg"
                    />
                  </span>
                  <span class="card-body min-w-0 p-3 justify-center wrap-anywhere">
                    <span>
                      <span class="block text-xs text-base-content/75 font-semibold uppercase tracking-wide mb-1">{{ $t('gameSeriesSection.nextGame') }}</span>
                      <span class="block font-bold text-sm leading-snug">{{ nextGame.name }}</span>
                      <span class="block text-xs text-base-content/75 mt-0.5">{{ nextGame.released ? new Date(nextGame.released).getFullYear() : '' }}</span>
                    </span>
                    <span v-if="libraryGameIdMap[nextGame.id]" class="badge badge-sm badge-success self-start">{{ $t('gameDetails.inLibrary') }}</span>
                    <span v-else class="badge badge-sm badge-ghost self-start">API</span>
                  </span>
                </button>

                <div v-if="!previousGame && !nextGame" class="text-xs opacity-50 italic text-center py-2">
                  {{ $t('common.thisIsTheOnlyGame') }}
                </div>
              </div>

              <!-- Slike igre tab -->
              <div v-if="screenshots.length > 0" v-show="activeInfoTab === 'screens'" class="flex flex-col flex-1" role="tabpanel" :id="fieldId + '-panel-screens'" :aria-labelledby="fieldId + '-tab-screens'">
                <div class="mb-2">
                  <span class="text-xs text-base-content/75">{{ (selectedScreenshotIndex ?? 0) + 1 }} / {{ screenshots.length }}</span>
                </div>
                <!-- Main carousel image -->
                <div class="relative mx-auto w-fit max-w-[min(100%,42rem)]">
                  <button type="button" class="block max-w-full rounded-box overflow-hidden cursor-zoom-in focus-visible:-outline-offset-4" :aria-label="$t('publicLibrary.openScreenshot', [(selectedScreenshotIndex ?? 0) + 1])" @click="openScreenshotModal(selectedScreenshotIndex ?? 0)">
                    <img :src="screenshots[selectedScreenshotIndex ?? 0]" :alt="`Screenshot ${(selectedScreenshotIndex ?? 0) + 1}`" class="block w-auto h-auto max-w-full max-h-[350px] object-contain hover:opacity-90 motion-safe:transition-opacity" />
                  </button>
                  <button
                    v-if="screenshots.length > 1"
                    type="button" :aria-label="$t('screenshotViewer.previousScreenshot')" @click="previousScreenshot"
                    class="absolute left-2 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-black/50 text-white border-none hover:bg-black/70"
                  >❮</button>
                  <button
                    v-if="screenshots.length > 1"
                    type="button" :aria-label="$t('screenshotViewer.nextScreenshot')" @click="nextScreenshot"
                    class="absolute right-2 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-black/50 text-white border-none hover:bg-black/70"
                  >❯</button>
                </div>
                <ScreenshotThumbnails class="mt-3" :images="screenshots" :selected-index="selectedScreenshotIndex ?? 0" @select="openScreenshotModal" />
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

    <GameFormDialog :form="editForm" v-slot="{ requestClose }" v-if="editMode" :label="$t('gameDetails.editGame')" :busy="saveLoading" @close="cancelEdit">
      <div class="mb-4 flex min-w-0 items-center gap-3 pr-7">
        <img :src="game.image_url || game.background_image || '/game-placeholder.svg'" alt="" class="h-16 w-11 shrink-0 rounded object-cover" />
        <div class="min-w-0">
          <h3 class="text-sm font-medium text-base-content/75">{{ $t('gameDetails.editGame') }}</h3>
          <p class="line-clamp-2 wrap-anywhere text-lg font-bold">{{ game.title }}</p>
          <div v-if="editForm.platform" class="flex items-center gap-1.5 text-sm">
            <PlatformIcon :name="editForm.platform" class="size-4" />
            {{ editForm.platform }}
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" :disabled="saveLoading" @click.stop="requestClose">✕</button>
      <form @submit.prevent="saveGame" class="space-y-3 game-form max-[380px]:-mx-2">
          <div class="grid grid-cols-2 gap-x-3 gap-y-2 sm:gap-x-4">
            <div class="min-w-0 col-span-2 sm:col-span-1">
              <label class="label text-sm font-medium" :for="fieldId + '-1'">{{ $t('common.name') }}</label>
              <input type="text" v-model="editForm.title" class="input input-bordered w-full" required :id="fieldId + '-1'" />
            </div>
            
            <div class="min-w-0 col-span-2 sm:col-span-1">
              <label class="label text-sm font-medium" :for="fieldId + '-2'">{{ $t('common.platform') }}</label>
              <select v-model="editForm.platform" @change="changePlatform" class="select select-bordered w-full" required :id="fieldId + '-2'">
                <option value="" disabled>{{ $t('common.chooseAPlatform') }}</option>
                <option v-for="platform in platforms" :key="platform" :value="platform">
                  {{ platform }}
                </option>
              </select>
            </div>

            <div class="col-span-2 min-w-0 sm:col-span-1 sm:row-span-2">
              <label class="label text-sm font-medium" :for="fieldId + '-3'">{{ $t('common.playtime') }} <span class="sr-only sm:not-sr-only">{{ $t('common.hoursLabel') }}</span></label>
              <div class="flex items-stretch gap-1.5 sm:flex-col sm:gap-2">
                <input ref="hoursInput" type="number" inputmode="numeric" v-model.number="editForm.play_time" class="input w-full min-w-0 h-11 max-sm:px-2 tabular-nums"
                  min="0" max="2147483647" step="1" :id="fieldId + '-3'" :disabled="saveLoading" @input="hoursValid = $event.target.validity.valid" />
                <div class="flex shrink-0 gap-1">
                  <button v-for="step in [1, 5, 10]" :key="step" type="button" class="btn btn-sm h-11 min-w-11 flex-1 whitespace-nowrap border-0 bg-base-200 px-1! tabular-nums shadow-none hover:bg-base-300 sm:h-9"
                    :aria-label="$t('ux.addHours', { hours: step })" :disabled="saveLoading || !hoursValid || Number(editForm.play_time) + step > 2147483647"
                    @click="editForm.play_time = Number(editForm.play_time) + step">+{{ step }} h</button>
                </div>
              </div>
            </div>

            <div class="min-w-0 max-[380px]:col-span-2">
              <label class="label text-sm font-medium" :for="fieldId + '-4'">{{ $t('common.status') }}</label>
              <select :value="editForm.status" @change="changeGameStatus(editForm, $event.target.value)" class="select h-11 w-full min-w-0 font-semibold max-sm:pl-2 max-sm:pr-5" :class="GAME_STATUS_SELECT_CLASS[editForm.status]" :id="fieldId + '-4'">
                <option value="" disabled class="bg-base-100 text-base-content font-normal">{{ statusPlaceholder }}</option>
                <option v-for="s in GAME_STATUS" :key="s.key" :value="s.key" class="bg-base-100 text-base-content font-normal">{{ s.label }}</option>
              </select>
            </div>

            <div class="flex min-w-0 items-center justify-between max-[380px]:col-span-2 min-[380px]:max-sm:flex-col min-[380px]:max-sm:items-stretch">
              <span :id="fieldId + '-rating-label'" class="label text-sm font-medium">{{ $t('common.rating15') }}</span>
              <div ref="ratingGroup" class="rating rating-md h-11 items-center max-[380px]:h-8 sm:h-9" role="radiogroup" :aria-labelledby="fieldId + '-rating-label'">
                <input v-for="star in 5" :key="star" type="radio" name="edit-rating" class="mask mask-star-2 bg-orange-400 min-[380px]:max-sm:w-1/5"
                  :value="star" :checked="editForm.rating === star" :disabled="saveLoading"
                  :aria-label="$t('common.value' + star + 'OutOf5')" @click="editForm.rating = editForm.rating === star ? 0 : star" />
              </div>
            </div>
          </div>

          <fieldset class="min-w-0 rounded-box border border-base-300 bg-base-300/30 p-3 space-y-2">
            <legend class="sr-only">{{ $t('common.gameProgress') }}</legend>
            <div class="min-w-0">
              <label class="label text-sm font-medium" :for="fieldId + '-5'">{{ $t('common.progressType') }}</label>
              <select v-model="editForm.progress_mode" class="select select-bordered w-full" :id="fieldId + '-5'">
                <option value="" disabled>{{ $t('common.chooseHowToTrackProgress') }}</option>
                <option v-for="mode in PROGRESS_MODES" :key="mode.key" :value="mode.key">{{ mode.label }}</option>
              </select>
            </div>

            <div v-if="selectedProgressMode" class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_max-content] items-end gap-2 sm:gap-4">
              <div class="min-w-0">
                <label class="label text-sm font-medium" :for="fieldId + '-9'">{{ $t(progressLabelKey) }}</label>
                <input type="number" inputmode="numeric" ref="progressInput" v-model.number="editForm.progress_value"
                  class="input w-full min-w-0 px-2 font-bold" min="0" :id="fieldId + '-9'" :max="selectedProgressMode.kind === 'rank' ? undefined : editForm.progress_total || undefined"
                  enterkeyhint="next" @keydown.enter.prevent="focusNumber(totalInput || hoursInput)" />
              </div>
              <div v-if="selectedProgressMode.kind !== 'rank'" class="min-w-0">
                <label class="label text-sm font-medium" :for="fieldId + '-8'">{{ $t('common.total') }}</label>
                <input type="number" inputmode="numeric" ref="totalInput" v-model.number="editForm.progress_total"
                  class="input w-full min-w-0 px-2 font-bold" min="0" :id="fieldId + '-8'" enterkeyhint="next" @keydown.enter.prevent="focusNumber(hoursInput)" />
              </div>
              <div>
                <label class="label text-sm font-medium" :for="fieldId + '-10'">{{ $t('common.unit') }}</label>
                <output class="flex min-h-10 items-center text-base-content/75" :id="fieldId + '-10'">
                  <code class="rounded bg-base-300 px-1.5 py-1 text-xs">{{ editForm.progress_unit || selectedProgressMode.defaultUnit || '—' }}</code>
                </output>
              </div>
              <div v-if="selectedProgressMode.kind !== 'rank' && editForm.progress_total > 0" class="col-span-3 flex items-center gap-3">
                <progress class="progress progress-primary h-2 flex-1" :aria-label="$t('common.gameProgress')" :value="editPercent" max="100"></progress>
                <span class="font-bold text-sm tabular-nums">{{ editPercent }}%</span>
              </div>
            </div>
          </fieldset>

          <PlayDates :id="fieldId" :form="editForm" />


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
          
          <div v-if="mutationError" role="alert" class="alert alert-error">{{ mutationError }}</div>
          <div class="modal-action">
            <button type="submit" class="btn btn-primary px-3! max-sm:flex-1 max-[380px]:px-1!" :disabled="saveLoading">
              <span v-if="saveLoading" class="loading loading-spinner"></span>
              <span v-else>{{ $t('common.saveChanges') }}</span>
            </button>
            <button type="button" @click="requestClose" class="btn btn-ghost px-2!" :disabled="saveLoading">
              {{ $t('common.cancel') }}
            </button>
          </div>
        </form>
    </GameFormDialog>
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
import { shareLink } from '../services/shareLink.js';
import { formatLocale, t } from '../i18n/index.js';
import ScreenshotThumbnails from '../components/ScreenshotThumbnails.vue';
import ScreenshotViewer from '../components/ScreenshotViewer.vue';
import { useStatusPlaceholder } from '../composables/useStatusPlaceholder.js';
import GameInfoTabs from '../components/GameInfoTabs.vue';
import { useId } from 'vue';
import { cardProgress } from '../services/cardProgress.js';
import GameFormDialog from '../components/GameFormDialog.vue';
import PlayDates from '../components/PlayDates.vue';
import { notify } from '../services/notice.js';
import AppModal from '../components/AppModal.vue';
import { usePageTitle } from '../composables/usePageTitle';
import { createGameForm, buildGameUpdate, progressModeForPlatform, changeGameStatus, parseGameDate } from '../services/gameForm';
import { ref, onMounted, onBeforeUnmount, reactive, computed, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { supabase } from '../supabase';
import { useThemeStore } from '../stores/theme.js';
import { celebrateGames, gameMoment, gameMomentEnabled } from '../services/gameMoments.js';
import { getFreshGames, invalidateGames } from '../services/libraryCache.js';
import { PROGRESS_MODES, PROGRESS_MODE_MAP } from '../constants/progressModes';
import { GAME_STATUS, GAME_STATUS_SELECT_CLASS, GAME_STATUS_BADGE_CLASS, GAME_STATUS_MAP } from '../constants/gameStatus';
import { useUserStore } from '../stores/user';
import { listGroups, listGameGroups, addGameToGroup, removeGameFromGroup } from '../services/groupsApi';
import AchievementIcon from '../components/AchievementIcon.vue';
import CatalogDescription from '../components/CatalogDescription.vue';
import CatalogPanel from '../components/CatalogPanel.vue';
import PlatformIcon from '../components/PlatformIcon.vue';
import GameFacts from '../components/GameFacts.vue';

export default {
  components: { GameFacts, CatalogDescription, GameInfoTabs, CatalogPanel, AchievementIcon, GameFormDialog, PlayDates, ScreenshotThumbnails, ScreenshotViewer, AppModal, PlatformIcon },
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
    const editMode = ref(false);
    const showDeleteModal = ref(false);
    const selectedScreenshotIndex = ref(null);
    const allGroups = ref([]);
    const gameGroups = ref([]);
    const newGroupId = ref('');
    const showGroupSelector = ref(false);
    const groupsLoading = ref(false);
    const toast = reactive({ show: false, message: '' });
    const activeInfoTab = ref('info');
    const catalogId = computed(() => {
      const id = String(game.value?.game_api_id || '').replace(/^0+/, '');
      return /^[1-9]\d{0,9}$/.test(id) ? id : null;
    });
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
        if (!await shareLink(shareUrl)) return;
        showToast(t('common.linkCopiedToClipboard'));
      } catch (err) {
        showToast(t('ux.shareFailed'));
      }
    };
    
    const platforms = [
      'PC', 'PlayStation 5', 'PlayStation 4', 'Xbox Series X/S', 'Xbox One', 
      'Nintendo Switch', 'Nintendo Switch 2', 'iOS', 'Android', 'Other'
    ];

    const editForm = reactive(createGameForm());
    const ratingGroup = ref(null);
    const statusBadge = ref(null);
    const theme = useThemeStore();
    const saveAnnouncement = ref('');
    let beforeSave;

    async function showSavedMoment(saved = false) {
      if (!beforeSave) return;
      const { previous, library } = beforeSave;
      beforeSave = null;
      await nextTick();
      if (game.value?.id !== previous.id || previous.user_id !== userStore.user?.id) return;
      if (saved) {
        if (gameMomentEnabled(gameMoment(game.value, previous), theme)) saveAnnouncement.value = t('ux.saved');
        else notify(t('ux.saved'));
      }
      celebrateGames(previous.user_id, [{ game: game.value, previous }], library, statusBadge.value);
    }
    const hoursInput = ref(null);
    const hoursValid = ref(true);
    const progressInput = ref(null);
    const totalInput = ref(null);
    function focusNumber(input) {
      input?.focus();
      input?.select();
    }
    const resetForm = async () => {
      hoursValid.value = true;
      hydrating = true;
      Object.assign(editForm, createGameForm(game.value || {}, gameGroups.value.map(link => link.group_id)));
      await nextTick();
      hydrating = false;
    };
    const changePlatform = () => {
      editForm.progress_source = editForm.platform;
      editForm.progress_mode = progressModeForPlatform(editForm.platform);
    };

    const selectedProgressMode = computed(() => PROGRESS_MODE_MAP[editForm.progress_mode] || null);
    
    const editPercent = computed(() => cardProgress({ ...editForm, achievement_percent: null }).percent ?? 0);
    const progressLabelKey = computed(() => {
      const mode = selectedProgressMode.value;
      if (mode?.key === 'pokedex') return 'common.caught';
      return mode?.kind === 'ratio' || mode?.kind === 'count' ? 'common.earned' : 'common.value';
    });
    const progressMode = computed(() => {
      return game.value?.progress_mode ? PROGRESS_MODE_MAP[game.value.progress_mode] : null;
    });
    
    const progress = computed(() => cardProgress(game.value || {}));
    const progressPercent = computed(() => progress.value.percent ?? 0);
    
    const remainingCount = computed(() => {
      if (progressMode.value?.kind === 'percent') return 100 - progressPercent.value;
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

    const statusBadgeClass = computed(() => GAME_STATUS_BADGE_CLASS[gameStatus.value] || 'badge-neutral');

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
      groupsLoading.value = false;
      error.value = null;
      mutationError.value = '';
      beforeSave = null;
      saveAnnouncement.value = '';
      game.value = null;
      gameGroups.value = [];
      activeInfoTab.value = 'info';
      selectedScreenshotIndex.value = null;
      showDeleteModal.value = false;
      showNotesModal.value = false;
      editMode.value = false;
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
        if (props.editMode && version === loadVersion) {
          editMode.value = true;
        }
      } catch (fetchError) {
        if (version === loadVersion) error.value = fetchError.message || t('gameDetails.couldntLoadTheGame');
      } finally {
        if (version === loadVersion) loading.value = false;
      }
    };

    const enterEditMode = async target => {
      if (groupsLoading.value || editMode.value) return;
      const version = loadVersion;
      saveAnnouncement.value = '';
      mutationError.value = '';
      await resetForm();
      if (version !== loadVersion) return;
      if (userStore.user?.id && game.value?.id) {
        try {
          groupsLoading.value = true;
          const [groups, links] = await Promise.all([listGroups(userStore.user.id), listGameGroups(game.value.id, userStore.user.id)]);
          if (version !== loadVersion) return;
          allGroups.value = groups;
          gameGroups.value = links;
          editForm.group_ids = gameGroups.value.map(gg => gg.group_id) || [];
        } catch {
          if (version === loadVersion) mutationError.value = t('gameDetails.groupsCouldntBeLoadedTry');
          return;
        } finally {
          if (version === loadVersion) groupsLoading.value = false;
        }
      }
      editMode.value = true;
      if (!target) return;
      await nextTick();
      if (target === 'hours') focusNumber(hoursInput.value);
      if (target === 'progress') focusNumber(progressInput.value);
      if (target === 'start') document.getElementById(fieldId + '-6')?.focus();
      if (target === 'status') document.getElementById(fieldId + '-4')?.focus();
      if (target === 'rating') {
        const group = ratingGroup.value;
        (group?.querySelector(':checked') || group?.querySelector('input'))?.focus();
      }
    };

    const cancelEdit = async () => {
      editMode.value = false;
      await showSavedMoment();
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
        const updateData = buildGameUpdate(editForm, game.value);
        const library = getFreshGames(userId, { requireRealtime: false });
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
        beforeSave ??= { previous: { ...game.value, user_id: userId }, library };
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
        await showSavedMoment(true);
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

    const gallery = computed(() => {
      if (!game.value?.screenshot_urls) return [];
      try {
        const saved = game.value.screenshot_urls;
        const images = Array.isArray(saved) ? saved : JSON.parse(saved);
        return Array.isArray(images) ? images : [];
      } catch {
        return [];
      }
    });

    const screenshots = computed(() => gallery.value.slice(1));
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
      const ownerId = userStore.user.id;
      const apiIds = games.map(g => g.id.toString());
      try {
        const library = getFreshGames(ownerId, { requireRealtime: false });
        const data = library || (await supabase.from('games').select('id, game_api_id')
          .eq('user_id', ownerId).in('game_api_id', apiIds)).data;
        if (ownerId !== userStore.user?.id || games !== seriesGames.value) return;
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

    let loadedSeries;
    watch([seriesGames, activeInfoTab], ([games, tab]) => {
      if (tab !== 'series' || games === loadedSeries) return;
      loadedSeries = games;
      libraryGameIdMap.value = {};
      fetchSeriesLibraryStatus(games);
    });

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
      return list;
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
      const d = parseGameDate(dateString);
      if (!d) return 'N/A';
      return d.toLocaleDateString(formatLocale.value);
    };

    // Watch for route parameter changes (when user navigates to different game)
    watch(() => route.params.id, (newId, oldId) => {
      if (newId && newId !== oldId) {
        fetchGame();
      }
    });
    
    onMounted(fetchGame);
    watch(() => props.editMode, (active) => {
      if (active && game.value) enterEditMode();
      else if (!active) cancelEdit();
    });
    onBeforeUnmount(() => { loadVersion++; });
    
    return { fetchGame,  fieldId, changeGameStatus,
      mutationError, saveAnnouncement, changePlatform,
      PROGRESS_MODES,
      statusPlaceholder, GAME_STATUS, GAME_STATUS_SELECT_CLASS,
      selectedProgressMode,
      progressMode,
      progress, progressPercent,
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
      editForm, statusBadge, ratingGroup, hoursInput, hoursValid, progressInput, totalInput, focusNumber, editPercent, progressLabelKey,
      gallery, screenshots,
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
      activeInfoTab, catalogId,
      showNotesModal,
      notesExcerpt,
      notesHasMore
    };
  }
};
</script>
