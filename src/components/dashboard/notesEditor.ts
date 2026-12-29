/**
 * Notion-style block editor for a role's notes, mounted imperatively into a div (contentEditable
 * per block is far simpler to drive directly than through React reconciliation).
 *
 * Shortcuts: "/" block menu, "@" new sub-page or link to another role, "| " or "> " quote,
 * "```" code block, `x` inline code, "- " bullet, "[] " to-do, "# " / "## " / "### " headings,
 * Enter new block, Up / Down move between lines across blocks, Backspace on an empty block turns it back into text / removes it. Sub-pages open inside the
 * editor with a breadcrumb.
 */

import { formatHeading, parseHeading, type DocBlock, type DocPage, type HeadingLevel } from './workspaceModel';

export interface NotesDoc {
    blocks: DocBlock[];
    pages: DocPage[];
}

export interface RoleRef {
    id: string;
    label: string;
}

interface Options {
    roles: () => RoleRef[];
    onChange: (doc: NotesDoc) => void;
    onOpenRole: (id: string) => void;
}

/** While editing, a heading's level lives beside its text instead of inside it. */
type Block = DocBlock & { lvl?: HeadingLevel };

// An empty paragraph shows nothing: the key list under the editor is the only hint.
const PH: Record<string, string> = {
    p: '',
    h: 'Heading',
    li: 'List item',
    todo: 'To-do',
    q: 'Quote',
    code: 'Code',
    sub: '',
};

