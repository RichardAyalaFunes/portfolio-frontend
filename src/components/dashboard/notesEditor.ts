/**
 * Notion-style block editor for a role's notes, mounted imperatively into a div (contentEditable
 * per block is far simpler to drive directly than through React reconciliation).
 *
 * Shortcuts: "/" block menu, "@" new sub-page or link to another role, "| " or "> " quote,
 * "```" code block, `x` inline code, "- " bullet, "[] " to-do, "# " heading, Enter new block,
 * Backspace on an empty block turns it back into text / removes it. Sub-pages open inside the
 * editor with a breadcrumb.
 */

import type { DocBlock, DocPage } from './workspaceModel';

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

const PH: Record<string, string> = {
    p: "Type '/' for blocks, '@' for a page",
    h: 'Heading',
    li: 'List item',
    todo: 'To-do',
    q: 'Quote',
    code: 'Code',
    sub: '',
};

const PREFIX: ReadonlyArray<[RegExp, DocBlock['t']]> = [
    [/^(\||>)\s$/, 'q'],
    [/^[-*]\s$/, 'li'],
    [/^\[\]\s$/, 'todo'],
    [/^#\s$/, 'h'],
    [/^```$/, 'code'],
];

const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const inline = (s: string) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const uid = () => Math.random().toString(36).slice(2, 10);

interface MenuItem {
    label: string;
    hint: string;
    act: () => void;
}

export function mountNotesEditor(host: HTMLElement, initial: NotesDoc, opts: Options): () => void {
    const doc: NotesDoc = JSON.parse(JSON.stringify(initial));
    let pageId: string | null = null;
    let menu: { el: HTMLElement; kind: 'slash' | 'at'; filter: string; hl: number; items: MenuItem[] } | null = null;

    host.classList.add('notes-editor');
    host.innerHTML = '<div class="ne-crumbs"></div><input class="ne-title" aria-label="Page title"><div class="ne-body"></div><div class="ne-menu" role="listbox"></div><div class="ne-keys"><span><code>/</code> menu</span><span><code>@</code> page or role</span><span><code>|</code> quote</span><span><code>```</code> code</span><span><code>-</code> bullet</span><span><code>[]</code> to-do</span><span><code>#</code> heading</span></div>';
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
    const emit = () => opts.onChange(JSON.parse(JSON.stringify(doc)));

    function blockHtml(b: DocBlock, i: number): string {
        if (b.t === 'sub') {
            const label = b.page ? doc.pages.find((p) => p.id === b.page)?.title ?? b.x : b.x;
            return `<div class="ne-blk" data-t="sub" data-i="${i}" tabindex="0">${esc(label || 'Untitled')}</div>`;
        }
        const html = b.t === 'code' ? esc(b.x) : inline(b.x);
        return `<div class="ne-blk" contenteditable="true" data-t="${b.t}" data-i="${i}" data-ph="${PH[b.t]}"${b.done ? ' data-done' : ''}>${html}</div>`;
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
            const opts2: Array<[string, DocBlock['t'], string]> = [
                ['Text', 'p', ''], ['Heading', 'h', '#'], ['Bullet list', 'li', '-'], ['To-do', 'todo', '[]'],
                ['Quote', 'q', '|'], ['Code', 'code', '```'], ['Sub-page', 'sub', '@'],
            ];
            return opts2.filter(([l]) => l.toLowerCase().includes(q)).map(([label, t, hint]) => ({
                label, hint, act: () => (t === 'sub' ? newPage('') : convert(t)),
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
    function convert(t: DocBlock['t']) {
        const i = stripTrigger();
        blocks()[i].t = t;
        render(i);
    }
    function newPage(name: string) {
        const i = stripTrigger();
        const p: DocPage = { id: uid(), title: name || 'Untitled', blocks: [{ t: 'p', x: '' }] };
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

    // ── events ──
    function onInput(e: Event) {
        const el = (e.target as HTMLElement).closest<HTMLElement>('.ne-blk');
        if (!el) return;
        const i = indexOf(el);
        const b = blocks()[i];
        const txt = el.innerText;
        if (b.t !== 'code') {
            for (const [re, t] of PREFIX)
                if (re.test(txt)) {
                    b.t = t;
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
        const el = (e.target as HTMLElement).closest<HTMLElement>('.ne-blk');
        if (!el) return;
        const i = indexOf(el);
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
