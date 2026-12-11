/**
 * The imperative shell of a runnable code block: it swaps the rendered code for
 * an editor, a result iframe and a console, and wires them to the pure
 * functions of ./sandbox.ts and ./sandbox-frame.ts.
 */
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, RangeSetBuilder } from '@codemirror/state';
import { Decoration, type DecorationSet, drawSelection, EditorView, keymap, ViewPlugin, type ViewUpdate } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { type Panel, parseReactVersion, runtimePath } from './sandbox.ts';
import { type ConsoleLevel, frameDocument, parseFrameMessage, type Program } from './sandbox-frame.ts';
import type { Result } from './sandbox.ts';

// The note's code arrives compiled by the build. Code the reader edited is
// compiled here, loading Sucrase the first time.
async function compileEdited(source: string): Promise<Result<Program, string>> {
  try {
    const { compile } = await import('./sandbox-compile.ts');
    return compile(source);
  } catch {
    return { ok: false, error: '編集したコードを動かすためのコンパイラを読み込めなかった。通信を確かめて、もう一度実行してほしい。' };
  }
}

// The colors of src/styles/shiki-theme.json, so the editor looks like the code
// block it replaces.
const highlight = HighlightStyle.define([
  { tag: [t.comment, t.lineComment, t.blockComment], color: '#8f8fa8' },
  { tag: [t.punctuation, t.operator, t.bracket, t.angleBracket, t.separator], color: '#a0a0b0' },
  {
    tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.definitionKeyword, t.operatorKeyword, t.self],
    color: '#ff66ff',
  },
  { tag: [t.string, t.special(t.string)], color: '#05ffa1' },
  { tag: [t.number, t.bool, t.null, t.regexp, t.tagName], color: '#ff4d85' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.attributeName], color: '#00fff9' },
  { tag: [t.typeName, t.className], color: '#ffe066' },
]);

const editorTheme = EditorView.theme(
  {
    '&': { backgroundColor: 'var(--code-bg)', color: 'var(--color-text)', fontSize: 'var(--text-sm)' },
    '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.7', fontVariantLigatures: 'none' },
    '.cm-content': { paddingBlock: 'var(--space-md)', caretColor: 'var(--color-cyan)' },
    '.cm-line': { paddingInline: 'var(--code-gutter)' },
    '.cm-lineWrapping .cm-line': {
      '--hang': 'calc(var(--indent, 0ch) + 4ch)',
      paddingLeft: 'calc(var(--code-gutter) + var(--hang))',
      textIndent: 'calc(-1 * var(--hang))',
    },
    '.cm-cursor': { borderLeftColor: 'var(--color-cyan)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: '#11353d' },
    '&.cm-focused': { outline: '2px solid var(--color-cyan)', outlineOffset: '-2px' },
    '.cm-matchingBracket': { backgroundColor: 'transparent', outline: '1px solid var(--color-text-muted)' },
  },
  { dark: true },
);

/** Gives each indented visible line its indent as --indent, for the hanging indent above. */
function indents(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to; ) {
      const line = view.state.doc.lineAt(pos);
      const indent = /^ */.exec(line.text)?.[0].length ?? 0;
      if (indent > 0) builder.add(line.from, line.from, Decoration.line({ attributes: { style: `--indent: ${indent}ch` } }));
      pos = line.to + 1;
    }
  }
  return builder.finish();
}

const hangingIndent = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = indents(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) this.decorations = indents(update.view);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

// Phones wrap long lines, as the rendered code does in code.css.
const phone = matchMedia('(max-width: 40rem)');
const wrapOnPhone = () => (phone.matches ? EditorView.lineWrapping : []);

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Icon paths on a 24 by 24 grid, drawn with a stroke.
const icons = {
  run: ['M7 4.5v15l12-7.5z'],
  reset: ['M3 12a9 9 0 1 0 2.6-6.4L3 8', 'M3 3v5h5'],
  clear: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M5.6 5.6l12.8 12.8'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
} as const;

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** How far each side of `inner` sits inside `outer`, as a clip-path that shows only `inner`. */
const insetOf = (outer: DOMRect, inner: DOMRect): string =>
  `inset(0 ${Math.max(0, outer.right - inner.right)}px 0 ${Math.max(0, inner.left - outer.left)}px)`;

/** Plays the class's CSS animation on `node` and resolves when it ends; at once if motion is reduced. */
function playClass(node: HTMLElement, className: string, ms: number): Promise<void> {
  if (reducedMotion()) return Promise.resolve();
  node.classList.add(className);
  return new Promise((resolve) =>
    setTimeout(() => {
      node.classList.remove(className);
      resolve();
    }, ms),
  );
}

const glow = 'drop-shadow(0 0 4px rgb(0 255 249 / 0.5))';

