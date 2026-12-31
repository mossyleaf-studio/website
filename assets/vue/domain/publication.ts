import type { Publication, Readiness } from './contentTypes.ts';

type State = Pick<Publication, 'open' | 'pendingChanges'>;
type Checks = Pick<Readiness, 'items'> | null | undefined;
type Previewed = Pick<Publication, 'preview'> | null;

const FIXES: Partial<Record<string, string>> = {
    identity: 'texts',
    shipping: 'settings',
    products: 'products',
    photos: 'products',
    terms: 'legal',
    legalNotice: 'legal',
    privacy: 'legal',
    testOrders: 'orders',
};

export const fixOf = (key: string) => ({ to: FIXES[key] ?? null });

export function stateOf(publication: Pick<Publication, 'open' | 'publishedAt' | 'publishedBy'>, formatDate: (iso: string | null) => string | null = (iso) => iso) {
    if (!publication.open) return { key: 'closed', params: {} };
    return { key: 'open', params: { when: formatDate(publication.publishedAt), by: publication.publishedBy } };
}

export function publishingMessage(publication: State) {
    if (!publication.open) return 'opens';
    return publication.pendingChanges ? 'updates' : 'nothing';
}

const notOk = (readiness: Checks) => readiness?.items.filter((item) => item.state !== 'ok') ?? [];

export const shownItems = (readiness: Checks) => notOk(readiness).toSorted((a, b) => Number(b.state === 'blocker') - Number(a.state === 'blocker'));

export const blockingCount = (readiness: Checks) => readiness?.items.filter((item) => item.state === 'blocker').length ?? 0;

export function listShown(publication: State | null, readiness: Checks, failed: boolean) {
    if (!publication) return false;
    if (!readiness) return failed;
    return !publication.open || notOk(readiness).length > 0;
}

export const readyCount = (readiness: Checks) => ({
    ready: readiness?.items.filter((item) => item.state === 'ok').length ?? 0,
    total: readiness?.items.length ?? 0,
});

export function canPublish(publication: State, readiness: Pick<Readiness, 'ready'> | null | undefined) {
    if (!readiness?.ready) return false;
    return !publication.open || publication.pendingChanges;
}

export const canShowNote = (publication: State) => publication.open || publication.pendingChanges;

export function noteMessage(publication: State) {
    if (publication.open) return 'closes';
    return publication.pendingChanges ? 'refreshesNote' : null;
}

export const shopHref = (publication: Previewed, language: string) => (publication ? (publication.preview.shop[language] ?? publication.preview.shop['en']) : null);

export const aboutHref = (publication: Previewed, language: string) => (publication ? (publication.preview.about[language] ?? publication.preview.about['en']) : null);

export const noteHref = (publication: Previewed) => publication?.preview.note ?? null;

export function lineOf(publication: State, blockers: number) {
    if (publication.open) return publication.pendingChanges ? 'openPending' : 'openIdle';
    if (blockers > 0) return 'closedBlocked';
    return publication.pendingChanges ? 'closedPending' : 'closed';
}

export function shortOf(publication: State) {
    if (!publication.open) return 'closed';
    return publication.pendingChanges ? 'waiting' : 'open';
}
