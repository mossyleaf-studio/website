import { flattenExtensions, sortExtensions, type JSONContent, type Node } from '@tiptap/core';
import { Bold } from '@tiptap/extension-bold';
import { CodeBlock } from '@tiptap/extension-code-block';
import { HorizontalRule } from '@tiptap/extension-horizontal-rule';
import { Italic } from '@tiptap/extension-italic';
import { Link } from '@tiptap/extension-link';
import { ListItem } from '@tiptap/extension-list';
import { MarkdownManager } from '@tiptap/markdown';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import StarterKit from '@tiptap/starter-kit';
import { Marked, type marked } from 'marked';
import { literalHtml } from './markdownEditorLiteral.ts';

const SAFE_LINK = /^(https:\/\/|mailto:)/i;
const LINE_START = /^(\s*)([#>+\-=|])/;
const ORDERED_START = /^(\s*\d+)([.)])/;
const EMPTY_ITEM_START = /^((?:[-*+]|\d+[.)]) )(?:&nbsp;)?\n[ \t]+/;
const INDENT = /^[ \t]+/;
const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

export function isSafeLink(value: unknown) {
    return SAFE_LINK.test(String(value).trim());
}

const encodeHref = (href: string) => href.replace(/[\s()<>]/g, (char: string) => `%${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);

const textOf = (value: unknown) => (typeof value === 'string' ? value : '');
const isEmptyParagraph = (node: JSONContent | undefined) => node?.type === 'paragraph' && !node.content?.length;

const LeavesTheList = ListItem.extend({
    addKeyboardShortcuts() {
        return { Enter: () => this.editor.commands.splitListItem(this.name) };
    },
    renderMarkdown(node, h, ctx) {
        const output = ListItem.config.renderMarkdown?.call(this, node, h, ctx) ?? '';
        const [first, second] = node.content ?? [];
        return isEmptyParagraph(first) && second && second.type !== 'paragraph' ? output.replace(EMPTY_ITEM_START, '$1') : output;
    },
});

const StopsAtTheLastCell = Table.extend({
    addKeyboardShortcuts() {
        return { ...this.parent?.(), Tab: () => this.editor.commands.goToNextCell() };
    },
});

const inCell = <Options, Storage>(type: Node<Options, Storage>) => type.extend({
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
        const language = textOf(node.attrs?.['language']);
        const body = (node.content ?? []).map((child) => child.text ?? '').join('');
        const fence = '`'.repeat(Math.max(3, ...(body.match(/`+/g) ?? []).map((run) => run.length + 1)));
        return `${fence}${language}\n${node.content ? h.renderChildren(node.content) : ''}\n${fence}`;
    },
});

const EncodedLink = Link.extend({
    renderMarkdown(node, h) {
        const href = encodeHref(textOf(node.attrs?.['href']));
        const title = textOf(node.attrs?.['title']);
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

function withoutEmptyParagraphs(doc: JSONContent): JSONContent {
    return { ...doc, content: (doc.content ?? []).filter((block) => block.type !== 'paragraph' || block.content?.length) };
}

const spaceText: JSONContent = { type: 'text', text: ' ' };

function inlineOf(node: JSONContent): JSONContent[] {
    if (node.type === 'hardBreak') return [spaceText];
    if (node.type === 'text') return [node];
    return (node.content ?? []).flatMap(inlineOf);
}

function withoutIndent(content: JSONContent[]) {
    const result: JSONContent[] = [];
    let atStart = true;
    for (const node of content) {
        if (node.type === 'hardBreak') {
            atStart = true;
            result.push(node);
        } else if (atStart && node.type === 'text') {
            const text = (node.text ?? '').replace(INDENT, '');
            atStart = text === '';
            if (text) result.push({ ...node, text });
        } else {
            atStart = false;
            result.push(node);
        }
    }
    return result;
}

function writable(node: JSONContent): JSONContent {
    if (node.type === 'tableCell' || node.type === 'tableHeader') {
        const inline = (node.content ?? []).flatMap((block, index) => [...(index ? [spaceText] : []), ...inlineOf(block)]);
        return { ...node, content: [{ type: 'paragraph', ...(inline.length ? { content: inline } : {}) }] };
    }
    if (!node.content) return node;
    const content = node.content.map(writable);
    return { ...node, content: node.type === 'paragraph' ? withoutIndent(content) : content };
}

interface Encoder {
    codeTypes: Set<string>;
    encodeTextForMarkdown: (text: string, node: JSONContent, parentNode?: JSONContent) => string;
}

const isEncoder = (manager: object): manager is Encoder => 'codeTypes' in manager && manager.codeTypes instanceof Set && 'encodeTextForMarkdown' in manager && typeof manager.encodeTextForMarkdown === 'function';

function keepLineStartsText(manager: object) {
    if (!isEncoder(manager)) throw new Error('MarkdownManager no longer encodes text the way the editor patches it.');
    const encode = manager.encodeTextForMarkdown.bind(manager);
    manager.encodeTextForMarkdown = (text, node, parentNode) => {
        const encoded = encode(text, node, parentNode);
        const code = manager.codeTypes.has(parentNode?.type ?? '') || (node.marks ?? []).some((mark) => manager.codeTypes.has(mark.type));
        return code ? encoded : encoded.replace(LINE_START, '$1\\$2').replace(ORDERED_START, '$1\\$2');
    };
}

class CommonMarkManager extends MarkdownManager {
    constructor(options: ConstructorParameters<typeof MarkdownManager>[0]) {
        super(options);
        keepLineStartsText(this);
    }

    override parse(markdown: string): JSONContent {
        const doc = withoutEmptyParagraphs(super.parse(markdown));
        return doc.content?.length ? doc : EMPTY_DOC;
    }

    override serialize(doc: JSONContent) {
        return super.serialize(withoutEmptyParagraphs(writable(doc))).replace(/^\n+|\n+$/g, '');
    }
}

export function markdownManager() {
    const instance = new Marked({ gfm: true, breaks: true });
    instance.Lexer = literalHtml(instance);
    return new CommonMarkManager({ marked: instance as Marked & typeof marked, extensions: sortExtensions(flattenExtensions(editorExtensions())) });
}
