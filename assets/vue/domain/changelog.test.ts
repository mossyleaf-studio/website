import { describe, expect, it } from 'vitest';
import { isUserSection, pullRequestUrl } from './changelog.ts';

describe('changelog', () => {
    it('builds the pull request link from its number', () => {
        expect(pullRequestUrl(12)).toBe('https://github.com/mossyleaf-studio/website/pull/12');
    });

    it('opens only the sections a user feels', () => {
        const open = ['Features', 'Bug Fixes', 'Performance Improvements', 'Chores', 'Reverts'].filter((title) => isUserSection({ title }));
        expect(open).toEqual(['Features', 'Bug Fixes', 'Performance Improvements']);
    });
});
