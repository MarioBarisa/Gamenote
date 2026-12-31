<template>
  <div class="api-game-details" :class="{ 'max-lg:min-h-screen': loading && !previewGameId }">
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
      <button class="btn mt-4 mr-2" @click="fetchGame">{{ $t('common.tryAgain') }}</button>
      <router-link v-if="!dialogPreview" to="/" class="btn btn-primary mt-4">{{ $t('common.backToHome') }}</router-link>
    </div>

    <div v-else-if="!game" class="text-center my-8">
      <p class="text-xl">{{ $t('common.gameNotFound') }}</p>
      <router-link v-if="!dialogPreview" to="/" class="btn btn-primary mt-4">{{ $t('common.backToHome') }}</router-link>
    </div>

    <div v-else>
      <!-- Banner ako je igra već u kolekciji -->
      <div v-if="owned.length" class="alert bg-gradient-to-r from-sky-400 via-blue-500 to-sky-600 text-white shadow-xl relative overflow-hidden border-2 border-sky-300 mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="stroke-current shrink-0 w-8 h-8 drop-shadow-md"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        <div>
          <h3 class="font-bold text-lg drop-shadow">{{ $t('apiGameDetails.thisGameIsAlreadyIn') }}</h3>
          <div class="text-sm text-sky-100 drop-shadow-sm">{{ $t('apiGameDetails.youCanEditItOr') }}</div>
        </div>
        <router-link v-for="entry in owned" :key="entry.id" :to="`/game/${entry.id}`" class="btn btn-sm bg-white text-blue-600 hover:bg-sky-50 border-none ml-auto shadow-md">{{ entry.platform || $t('apiGameDetails.viewInLibrary') }}</router-link>
      </div>

