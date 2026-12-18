import { flattenExtensions, sortExtensions } from '@tiptap/core';
import { ListItem } from '@tiptap/extension-list';
import { MarkdownManager } from '@tiptap/markdown';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import StarterKit from '@tiptap/starter-kit';
import { Marked } from 'marked';

const SAFE_LINK = /^(https:\/\/|mailto:)/i;
const LINE_START = /^(\s*)([#>+\-=|])/;
const ORDERED_START = /^(\s*\d+)([.)])/;
const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

export function isSafeLink(value) {
    return SAFE_LINK.test(String(value).trim());
}

const TabLeavesTheList = ListItem.extend({
    addKeyboardShortcuts() {
        return { Enter: () => this.editor.commands.splitListItem(this.name) };
    },
});

const TabStopsAtTheLastCell = Table.extend({
    addKeyboardShortcuts() {
        return { ...this.parent?.(), Tab: () => this.editor.commands.goToNextCell() };
    },
});

export function editorExtensions() {
    return [
        StarterKit.configure({
            heading: { levels: [1, 2, 3, 4, 5, 6] },
            listItem: false,
            underline: false,
            trailingNode: false,
            link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['mailto'], isAllowedUri: isSafeLink },
        }),
        TabLeavesTheList,
        TabStopsAtTheLastCell.configure({ resizable: false }),
        TableRow,
        TableHeader,
        TableCell,
    ];
}

const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function htmlAsText(token) {
    if (!token.block) {
        return { type: 'text', raw: token.raw, text: escapeHtml(token.raw) };
    }
    const tokens = token.raw.replace(/\s+$/, '').split('\n').flatMap((line, index) => [
        ...(index > 0 ? [{ type: 'br', raw: '\n' }] : []),
        { type: 'text', raw: line, text: escapeHtml(line) },
    ]);
    return { type: 'paragraph', raw: token.raw, text: token.text, tokens };
}

function literalHtml(instance) {
    return class extends instance.Lexer {
        lex(source) {
            const tokens = super.lex(source);
            instance.walkTokens(tokens, (token) => {
                if (token.type === 'html') Object.assign(token, htmlAsText(token));
            });
            return tokens;
        }
    };
}

function withoutEmptyParagraphs(doc) {
    return { ...doc, content: (doc.content ?? []).filter((block) => block.type !== 'paragraph' || block.content?.length) };
}

class CommonMarkManager extends MarkdownManager {
    encodeTextForMarkdown(text, node, parentNode) {
        const encoded = super.encodeTextForMarkdown(text, node, parentNode);
        const code = this.codeTypes.has(parentNode?.type) || (node.marks ?? []).some((mark) => this.codeTypes.has(mark.type ?? mark));
        return code ? encoded : encoded.replace(LINE_START, '$1\\$2').replace(ORDERED_START, '$1\\$2');
    }

    parse(markdown) {
        const doc = withoutEmptyParagraphs(super.parse(markdown));
        return doc.content?.length ? doc : EMPTY_DOC;
    }

    serialize(doc) {
        return super.serialize(withoutEmptyParagraphs(doc)).replace(/^\n+|\n+$/g, '');
    }
}

export function markdownManager() {
    const instance = new Marked({ gfm: true, breaks: true });
    instance.Lexer = literalHtml(instance);
    return new CommonMarkManager({ marked: instance, extensions: sortExtensions(flattenExtensions(editorExtensions())) });
}
