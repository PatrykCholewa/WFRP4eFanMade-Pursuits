# Tajemnicza skrzynka — MVP

Foundry v14: po włączeniu modułu kliknij ikonę skrzynki w narzędziach tokenów jako MG lub uruchom makro:
```js
game.modules.get("wfrp4e-fan-tools").api.puzzleBox.open();
```
W oknie MG wybierz „Udostępnij graczowi”. Wybierz aktywnego gracza. Pozostali obserwują, a główny MG zapisuje wspólny stan świata. Kamera jest lokalna. Przeciągaj tło lub drewno, przewijaj kółkiem; przyciski widoków są alternatywą. Mechanizmy są klikane. Zawartość można zabrać w interfejsie; nie tworzy to automatycznie przedmiotów na karcie postaci. MG otrzymuje ostrzeżenie po zabraniu urny lub rozbiciu skrzynki. Reset i rozbicie wymagają potwierdzenia.

Podgląd poza Foundry: w katalogu repozytorium uruchom `python -m http.server 8000`, otwórz http://localhost:8000/docs/puzzle-box/preview.html. Nie wymaga npm ani CDN.

MVP używa CSS 3D, nie WebGL; model jest stylizowany, bez tekstur fotograficznych. Mechanizmy klikane, bez ciągłego przeciągania poszczególnych części. Stan jednej skrzynki na świat. Socket Foundry nie jest granicą bezpieczeństwa przeciw świadomie złośliwym klientom; rozwiązanie jest przeznaczone dla zaufanej grupy. Testy silnika: `npm test`. Test rzeczywisty Foundry: MG + gracz + obserwator, rozwiązanie, ponowne otwarcie, alarm, reset. Nie publikować nowego wydania przed tym testem.
