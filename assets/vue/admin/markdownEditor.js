import { flattenExtensions, sortExtensions } from '@tiptap/core';
import { Bold } from '@tiptap/extension-bold';
import { CodeBlock } from '@tiptap/extension-code-block';
import { HorizontalRule } from '@tiptap/extension-horizontal-rule';
import { Italic } from '@tiptap/extension-italic';
import { Link } from '@tiptap/extension-link';
import { ListItem } from '@tiptap/extension-list';
import { MarkdownManager } from '@tiptap/markdown';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import StarterKit from '@tiptap/starter-kit';
import { decodeHTMLStrict } from 'entities';
import { Marked } from 'marked';

const SAFE_LINK = /^(https:\/\/|mailto:)/i;
const LINE_START = /^(\s*)([#>+\-=|])/;
const ORDERED_START = /^(\s*\d+)([.)])/;
const EMPTY_ITEM_START = /^((?:[-*+]|\d+[.)]) )(?:&nbsp;)?\n[ \t]+/;
const INDENT = /^[ \t]+/;
const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

export function isSafeLink(value) {
    return SAFE_LINK.test(String(value).trim());
}

const encodeHref = (href) => href.replace(/[\s()<>]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);

const isEmptyParagraph = (node) => node?.type === 'paragraph' && !node.content?.length;

const LeavesTheList = ListItem.extend({
    addKeyboardShortcuts() {
        return { Enter: () => this.editor.commands.splitListItem(this.name) };
    },
    renderMarkdown(node, h, ctx) {
        const output = ListItem.config.renderMarkdown(node, h, ctx);
        const [first, second] = node.content ?? [];
        return isEmptyParagraph(first) && second && second.type !== 'paragraph' ? output.replace(EMPTY_ITEM_START, '$1') : output;
    },
});

const StopsAtTheLastCell = Table.extend({
    addKeyboardShortcuts() {
        return { ...this.parent?.(), Tab: () => this.editor.commands.goToNextCell() };
    },
});

const inCell = (type) => type.extend({
    content: 'paragraph',
    priority: 1000,
    addKeyboardShortcuts() {
        const stay = () => {
            if (!this.editor.isActive(this.name)) return false;
            this.editor.commands.goToNextCell();
            return true;
        };
        return { Enter: stay, 'Shift-Enter': stay, 'Mod-Enter': stay };
    },
});

const PlainBold = Bold.extend({ markdownOptions: {} });
const PlainItalic = Italic.extend({ markdownOptions: {} });

const RuleThatIsNeverAnUnderline = HorizontalRule.extend({ renderMarkdown: () => '***' });

const FencedWithRoom = CodeBlock.extend({
    renderMarkdown(node, h) {
        const language = node.attrs?.language || '';
        const body = (node.content ?? []).map((child) => child.text ?? '').join('');
        const fence = '`'.repeat(Math.max(3, ...(body.match(/`+/g) ?? []).map((run) => run.length + 1)));
        return `${fence}${language}\n${node.content ? h.renderChildren(node.content) : ''}\n${fence}`;
    },
});

const EncodedLink = Link.extend({
    renderMarkdown(node, h) {
        const href = encodeHref(node.attrs?.href ?? '');
        const title = node.attrs?.title ?? '';
        return `[${h.renderChildren(node)}](${href}${title ? ` "${title}"` : ''})`;
    },
});

export function editorExtensions() {
    return [
        StarterKit.configure({
            heading: { levels: [1, 2, 3, 4, 5, 6] },
            bold: false,
            italic: false,
            link: false,
            codeBlock: false,
            horizontalRule: false,
            listItem: false,
            underline: false,
            trailingNode: false,
        }),
        PlainBold,
        PlainItalic,
        EncodedLink.configure({ openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['mailto'], isAllowedUri: isSafeLink }),
        FencedWithRoom,
        RuleThatIsNeverAnUnderline,
        LeavesTheList,
        StopsAtTheLastCell.configure({ resizable: false }),
        TableRow,
        inCell(TableHeader),
        inCell(TableCell),
    ];
}

const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const literal = (value) => escapeHtml(decodeHTMLStrict(value));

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

function checkboxAsText(box) {
    return { type: 'text', raw: box.raw, text: box.raw };
}

function taskAsText(item) {
    const [first] = item.tokens;
    if (first?.type === 'checkbox') {
        item.tokens.shift();
        const text = checkboxAsText(first);
        if (item.tokens[0]?.tokens) item.tokens[0].tokens.unshift(text);
        else item.tokens.unshift({ type: 'paragraph', raw: first.raw, text: first.raw, tokens: [text] });
    } else if (first?.tokens?.[0]?.type === 'checkbox') {
        first.tokens[0] = checkboxAsText(first.tokens[0]);
    }
}

function asLiteral(token) {
    switch (token.type) {
        case 'html':
            Object.assign(token, htmlAsText(token));
            break;
        case 'list_item':
            if (token.task) taskAsText(token);
            break;
        case 'image':
            Object.assign(token, { type: 'text', text: literal(token.text ?? ''), tokens: undefined });
            break;
        case 'link':
            if (token.raw.startsWith('www.') && token.href.startsWith('http://')) token.href = `https://${token.href.slice(7)}`;
            break;
        case 'text':
            if (!token.tokens) token.text = literal(token.text ?? '');
            break;
    }
}

function literalHtml(instance) {
    return class extends instance.Lexer {
        lex(source) {
            const tokens = super.lex(source);
            instance.walkTokens(tokens, asLiteral);
            return tokens;
        }
    };
}

function withoutEmptyParagraphs(doc) {
    return { ...doc, content: (doc.content ?? []).filter((block) => block.type !== 'paragraph' || block.content?.length) };
}

const spaceText = { type: 'text', text: ' ' };

function inlineOf(node) {
    if (node.type === 'hardBreak') return [spaceText];
    if (node.type === 'text') return [node];
    return (node.content ?? []).flatMap(inlineOf);
}

function withoutIndent(content) {
    const result = [];
    let atStart = true;
    for (const node of content) {
        if (node.type === 'hardBreak') {
            atStart = true;
            result.push(node);
        } else if (atStart && node.type === 'text') {
            const text = node.text.replace(INDENT, '');
            atStart = text === '';
            if (text) result.push({ ...node, text });
        } else {
            atStart = false;
            result.push(node);
        }
    }
    return result;
}

function writable(node) {
    if (node.type === 'tableCell' || node.type === 'tableHeader') {
        const inline = (node.content ?? []).flatMap((block, index) => [...(index ? [spaceText] : []), ...inlineOf(block)]);
        return { ...node, content: [{ type: 'paragraph', ...(inline.length ? { content: inline } : {}) }] };
    }
    if (!node.content) return node;
    const content = node.content.map(writable);
    return { ...node, content: node.type === 'paragraph' ? withoutIndent(content) : content };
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
        return super.serialize(withoutEmptyParagraphs(writable(doc))).replace(/^\n+|\n+$/g, '');
    }
}

export function markdownManager() {
    const instance = new Marked({ gfm: true, breaks: true });
    instance.Lexer = literalHtml(instance);
    return new CommonMarkManager({ marked: instance, extensions: sortExtensions(flattenExtensions(editorExtensions())) });
}
