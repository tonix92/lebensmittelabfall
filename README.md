# Lebensmittelabfall-Erfassung

Web-App zum Erfassen weggeworfener Lebensmittel im Restaurant. Barcode scannen (Handscanner, Foto oder Eintippen) oder Produkt antippen, Menge und Grund wählen, senden. Jeder Eintrag landet sofort als Zeile in einer Google-Tabelle.

**App:** https://tonix92.github.io/lebensmittelabfall/

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Die App (läuft im Browser, auch auf dem Handy) |
| `defaults.js` | Fotos der ersten drei Produkte |
| `Code.gs` | Backend für Google Sheets |

## Einrichtung (einmalig, ca. 5 Minuten)

### 1. Google-Tabelle anlegen
1. Neue Google-Tabelle erstellen, z. B. „Lebensmittelabfall“.
2. Menü **Erweiterungen → Apps Script**.
3. Den Inhalt von `Code.gs` komplett einfügen (vorhandenen Code ersetzen).
4. In Zeile 7 die PIN ändern, z. B. `const PIN = '4821';`. **Diese PIN nicht auf GitHub speichern.**
5. Speichern, oben die Funktion **setup** auswählen und **Ausführen** klicken. Zugriff erlauben.
   Danach gibt es die Blätter „Einträge“ und „Produkte“.

### 2. Als Web-App bereitstellen
1. **Bereitstellen → Neue Bereitstellung → Typ: Web-App**.
2. *Ausführen als:* **Ich** · *Zugriff:* **Jeder**.
3. **Bereitstellen** und die **Web-App-URL** kopieren (endet auf `/exec`).

### 3. App verbinden
1. App öffnen → **⚙ Einrichtung**.
2. Web-App-URL und PIN eingeben → **Speichern & verbinden**.
3. Auf jedem Gerät (Handy, Tablet, Kasse) einmal wiederholen.

## Produktliste importieren
In der App unter **Produktliste → Liste importieren**: eine Zeile pro Produkt, aus Excel kopieren oder CSV wählen.

```
Barcode;Name;Kategorie;Einheit;Preis
4006381333931;Laugenbrezel;Brot & Backwaren;Stück;0,45
```

Oder direkt im Blatt „Produkte“ eintragen (Spalte ID = Barcode).

## Hinweise
- Neue Produktfotos aus der App werden im Google Drive im Ordner „Lebensmittelabfall Fotos“ gespeichert und per Link freigegeben.
- Nach einer Änderung an `Code.gs`: **Bereitstellen → Bereitstellungen verwalten → Bearbeiten → Neue Version**, sonst bleibt die alte Version aktiv.
- Die Daten liegen nur in deiner Google-Tabelle, nicht auf GitHub.
