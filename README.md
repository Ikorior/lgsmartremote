# LG Smart Remote

## 3.7 – TV-kapcsolat, hangerő és reszponzív felület

A webapp közvetlenül egy helyi LG webOS TV SSAP WebSocket szolgáltatásához kapcsolódik (3000 / 3001). Add meg a TV helyi IPv4-címét, majd fogadd el a párosítást a tévén. A kulcs csak a böngésző helyi tárolójába kerül. A zöld ikon csak sikeres, párosított hangerőlekérdezés után látható. Ellenőrzés: 5 másodpercenként, 5 másodperc válaszidő; újracsatlakozás mentett kulccsal 2–30 másodperces késleltetéssel. A böngésző háttérben felfüggesztheti a kapcsolatot; visszatéréskor ellenőriz.

A közvetlen hozzáférés függ a TV firmware-étől, a böngésző helyi hálózati jogosultságától, Origin-ellenőrzésétől és a TLS-tanúsítványtól. Nincs biztonsági beállítások megkerülése. Ha a közvetlen kapcsolat nem működik, helyi közvetítő szükséges. A hangerőgombok a TV-ről lekért aktuális értékhez adnak vagy abból vonnak le 5-öt (0–100), SSAP setVolume paranccsal. A többi TV-parancsgomb szándékosan inaktív. A távirányító rácsa a dinamikus viewport magasságát követi; a kapcsolatbeállítások külön görgethető felugró panelen találhatók. Valódi készüléken még nem tesztelt.

A fejléc az alkalmazás aktuális verziószámát is megjeleníti.

A 3.2-es verzió hálózat-első, HTTP-cache-t megkerülő betöltést használ. Online induláskor, előtérbe kerüléskor és percenként ellenőrzi a közzétett version.json fájlt. Új verziónál újratölt. Offline állapotban a verzióhoz tartozó előre letöltött fájlokat használja. A refresh.html kézi helyreállítás csak az alkalmazás gyorsítótárát és saját service workerét törli, a TV-párosítást nem.

A bal felső frissítésgomb egyszerre ellenőrzi a GitHub Pages közzétett verzióját és újraépíti a mentett TV-kapcsolatot. Frissítés miatti újratöltéskor a kért újracsatlakozás megmarad. A TV-kapcsolat és a verzióellenőrzés egymástól független, így internet nélkül is megpróbálja elérni a helyi TV-t.

A fejléc háromoszlopos rácsot használ: frissítés balra, név és Wi-Fi középen, bekapcsolás jobbra. A két oldalsó gomb azonos méretű és a fejléc magasságához igazodik, abszolút pozicionálás nélkül.

A 3.6-os verzió eltávolítja a külső Wi-Fi-keresőt és a hozzá tartozó felületet. A TV IP-címét normál billentyűzeten lehet megadni; a vessző automatikusan pontra változik. A felső frissítésgomb továbbra is ellenőrzi a közzétett verziót és újracsatlakozik a mentett TV-címhez. A böngésző és a TV közvetlen kapcsolatának korlátai változatlanok.

A 3.7 automatikus kapcsolatmódja először a WSS 3001-es portot próbálja, és csak megnyitás előtti hiba esetén a WS 3000-est. A böngésző biztonsági szabályait nem kerüli meg. A beállításokban a TV HTTPS-címe megnyitható, és a kapcsolódási napló megkülönbözteti a socket megnyitását, a párosítást és az állapotlekérdezést. A korábbi mentett kézi kapcsolatmód megmarad; az automatikus mód a listából választható. Nincs külső program, SSDP vagy automatikus hálózat-felderítés. A HTTPS teszt nem garantálja a WSS működését.
