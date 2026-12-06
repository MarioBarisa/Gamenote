# Pravila privatnosti – Gamenote

*Datum stupanja na snagu: 19. lipnja 2026.*

Gamenote vjeruje u privatnost. Tvoji podaci su tvoji — ovdje je transparentno objašnjeno što prikupljamo i, još važnije, što ne radimo s tim.

## 1. Voditelj obrade podataka

Gamenote je osobni projekt kojeg vodi Mario Bariša, bez registrirane tvrtke. Za sva pitanja vezana za privatnost i tvoje podatke, javi se na [mario@barisa.me](mailto:mario@barisa.me).

## 2. Koje podatke prikupljamo

- **E-mail adresa** – za registraciju i prijavu.
- **Lozinka** – pohranjena u enkriptiranom (hashed) obliku putem Supabase Auth; ja nikad ne vidim tvoju stvarnu lozinku.
- **Sadržaj koji uneseš u aplikaciju** – popisi igara, bilješke, ocjene, status igranja i sl. ("korisnički sadržaj").
- **ID korisničkog računa** – tehnički identifikator koji generira Supabase radi povezivanja tvojih podataka s tvojim računom.

Ne prikupljamo analitiku korištenja, podatke o lokaciji s uređaja, kontakte s uređaja ni podatke za oglašavanje.

## 3. Zašto prikupljamo te podatke

Podatke računa obrađujemo radi pružanja Usluge koju si zatražio/la otvaranjem računa (čl. 6(1)(b) GDPR-a). Tehničke podatke sigurnosne provjere koristimo za zaštitu web prijave i registracije od automatiziranih zahtjeva i zlouporabe.

## 4. Gdje se podaci pohranjuju

