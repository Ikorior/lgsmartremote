# LG Smart Remote

## 3.5 – TV-kapcsolat, hangerő és reszponzív felület

A webapp közvetlenül egy helyi LG webOS TV SSAP WebSocket szolgáltatásához kapcsolódik (3000 / 3001). Add meg a TV helyi IPv4-címét, majd fogadd el a párosítást a tévén. A kulcs csak a böngésző helyi tárolójába kerül. A zöld ikon csak sikeres, párosított hangerőlekérdezés után látható. Ellenőrzés: 5 másodpercenként, 5 másodperc válaszidő; újracsatlakozás mentett kulccsal 2–30 másodperces késleltetéssel. A böngésző háttérben felfüggesztheti a kapcsolatot; visszatéréskor ellenőriz.

A közvetlen hozzáférés függ a TV firmware-étől, a böngésző helyi hálózati jogosultságától, Origin-ellenőrzésétől és a TLS-tanúsítványtól. Nincs biztonsági beállítások megkerülése. Ha a közvetlen kapcsolat nem működik, helyi közvetítő szükséges. A hangerőgombok a TV-ről lekért aktuális értékhez adnak vagy abból vonnak le 5-öt (0–100), SSAP setVolume paranccsal. A többi TV-parancsgomb szándékosan inaktív. A távirányító rácsa a dinamikus viewport magasságát követi; a kapcsolatbeállítások külön görgethető felugró panelen találhatók. Valódi készüléken még nem tesztelt.

A fejléc az alkalmazás aktuális verziószámát is megjeleníti.

A 3.2-es verzió hálózat-első, HTTP-cache-t megkerülő betöltést használ. Online induláskor, előtérbe kerüléskor és percenként ellenőrzi a közzétett version.json fájlt. Új verziónál újratölt. Offline állapotban a verzióhoz tartozó előre letöltött fájlokat használja. A refresh.html kézi helyreállítás csak az alkalmazás gyorsítótárát és saját service workerét törli, a TV-párosítást nem.

A bal felső frissítésgomb egyszerre ellenőrzi a GitHub Pages közzétett verzióját és újraépíti a mentett TV-kapcsolatot. Frissítés miatti újratöltéskor a kért újracsatlakozás megmarad. A TV-kapcsolat és a verzióellenőrzés egymástól független, így internet nélkül is megpróbálja elérni a helyi TV-t.

A fejléc háromoszlopos rácsot használ: frissítés balra, név és Wi-Fi középen, bekapcsolás jobbra. A két oldalsó gomb azonos méretű és a fejléc magasságához igazodik, abszolút pozicionálás nélkül.

## 3.5 – Automatikus TV-keresés

A beállítások WiFi Scan gombja és a felső frissítésgomb helyi futtatáskor valódi SSDP M-SEARCH kéréssel keres LG webOS tévéket (`urn:lge-com:service:webos-second-screen:1`). A találati lista a TV nevét és címét mutatja, kiválasztáskor megkezdi a párosítást. A GitHub Pages statikus, a Safari nem kínál multicast UDP API-t, ezért a felderítéshez egy helyi segédprogram szükséges. A GitHubos oldalon a gomb az útmutatót mutatja, nem szimulál találatokat.

1. Töltsd le a teljes repositoryt (Code → Download ZIP), és bontsd ki egy, a tévével közös hálózaton lévő számítógépen.
2. Telepíts Python 3-at, ha még nincs. A kicsomagolt mappában futtasd: `python3 lan_scan.py` (Windows: `py lan_scan.py`). Nincs külső Python-csomag.
3. Nyisd meg az iPhone Safarijában a program által kiírt helyi címet. A gép tűzfalán szükség esetén csak a privát hálózatra engedélyezd a hozzáférést. A 8765-ös portot ne továbbítsd az internetre.
4. Kapcsold be a tévét, nyomd meg a WiFi Scan gombot, válaszd ki a készüléket és fogadd el az esetleges párosítási kérést.

A helyi HTTP-s példány és a GitHubos HTTPS-es példány külön böngészőtárhelyet használ, ezért első alkalommal új párosításra lehet szükség. A helyi példány frissítéséhez töltsd le újra a repositoryt. A TV WebSocket-kapcsolata továbbra is firmware- és böngészőfüggő; a kereső csak felderítést biztosít, nem WebSocket-proxy. Kikapcsolt TV nem feltétlenül válaszol SSDP-re. Valódi hálózaton még nem tesztelt.
