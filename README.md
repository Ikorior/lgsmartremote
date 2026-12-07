# LG Smart Remote

## 2.0 – TV-kapcsolat

A webapp közvetlenül egy helyi LG webOS TV SSAP WebSocket szolgáltatásához kapcsolódik (3000 / 3001). Add meg a TV helyi IPv4-címét, majd fogadd el a párosítást a tévén. A kulcs csak a böngésző helyi tárolójába kerül. A zöld ikon csak sikeres, párosított hangerőlekérdezés után látható. Ellenőrzés: 8 másodpercenként, 5 másodperc válaszidő; újracsatlakozás mentett kulccsal 2–30 másodperces késleltetéssel. A böngésző háttérben felfüggesztheti a kapcsolatot; visszatéréskor ellenőriz.

A közvetlen hozzáférés függ a TV firmware-étől, a böngésző helyi hálózati jogosultságától, Origin-ellenőrzésétől és a TLS-tanúsítványtól. Nincs biztonsági beállítások megkerülése. Ha a közvetlen kapcsolat nem működik, helyi közvetítő szükséges. A TV-parancsgombok ebben a verzióban szándékosan inaktívak. Valódi készüléken még nem tesztelt.