const PREFIX: ReadonlyArray<[RegExp, DocBlock['t'], HeadingLevel?]> = [
    [/^(\||>)\s$/, 'q'],
    [/^[-*]\s$/, 'li'],
    [/^\[\]\s$/, 'todo'],
    [/^#\s$/, 'h', 1],
    [/^##\s$/, 'h', 2],
    [/^###\s$/, 'h', 3],
    [/^```$/, 'code'],
];

const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const inline = (s: string) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const uid = () => Math.random().toString(36).slice(2, 10);

const toEditor = (list: DocBlock[]): Block[] =>
    list.map((b) => {
        if (b.t !== 'h') return b;
        const { level, text } = parseHeading(b.x);
        return { ...b, x: text, lvl: level };
    });
const toStored = (list: Block[]): DocBlock[] =>
    list.map(({ lvl, ...b }) => (b.t === 'h' ? { ...b, x: formatHeading(lvl ?? 1, b.x) } : b));

interface MenuItem {
    label: string;
    hint: string;
    act: () => void;
}

export function mountNotesEditor(host: HTMLElement, initial: NotesDoc, opts: Options): () => void {
    const doc: { blocks: Block[]; pages: Array<Omit<DocPage, 'blocks'> & { blocks: Block[] }> } = JSON.parse(
        JSON.stringify({ blocks: toEditor(initial.blocks), pages: initial.pages.map((p) => ({ ...p, blocks: toEditor(p.blocks) })) }),
    );
    /** The column the caret keeps while moving up and down, as in any text editor. */
    let goalX: number | null = null;
    let pageId: string | null = null;
    let menu: { el: HTMLElement; kind: 'slash' | 'at'; filter: string; hl: number; items: MenuItem[] } | null = null;

    host.classList.add('notes-editor');
    host.innerHTML = '<div class="ne-crumbs"></div><input class="ne-title" aria-label="Page title"><div class="ne-body"></div><div class="ne-menu" role="listbox"></div><div class="ne-keys"><span><code>/</code> menu</span><span><code>@</code> page or role</span><span><code>|</code> quote</span><span><code>```</code> code</span><span><code>-</code> bullet</span><span><code>[]</code> to-do</span><span><code>#</code> <code>##</code> <code>###</code> headings</span></div>';
    const crumbs = host.querySelector<HTMLElement>('.ne-crumbs')!;
    const title = host.querySelector<HTMLInputElement>('.ne-title')!;
    const body = host.querySelector<HTMLElement>('.ne-body')!;
    const menuEl = host.querySelector<HTMLElement>('.ne-menu')!;

    const page = () => (pageId ? doc.pages.find((p) => p.id === pageId) ?? null : null);
    const blocks = () => {
        const p = page();
        const list = p ? p.blocks : doc.blocks;
        if (!list.length) list.push({ t: 'p', x: '' });
        return list;
    };
    const emit = () => opts.onChange({ blocks: toStored(doc.blocks), pages: doc.pages.map((p) => ({ ...p, blocks: toStored(p.blocks) })) });

    function blockHtml(b: Block, i: number): string {
        if (b.t === 'sub') {
            const label = b.page ? doc.pages.find((p) => p.id === b.page)?.title ?? b.x : b.x;
            return `<div class="ne-blk" data-t="sub" data-i="${i}" tabindex="0">${esc(label || 'Untitled')}</div>`;
        }
        const html = b.t === 'code' ? esc(b.x) : inline(b.x);
        return `<div class="ne-blk" contenteditable="true" data-t="${b.t}" data-i="${i}" data-ph="${b.t === 'h' ? `${PH.h} ${b.lvl ?? 1}` : PH[b.t]}"${b.t === 'h' ? ` data-lvl="${b.lvl ?? 1}"` : ''}${b.done ? ' data-done' : ''}>${html}</div>`;
    }

    function render(focus?: number) {
        const p = page();
        crumbs.innerHTML = p ? `<a data-crumb>Notes</a> / ${esc(p.title)}` : '';
        title.style.display = p ? '' : 'none';
        if (p) title.value = p.title;
        body.innerHTML = blocks().map(blockHtml).join('');
        if (focus !== undefined) {
            const el = body.querySelector<HTMLElement>(`.ne-blk[data-i="${focus}"]`);
            if (el) {
                el.focus();
                if (el.isContentEditable) {
                    const sel = getSelection();
                    const range = document.createRange();
                    range.selectNodeContents(el);
                    range.collapse(false);
                    sel?.removeAllRanges();
                    sel?.addRange(range);
                }
            }
        }
    }

    const indexOf = (el: HTMLElement) => Number(el.dataset.i);
    /** The block's text with inline code written back as `x` (innerText alone drops the markup). */
    function textOf(el: HTMLElement): string {
        if (el.dataset.t === 'code') return el.innerText;
        const clone = el.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('code').forEach((c) => c.replaceWith(`\`${c.textContent ?? ''}\``));
        return clone.textContent ?? '';
    }
    function read(el: HTMLElement) {
        const b = blocks()[indexOf(el)];
        if (b && b.t !== 'sub') b.x = textOf(el).replace(/\n$/, '');
    }
    function caret(el: HTMLElement): number {
        const sel = getSelection();
        if (!sel || !sel.rangeCount) return el.innerText.length;
        const r = sel.getRangeAt(0).cloneRange();
        r.selectNodeContents(el);
        r.setEnd(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
        return r.toString().length;
    }

    // ── menu ──
    function items(kind: 'slash' | 'at', f: string): MenuItem[] {
        const q = f.toLowerCase();
        if (kind === 'slash') {
            const opts2: Array<[string, DocBlock['t'], string, HeadingLevel?]> = [
                ['Text', 'p', ''], ['Heading 1', 'h', '#', 1], ['Heading 2', 'h', '##', 2], ['Heading 3', 'h', '###', 3], ['Bullet list', 'li', '-'], ['To-do', 'todo', '[]'],
                ['Quote', 'q', '|'], ['Code', 'code', '```'], ['Sub-page', 'sub', '@'],
            ];
            return opts2.filter(([l]) => l.toLowerCase().includes(q)).map(([label, t, hint, lvl]) => ({
                label, hint, act: () => (t === 'sub' ? newPage('') : convert(t, lvl)),
            }));
        }
        const list: MenuItem[] = [{ label: `New page${f ? `: ${f}` : ''}`, hint: 'page', act: () => newPage(f) }];
        for (const r of opts.roles().filter((r) => r.label.toLowerCase().includes(q)).slice(0, 6))
            list.push({ label: r.label, hint: 'role', act: () => linkRole(r) });
        return list;
    }
    function showMenu(el: HTMLElement, kind: 'slash' | 'at', filter = '') {
        const list = items(kind, filter);
        if (!list.length) return hideMenu();
        menu = { el, kind, filter, hl: menu?.kind === kind ? Math.min(menu.hl, list.length - 1) : 0, items: list };
        menuEl.innerHTML = list
            .map((it, i) => `<button type="button" class="${i === menu!.hl ? 'hl' : ''}" data-mi="${i}"><span>${esc(it.label)}</span><small>${esc(it.hint)}</small></button>`)
            .join('');
        const r = el.getBoundingClientRect();
        const h = host.getBoundingClientRect();
        menuEl.style.display = 'block';
        menuEl.style.left = `${Math.max(0, r.left - h.left)}px`;
        menuEl.style.top = `${r.bottom - h.top + 4}px`;
    }
    function hideMenu() {
        menu = null;
        menuEl.style.display = 'none';
    }
    function stripTrigger(): number {
        const el = menu!.el;
        const b = blocks()[indexOf(el)];
        b.x = textOf(el).replace(/[@/][^\s]*$/, '').replace(/\n$/, '');
        return indexOf(el);
    }
    function pick(i: number) {
        const it = menu?.items[i];
        if (!it) return;
        it.act();
        hideMenu();
        emit();
    }
    function convert(t: DocBlock['t'], lvl?: HeadingLevel) {
        const i = stripTrigger();
        blocks()[i].t = t;
        blocks()[i].lvl = lvl;
        render(i);
    }
    function newPage(name: string) {
        const i = stripTrigger();
        const p = { id: uid(), title: name || 'Untitled', blocks: [{ t: 'p', x: '' }] as Block[] };
        doc.pages.push(p);
        blocks().splice(i + 1, 0, { t: 'sub', x: p.title, page: p.id }, { t: 'p', x: '' });
        render(i + 2);
    }
    function linkRole(r: RoleRef) {
        const i = stripTrigger();
        blocks().splice(i + 1, 0, { t: 'sub', x: r.label, role: r.id }, { t: 'p', x: '' });
        render(i + 2);
    }
    function follow(b: DocBlock) {
        if (b.role) opts.onOpenRole(b.role);
        else if (b.page) {
            pageId = b.page;
            render(0);
        }
    }

    // ── moving between blocks ──
    const blockAt = (i: number) => body.querySelector<HTMLElement>(`.ne-blk[data-i="${i}"]`);

    /** Where the caret is drawn, or null when the browser gives no box for it (an empty line). */
    function caretRect(): DOMRect | null {
        const sel = getSelection();
        if (!sel?.rangeCount) return null;
        const r = sel.getRangeAt(0).cloneRange();
        r.collapse(false);
        return r.getClientRects()[0] ?? null;
    }
    /** The boxes of a block's first and last drawn lines (a long paragraph wraps into several). */
    function lineRects(el: HTMLElement): { first: DOMRect; last: DOMRect } | null {
        const r = document.createRange();
        r.selectNodeContents(el);
        const rects = [...r.getClientRects()].filter((x) => x.height > 0);
        if (!rects.length) return null;
        return {
            first: rects.reduce((a, b) => (b.top < a.top ? b : a)),
            last: rects.reduce((a, b) => (b.bottom > a.bottom ? b : a)),
        };
    }
    function onEdgeLine(el: HTMLElement, dir: -1 | 1): boolean {
        const text = el.innerText.replace(/\n$/, '');
        if (!text) return true;
        const at = caretRect();
        const lines = lineRects(el);
        if (at && lines) {
            const middle = (at.top + at.bottom) / 2;
            return dir < 0 ? middle < lines.first.bottom : middle > lines.last.top;
        }
        const pos = caret(el);
        return dir < 0 ? !text.slice(0, pos).includes('\n') : !text.slice(pos).includes('\n');
    }
    function pointRange(x: number, y: number): Range | null {
        if (document.caretPositionFromPoint) {
            const p = document.caretPositionFromPoint(x, y);
            if (!p) return null;
            const r = document.createRange();
            r.setStart(p.offsetNode, p.offset);
            return r;
        }
        return document.caretRangeFromPoint?.(x, y) ?? null;
    }
    /** Put the caret in block `i`: on its near line at column `x`, or at its start or end when there is no column. */
    function enterBlock(i: number, dir: -1 | 1, x: number | null) {
        const el = blockAt(i);
        if (!el) return;
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: 'nearest' });
        if (!el.isContentEditable) return;
        const lines = lineRects(el);
        let range: Range | null = null;
        if (x !== null && lines) {
            const line = dir > 0 ? lines.first : lines.last;
            const box = el.getBoundingClientRect();
            range = pointRange(Math.min(Math.max(x, box.left + 1), box.right - 1), (line.top + line.bottom) / 2);
        }
        if (!range || !el.contains(range.startContainer)) {
            range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(dir > 0);
        }
        range.collapse(true);
        const sel = getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
    }
    /** Arrow keys that leave the block; anything else is left to the browser. Returns true when handled. */
    function moveByArrow(e: KeyboardEvent, el: HTMLElement, i: number): boolean {
        if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return false;
        const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown';
        const dir = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1;
        const editable = el.isContentEditable;
        if (vertical) {
            goalX ??= caretRect()?.left ?? el.getBoundingClientRect().left;
            if (editable && !onEdgeLine(el, dir)) return false;
        } else if (editable) {
            const sel = getSelection();
            const end = textOf(el).replace(/`|\n$/g, '').length;
            if (!sel?.isCollapsed || (dir < 0 ? caret(el) > 0 : caret(el) < end)) return false;
        }
        const next = i + dir;
        if (next < 0) {
            if (!vertical || !page()) return false;
            title.focus();
        } else if (next >= blocks().length) return false;
        else enterBlock(next, dir, vertical ? goalX : null);
        e.preventDefault();
        return true;
    }

    // ── events ──
    function onInput(e: Event) {
        const el = (e.target as HTMLElement).closest<HTMLElement>('.ne-blk');
        if (!el) return;
        const i = indexOf(el);
        const b = blocks()[i];
        const txt = el.innerText;
        if (b.t !== 'code') {
            for (const [re, t, lvl] of PREFIX)
                if (re.test(txt)) {
                    b.t = t;
                    b.lvl = lvl;
                    b.x = '';
                    render(i);
                    emit();
                    return;
                }
            // Literal backticks only show in innerText while being typed; once rendered they are <code>.
            if (/`[^`]+`$/.test(txt)) {
                b.x = textOf(el);
                render(i);
                emit();
                return;
            }
        }
        read(el);
        const tail = txt.slice(0, caret(el));
        if (tail.trim() === '/') showMenu(el, 'slash');
        else if (/(^|\s)@$/.test(tail)) showMenu(el, 'at');
        else if (menu && /[@/][^\s]*$/.test(tail)) showMenu(el, menu.kind, tail.match(/[@/]([^\s]*)$/)![1]);
        else hideMenu();
        emit();
    }

    function onKey(e: KeyboardEvent) {
        if (menu && ['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Tab'].includes(e.key)) {
            e.preventDefault();
            if (e.key === 'Escape') return hideMenu();
            if (e.key === 'ArrowDown') menu.hl = (menu.hl + 1) % menu.items.length;
            else if (e.key === 'ArrowUp') menu.hl = (menu.hl - 1 + menu.items.length) % menu.items.length;
            else return pick(menu.hl);
            return showMenu(menu.el, menu.kind, menu.filter);
        }
        if (e.target === title && (e.key === 'ArrowDown' || e.key === 'Enter')) {
            e.preventDefault();
            enterBlock(0, 1, null);
            return;
        }
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') goalX = null;
        const el = (e.target as HTMLElement).closest<HTMLElement>('.ne-blk');
        if (!el) return;
        const i = indexOf(el);
        if (e.key.startsWith('Arrow') && moveByArrow(e, el, i)) return;
        const list = blocks();
        const b = list[i];
        if (b.t === 'sub') {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                follow(b);
            } else if (e.key === 'Backspace') {
                e.preventDefault();
                list.splice(i, 1);
                render(Math.max(0, i - 1));
                emit();
            }
            return;
        }
        if (e.key === 'Enter' && !e.shiftKey && b.t !== 'code') {
            e.preventDefault();
            read(el);
            if (!b.x && (b.t === 'li' || b.t === 'todo' || b.t === 'q')) {
                b.t = 'p';
                render(i);
            } else {
                list.splice(i + 1, 0, { t: b.t === 'li' || b.t === 'todo' ? b.t : 'p', x: '' });
                render(i + 1);
            }
            emit();
        } else if (e.key === 'Enter' && b.t === 'code' && el.innerText.endsWith('\n\n')) {
            e.preventDefault();
            b.x = el.innerText.replace(/\n+$/, '');
            list.splice(i + 1, 0, { t: 'p', x: '' });
            render(i + 1);
            emit();
        } else if (e.key === 'Backspace' && !el.innerText.length) {
            e.preventDefault();
            if (b.t !== 'p') {
                b.t = 'p';
                render(i);
            } else if (list.length > 1) {
                list.splice(i, 1);
                render(Math.max(0, i - 1));
            }
            emit();
        }
    }

    function onClick(e: MouseEvent) {
        const t = e.target as HTMLElement;
        goalX = null;
        if (t === body) {
            // Below the last line (or on the padding): write at the end, on a fresh line if it ends in a link.
            const list = blocks();
            if (list[list.length - 1].t === 'sub') list.push({ t: 'p', x: '' });
            render(list.length - 1);
            return;
        }
        if (t.closest('[data-crumb]')) {
            pageId = null;
            render();
            return;
        }
        const mi = t.closest<HTMLElement>('[data-mi]');
        if (mi) return pick(Number(mi.dataset.mi));
        const sub = t.closest<HTMLElement>('.ne-blk[data-t="sub"]');
        if (sub) return follow(blocks()[indexOf(sub)]);
        const todo = t.closest<HTMLElement>('.ne-blk[data-t="todo"]');
        if (todo && e.clientX - todo.getBoundingClientRect().left < 24) {
            const b = blocks()[indexOf(todo)];
            read(todo);
            b.done = !b.done;
            render();
            emit();
        }
    }
    const onMenuDown = (e: MouseEvent) => e.preventDefault(); // keep focus in the block
    const onTitle = () => {
        const p = page();
        if (!p) return;
        p.title = title.value || 'Untitled';
        emit();
    };

    body.addEventListener('input', onInput);
    host.addEventListener('keydown', onKey);
    host.addEventListener('click', onClick);
    menuEl.addEventListener('mousedown', onMenuDown);
    title.addEventListener('input', onTitle);
    render();

    return () => {
        body.removeEventListener('input', onInput);
        host.removeEventListener('keydown', onKey);
        host.removeEventListener('click', onClick);
        menuEl.removeEventListener('mousedown', onMenuDown);
        title.removeEventListener('input', onTitle);
        host.innerHTML = '';
    };
}