/** A CRT switching off: the picture flattens to a bright line, then shrinks to a dot. */
const crtOff: Keyframe[] = [
  { transform: 'none', filter: 'none' },
  { transform: 'scale(1, 0.006)', filter: `brightness(1.6) ${glow}`, offset: 0.55 },
  { transform: 'scale(0.002, 0.006)', filter: `brightness(2) ${glow}`, offset: 0.9, opacity: 1 },
  { transform: 'scale(0, 0)', filter: `brightness(2) ${glow}`, opacity: 0 },
];

/** The figure's ::after glare during crtOff: the picture fades to a bright line. */
const glareOff: Keyframe[] = [{ opacity: 0 }, { opacity: 0.5, offset: 0.55 }, { opacity: 0.6 }];

/**
 * Redraws `figure` top to bottom in steps, like a terminal repainting its
 * screen, with the figure's ::after as the scan line at the drawn edge.
 */
function redraw(figure: HTMLElement): void {
  figure.classList.add('sandbox-redrawing');
  const height = figure.getBoundingClientRect().height;
  const timing = { duration: 360, easing: 'steps(18, jump-end)' };
  figure.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], timing);
  void figure
    // The line sits just inside the drawn edge, since the clip-path clips it too.
    .animate([{ transform: 'translateY(-2px)' }, { transform: `translateY(${height - 2}px)` }], { ...timing, pseudoElement: '::after' })
    .finished.then(() => figure.classList.remove('sandbox-redrawing'));
}

/** A button that shows only an icon; `label` is its accessible name and tooltip. */
function actionButton(label: string, icon: keyof typeof icons): HTMLButtonElement {
  const button = element('button', 'sandbox-action');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of icons[icon]) {
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  button.append(svg);
  return button;
}

/** What a tab shows. On a wide screen the editor is always shown and the tabs pick the pane beside it. */
type View = 'code' | Panel;

const viewLabels: Record<View, string> = { code: 'コード', result: '結果', console: 'コンソール' };

/**
 * Turns a rendered `sandbox` code figure into an editor with a result pane and
 * a console, and runs the code once. The figure keeps the height of the code
 * it replaces: the panes sit beside the editor, or behind tabs on a narrow
 * screen, so running code never pushes the article down. The close button
 * puts the code block back as it was, edits dropped, and stops the code. Throws, leaving the figure as it was, if
 * the figure lacks what src/lib/markdown.ts renders for a sandbox.
 */
