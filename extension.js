const vscode = require('vscode');

let bracketDecorationType = null;
let betweenSameLineDecorationType = null;
let betweenMultilineDecorationType = null;
let enabled = null;
let statusBarItem = null;

// Hex-Farbe (#rrggbb) in rgba-String umwandeln
function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(214, 39, 39, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Dekoration-Typen (neu) aus aktueller Konfiguration erstellen
function createDecorationTypes() {
    if (bracketDecorationType) bracketDecorationType.dispose();
    if (betweenSameLineDecorationType) betweenSameLineDecorationType.dispose();
    if (betweenMultilineDecorationType) betweenMultilineDecorationType.dispose();

    const cfg = vscode.workspace.getConfiguration('deepbrackets');
    const color = cfg.get('color', '#d62727');
    const style = cfg.get('bracketStyle', 'Borderstyle');
    const width = Math.max(1, Math.min(10, cfg.get('width', 2)));
    const bottomWidth = Math.max(1, Math.min(10, cfg.get('bottomborderwidth', 2)));
    const px = `${width}px`;
    const bottomPx = `${bottomWidth}px`;

    if (style === 'Fontstyle') {
        // -webkit-text-stroke macht die Klammer-Zeichen sichtbar dicker (unabhängig vom Font)
        bracketDecorationType = vscode.window.createTextEditorDecorationType({
            color: color,
            fontStyle: `italic`,
            textDecoration: `none; -webkit-text-stroke: ${Math.max(0.5, width * 0.5)}px ${color}`
        });
        // Verbindungslinien bleiben gleich wie im border-Modus
        betweenSameLineDecorationType = vscode.window.createTextEditorDecorationType({
            textDecoration: `none; border-bottom: ${bottomPx} solid ${hexToRgba(color, 0.5)}`
        });
        betweenMultilineDecorationType = vscode.window.createTextEditorDecorationType({
            textDecoration: `none; border-left: ${bottomPx} solid ${hexToRgba(color, 0.5)}`
        });
    } else {
        // Standard: Rahmen
        bracketDecorationType = vscode.window.createTextEditorDecorationType({
            border: `${px} solid ${color}`,
            borderRadius: '2px',
            backgroundColor: hexToRgba(color, 0.2)
        });
        betweenSameLineDecorationType = vscode.window.createTextEditorDecorationType({
            textDecoration: `none; border-bottom: ${bottomPx} solid ${hexToRgba(color, 0.8)}`
        });
        betweenMultilineDecorationType = vscode.window.createTextEditorDecorationType({
            textDecoration: `none; border-left: ${bottomPx} solid ${hexToRgba(color, 0.6)}`
        });
    }
}

function findMatchingBracket(text, pos, open, close) {
    let depth = 0;
    let i = pos;

    if (text[i] === open) {
        // vorwärts suchen
        for (i = pos; i < text.length; i++) {
            if (text[i] === open) depth++;
            else if (text[i] === close) {
                depth--;
                if (depth === 0) return i;
            }
        }
    } else if (text[i] === close) {
        // rückwärts suchen
        for (i = pos; i >= 0; i--) {
            if (text[i] === close) depth++;
            else if (text[i] === open) {
                depth--;
                if (depth === 0) return i;
            }
        }
    }
    return -1;
}

function findBracketAtCursor(text, offset) {
    // Direkt auf Klammer, oder ein Zeichen davor
    for (const pos of [offset, offset - 1]) {
        if (pos < 0 || pos >= text.length) continue;
        const ch = text[pos];
        if (ch === '(' || ch === ')') return { pos, open: '(', close: ')' };
        if (ch === '[' || ch === ']') return { pos, open: '[', close: ']' };
        if (ch === '{' || ch === '}') return { pos, open: '{', close: '}' };
        if (ch === '<' || ch === '>') return { pos, open: '<', close: '>' };
    }
    return null;
}

function updateDecorations(editor) {
    if (!editor) return;

    const doc = editor.document;
    const text = doc.getText();
    const offset = doc.offsetAt(editor.selection.active);

    const found = findBracketAtCursor(text, offset);
    if (!found) {
        editor.setDecorations(bracketDecorationType, []);
        editor.setDecorations(betweenSameLineDecorationType, []);
        editor.setDecorations(betweenMultilineDecorationType, []);
        return;
    }

    const { pos, open, close } = found;
    const matchPos = findMatchingBracket(text, pos, open, close);

    if (matchPos === -1) {
        editor.setDecorations(bracketDecorationType, []);
        editor.setDecorations(betweenSameLineDecorationType, []);
        editor.setDecorations(betweenMultilineDecorationType, []);
        return;
    }

    const a = Math.min(pos, matchPos);
    const b = Math.max(pos, matchPos);

    // Die beiden Klammern hervorheben
    editor.setDecorations(bracketDecorationType, [
        new vscode.Range(doc.positionAt(a), doc.positionAt(a + 1)),
        new vscode.Range(doc.positionAt(b), doc.positionAt(b + 1))
    ]);

    // Bereich zwischen den Klammern hervorheben (optional)
    const highlightBetween = vscode.workspace.getConfiguration('deepbrackets').get('highlightBetween', true);
    if (!highlightBetween) {
        editor.setDecorations(betweenSameLineDecorationType, []);
        editor.setDecorations(betweenMultilineDecorationType, []);
    } else {
        const posA = doc.positionAt(a);
        const posB = doc.positionAt(b);

        if (posA.line === posB.line) {
            // Gleiche Zeile: Unterstrich
            editor.setDecorations(betweenSameLineDecorationType,
                b > a + 1 ? [new vscode.Range(doc.positionAt(a + 1), doc.positionAt(b))] : []);
            editor.setDecorations(betweenMultilineDecorationType, []);
        } else {
            // Mehrere Zeilen: vertikale Linie an der Spalte der schließenden Klammer
            editor.setDecorations(betweenSameLineDecorationType, []);
            const col = Math.min(posA.character, posB.character);
            const ranges = [];
            for (let line = posA.line + 1; line < posB.line; line++) {
                const lineLen = doc.lineAt(line).text.length;
                if (lineLen === 0 || col >= lineLen) continue;
                ranges.push(new vscode.Range(line, col, line, col + 1));
            }
            editor.setDecorations(betweenMultilineDecorationType, ranges);
        }
    }
}

function clearAllDecorations(editor) {
    if (!editor) return;
    editor.setDecorations(bracketDecorationType, []);
    editor.setDecorations(betweenSameLineDecorationType, []);
    editor.setDecorations(betweenMultilineDecorationType, []);
}

function updateStatusBar() {
    const color = vscode.workspace.getConfiguration('deepbrackets').get('color', '#d62727');
    statusBarItem.text = enabled ? '$(bracket-dot) DeepBrackets' : '$(bracket-error) DB';
    statusBarItem.tooltip = enabled ? 'DeepBrackets aktiv – klicken zum Deaktivieren' : 'DeepBrackets inaktiv – klicken zum Aktivieren';
    statusBarItem.color = enabled ? color : undefined;
    statusBarItem.backgroundColor = enabled
        ? new vscode.ThemeColor('statusBarItem.prominentBackground')
        : undefined;
}

// Cursor zur gegenüberliegenden Klammer springen
function jumpToMatching() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const doc = editor.document;
    const text = doc.getText();
    const offset = doc.offsetAt(editor.selection.active);

    // Auch ein Zeichen nach dem Cursor prüfen (Cursor steht links von Klammer)
    const found = findBracketAtCursor(text, offset) ||
                  findBracketAtCursor(text, offset + 1);
    if (!found) {
        vscode.window.setStatusBarMessage('DeepBrackets: Kein Klammerpaar gefunden', 2000);
        return;
    }

    const { pos, open, close } = found;
    const matchPos = findMatchingBracket(text, pos, open, close);
    if (matchPos === -1) {
        vscode.window.setStatusBarMessage('DeepBrackets: Keine passende Klammer gefunden', 2000);
        return;
    }

    // Cursor direkt auf die Gegenklammer setzen
    const newPos = doc.positionAt(matchPos);
    editor.selection = new vscode.Selection(newPos, newPos);
    editor.revealRange(new vscode.Range(newPos, newPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

function activate(context) {
    console.log('DeepBrackets aktiv');

    enabled = vscode.workspace.getConfiguration('deepbrackets').get('toggle', false);

    createDecorationTypes();

    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'deepbrackets.toggle';
    updateStatusBar();
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    let activeEditor = vscode.window.activeTextEditor;
    if (activeEditor) updateDecorations(activeEditor);

    context.subscriptions.push(
        vscode.window.onDidChangeActiveTextEditor(editor => {
            activeEditor = editor;
            if (editor) {
                if (enabled) updateDecorations(editor);
                else clearAllDecorations(editor);
            }
        }),
        vscode.window.onDidChangeTextEditorSelection(event => {
            if (event.textEditor === activeEditor) {
                if (enabled) updateDecorations(activeEditor);
            }
        }),
        vscode.workspace.onDidChangeTextDocument(event => {
            if (activeEditor && event.document === activeEditor.document) {
                if (enabled) updateDecorations(activeEditor);
            }
        }),
        // Einstellungsänderungen live übernehmen
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('deepbrackets')) {
                createDecorationTypes();
                updateStatusBar();
                if (enabled && activeEditor) updateDecorations(activeEditor);
            }
        }),
        vscode.commands.registerCommand('deepbrackets.jumpToMatching', jumpToMatching),
        vscode.commands.registerCommand('deepbrackets.toggle', () => {
            enabled = !enabled;
            updateStatusBar();
            if (enabled) {
                if (activeEditor) updateDecorations(activeEditor);
            } else {
                clearAllDecorations(activeEditor);
            }
            vscode.window.setStatusBarMessage(
                enabled ? 'DeepBrackets: Aktiviert' : 'DeepBrackets: Deaktiviert', 2000
            );
        })
    );
}

function deactivate() {
    if (bracketDecorationType) bracketDecorationType.dispose();
    if (betweenSameLineDecorationType) betweenSameLineDecorationType.dispose();
    if (betweenMultilineDecorationType) betweenMultilineDecorationType.dispose();
}

module.exports = { activate, deactivate };