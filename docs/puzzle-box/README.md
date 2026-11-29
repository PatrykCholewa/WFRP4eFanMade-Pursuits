# Tajemnicza skrzynka

Foundry v14: po włączeniu modułu kliknij ikonę skrzynki w narzędziach tokenów jako MG lub uruchom makro:
```js
game.modules.get("wfrp4e-fan-tools").api.puzzleBox.open();
```
## Udostępnianie i sterowanie

1. Gracz musi być zalogowany do tego samego świata na swoim koncie. Na liście wybierasz użytkownika Foundry; zaznaczenie tokena ani przypisanie postaci nie jest potrzebne.
2. Jako główny aktywny MG kliknij „Udostępnij graczowi”, wybierz osobę i potwierdź przyciskiem „Udostępnij”. MG zobaczy potwierdzenie z imieniem gracza.
3. Okno otwiera się wszystkim aktualnie połączonym graczom. Wybrany gracz może klikać mechanizmy, pozostali obserwują. MG również może nimi sterować.
4. Aby przekazać sterowanie innej osobie albo ponownie otworzyć zamknięte okna, użyj ponownie „Udostępnij graczowi”. Dotychczasowy postęp pozostaje.

Stan mechanizmów i zabranych przedmiotów jest wspólny, zapisywany w świecie przez głównego MG. Obrót i przybliżenie są lokalne: każdy ogląda inną stronę skrzynki. Przeciągaj tło lub drewno, aby ją obrócić, i używaj kółka do przybliżania. Przyciski Przód/Prawo/Tył/Lewo/Góra/Spód ustawiają konkretną ściankę. Mechanizmy uruchamia się kliknięciem, także suwak i pierścienie. Przy niewłaściwej kolejności zobaczysz „Mechanizm stawia opór”.

Koło po prawej ma **12 pozycji**, po 30 stopni każda, i nie zatrzymuje się na właściwej. Przy prawidłowym ustawieniu na **przeciwległej, lewej ściance** odsłania się podświetlony romb do zabrania. Obrócenie koła dalej ponownie go zasłania. Przy samym kole nie ma sygnalizacji odblokowania ani komunikatu — efekt sprawdza się po obróceniu pudełka. Sześć pierścieni ma po cztery pozycje i pomieszane sprzężenia, bez prostej reguły od największego do najmniejszego. Daje to **4096 konfiguracji pierścieni**; każdą można rozwiązać bez resetu.

Na ściankach nie ma tekstowych podpowiedzi. Poprawne ruchy nie wyświetlają komunikatów; zablokowana próba pokazuje „Mechanizm stawia opór”. Nie ma limitu prób ani kary za błędne ustawienie. Przycisk „Wskazówka” pozostaje prywatnym narzędziem MG. Obroty pozostają płynne w tym samym kierunku również przy przejściu przez pozycję początkową.

Po otwarciu cztery boki odchylają się na zawiasach od dna, a wieko pozostaje przyczepione do tylnej ścianki. Powstaje krzyż z sześciu kwadratów — siatka sześcianu. Widok automatycznie obejmuje całość; przycisk „Widok siatki” przywraca ten kadr po obrocie lub przybliżeniu. Odbiór zawartości odbywa się przez czat i ekwipunek opisany poniżej.

## Rozwiązanie dla MG — spoilery

1. **Spód:** kliknij podłużny ornament/suwak. Odsłoni się koło na prawej ściance.
2. **Prawo:** od pozycji początkowej kliknij koło zębate **7 razy**. Każde kliknięcie to 30 stopni. Pełny cykl to 12 kliknięć. Przy kole nie pojawia się komunikat ani sygnał odblokowania.
3. **Lewo:** na przeciwległej ściance odsłoni się podświetlony metalowy romb. Kliknij go, aby trafił do podręcznego ekwipunku skrzynki. W innych pozycjach koła widoczny jest zamknięty zatrzask, który stawia opór. Po zabraniu rombu koło zostaje zablokowane.
4. **Przód:** kliknij rombowe gniazdo, aby włożyć element. Na górze pojawią się pierścienie.
5. **Góra:** zgraj jasne znaczniki wszystkich sześciu pierścieni ze złotym znacznikiem u góry. Numerując pierścienie od zewnętrznego do wewnętrznego, rozwiązanie od resetu wynosi **3, 2, 1, 2, 1, 3 kliknięcia** poszczególnych pierścieni. Każde kliknięcie obraca wskazane w tabeli pierścienie o ćwierć obrotu.
6. Kliknij środkową pieczęć. Skrzynka rozłoży się w krzyż, a na czacie pojawi się przycisk odbioru otwartej skrzyni.

| Obracany pierścień | Poruszane pierścienie |
| --- | --- |
| 1 (zewnętrzny) | 1, 3, 6 |
| 2 | 1, 2, 5 |
| 3 | 2, 3, 4 |
| 4 | 1, 4 |
| 5 | 3, 5, 6 |
| 6 (wewnętrzny) | 2, 4, 6 |

Po aktualizacji główny MG automatycznie rozszerza stary zapis do sześciu pierścieni, zachowując dotychczasowe trzy ustawienia, znaleziony romb i stan otwarcia. Kąt starego koła jest przeliczany na nową skalę 12 pozycji. Aby zagrać od nowego ustawienia początkowego i użyć powyższej sekwencji, wybierz Reset. Aktualizacja nie usuwa odebranych skrzyń ani historii triggerów urny.

## Otwarta skrzynia w ekwipunku