export function mountSandbox(figure: HTMLElement): void {
  const react = parseReactVersion(figure.dataset.sandboxReact ?? '');
  const prebuilt = figure.dataset.sandboxProgram as Program | undefined;
  const pre = figure.querySelector('pre');
  const caption = figure.querySelector('figcaption');
  if (!react || prebuilt === undefined || !pre || !caption) throw new Error('not a sandbox figure rendered by src/lib/markdown.ts');
  const original = pre.textContent ?? '';
  const file = caption.querySelector('.title')?.textContent ?? 'コード';
  const runtimeUrl = new URL(runtimePath(react), location.href).href;
  const panel: Panel = figure.dataset.sandboxPanel === 'console' ? 'console' : 'result';
  const codeHeight = pre.getBoundingClientRect().height;

  const consoleList = element('ol', 'sandbox-console');
  consoleList.setAttribute('aria-live', 'polite');
  // Lines arriving together are typed out one after another, like a terminal.
  let nextLineAt = 0;
  const print = (level: ConsoleLevel, text: string): void => {
    const line = element('li', `sandbox-${level}`, text);
    const now = performance.now();
    nextLineAt = Math.max(now, nextLineAt) + 40;
    line.style.animationDelay = `${Math.round(nextLineAt - 40 - now)}ms`;
    consoleList.append(line);
    const scroller = consoleList.parentElement;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  };

  const iframe = element('iframe', 'sandbox-frame');
  iframe.title = `${file} の実行結果`;
  // See the security model in ./sandbox-frame.ts. Never add allow-same-origin:
  // with allow-scripts it lets the code remove its own sandbox.
  iframe.setAttribute('sandbox', 'allow-scripts allow-forms');
  iframe.referrerPolicy = 'no-referrer';

  // Each run gets a fresh nonce; messages and compile results of older runs are dropped.
  let nonce = '';
  const run = async (): Promise<void> => {
    const current = (nonce = crypto.randomUUID());
    consoleList.replaceChildren();
    const source = view.state.doc.toString();
    const program: Result<Program, string> = source === original ? { ok: true, value: prebuilt } : await compileEdited(source);
    if (current !== nonce) return;
    if (!program.ok) {
      print('error', program.error);
      return;
    }
    iframe.srcdoc = frameDocument({ program: program.value, react, runtimeUrl, nonce });
  };

  const wrapping = new Compartment();
  const view = new EditorView({
    state: EditorState.create({
      doc: original,
      extensions: [
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        javascript({ jsx: true }),
        syntaxHighlighting(highlight),
        editorTheme,
        hangingIndent,
        wrapping.of(wrapOnPhone()),
        keymap.of([{ key: 'Mod-Enter', run: () => (void run(), true) }, indentWithTab, ...defaultKeymap, ...historyKeymap]),
        EditorView.contentAttributes.of({
          'aria-label': `${file} を編集する。Ctrl か Command と Enter で実行する。Esc を押したあと Tab でエディタから出る。`,
        }),
      ],
    }),
  });
  view.dom.classList.add('sandbox-editor');

  const listening = new AbortController();
  addEventListener(
    'message',
    (event) => {
      if (event.source !== iframe.contentWindow) return;
      const message = parseFrameMessage(event.data, nonce);
      if (message?.type === 'console') print(message.level, message.text);
    },
    { signal: listening.signal },
  );
  phone.addEventListener('change', () => view.dispatch({ effects: wrapping.reconfigure(wrapOnPhone()) }), {
    signal: listening.signal,
  });

  const runButton = actionButton('実行(Ctrl か Command と Enter)', 'run');
  const resetButton = actionButton('元のコードに戻して実行', 'reset');
  const clearButton = actionButton('コンソールを消す', 'clear');
  const closeButton = actionButton('閉じて元のコードに戻す', 'close');
  runButton.addEventListener('click', () => void run());
  resetButton.addEventListener('click', () => {
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: original } });
    void run();
  });
  clearButton.addEventListener('click', () => consoleList.replaceChildren());

  // CodeMirror sets display: flex !important on its root, so a tab hides this wrapper instead.
  const editorPane = element('div', 'sandbox-editor-pane');
  editorPane.append(view.dom);

  const panels: Record<View, HTMLElement> = {
    code: editorPane,
    result: element('div', 'sandbox-panel'),
    console: element('div', 'sandbox-panel'),
  };
  panels.result.append(iframe);
  panels.console.append(consoleList);

  const tabs = element('div', 'sandbox-tabs');
  tabs.setAttribute('role', 'tablist');
  const tabButtons = {} as Record<View, HTMLButtonElement>;
  // `view` picks the one pane a narrow screen shows; `side` picks the pane beside the editor on a wide one.
  const show = (selected: View): void => {
    body.dataset.view = selected;
    if (selected !== 'code') body.dataset.side = selected;
    for (const [key, button] of Object.entries(tabButtons) as [View, HTMLButtonElement][]) {
      button.setAttribute('aria-selected', String(key === selected));
      button.classList.toggle('sandbox-side', key === body.dataset.side);
    }
  };
  for (const key of ['code', 'result', 'console'] as const) {
    const button = element('button', `sandbox-tab sandbox-tab-${key}`, viewLabels[key]);
    button.type = 'button';
    button.setAttribute('role', 'tab');
    button.addEventListener('click', () => show(key));
    tabButtons[key] = button;
    tabs.append(button);
    panels[key].classList.add(`sandbox-pane-${key}`);
    panels[key].setAttribute('role', 'tabpanel');
  }
  tabs.append(clearButton);

  const body = element('div', 'sandbox-body');
  body.style.setProperty('--sandbox-code-height', `${Math.round(codeHeight)}px`);
  body.append(tabs, panels.code, panels.result, panels.console);

  const trigger = caption.querySelector<HTMLButtonElement>('[data-sandbox-run]');
  closeButton.addEventListener('click', async () => {
    closeButton.disabled = true;
    nonce = '';
    listening.abort();
    // Closing: the whole figure switches off like a CRT, down to a line and then
    // a dot, and the code block it turns back into is redrawn top to bottom. The
    // figure changes width while it is a dot, so the jump never shows.
    const motion = !reducedMotion();
    let off: Animation | undefined;
    if (motion) {
      figure.classList.add('sandbox-switching');
      const timing = { duration: 340, easing: 'ease-in', fill: 'forwards' } as const;
      off = figure.animate(crtOff, timing);
      figure.animate(glareOff, { ...timing, pseudoElement: '::after' });
      await off.finished;
    }
    view.destroy();
    body.replaceWith(pre);
    if (trigger) runButton.replaceWith(trigger);
    resetButton.remove();
    closeButton.remove();
    figure.classList.remove('sandbox-active');
    if (motion) {
      for (const animation of figure.getAnimations({ subtree: true })) animation.cancel();
      figure.classList.remove('sandbox-switching');
      redraw(figure);
    }
    trigger?.focus();
  });

  const before = figure.getBoundingClientRect();
  pre.replaceWith(body);
  trigger?.replaceWith(runButton, resetButton, closeButton);
  figure.classList.add('sandbox-active');
  // Opening: the figure slides open sideways to its wide size, then the panes power on like a CRT.
  if (!reducedMotion()) {
    const after = figure.getBoundingClientRect();
    if (after.width > before.width) {
      figure.animate([{ clipPath: insetOf(after, before) }, { clipPath: 'inset(0)' }], { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
  }
  void playClass(body, 'sandbox-powering-on', 900);
  body.dataset.side = panel;
  show('code');
  void run();
}
