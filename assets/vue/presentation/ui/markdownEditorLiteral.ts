import { decodeHTMLStrict } from 'entities';
import type { Marked, MarkedToken, Token, Tokens } from 'marked';

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const literal = (value: string) => escapeHtml(decodeHTMLStrict(value));

const isA = <Type extends MarkedToken['type']>(token: Token, type: Type): token is Extract<MarkedToken, { type: Type }> => token.type === type;
const tokensOf = (token: Token | undefined) => (token && 'tokens' in token ? token.tokens : undefined);

function htmlAsText(token: Tokens.HTML | Tokens.Tag) {
    if (!token.block) {
        return { type: 'text', raw: token.raw, text: escapeHtml(token.raw) };
    }
    const tokens = token.raw.replace(/\s+$/, '').split('\n').flatMap((line, index) => [
        ...(index > 0 ? [{ type: 'br', raw: '\n' }] : []),
        { type: 'text', raw: line, text: escapeHtml(line) },
    ]);
    return { type: 'paragraph', raw: token.raw, text: token.text, tokens };
}

function checkboxAsText(box: Token) {
    return { type: 'text', raw: box.raw, text: box.raw };
}

function taskAsText(item: Tokens.ListItem) {
    const [first] = item.tokens;
    if (!first) return;
    const inner = tokensOf(first);
    if (first.type === 'checkbox') {
        item.tokens.shift();
        const text = checkboxAsText(first);
        const next = tokensOf(item.tokens[0]);
        if (next) next.unshift(text);
        else item.tokens.unshift({ type: 'paragraph', raw: first.raw, text: first.raw, tokens: [text] });
    } else if (inner?.[0]?.type === 'checkbox') {
        inner[0] = checkboxAsText(inner[0]);
    }
}

function asLiteral(token: Token) {
    if (isA(token, 'html')) {
        Object.assign(token, htmlAsText(token));
    } else if (isA(token, 'list_item')) {
        if (token.task) taskAsText(token);
    } else if (isA(token, 'image')) {
        Object.assign(token, { type: 'text', text: literal(token.text), tokens: undefined });
    } else if (isA(token, 'link')) {
        if (token.raw.startsWith('www.') && token.href.startsWith('http://')) token.href = `https://${token.href.slice(7)}`;
    } else if (isA(token, 'text') && !token.tokens) {
        token.text = literal(token.text);
    }
}

export function literalHtml(instance: Marked) {
    return class<ParserOutput, RendererOutput> extends instance.Lexer<ParserOutput, RendererOutput> {
        override lex(source: string) {
            const tokens = super.lex(source);
            void instance.walkTokens(tokens, asLiteral);
            return tokens;
        }
    };
}