<!-- Hero -->
      <div class="hero rounded-box overflow-hidden relative shadow-xl" :class="dialogPreview ? 'min-h-28 lg:min-h-[clamp(7.5rem,calc(100dvh-40rem),17rem)] mb-2' : 'min-h-[220px] mb-6 sm:min-h-[300px] md:min-h-[350px] lg:min-h-[clamp(25rem,34vw,38rem)]'">
        <img :src="gallery[0]?.image || game.background_image || '/game-placeholder.svg'" alt="" class="absolute inset-0 w-full h-full object-cover object-center lg:object-[50%_20%]" fetchpriority="high" />
        <div class="hero-overlay relative bg-gradient-to-t from-black/80 to-transparent"></div>
        <div class="hero-content relative text-neutral-content w-full h-full flex flex-col justify-between items-start" :class="dialogPreview ? '!p-3 lg:!pr-14' : '!p-4 sm:!p-8'">
          <div v-if="!previewGameId" class="flex w-full justify-between items-start">
            <router-link v-if="!previewGameId" to="/add-game" class="btn btn-sm btn-ghost bg-black/65 hover:bg-black/80 text-white backdrop-blur-sm">{{ $t('common.back') }}</router-link>
            <button @click="shareGame" class="btn btn-sm btn-ghost bg-black/65 hover:bg-black/80 text-white backdrop-blur-sm gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
              {{ $t('common.share') }}
            </button>
          </div>
          <div class="mt-auto w-full flex items-end gap-3 lg:gap-5">
            <div v-if="game.background_image" class="shrink-0" :class="{ 'hidden lg:block': !dialogPreview }">
              <img :src="game.background_image" :alt="game.name" :class="dialogPreview ? 'w-[clamp(4rem,22vw,6rem)] aspect-[2/3] lg:w-[clamp(4rem,calc(40dvh-15rem),8rem)]' : 'w-40 xl:w-48 aspect-[5/7]'" class="object-cover rounded-lg shadow-xl ring-1 ring-white/20" />
            </div>
            <div class="min-w-0 flex-1">
              <component :is="previewGameId ? 'h4' : 'h1'" :class="dialogPreview ? 'text-xl min-[360px]:text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl md:text-6xl'" class="font-bold tracking-tight text-white drop-shadow-lg [overflow-wrap:anywhere]">{{ game.name }}</component>
            </div>
          </div>
        </div>
      </div>

      <div class="card bg-base-200 shadow-xl">
        <div class="card-body" :class="dialogPreview ? '!p-1 sm:!p-2' : 'p-2 sm:p-4 lg:p-5'">
          <div class="flex flex-col">
            <div class="flex flex-col-reverse gap-3 md:flex-row md:items-end md:justify-between lg:gap-6">
              <GameInfoTabs v-model="activeInfoTab" :field-id="fieldId" :screens="screenshots.length > 0" :series="seriesCards.length > 0" :similar="!!catalogId && !dialogPreview" wide />
              <div v-if="dialogPreview" class="contents lg:flex lg:gap-3 lg:mb-3 lg:shrink-0">
                <button v-if="userStore.isLoggedIn" type="button" class="btn btn-primary min-h-11 md:max-lg:mb-3 shrink-0 lg:h-12 lg:px-6 lg:text-base lg:shadow-lg lg:shadow-primary/20" @click="sharedAdd.open(catalogGameDetails(game, gallery, gameSeries))">
                  {{ $t('common.addToGamenote') }}
                </button>
                <slot name="previewAction" />
              </div>
              <button v-else-if="!previewGameId" type="button" class="btn btn-primary min-h-11 md:mb-3 shrink-0 lg:h-12 lg:px-6 lg:text-base lg:shadow-lg lg:shadow-primary/20" @click="openAddToCollectionModal">
                <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
                {{ $t('common.addToGamenote') }}
              </button>
            </div>

              <div class="p-3 flex flex-col flex-1 gap-3 bg-base-300 rounded-box" :class="{ 'sm:p-5': !dialogPreview, 'rounded-tl-none': activeInfoTab === 'info' }">
                <div v-if="catalogId" v-show="activeInfoTab === 'similar'" role="tabpanel" :id="fieldId + '-panel-similar'" :aria-labelledby="fieldId + '-tab-similar'">
                  <CatalogPanel :key="'similar-' + catalogId" :id="catalogId" :active="activeInfoTab === 'similar'" similar wide />
                </div>
                <div v-show="activeInfoTab === 'info'" class="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-6" role="tabpanel" :id="fieldId + '-panel-info'" :aria-labelledby="fieldId + '-tab-info'">
                    <div class="lg:col-span-2 min-w-0 self-start flex flex-col gap-3">
                      <!-- Metacritic + ESRB -->
                      <div v-if="game.metacritic || game.esrb_rating?.name" class="@container flex flex-wrap items-center justify-evenly gap-4 bg-base-200 rounded-box p-3">
                        <div v-if="game.metacritic" class="flex items-center gap-2 @max-[19.5rem]:flex-col @max-[19.5rem]:text-center">
                          <span class="flex items-center gap-1.5 text-sm opacity-70">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" /></svg>
                            Metacritic
                          </span>
                          <div class="radial-progress font-bold text-lg"
                            :class="getMetacriticColorClass(game.metacritic)"
                            :style="`--value:${game.metacritic || 0}; --size:4.2rem; --thickness:0.4rem;`"
                            :aria-valuenow="game.metacritic"
                            aria-label="Metacritic" role="progressbar">{{ game.metacritic }}</div>
                        </div>
                        <div v-if="game.esrb_rating?.name" class="flex items-center gap-2 @max-[19.5rem]:flex-col @max-[19.5rem]:text-center">
                          <span class="flex items-center gap-1.5 text-sm opacity-70">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" /></svg>
                            ESRB
                          </span>
                          <img v-if="game.esrb_rating.name === 'Mature'" src="https://www.esrb.org/wp-content/uploads/2019/05/M.svg" alt="Mature 17+" class="w-12 h-auto" />
                          <img v-else-if="game.esrb_rating.name === 'Everyone'" src="https://www.esrb.org/wp-content/uploads/2019/05/E.svg" alt="Everyone" class="w-12 h-auto" />
                          <img v-else-if="game.esrb_rating.name === 'Teen'" src="https://www.esrb.org/wp-content/uploads/2019/05/T.svg" alt="Teen" class="w-12 h-auto" />
                          <img v-else-if="game.esrb_rating.name === 'Everyone 10+'" src="https://www.esrb.org/wp-content/uploads/2019/05/E10plus.svg" alt="Everyone 10+" class="w-12 h-auto" />
                          <img v-else-if="game.esrb_rating.name === 'Adults Only'" src="https://www.esrb.org/wp-content/uploads/2019/05/AO.svg" alt="Adults Only 18+" class="w-12 h-auto" />
                          <span v-else class="text-sm font-semibold">{{ game.esrb_rating.name }}</span>
                        </div>
                      </div>

                      <GameFacts :platforms="platformList" :genres="getGenres()" :publisher="getPublishers()" :released="formatDate(game.released)" />

                      <CatalogDescription :text="game.description_raw || game.description" />
                    </div>
                    <CatalogPanel v-if="catalogId" wide class="lg:col-span-3 lg:border-l lg:border-base-content/10 lg:pl-6" :id="catalogId" :initial="{ ...game, display }" />
                </div>

                <!-- Serija igara -->
                <div v-show="activeInfoTab === 'series'" role="tabpanel" :id="fieldId + '-panel-series'" :aria-labelledby="fieldId + '-tab-series'">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div v-for="entry in seriesCards" :key="entry.id" class="flex items-center gap-3 sm:gap-5 p-3 sm:p-4 bg-base-200 rounded-box">
                      <img :src="entry.background_image || '/game-placeholder.svg'" alt="" class="w-16 sm:w-24 shrink-0 aspect-[2/3] rounded-lg object-contain" />
                      <div class="min-w-0 flex flex-col items-start gap-2">
                        <p v-if="entry.released" class="text-xs text-base-content/80">
                          <span v-if="entry.id === seriesNavigation.previous?.id">{{ $t('gameSeriesSection.previousGame') }}</span>
                          <span v-else-if="entry.id === seriesNavigation.next?.id">{{ $t('gameSeriesSection.nextGame') }}</span>
                          <span class="block">{{ formatDate(entry.released) }}</span>
                        </p>
                        <h3 class="font-bold text-base sm:text-lg leading-tight [overflow-wrap:anywhere]">{{ entry.name }}</h3>
                        <button v-if="dialogPreview" type="button" class="btn btn-sm btn-primary mt-1" @click="$emit('preview', entry)">{{ $t('common.view') }}</button>
                        <router-link v-else :to="`/api-games/${entry.id}`" class="btn btn-sm btn-primary mt-1" @click="activeInfoTab = 'info'">{{ $t('common.view') }}</router-link>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Slike igre -->
                <div v-if="screenshots.length > 0" v-show="activeInfoTab === 'screens'" class="flex flex-col flex-1" role="tabpanel" :id="fieldId + '-panel-screens'" :aria-labelledby="fieldId + '-tab-screens'">
                  <div class="mb-2">
                    <span class="text-xs text-base-content/75">{{ (selectedScreenshotIndex ?? 0) + 1 }} / {{ screenshots.length }}</span>
                  </div>
                  <!-- Main carousel image -->
                  <div class="relative mx-auto w-fit max-w-[min(100%,42rem)]">
                    <button type="button" class="block max-w-full rounded-box overflow-hidden cursor-zoom-in focus-visible:-outline-offset-4" :aria-label="$t('publicLibrary.openScreenshot', [(selectedScreenshotIndex ?? 0) + 1])" @click="openScreenshotModal(selectedScreenshotIndex ?? 0)">
                      <img :src="screenshots[selectedScreenshotIndex ?? 0]?.image" :alt="`Screenshot ${(selectedScreenshotIndex ?? 0) + 1}`" class="block w-auto h-auto max-w-full max-h-[350px] object-contain hover:opacity-90 motion-safe:transition-opacity" />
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

      <!-- Screenshot lightbox -->
      <AppModal v-if="selectedScreenshotIndex !== null" :label="$t('common.screenshotPreview')" @close="closeScreenshotModal">
        <ScreenshotViewer :images="screenshots" :selected-index="selectedScreenshotIndex" @select="openScreenshotModal" @close="closeScreenshotModal" />
      </AppModal>
    </div>

    <AddSharedGameModal v-if="dialogPreview && userStore.isLoggedIn" ref="sharedAdd" />
    <!-- dodaj kolekciju -->
    <GameFormDialog :form="collectionForm" v-slot="{ requestClose }" v-if="showAddModal" :label="$t('common.addToGamenote')" :busy="saveLoading" @close="closeAddModal">
        <div class="flex items-center justify-between gap-2 mb-3">
          <h3 class="font-bold text-lg sm:text-2xl">{{ $t('common.addToGamenote') }}</h3>
          <button autofocus type="button" class="btn btn-sm btn-circle btn-ghost shrink-0" :aria-label="$t('common.close')" :disabled="saveLoading" @click.stop="requestClose">✕</button>
        </div>
        
        <div v-if="game" class="mb-3 sm:mb-6">
          <div class="flex gap-3 sm:gap-4">
            <img 
              :src="game.background_image || 'https://placehold.co/150x200?text=No+Image'" 
              :alt="game.name" 
              class="w-16 h-24 sm:w-24 sm:h-32 shrink-0 object-cover rounded"
            />
            <div class="min-w-0 [overflow-wrap:anywhere]">
              <h4 class="text-lg sm:text-[1.375rem] font-bold [overflow-wrap:anywhere]">{{ game.name }}</h4>
              <p class="text-sm opacity-70">{{ formatDate(game.released) }}</p>
              <p class="text-sm"><strong>{{ $t('common.genreLabel') }}</strong> {{ getGenres() }}</p>
              <p class="text-sm"><strong>{{ $t('common.publisher') }}</strong> {{ getPublishers() }}</p>
            </div>
          </div>
        </div>

        <form @submit.prevent="saveToCollection" class="space-y-3 sm:space-y-6">
          <div class="grid grid-cols-2 gap-4">
            <div class="form-control col-span-2 sm:col-span-1">
              <label class="label font-medium" :for="fieldId + '-1'">{{ $t('common.name') }}</label>
              <input type="text" v-model="collectionForm.title" class="input input-bordered" required  :id="fieldId + '-1'" />
            </div>
            
            <div class="form-control col-span-2 sm:col-span-1">
              <label class="label font-medium" :for="fieldId + '-2'">{{ $t('common.platform') }}</label>
              <select v-model="collectionForm.platform" class="select select-bordered" required :id="fieldId + '-2'">
                <option value="" disabled>{{ $t('common.chooseAPlatform') }}</option>
                <option v-for="platform in platforms" :key="platform" :value="platform">
                  {{ platform }}
                </option>
              </select>
            </div>
            
            <div class="form-control min-w-0 max-[420px]:col-span-2">
              <label class="label font-medium text-sm sm:text-base" :for="fieldId + '-3'">{{ $t('common.playtime') }} <span class="sr-only sm:not-sr-only">{{ $t('common.hoursLabel') }}</span></label>
              <input type="number" v-model="collectionForm.play_time" class="input input-bordered w-full min-w-0 min-h-11 sm:min-h-10" min="0"  :id="fieldId + '-3'" />
            </div>
            
            <div class="form-control min-w-0 max-[420px]:col-span-2">
              <label class="label font-medium text-sm sm:text-base" :for="fieldId + '-4'">{{ $t('common.status') }}</label>
              <select :value="collectionForm.status" @change="changeGameStatus(collectionForm, $event.target.value)" class="select select-bordered w-full min-w-0 font-semibold" :class="GAME_STATUS_SELECT_CLASS[collectionForm.status]" :id="fieldId + '-4'">
                <option value="" disabled class="bg-base-100 text-base-content font-normal">{{ statusPlaceholder }}</option>
                <option v-for="s in GAME_STATUS" :key="s.key" :value="s.key" class="bg-base-100 text-base-content font-normal">{{ s.label }}</option>
              </select>
            </div>

            <div class="form-control col-span-2 flex items-center gap-2">
              <span :id="fieldId + '-rating-label'" class="label font-medium shrink-0">{{ $t('common.rating15') }}</span>
              <div class="rating rating-sm sm:rating-md shrink-0" role="radiogroup" :aria-labelledby="fieldId + '-rating-label'">
                <input type="radio" name="collection-rating" class="mask mask-star-2 bg-orange-400" value="1" v-model="collectionForm.rating"  :aria-label="$t('common.value1OutOf5')" />
                <input type="radio" name="collection-rating" class="mask mask-star-2 bg-orange-400" value="2" v-model="collectionForm.rating"  :aria-label="$t('common.value2OutOf5')" />
                <input type="radio" name="collection-rating" class="mask mask-star-2 bg-orange-400" value="3" v-model="collectionForm.rating"  :aria-label="$t('common.value3OutOf5')" />
                <input type="radio" name="collection-rating" class="mask mask-star-2 bg-orange-400" value="4" v-model="collectionForm.rating"  :aria-label="$t('common.value4OutOf5')" />
                <input type="radio" name="collection-rating" class="mask mask-star-2 bg-orange-400" value="5" v-model="collectionForm.rating"  :aria-label="$t('common.value5OutOf5')" />
              </div>
            </div>
          </div>

          <fieldset class="min-w-0 rounded-box border border-base-300 bg-base-300/30 p-4 space-y-4">
            <legend class="sr-only">{{ $t('common.gameProgress') }}</legend>
            <div class="form-control">
              <label class="label font-medium" :for="fieldId + '-5'">{{ $t('common.progressType') }}</label>
              <select v-model="collectionForm.progress_mode" class="select select-bordered w-full" :id="fieldId + '-5'">
                <option value="" disabled>{{ $t('common.chooseHowToTrackProgress') }}</option>
                <option v-for="mode in PROGRESS_MODES" :key="mode.key" :value="mode.key">{{ mode.label }}</option>
              </select>
            </div>

            <template v-if="selectedCollectionProgressMode">
              <div v-if="selectedCollectionProgressMode.key.includes('achievements') || selectedCollectionProgressMode.key.includes('trophies')">
                <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_max-content] gap-2 sm:gap-4">
                  <div class="form-control">
                    <label class="label font-medium text-sm" :for="fieldId + '-8'">
                      {{ $t('common.total') }}
                    </label>
                    <input
                      type="number"
                      v-model.number="collectionForm.progress_total"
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
                      v-model.number="collectionForm.progress_value"
                      class="input input-bordered w-full min-w-0 font-bold text-success"
                      min="0"
                      :max="collectionForm.progress_total || undefined"
                      :placeholder="$t('common.eG25')"
                     :id="fieldId + '-9'" />

                  </div>

                  <div class="form-control min-w-0">
                    <label class="label font-medium text-sm" :for="fieldId + '-10'">{{ $t('common.unit') }}</label>
                    <output class="flex min-h-10 items-center text-base-content/70" :id="fieldId + '-10'">
                      <code class="rounded bg-base-300 px-2 py-1 font-mono text-sm">{{ collectionForm.progress_unit || selectedCollectionProgressMode.defaultUnit || '—' }}</code>
                    </output>
                  </div>
                  <div class="col-span-3">
                    <span class="text-xs opacity-70">
                      {{ $t('common.progressLabel') }}
                      <strong v-if="collectionForm.progress_total > 0">
                        {{ Math.round((collectionForm.progress_value / collectionForm.progress_total) * 100) }}%
                      </strong>
                      <span v-else class="text-warning">{{ $t('common.setATotal') }}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div v-else-if="selectedCollectionProgressMode.key === 'pokedex'">
                <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_max-content] gap-2 sm:gap-4">
                  <div class="form-control">
                    <label class="label font-medium text-sm" :for="fieldId + '-11'">
                      {{ $t('common.total') }}
                    </label>
                    <input
                      type="number"
                      v-model.number="collectionForm.progress_total"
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
                      v-model.number="collectionForm.progress_value"
                      class="input input-bordered w-full min-w-0 font-bold text-success"
                      min="0"
                      :max="collectionForm.progress_total || undefined"
                      :placeholder="$t('common.eG150')"
                     :id="fieldId + '-12'" />

                  </div>

                  <div class="form-control min-w-0">
                    <label class="label font-medium text-sm" :for="fieldId + '-13'">{{ $t('common.unit') }}</label>
                    <output class="flex min-h-10 items-center text-base-content/70" :id="fieldId + '-13'">
                      <code class="rounded bg-base-300 px-2 py-1 font-mono text-sm">{{ collectionForm.progress_unit || selectedCollectionProgressMode.defaultUnit || '—' }}</code>
                    </output>
                  </div>
                  <div class="col-span-3">
                    <span class="text-xs opacity-70">
                      {{ $t('common.progressLabel') }}
                      <strong v-if="collectionForm.progress_total > 0">
                        {{ Math.round((collectionForm.progress_value / collectionForm.progress_total) * 100) }}%
                      </strong>
                      <span v-else class="text-warning">{{ $t('common.setATotal') }}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div v-else class="grid grid-cols-2 gap-2 sm:gap-4">
                <div class="form-control" v-if="selectedCollectionProgressMode.kind === 'count' || selectedCollectionProgressMode.kind === 'rank'">
                  <label class="label font-medium text-sm" :for="fieldId + '-14'">{{ $t('common.value') }}</label>
                  <input type="number" v-model.number="collectionForm.progress_value" class="input input-bordered w-full min-w-0" min="0"  :id="fieldId + '-14'" />
                </div>
                <div class="form-control" v-if="selectedCollectionProgressMode.requiresTotal">
                  <label class="label font-medium text-sm" :for="fieldId + '-15'">{{ $t('common.total') }}</label>
                  <input type="number" v-model.number="collectionForm.progress_total" class="input input-bordered w-full min-w-0" min="0"  :id="fieldId + '-15'" />
                </div>
                <div class="form-control">
                  <label class="label font-medium text-sm" :for="fieldId + '-16'">{{ $t('common.unit') }}</label>
                  <output class="flex min-h-10 items-center text-base-content/70" :id="fieldId + '-16'">
                    <code class="rounded bg-base-300 px-2 py-1 font-mono text-sm">{{ collectionForm.progress_unit || selectedCollectionProgressMode.defaultUnit || '—' }}</code>
                  </output>
                </div>
              </div>
            </template>
          </fieldset>

          <PlayDates :id="fieldId" :form="collectionForm" />


          <!-- Grupe/Kolekcije -->
          <div class="form-control bg-base-200/50 p-4 rounded-box border border-base-300">
            <label class="label cursor-pointer justify-start gap-4 mb-2">
              <input type="checkbox" v-model="showGroupSelector" class="checkbox" />
              <span class="label-text font-medium text-base">{{ $t('apiGameDetails.addToGroupsCollections') }}</span>
            </label>

            <div v-if="showGroupSelector" class="mt-2">
              <div v-if="groupsLoading" class="text-sm opacity-70">{{ $t('common.loadingGroups') }}</div>
              <div v-else-if="groups.length === 0" class="text-sm opacity-70">{{ $t('common.noGroupsAvailableCreateYour') }}</div>
              <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <label v-for="group in groups" :key="group.id" class="flex items-center gap-2 cursor-pointer p-3 rounded-lg border border-base-300 bg-base-100 hover:border-primary transition-colors">
                  <input 
                    type="checkbox" 
                    class="checkbox checkbox-primary checkbox-sm" 
                    :checked="collectionForm.group_ids.includes(group.id)"
                    @change="toggleGroupId(group.id)"
                  />
                  <span class="text-sm font-medium">{{ group.name }} <span class="opacity-60 font-normal text-xs ml-1">({{ group.type }})</span></span>
                </label>
              </div>
            </div>
          </div>
          
          <div class="form-control">
            <label class="label font-medium" :for="fieldId + '-17'">{{ $t('common.notes') }}</label>
            <textarea v-model="collectionForm.notes" class="textarea textarea-bordered h-24 w-full" :id="fieldId + '-17'"></textarea>
          </div>
          
          <div v-if="saveError" role="alert" class="alert alert-error">{{ saveError }}</div>

          <div class="modal-action">
            <button type="submit" class="btn btn-primary" :disabled="saveLoading">
              <span v-if="saveLoading" class="loading loading-spinner"></span>
              <span v-else>{{ owned.length ? $t('ux.another') : $t('common.addToGamenote') }}</span>
            </button>
            <button type="submit" name="another" class="btn btn-ghost btn-sm text-primary" :disabled="saveLoading">{{ $t('ux.more') }}</button>
            <button type="button" @click="requestClose" class="btn btn-secondary">
              {{ $t('common.cancel') }}
            </button>
          </div>
        </form>
    </GameFormDialog>
    <div v-if="toast.show" role="status" aria-atomic="true" class="toast toast-top toast-end z-50">
      <div class="alert shadow-lg" :class="toast.type === 'success' ? 'alert-success' : 'alert-error'">
        <svg v-if="toast.type === 'success'" xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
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
import AddSharedGameModal from '../components/AddSharedGameModal.vue';
import { catalogGameDetails, getSeriesNavigation } from '../services/gameSeries.js';
import CatalogDescription from '../components/CatalogDescription.vue';
import GameInfoTabs from '../components/GameInfoTabs.vue';
import { useId } from 'vue';
import GameFormDialog from '../components/GameFormDialog.vue';
import PlayDates from '../components/PlayDates.vue';
import { notify } from '../services/notice.js';
import AppModal from '../components/AppModal.vue';
import { usePageTitle } from '../composables/usePageTitle';
import { newGamePlatforms, buildGameUpdate, progressFields, changeGameStatus, resetNewGameDates } from '../services/gameForm';
import { nextTick, ref, onMounted, onBeforeUnmount, computed, watch, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useGamesApi } from '../services/gamesApi';
import { useUserStore } from '../stores/user';
import { supabase } from '../supabase';
import { celebrateGames } from '../services/gameMoments.js';
import { getFreshGames, invalidateGames } from '../services/libraryCache.js';
import { PROGRESS_MODES, PROGRESS_MODE_MAP } from '../constants/progressModes';
import { GAME_STATUS, GAME_STATUS_SELECT_CLASS } from '../constants/gameStatus';
import { listGroups, addGameToGroup } from '../services/groupsApi';
import CatalogPanel from '../components/CatalogPanel.vue';
import GameFacts from '../components/GameFacts.vue';