Svi podaci pohranjuju se putem [Supabase](https://supabase.com/) — infrastrukturnog partnera za autentifikaciju i bazu podataka. Supabase može pohranjivati podatke i izvan EU/EGP-a, uz zaštitne mjere koje propisuje GDPR (npr. standardne ugovorne klauzule). Korištenjem Gamenotea pristaješ i na [Supabase Privacy Policy](https://supabase.com/privacy).

Na web prijavi i registraciji [Cloudflare Turnstile](https://www.cloudflare.com/turnstile-privacy-policy/) obrađuje IP adresu i tehničke podatke preglednika radi sigurnosne provjere. Netlify provjerava jednokratni token kod Cloudflarea, a nakon uspješne provjere prosljeđuje podatke obrasca Supabase Authu. Netlify prosljeđuje i tvoju IP adresu kako bi Supabase primijenio ograničenja broja zahtjeva. E-mail i lozinka iz obrasca izostavljeni su iz zahtjeva za provjeru koji šaljemo Cloudflareu i iz zapisa ove Netlify funkcije.

## 5. Što nikad ne radimo s tvojim podacima

- Ne prodajemo ih.
- Ne dijelimo ih u marketinške svrhe. Navedeni servisi obrađuju zahtjeve potrebne za odabrane funkcije.
- Ne koristimo ih za treniranje AI modela.
- Ne analiziramo i ne čitamo tvoj korisnički sadržaj (tvoje bilješke o igrama su isključivo tvoje).
- Ne prikazujemo oglase niti koristimo alate za praćenje.

## 6. Kolačići i lokalna pohrana

Web verzija Gamenotea koristi samo tehnički neophodne kolačiće / lokalnu pohranu (local storage), potrebne za održavanje tvoje prijavljene sjednice putem Supabase Auth. Ne koristimo kolačiće za analitiku ili oglašavanje, pa ne treba ni banner za pristanak na takve kolačiće.

## 7. Koliko dugo čuvamo podatke

Podaci se čuvaju dok imaš aktivan račun. Brisanjem računa unutar aplikacije, svi povezani podaci (e-mail, korisnički sadržaj) trajno se i odmah brišu iz naših sustava, uz mogući kratki period zadržavanja u sigurnosnim kopijama (backup) koje Supabase rutinski rotira i briše.

## 8. Tvoja prava

Sukladno GDPR-u, imaš pravo:

- pristupiti svojim podacima,
- ispraviti netočne podatke,
- zatražiti brisanje podataka ("pravo na zaborav") – također dostupno samostalno, unutar aplikacije,
- ograničiti obradu ili uložiti prigovor na nju,
- zatražiti prijenosivost podataka,
- podnijeti prigovor Agenciji za zaštitu osobnih podataka (AZOP) ili nadležnom nadzornom tijelu u tvojoj zemlji.

Za ostvarivanje ovih prava, javi se na [mario@barisa.me](mailto:mario@barisa.me).

## 9. Djeca

Gamenote nije posebno namijenjen djeci i ne prikuplja svjesno podatke djece mlađe od 16 godina bez pristanka roditelja. Ako smatraš da je dijete koristilo Uslugu bez odgovarajućeg pristanka, javi se i podaci će biti uklonjeni.

## 10. Sigurnost

Podaci se prenose i pohranjuju putem Supabase infrastrukture, koja koristi enkripciju prilikom prijenosa (TLS) i standardne sigurnosne mjere. Iako se trudim održavati visoku razinu sigurnosti, nijedan online sustav nije 100% siguran.

## 11. Izmjene ovih Pravila

Ova Pravila mogu se povremeno ažurirati. Datum na vrhu dokumenta uvijek odražava posljednju izmjenu. Za veće promjene, trudit ću se obavijestiti korisnike unaprijed (npr. putem e-maila ili obavijesti u aplikaciji).

## 12. Kontakt

Mario Bariša – [mario@barisa.me](mailto:mario@barisa.me)

---
---

# Privacy Policy – Gamenote

*Effective date: June 19, 2026*

Gamenote believes in privacy. Your data is yours — here's a transparent breakdown of what we collect, and more importantly, what we don't do with it.

## 1. Data controller

Gamenote is a personal project run by Mario Bariša, with no registered company behind it. For any questions about privacy or your data, reach out at [mario@barisa.me](mailto:mario@barisa.me).

## 2. What data we collect

- **Email address** – for account registration and login.
- **Password** – stored in encrypted (hashed) form via Supabase Auth; I never see your actual password.
- **Content you enter in the app** – game lists, notes, ratings, play status, etc. ("user content").
- **User account ID** – a technical identifier generated by Supabase to link your data to your account.

We do not collect usage analytics, device location data, device contacts, or advertising data.

## 3. Why we collect this data

We process account data to provide the Service you requested by creating an account (GDPR Art. 6(1)(b)). We use technical data from the security check to protect web sign-in and registration against automated requests and abuse.

## 4. Where data is stored

All data is stored via [Supabase](https://supabase.com/), our infrastructure partner for authentication and database storage. Supabase may store data outside the EU/EEA, with safeguards required under GDPR (e.g. standard contractual clauses). By using Gamenote, you also agree to [Supabase's Privacy Policy](https://supabase.com/privacy).

On the web sign-in and registration pages, [Cloudflare Turnstile](https://www.cloudflare.com/turnstile-privacy-policy/) processes your IP address and technical browser data for a security check. Netlify verifies the single-use token with Cloudflare and forwards the form details to Supabase Auth after successful verification. Netlify also forwards your IP address to Supabase for rate limiting. We omit the form email and password from the verification request to Cloudflare and from this Netlify function’s logs.

## 5. What we never do with your data

- We don't sell it.
- We do not share it for marketing. The listed providers process requests needed for the features you use.
- We don't use it to train AI models.
- We don't analyze or read your user content (your notes about games are yours alone).
- We don't show ads or use tracking tools.

## 6. Cookies and local storage

The web version of Gamenote uses only strictly necessary cookies / local storage, needed to maintain your logged-in session via Supabase Auth. We don't use cookies for analytics or advertising, so no cookie-consent banner is needed.

## 7. How long we keep your data

Data is kept for as long as you have an active account. Deleting your account in-app permanently and immediately removes all associated data (email, user content) from our systems, aside from a possible short retention period in backups that Supabase routinely rotates and deletes.

## 8. Your rights

Under GDPR, you have the right to:

- access your data,
- correct inaccurate data,
- request deletion ("right to be forgotten") – also available directly within the app,
- restrict or object to processing,
- request data portability,
- lodge a complaint with your local data protection authority (in Croatia: AZOP), or the relevant authority in your country.

To exercise these rights, contact [mario@barisa.me](mailto:mario@barisa.me).

## 9. Children

Gamenote isn't specifically directed at children and doesn't knowingly collect data from children under 16 without parental consent. If you believe a child has used the Service without appropriate consent, please get in touch and the data will be removed.

## 10. Security

Data is transmitted and stored via Supabase's infrastructure, which uses encryption in transit (TLS) and standard security measures. While I work to maintain a high level of security, no online system is 100% secure.

## 11. Changes to this policy

This policy may be updated from time to time. The date at the top always reflects the latest revision. I'll try to give advance notice of any major changes (e.g. via email or an in-app notice).

## 12. Contact

Mario Bariša – [mario@barisa.me](mailto:mario@barisa.me)
