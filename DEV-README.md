# DeepBrackets – Dev-Dokumentation

## Features

- Cursor auf oder neben eine Klammer → beide Klammern werden farbig umrandet
- **Gleiche Zeile:** Unterstrich/Border zwischen den Klammern
- **Mehrere Zeilen:** vertikale Führungslinie an der Einrückungsspalte der schließenden Klammer
- Statusbar-Icon (klickbar, zeigt aktiven Zustand in der eingestellten Farbe)
- Farbänderungen aus den Settings werden live übernommen (kein Neustart)

## Tastenkürzel

| Kürzel | Befehl | Funktion |
|--------|--------|----------|
| `Alt+J` | `deepbrackets.jumpToMatching` | Zur passenden Gegenklammer springen |
| `Alt+D` | `deepbrackets.toggle` | Highlighting ein-/ausschalten |

## Settings

| Setting | Typ | Standard | Beschreibung |
|---------|-----|---------|--------------|
| `deepbrackets.color` | string | `#d62727` | Farbe für Highlighting (Hex) |
| `deepbrackets.bracketStyle` | string | `Borderstyle` | Darstellungsart: `Borderstyle` (Rahmen) oder `Fontstyle` (`-webkit-text-stroke`) |
| `deepbrackets.width` | number | `1` | Randbreite der Klammer-Hervorhebung (1–10 px) |
| `deepbrackets.highlightBetween` | boolean | `true` | Verbindungslinie zwischen Klammern |
| `deepbrackets.bottomborderwidth` | number | `1` | Breite der Unterstrich-Linie zwischen Klammern (1–10 px) |
| `deepbrackets.toggle` | boolean | `false` | Highlighting beim VS Code-Start aktiviert |

Einstellungen: **File → Preferences → Settings** → `DeepBrackets`  
Tastenkürzel: **File → Preferences → Keyboard Shortcuts** → `deepbrackets`

## Projektstruktur

```
extension.js            – Haupt-Logik
package.json            – Manifest (Commands, Keybindings, Settings)
package.nls.json        – NLS-Strings (Englisch, Fallback)
package.nls.de.json     – NLS-Strings (Deutsch)
jsconfig.json           – TS-Checker für JS (noImplicitAny: false)
CHANGELOG.md            – Versionshistorie
LICENSE.txt             – Lizenz
images/
  deepbrackets.png      – Extension-Icon
```

## VSIX bauen & installieren

### Einmalig: vsce installieren
```powershell
npm install -g @vscode/vsce
```

### Build
```powershell
cd D:\developer\git_devmb\deepbrackets
vsce package --allow-star-activation --no-dependencies --allow-missing-repository
```
→ erzeugt `deepbrackets-1.1.0.vsix`

### Installieren
```powershell
& "C:\Users\morit\AppData\Local\Programs\Microsoft VS Code\bin\code.cmd" --install-extension deepbrackets-1.1.0.vsix --force
```

Danach: `Ctrl+Shift+P` → **Developer: Reload Window**

### Version erhöhen
In `package.json` → `"version"` ändern, dann neu builden.

## Architektur / Funktionen

### `createDecorationTypes()`
Liest `deepbrackets.color`, `deepbrackets.bracketStyle` und `deepbrackets.width` aus den Settings und erstellt drei `TextEditorDecorationType`-Objekte neu:
- `bracketDecorationType` – je nach `bracketStyle` entweder Border-Rahmen (`Borderstyle`) oder `-webkit-text-stroke` (`Fontstyle`) für die Klammern selbst; Breite wird über `width` gesteuert
- `betweenSameLineDecorationType` – `border-bottom` via `textDecoration`-CSS-Hack (gleiche Zeile); Breite über `bottomborderwidth`
- `betweenMultilineDecorationType` – `border-left` via `textDecoration`-CSS-Hack (mehrere Zeilen)

> **Hinweis:** VS Code unterstützt kein `borderBottom`/`borderLeft` direkt. Der Workaround ist `textDecoration: "none; border-bottom: ..."` – das `none` schließt die CSS-Eigenschaft ab, dahinter folgt beliebiges CSS.

### `findBracketAtCursor(text, offset)`
Prüft `offset` und `offset - 1` auf Klammer. Gibt `{ pos, open, close }` zurück.

### `findMatchingBracket(text, pos, open, close)`
Zählt Tiefe (depth) für verschachtelte Klammern. Vorwärts für öffnende, rückwärts für schließende.

### `updateDecorations(editor)`
Hauptfunktion. Wird bei Cursor-Bewegung, Textänderung und Editor-Wechsel aufgerufen.  
Unterscheidet same-line vs. multi-line für die Zwischen-Dekoration.

### `jumpToMatching()`
Springt den Cursor direkt auf die Gegenklammer. Prüft `offset`, `offset-1` und `offset+1`.

### `updateStatusBar()`
Setzt Icon-Text und Farbe je nach `enabled`-Zustand. Farbe = eingestellter `deepbrackets.color`-Wert.
