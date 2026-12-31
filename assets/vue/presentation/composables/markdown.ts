interface Node { type: string; level?: number; href?: string; ordered?: boolean; start?: number; header?: boolean; align?: string }
interface Element { tag: string; attrs?: Record<string, unknown> }

const TAGS: Partial<Record<string, string>> = { paragraph: 'p', blockquote: 'blockquote', em: 'em', strong: 'strong', del: 'del', item: 'li', row: 'tr' };

const SPECIAL: Partial<Record<string, (node: Node) => Element>> = {
    heading: (node) => ({ tag: `h${node.level as number}` }),
    link: (node) => ({ tag: 'a', attrs: { href: node.href } }),
    list: (node) => ({ tag: node.ordered ? 'ol' : 'ul', attrs: { start: node.start } }),
    cell: (node) => ({ tag: node.header ? 'th' : 'td', attrs: { scope: node.header ? 'col' : undefined, 'data-align': node.align } }),
};

export function elementOf(node: Node) {
    const element = SPECIAL[node.type]?.(node) ?? { tag: TAGS[node.type] as string };
    return { tag: element.tag, attrs: element.attrs ?? {} };
}