1. Osoba, która otworzyła skrzynię, klika na czacie **Dodaj otwartą skrzynię do ekwipunku**. MG również może odebrać skrzynię.
2. Skrzynia trafia do przypisanej postaci użytkownika. Jeśli nie ma przypisanej postaci i ma kilka kart z uprawnieniem właściciela, wybiera kartę w oknie. Odbiór wymaga aktywnego MG.
3. Na karcie WFRP powstaje prawdziwy pojemnik **Otwarta skrzynia**, a w nim sześć osobnych przedmiotów: sakiewka z kośćmi, popiół, glina, olej, płatki kwiatów i czarna urna. Mają neutralne wartości ceny i obciążenia (0); MG może je zmienić na kartach przedmiotów.
   Pojemność skrzyni wynosi 0, więc z oryginalną zawartością pokazuje **0/0**. To rekwizyt łamigłówki. Przy wejściu głównego MG również wcześniej odebrane skrzynie otrzymują pojemność 0.
4. Przenoś przedmioty normalnymi kontrolkami ekwipunku. Powtórne kliknięcie odbioru nie dodaje drugiej kopii. Przerwany zapis można dokończyć tym samym przyciskiem lub przy ponownym wejściu głównego MG.

Samo rozwiązanie zagadki, odebranie skrzyni, jej przeniesienie do plecaka ani wyjęcie zwykłej zawartości nie uruchamiają konsekwencji.

## Trigger wyjęcia urny

Konsekwencję uruchamia pierwsze opuszczenie **tej konkretnej skrzyni** przez czarną urnę. Na karcie WFRP można użyć przy urnie przycisku wyjmowania z pojemnika lub przenieść ją do innego pojemnika. Mniejsza torba z urną nadal umieszczona wewnątrz skrzyni jest bezpieczna; wyniesienie tej torby poza skrzynię uruchamia sygnał. Przekopiowanie urny na inną postać poza jej skrzynią lub usunięcie urny także traktowane jest jako jej wyjęcie. Moduł rozpoznaje przedmioty po własnych znacznikach, więc zmiana nazwy urny nie usuwa triggera, a zwykły przedmiot o tej samej nazwie go nie uruchamia.

Główny MG otrzymuje ostrzeżenie i prywatną, trwałą wiadomość na czacie. Sygnał jest zapisywany jako wykonany: ponowne wkładanie i wyjmowanie urny, odświeżenie strony i obecność kilku MG nie powtarzają konsekwencji. Jeśli nie było aktywnego MG, przy jego powrocie moduł sprawdza, czy urna pozostała w skrzyni.

W **Konfiguracja ustawień → WFRP4e Fan — Narzędzia → Skrzynia: makro po wyjęciu urny** można podać nazwę, ID albo UUID makra. Wykona je główny MG raz przy wyjęciu urny. Puste pole pozostawia wiadomość dla MG; moduł nie narzuca konkretnego efektu fabularnego. Makro otrzymuje zmienne `actor`, `urn`, `chest`, `rewardId`, `userId` i `reason` (`update`, `create`, `delete` albo `reconnect`). `urn` lub `chest` mogą być niedostępne, jeśli przedmiot usunięto. Dla własnych integracji ten sam kontekst udostępnia hook:

```js
Hooks.on("wfrp4eFanToolsUrnRemoved", ({actor, urn, chest, rewardId}) => {
  // Własna konsekwencja; hook jest wywoływany na kliencie głównego MG.
});
```

## Przyciski MG

- **Wskazówka:** wyświetla MG podpowiedź dotyczącą następnego kroku. Gracze nie dostają jej automatycznie.
- **Otwórz:** pomija łamigłówkę i otwiera skrzynkę bez alarmu.
- **Rozbij:** otwiera skrzynkę i niszczy pięć zwykłych przedmiotów. Do odebrania pozostaje pojemnik z samą urną. Alarm uruchamia dopiero wyjęcie urny. Wymaga potwierdzenia.
- **Reset:** rozpoczyna nową łamigłówkę, zachowując wybranego gracza. Nie usuwa wcześniej odebranych przedmiotów ani ich triggera. Kolejne rozwiązanie pozwala odebrać nową skrzynię; stary nieodebrany przycisk traci ważność. Wymaga potwierdzenia.

## Gdy gracz nie widzi okna

Po instalacji poprawki udostępniania uruchom ponownie cały serwer/aplikację Foundry, ponieważ manifest włącza kanał socket modułu. Następnie MG i gracze powinni odświeżyć strony, w razie potrzeby Ctrl+F5. Samo odświeżenie przeglądarki bez restartu serwera nie wczyta zmiany manifestu. Udostępnij skrzynkę ponownie, gdy gracz będzie już zalogowany.

Podgląd poza Foundry: w katalogu repozytorium uruchom `python -m http.server 8000`, otwórz http://localhost:8000/docs/puzzle-box/preview.html. Nie wymaga npm ani CDN.

MVP używa CSS 3D, nie WebGL; model jest stylizowany, bez tekstur fotograficznych. Mechanizmy klikane, bez ciągłego przeciągania poszczególnych części. Jedna aktywna łamigłówka na świat; odebrane skrzynie mają osobne triggery. Socket Foundry nie jest granicą bezpieczeństwa przeciw świadomie złośliwym klientom; rozwiązanie jest przeznaczone dla zaufanej grupy. Testy: `npm test`. Przed publikacją wydania sprawdź w prawdziwym Foundry: MG + gracz + obserwator, rozwiązanie → odbiór na czacie → kompletna zawartość w pojemniku → wyjęcie zwykłego przedmiotu bez alarmu → wyjęcie urny z jednym prywatnym alarmem/makrem → ponowne włożenie bez powtarzania efektu → reset. Testy automatyczne symulują klientów i zachowanie WFRP; nie zastępują tego sprawdzenia.
