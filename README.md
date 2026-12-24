# Boljši avtobusi za Ljubljano: zemljevid

Interaktivni zemljevid k načrtu za boljši mestni promet. Prikazuje gnečo, zamude, izstope v centru, linijo 6, postaje, štiri korake načrta in 24 ukrepov na resničnih ulicah in postajah. Simulacija predvaja resničen delovnik in primerja isto pot linije 6 danes, po 1. in po 3. koraku.

To je predlog in ne uradni dokument občine ali LPP.

## Objava

V nastavitvah repozitorija izberite **Settings → Pages → Source: GitHub Actions**. Ob vsaki spremembi veje `main` se stran objavi sama.

Za ogled na svojem računalniku:

```
python3 -m http.server -d docs
```

Nato odprite http://localhost:8000. Stran nima gradnje in ne kliče zunanjih strežnikov.

## Predogled povezave

Predogled za družbena omrežja uporablja naslov `https://collarcore.github.io/lpp-zemljevid/`. Če bo stran na drugem naslovu, ga zamenjajte v glavi datoteke `docs/index.html`.

## Povezave do pogledov

Naslov se spreminja z izbiro, zato lahko delite točno določen pogled:

- `#gneca-14-0-pm`: linija 14 popoldne
- `#postaja-bavarski-dvor`: kaj bi se spremenilo na postaji
- `#postaja-rakovnik--btc-emporium`: ena pot, danes in po korakih
- `#prihranek-4-pm`: zemljevid prihranka po treh korakih
- `#zamude-16-kor`: izguba po ulicah
- `#simulacija-race-0-15`: vožnja linije 6 proti Črnučam ob 15. uri
- `#en-…`: isti pogled v angleščini, na primer `#en-koraki-2`

## Vsebina

- `docs/index.html`, `app.css`, `app.js`: aplikacija
- Zavihki so v petih skupinah. Vrstni red določa seznam `SK5` v `app.js`.
- V pogledu Moja postaja je mogoče shraniti sliko za objavo. Nastane v brskalniku in se nikamor ne pošlje.
- `docs/i18n.js`, `docs/data/en.json`: angleška različica. Slovensko besedilo je vir. Ko ga spremenite, dodajte prevod, sicer se v angleški različici pokaže slovensko.
- `docs/sim.js`, `docs/data/sim.json`: simulacija in posnetek voženj
- `docs/data/podatki.json`: izračuni po postajah, odsekih in linijah
- `docs/data/pr.json`, `kor.json`, `od-do-*.json`: povprečni prihranek po postajah, izguba po ulicah in časi med vsemi postajami
- `docs/data/cas.json`: izračunani časi potovanja s postaj danes in po 1., 2. in 3. koraku
- `docs/data/more.html`: stroški, viri denarja, cene, druga mesta, vozila, mestni svet in viri
- `docs/data/tiles-*.json`: podloga zemljevida za Ljubljano
- `docs/nacrt.pdf`: celoten načrt
- `docs/povzetek.pdf`: povzetek na eni strani
- `docs/predogled.jpg`: slika za predogled povezave
- `docs/ikone`, `docs/manifest.webmanifest`: ikona aplikacije
- `docs/lib`: MapLibre GL JS in pisava Allo

## Kako brati podatke

- Podatki LPP za leto 2025. Dnevne vrednosti veljajo za delovnike v marcu, oktobru in novembru.
- LPP beleži vstope, ne pa izstopov. Zasedenost in izstopi so zato ocene.
- Izguba časa je razlika do vožnje po 20. uri.
- Lega postaje Pokopališka je približna, tri manjše postaje brez lokacije niso prikazane.
- Simulacija predvaja četrtek, 6. marec 2025, ko so bile zamude po urah najbližje povprečju 59 delovnikov. Prikazanih je 2517 od 2574 voženj.
- Učinek 1. koraka je ocena z nastavljivim deležem. Zajema pet koridorjev: linijo 6, Celovško, Zaloško, Šmartinsko in Masarykovo. Rumeni pasovi in prednost na semaforjih so povsod uvedeni skupaj. Koraki 2 do 4 so prikaz in ne napoved.
- Časi potovanja po korakih: danes in 1. korak izhajata iz meritev, 2. in 3. korak iz predpostavke 20 km/h.
- Linije mimo centra so izrisane okvirno in niso načrtovane trase.

## Avtorstvo

Zamisel, načrt in urejanje: Ceris Aria Velcl, [GitHub](https://github.com/collarcore), ceris.velcl@gmail.com

Analiza podatkov, koda in oblikovanje so nastali s pomočjo orodja Claude (Anthropic).

Zaradi preglednosti: članstvo v Piratih in Mladih Piratih. Načrt je samostojen predlog in ne uradno stališče stranke. Podžupan za promet je iz iste stranke.

## Avtorstvo podatkov in orodij

- Podloga: © OpenStreetMap (ODbL), OpenMapTiles, OpenFreeMap
- Postaje in poti linij: LPP, data.lpp.si
- Manjkajoči deli poti in okvirne linije: OSRM
- MapLibre GL JS (BSD-3-Clause), pisava Allo (OFL-1.1)

## Licenca

- **Koda** (`docs/*.html`, `*.css`, `*.js`): [MIT](LICENSE)
- **Besedila, prevodi, oblikovani zemljevidi in oba PDF-ja**: [CC BY 4.0](LICENSE-CC-BY-4.0). Ob uporabi navedite: »Ceris Aria Velcl, Boljši avtobusi za Ljubljano, CC BY 4.0« in povezavo do te strani ter označite spremembe. Na zemljevidih ohranite tudi navedbo © OpenStreetMap.

Licenci **ne veljata** za:

- podatke LPP in datoteke, izračunane iz njih (`docs/data/podatki.json`, `sim.json`, `cas.json`, `pr.json`, `kor.json`, `od-do-*.json`). Zanje veljajo pogoji LPP.
- podlago zemljevida in geometrijo iz OpenStreetMap (`docs/data/tiles-*.json`), za katero velja ODbL
- vsebino mape `docs/lib`, kjer imata MapLibre GL JS in pisava Allo svoji licenci
