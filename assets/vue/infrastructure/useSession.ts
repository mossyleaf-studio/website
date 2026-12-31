import type { SessionUser } from '../domain/contentTypes.ts';

let session: SessionUser | null | undefined;

export function useSession() {
    if (session === undefined) {
        const element = document.getElementById('app-session');
        session = element ? JSON.parse(element.textContent) as SessionUser : null;
    }
    return session;
}
