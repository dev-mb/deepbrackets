# Changelog

## [1.1.0] – 2026-04-16 *(Dressed to Impress)*

### Added
- Setting `deepbrackets.bracketStyle` – bracket highlight style: `Borderstyle` (border frame) or `Fontstyle` (thicker brackets via `-webkit-text-stroke`)
- Setting `deepbrackets.width` – border width of the bracket highlight (1–10 px)
- Setting `deepbrackets.bottomborderwidth` – width of the underline between brackets (1–10 px)
- Full UI localization in English and German

### Changed
- Toggle keybinding: `Alt+T` → `Alt+D`
- Default for `deepbrackets.toggle` changed: highlighting now starts **disabled** (`false`)

### Thanks
- [@SiCSh1zZo](https://github.com/SiCSh1zZo) – for the idea of style-based bracket highlighting

---

## [0.0.1] – 2026-04-01 *(Private Release)*

### Added
- Bracket pairs `()` `[]` `{}` `<>` are highlighted at the cursor position (border + background)
- Area between brackets: underline (same line) / vertical guide line (multiple lines)
- `Alt+J` – jump to matching bracket
- `Alt+T` – toggle highlighting on/off
- Status bar icon with toggle (clickable, shows color when active)
- Setting `deepbrackets.color` – highlight color (hex), updated live
- Setting `deepbrackets.highlightBetween` – toggle connection line on/off
