<template>
  <div class="min-h-screen bg-base-100">
    <div class="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">

      <!-- Logo -->
      <div class="flex justify-center mb-6">
        <GamenoteBanner class="h-12 sm:h-14 w-auto max-w-full object-contain" />
      </div>

      <!-- Headline -->
      <h1 class="text-3xl sm:text-4xl font-black text-center mb-2">
        {{ $t('seo.privacyPolicyGamenote') }}
      </h1>

      <!-- Date -->
      <p class="text-center text-base-content/50 text-sm mb-8">{{ $t('legal.effectiveDate') }}</p>

      <!-- Content card -->
      <div class="card bg-base-200 shadow-xl">
        <div class="card-body p-6 sm:p-8 space-y-6 text-base sm:text-lg leading-relaxed">

          <template v-if="locale === 'hr'">

            <p>Gamenote vjeruje u privatnost. Tvoji podaci su tvoji — ovdje je transparentno objašnjeno što prikupljamo i, još važnije, što ne radimo s tim.</p>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">1. Voditelj obrade podataka</h2>
              <p>Gamenote je osobni projekt kojeg vodi Mario Bariša, bez registrirane tvrtke. Za sva pitanja vezana za privatnost i tvoje podatke, javi se na <a href="mailto:mario@barisa.me" class="link link-primary">mario@barisa.me</a>.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">2. Koje podatke prikupljamo</h2>
              <ul class="list-disc list-inside">
                <li><strong>E-mail adresa</strong> – za registraciju i prijavu.</li>
                <li><strong>Lozinka</strong> – pohranjena u enkriptiranom (hashed) obliku putem Supabase Auth; ja nikad ne vidim tvoju stvarnu lozinku.</li>
                <li><strong>Sadržaj koji uneseš u aplikaciju</strong> – popisi igara, bilješke, ocjene, status igranja i sl. ("korisnički sadržaj").</li>
                <li><strong>ID korisničkog računa</strong> – tehnički identifikator koji generira Supabase radi povezivanja tvojih podataka s tvojim računom.</li>
              </ul>
              <p>Ne prikupljamo analitiku korištenja, podatke o lokaciji s uređaja, kontakte s uređaja ni podatke za oglašavanje.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">3. Zašto prikupljamo te podatke</h2>
              <p>Podatke računa obrađujemo radi pružanja Usluge koju si zatražio/la otvaranjem računa (čl. 6(1)(b) GDPR-a). Tehničke podatke sigurnosne provjere koristimo za zaštitu web prijave i registracije od automatiziranih zahtjeva i zlouporabe.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">4. Gdje se podaci pohranjuju</h2>
              <p>Podaci računa i knjižnice pohranjuju se putem <a href="https://supabase.com/" target="_blank" rel="noopener noreferrer" class="link link-primary">Supabase</a> — infrastrukturnog partnera za autentifikaciju i bazu podataka. Supabase može pohranjivati podatke i izvan EU/EGP-a, uz zaštitne mjere koje propisuje GDPR (npr. standardne ugovorne klauzule). Korištenjem Gamenotea pristaješ i na <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" class="link link-primary">Supabase Privacy Policy</a>.</p>
              <p>Aplikaciju poslužuje Netlify. Katalog i vijesti dohvaćaju se preko Gamenote API-ja i RSS2JSON-a, a slike se učitavaju s vanjskih izvora. Avatar koji odabereš za prijenos šalje se ImgBB-u. Steam i PlayStation koriste se kada povežeš odgovarajući importer. Zadani avatar generira se lokalno bez slanja e-mail adrese. Ne koristimo alate za oglašavanje ili analitiku.</p>
              <p>Na web prijavi i registraciji <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener noreferrer" class="link link-primary">Cloudflare Turnstile</a> obrađuje IP adresu i tehničke podatke preglednika radi sigurnosne provjere. Netlify provjerava jednokratni token kod Cloudflarea, a nakon uspješne provjere prosljeđuje podatke obrasca Supabase Authu. Netlify prosljeđuje i tvoju IP adresu kako bi Supabase primijenio ograničenja broja zahtjeva. E-mail i lozinka iz obrasca izostavljeni su iz zahtjeva za provjeru koji šaljemo Cloudflareu i iz zapisa ove Netlify funkcije.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">5. Što nikad ne radimo s tvojim podacima</h2>
              <ul class="list-disc list-inside">
                <li>Ne prodajemo ih.</li>
                <li>Ne dijelimo ih za marketing. Navedeni servisi obrađuju zahtjeve potrebne za odabrane funkcije.</li>
                <li>Ne koristimo ih za treniranje AI modela.</li>
                <li>Ne analiziramo i ne čitamo tvoj korisnički sadržaj (tvoje bilješke o igrama su isključivo tvoje).</li>
                <li>Ne prikazujemo oglase niti koristimo alate za praćenje.</li>
              </ul>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">6. Kolačići i lokalna pohrana</h2>
              <p>Lokalna pohrana čuva Supabase sesiju, postavke prikaza i predmemoriju importera odvojenu po korisniku. PSN tokeni spremaju se šifrirano, s ključem u IndexedDB-u; ako šifriranje nije dostupno, ostaju samo u memoriji otvorene stranice. Vezu i predmemoriju možeš ukloniti u importeru. Ne koristimo kolačiće za analitiku ili oglašavanje.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">7. Koliko dugo čuvamo podatke</h2>
              <p>Podaci se čuvaju dok imaš aktivan račun. Brisanjem računa unutar aplikacije, svi povezani podaci (e-mail, korisnički sadržaj) trajno se i odmah brišu iz naših sustava, uz mogući kratki period zadržavanja u sigurnosnim kopijama (backup) koje Supabase rutinski rotira i briše.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">8. Tvoja prava</h2>
              <p>Sukladno GDPR-u, imaš pravo:</p>
              <ul class="list-disc list-inside">
                <li>pristupiti svojim podacima,</li>
                <li>ispraviti netočne podatke,</li>
                <li>zatražiti brisanje podataka ("pravo na zaborav") – također dostupno samostalno, unutar aplikacije,</li>
                <li>ograničiti obradu ili uložiti prigovor na nju,</li>
                <li>zatražiti prijenosivost podataka,</li>
                <li>podnijeti prigovor Agenciji za zaštitu osobnih podataka (AZOP) ili nadležnom nadzornom tijelu u tvojoj zemlji.</li>
              </ul>
              <p>Za ostvarivanje ovih prava, javi se na <a href="mailto:mario@barisa.me" class="link link-primary">mario@barisa.me</a>.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">9. Djeca</h2>
              <p>Gamenote nije posebno namijenjen djeci i ne prikuplja svjesno podatke djece mlađe od 16 godina bez pristanka roditelja. Ako smatraš da je dijete koristilo Uslugu bez odgovarajućeg pristanka, javi se i podaci će biti uklonjeni.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">10. Sigurnost</h2>
              <p>Podaci se prenose i pohranjuju putem Supabase infrastrukture, koja koristi enkripciju prilikom prijenosa (TLS) i standardne sigurnosne mjere. Iako se trudim održavati visoku razinu sigurnosti, nijedan online sustav nije 100% siguran.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">11. Izmjene ovih Pravila</h2>
              <p>Ova Pravila mogu se povremeno ažurirati. Datum na vrhu dokumenta uvijek odražava posljednju izmjenu. Za veće promjene, trudit ću se obavijestiti korisnike unaprijed (npr. putem e-maila ili obavijesti u aplikaciji).</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">12. Kontakt</h2>
              <p>Mario Bariša – <a href="mailto:mario@barisa.me" class="link link-primary">mario@barisa.me</a></p>
            </div>

          </template>

          <template v-else>

            <p>Gamenote believes in privacy. Your data is yours — here's a transparent breakdown of what we collect, and more importantly, what we don't do with it.</p>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">1. Data controller</h2>
              <p>Gamenote is a personal project run by Mario Bariša, with no registered company behind it. For any questions about privacy or your data, reach out at <a href="mailto:mario@barisa.me" class="link link-primary">mario@barisa.me</a>.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">2. What data we collect</h2>
              <ul class="list-disc list-inside">
                <li><strong>Email address</strong> – for account registration and login.</li>
                <li><strong>Password</strong> – stored in encrypted (hashed) form via Supabase Auth; I never see your actual password.</li>
                <li><strong>Content you enter in the app</strong> – game lists, notes, ratings, play status, etc. ("user content").</li>
                <li><strong>User account ID</strong> – a technical identifier generated by Supabase to link your data to your account.</li>
              </ul>
              <p>We do not collect usage analytics, device location data, device contacts, or advertising data.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">3. Why we collect this data</h2>
              <p>We process account data to provide the Service you requested by creating an account (GDPR Art. 6(1)(b)). We use technical data from the security check to protect web sign-in and registration against automated requests and abuse.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">4. Where data is stored</h2>
              <p>Account and library data is stored via <a href="https://supabase.com/" target="_blank" rel="noopener noreferrer" class="link link-primary">Supabase</a>, our infrastructure partner for authentication and database storage. Supabase may store data outside the EU/EEA, with safeguards required under GDPR (e.g. standard contractual clauses). By using Gamenote, you also agree to <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" class="link link-primary">Supabase's Privacy Policy</a>.</p>
              <p>Netlify hosts the application. The catalogue and news use the Gamenote API and RSS2JSON; images load from external providers. An avatar you choose to upload is sent to ImgBB. Steam and PlayStation are used when you connect an importer. The default avatar is generated locally without sending your email address. We do not use advertising or analytics tools.</p>
              <p>On the web sign-in and registration pages, <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener noreferrer" class="link link-primary">Cloudflare Turnstile</a> processes your IP address and technical browser data for a security check. Netlify verifies the single-use token with Cloudflare and forwards the form details to Supabase Auth after successful verification. Netlify also forwards your IP address to Supabase for rate limiting. We omit the form email and password from the verification request to Cloudflare and from this Netlify function’s logs.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">5. What we never do with your data</h2>
              <ul class="list-disc list-inside">
                <li>We don't sell it.</li>
                <li>We do not share it for marketing. The listed providers process requests needed for the features you use.</li>
                <li>We don't use it to train AI models.</li>
                <li>We don't analyze or read your user content (your notes about games are yours alone).</li>
                <li>We don't show ads or use tracking tools.</li>
              </ul>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">6. Cookies and local storage</h2>
              <p>Local storage keeps the Supabase session, display preferences and importer caches scoped to each user. PSN tokens are encrypted with a key in IndexedDB; if encryption is unavailable, they remain only in the open page memory. Disconnecting an importer removes its local connection and cache. We do not use analytics or advertising cookies.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">7. How long we keep your data</h2>
              <p>Data is kept for as long as you have an active account. Deleting your account in-app permanently and immediately removes all associated data (email, user content) from our systems, aside from a possible short retention period in backups that Supabase routinely rotates and deletes.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">8. Your rights</h2>
              <p>Under GDPR, you have the right to:</p>
              <ul class="list-disc list-inside">
                <li>access your data,</li>
                <li>correct inaccurate data,</li>
                <li>request deletion ("right to be forgotten") – also available directly within the app,</li>
                <li>restrict or object to processing,</li>
                <li>request data portability,</li>
                <li>lodge a complaint with your local data protection authority (in Croatia: AZOP), or the relevant authority in your country.</li>
              </ul>
              <p>To exercise these rights, contact <a href="mailto:mario@barisa.me" class="link link-primary">mario@barisa.me</a>.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">9. Children</h2>
              <p>Gamenote isn't specifically directed at children and doesn't knowingly collect data from children under 16 without parental consent. If you believe a child has used the Service without appropriate consent, please get in touch and the data will be removed.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">10. Security</h2>
              <p>Data is transmitted and stored via Supabase's infrastructure, which uses encryption in transit (TLS) and standard security measures. While I work to maintain a high level of security, no online system is 100% secure.</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">11. Changes to this policy</h2>
              <p>This policy may be updated from time to time. The date at the top always reflects the latest revision. I'll try to give advance notice of any major changes (e.g. via email or an in-app notice).</p>
            </div>

            <div class="space-y-2">
              <h2 class="text-xl font-bold">12. Contact</h2>
              <p>Mario Bariša – <a href="mailto:mario@barisa.me" class="link link-primary">mario@barisa.me</a></p>
            </div>

          </template>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import GamenoteBanner from '../components/GamenoteBanner.vue'

const { locale } = useI18n()
</script>