export default {
  emits: ['preview'],
  components: { GameFacts, CatalogDescription, AddSharedGameModal, GameInfoTabs, CatalogPanel, GameFormDialog, PlayDates, ScreenshotThumbnails, ScreenshotViewer, AppModal },
  props: {
    dialogPreview: Boolean,
    previewGallery: Array,
    previewGameId: { type: String, default: '' },
    previewPlatforms: { type: Array, default: () => [] }
  },
  setup(props) {
    const statusPlaceholder = useStatusPlaceholder();
    const fieldId = useId();
    const route = useRoute();
    const router = useRouter();
    const gamesApi = useGamesApi();
    const userStore = useUserStore();
    const sharedAdd = ref(null);
    
    const game = ref(null);
    if (!props.previewGameId) usePageTitle(() => String(game.value?.id) === String(route.params.id) ? game.value?.name : '');
    const owned = ref([]);
    const loading = ref(true);
    const error = ref(null);
    const gallery = ref([]);
    const screenshots = computed(() => gallery.value.slice(1));
    const gameSeries = ref([]);
    const display = ref(null);
    const selectedScreenshotIndex = ref(null);
    const activeInfoTab = ref('info');
    const catalogId = computed(() => {
      const id = String(game.value?.id || '').replace(/^0+/, '');
      return /^[1-9]\d{0,9}$/.test(id) ? id : null;
    });
    const showAddModal = ref(false);
    const saveLoading = ref(false);
    const saveError = ref('');
    const groups = ref([]);
    const groupsLoading = ref(false);
    const showGroupSelector = ref(false);

    const toast = reactive({
      show: false,
      message: '',
      type: 'success'
    });

    const platforms = ref([]);

    const createEmptyCollectionForm = () => ({
      title: '',
      platform: '',
      play_time: 0,
      rating: 0,
      notes: '',
      start_date: '',
      autoStart: false,
      end_date: '',
      status: '',
      progress_mode: 'completion_standard',
      progress_value: null,
      progress_total: null,
      progress_unit: '%',
      progress_source: '',
      group_ids: []
    });

    const collectionForm = reactive(createEmptyCollectionForm());

    const selectedCollectionProgressMode = computed(() => PROGRESS_MODE_MAP[collectionForm.progress_mode] || null);

    const loadGroups = async () => {
      if (!userStore.user) return;
      groupsLoading.value = true;
      try {
        groups.value = await listGroups(userStore.user.id);
      } catch (groupError) {
        console.error('Greška pri učitavanju grupa:', groupError);
      } finally {
        groupsLoading.value = false;
      }
    };

    let loadVersion = 0;
    let disposed = false;
    const fetchGame = async () => {
      const version = ++loadVersion;
      const gameId = props.previewGameId || route.params.id;
      const userId = props.previewGameId ? null : userStore.user?.id;
      loading.value = true;
      error.value = null;
      game.value = null;
      owned.value = [];
      selectedScreenshotIndex.value = null;
      gallery.value = [];
      gameSeries.value = [];
      showAddModal.value = false;
      try {
        const overview = props.previewGallery
          ? { game: await gamesApi.getGameProfile(gameId), screenshots: props.previewGallery }
          : await gamesApi.getGameOverview(gameId, { profile: true });
        if (version !== loadVersion || disposed) return;
        const { game: details, screenshots: pictures } = overview;
        if (!details || (props.dialogPreview && String(details.id) !== gameId)) {
          if (version === loadVersion) error.value = t('apiGameDetails.gameNotFound');
          return;
        }
        const [series, library] = await Promise.all([
          gamesApi.getGameSeries(gameId).catch(() => ({ results: [] })),
          userId ? supabase.from('games').select('id, platform').eq('user_id', userId).eq('game_api_id', String(gameId)) : { data: [] },
        ]);
        if (version !== loadVersion || disposed || (!props.previewGameId && userId !== userStore.user?.id)) return;
        display.value = overview.display || details.display;
        game.value = details;
        gallery.value = pictures;
        gameSeries.value = series.results || [];
        owned.value = library.data || [];
      } catch (failure) {
        if (version === loadVersion) error.value = failure.message || t('common.couldntLoadTheData');
      } finally {
        if (version === loadVersion) loading.value = false;
      }
    };
    onBeforeUnmount(() => { disposed = true; loadVersion++; });

    // gledaj za promjene 
    watch(() => props.previewGameId || route.params.id, (newId, oldId) => {
      if (newId && newId !== oldId) {
        activeInfoTab.value = 'info';
        fetchGame();
      }
    });

    // automatsko postavljanje jedinice iz progress_mode
    watch(() => collectionForm.progress_mode, (newMode) => {
      const mode = PROGRESS_MODE_MAP[newMode];
      if (mode && mode.defaultUnit) {
        collectionForm.progress_unit = mode.defaultUnit;
        collectionForm.progress_source = collectionForm.platform || mode.badgeSource || '';
      }
    });

    // Auto-set progress mode based on selected platform in modal
    watch(() => collectionForm.platform, (newPlatform) => {
      if (!newPlatform) return;
      collectionForm.progress_source = newPlatform;
      const newMode = getProgressModeFromPlatform(newPlatform);
      collectionForm.progress_mode = newMode;
      
      // Also update the unit immediately
      const modeObj = PROGRESS_MODE_MAP[newMode];
      if (modeObj && modeObj.defaultUnit) {
        collectionForm.progress_unit = modeObj.defaultUnit;
      }
    });

    const toggleGroupId = (groupId) => {
      const index = collectionForm.group_ids.indexOf(groupId);
      if (index > -1) {
        collectionForm.group_ids.splice(index, 1);
      } else {
        collectionForm.group_ids.push(groupId);
      }
    };

    const showToast = (message, type = 'success') => {
      toast.message = message;
      toast.type = type;
      toast.show = true;
      if (type === 'success') setTimeout(() => toast.show = false, 5000);
    };
    
    const shareGame = async () => {
      if (!game.value) return;
      try {
        const shareUrl = `${window.location.origin}/shared?id=${game.value.id}`;
        if (!await shareLink(shareUrl)) return;
        showToast(t('common.linkCopiedToClipboard'));
      } catch (err) {
        showToast(t('ux.shareFailed'));
      }
    };
    
    const seriesNavigation = computed(() => getSeriesNavigation({
      game_api_id: game.value?.id,
      release_date: game.value?.released,
      series_games: gameSeries.value,
    }));
    const seriesCards = computed(() => {
      const { previous, next, others } = seriesNavigation.value;
      return previous || next ? [previous, next].filter(Boolean) : others;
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
    
    const getPlatforms = () => {
      if (!game.value?.platforms) return 'N/A';
      return game.value.platforms.map(p => p.platform.name).join(', ');
    };

    const platformList = computed(() => {
      if (props.previewGameId && props.previewPlatforms.length) return props.previewPlatforms;
      if (!game.value?.platforms) return [];
      return game.value.platforms.map(p => p?.platform?.name || p?.name);
    });
    
    const getGenres = () => {
      if (!game.value?.genres) return 'N/A';
      return game.value.genres.map(g => g.name).join(', ');
    };
    
    const getPublishers = () => {
      if (!game.value?.publishers) return 'N/A';
      return game.value.publishers.map(p => p.name).join(', ');
    };
    
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleDateString(formatLocale.value);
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
    
    const resetCollectionForm = () => {
      Object.assign(collectionForm, createEmptyCollectionForm());
    };

    const getProgressModeFromPlatform = (platformName) => {
      if (!platformName) return 'completion_standard';
      const lower = platformName.toLowerCase();
      
      if (lower.includes('playstation') || lower.includes('ps')) return 'trophies_psn';
      if (lower.includes('xbox')) return 'achievements_xbox';
      if (lower.includes('steam') || lower === 'pc') return 'achievements_steam';
      if (lower.includes('nintendo')) return 'completion_nintendo';
      if (lower.includes('ios')) return 'achievements_gamecentre';
      
      return 'completion_standard';
    };

    const openAddToCollectionModal = async () => {
      saveError.value = '';
      if (props.previewGameId) return;
      if (!userStore.user) {
        return;
      }
      const version = loadVersion;
      if (!groups.value.length) await loadGroups();
      if (disposed || version !== loadVersion || !game.value || showAddModal.value) return;
      resetCollectionForm();
      const { options, selected: firstPlatform } = newGamePlatforms(game.value);
      platforms.value = options;
      collectionForm.title = game.value?.name || '';
      collectionForm.platform = collectionForm.platform || firstPlatform;
      
      // Auto-set progress_mode based on platform FIRST
      if (firstPlatform) {
        const platformLower = firstPlatform.toLowerCase();
        let newMode = 'completion_standard';
        
        if (platformLower.includes('playstation') || platformLower.includes('ps')) {
          newMode = 'trophies_psn';
        } else if (platformLower.includes('xbox')) {
          newMode = 'achievements_xbox';
        } else if (platformLower.includes('steam') || platformLower.includes('pc')) {
          newMode = 'achievements_steam';
        } else if (platformLower.includes('nintendo')) {
          newMode = 'completion_nintendo';
        } else if (platformLower.includes('ios')) {
          newMode = 'achievements_gamecentre';
        }
        
        collectionForm.progress_mode = newMode;
        const modeObj = PROGRESS_MODE_MAP[newMode];
        if (modeObj && modeObj.defaultUnit) {
          collectionForm.progress_unit = modeObj.defaultUnit;
        }
        collectionForm.progress_source = firstPlatform || '';
      }
      
      const count = gamesApi.achievementCount(game.value);
      if (count > 0) {
        collectionForm.progress_total = count;
        collectionForm.progress_value = 0;
      }
      resetNewGameDates(collectionForm);
      showAddModal.value = true;
    };

    const closeAddModal = () => {
      saveError.value = '';
      showAddModal.value = false;
      resetCollectionForm();
    };

    const saveToCollection = async (event) => {
      if (props.previewGameId) return;
      if (saveLoading.value) return;
      saveError.value = '';
      const ownerId = userStore.user?.id;
      if (!collectionForm.title || !collectionForm.platform) {
        return;
      }

      if (!userStore.user) {
        return;
      }

      try {
        saveLoading.value = true;
        
        buildGameUpdate(collectionForm);
        let gameData = {
          user_id: userStore.user.id,
          title: collectionForm.title,
          platform: collectionForm.platform,
          play_time: collectionForm.play_time === '' ? null : Number(collectionForm.play_time),
          genre: game.value?.genres?.map(g => g.name).join(', ') || '',
          publisher: game.value?.publishers?.map(p => p.name).join(', ') || '',
          rating: collectionForm.rating || null,
          notes: collectionForm.notes,
          start_date: collectionForm.start_date || null,
          end_date: collectionForm.end_date || null,
          status: collectionForm.status || null,
          progress_mode: collectionForm.progress_mode || null,
          progress_value: collectionForm.progress_value,
          progress_total: collectionForm.progress_total,
          progress_unit: collectionForm.progress_unit || null,
          progress_source: collectionForm.progress_source || collectionForm.platform || null,
          game_api_id: game.value?.id?.toString() || null,
          image_url: game.value?.background_image,
          description: game.value?.description_raw,
          metacritic_score: game.value?.metacritic,
          esrb_rating: game.value?.esrb_rating?.name,
          release_date: game.value?.released,
          website_url: game.value?.website,
          background_image: game.value?.background_image,
          developers: JSON.stringify(game.value?.developers?.map(d => d.name) || []),
          genres_list: JSON.stringify(game.value?.genres?.map(g => g.name) || []),
          platforms_list: JSON.stringify(game.value?.platforms?.map(p => p.platform.name) || []),
          publishers_list: JSON.stringify(game.value?.publishers?.map(p => p.name) || [])
        };
        Object.assign(gameData, progressFields(collectionForm), { title: collectionForm.title.trim(), currently_playing: collectionForm.status === 'playing' });

        
        if (gallery.value.length > 0) {
          gameData.screenshot_urls = JSON.stringify(gallery.value.map(s => s.image));
        }

        if (gameSeries.value.length > 0) {
          const seriesGames = gameSeries.value.map(seriesGame => ({
            id: seriesGame.id,
            name: seriesGame.name,
            released: seriesGame.released,
            background_image: seriesGame.background_image
          }));
          gameData.series_games = JSON.stringify(seriesGames);
        }

        if (disposed || userStore.user?.id !== ownerId) return;
        const library = getFreshGames(ownerId, { requireRealtime: false });
        const { data: insertedGame, error } = await supabase
          .from('games')
          .insert([gameData])
          .select()
          .single();

        if (error) {
          console.error('Error saving game:', error);
          saveError.value = error.message || t('apiGameDetails.couldntAddTheGame');
          return;
        }

        invalidateGames(ownerId);
        const newGameId = insertedGame?.id;
        let groupFailed = false;
        
        // Dodaj igru u odabrane grupe - isti način kao u GameDetails
        if (newGameId && collectionForm.group_ids.length > 0) {
          for (const groupId of collectionForm.group_ids) {
            try {
              await addGameToGroup({ 
                user_id: userStore.user.id, 
                group_id: groupId, 
                game_id: newGameId 
              });
            } catch (groupError) {
              groupFailed = true;
            }
          }
        }

        if (newGameId) celebrateGames(ownerId, [{ game: { ...gameData, id: newGameId } }], library);
        notify(groupFailed ? t('apiGameDetails.theGameWasAddedBut') : t('ux.added'), newGameId, groupFailed);
        closeAddModal();
        await nextTick();
        router.push(event?.submitter?.name === 'another' ? '/add-game' : '/library');
      } catch (error) {
        saveError.value = error.message || t('apiGameDetails.couldntAddTheGame');
      } finally {
        saveLoading.value = false;
      }
    };
    
    onMounted(fetchGame);
    
    return { fetchGame,  fieldId, changeGameStatus,
      PROGRESS_MODES,
      statusPlaceholder, GAME_STATUS, GAME_STATUS_SELECT_CLASS,
      selectedCollectionProgressMode,
      game,
      owned,
      loading,
      error,
      gallery, screenshots, userStore, sharedAdd, catalogGameDetails,
      gameSeries, display,
      selectedScreenshotIndex,
      activeInfoTab, catalogId,
      seriesNavigation,
      seriesCards,
      openScreenshotModal,
      closeScreenshotModal,
      previousScreenshot,
      nextScreenshot,
      getPlatforms,
      platformList,
      getGenres,
      getPublishers,
      formatDate,
      getMetacriticColorClass,
      showAddModal,
      saveError,
      groups,
      groupsLoading,
      showGroupSelector,
      saveLoading,
      platforms,
      collectionForm,
      openAddToCollectionModal,
      closeAddModal,
      saveToCollection,
      toggleGroupId,
      toast,
      showToast,
      shareGame
    };
  }
};
</script>
