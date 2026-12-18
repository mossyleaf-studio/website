const TAGS = { paragraph: 'p', blockquote: 'blockquote', em: 'em', strong: 'strong', del: 'del', item: 'li', row: 'tr' };

const SPECIAL = {
    heading: (node) => ({ tag: `h${node.level}` }),
    link: (node) => ({ tag: 'a', attrs: { href: node.href } }),
    list: (node) => ({ tag: node.ordered ? 'ol' : 'ul', attrs: { start: node.start } }),
    cell: (node) => ({ tag: node.header ? 'th' : 'td', attrs: { scope: node.header ? 'col' : undefined, 'data-align': node.align } }),
};

export function elementOf(node) {
    const element = SPECIAL[node.type]?.(node) ?? { tag: TAGS[node.type] };
    return { tag: element.tag, attrs: element.attrs ?? {} };
}
