const PULL_REQUEST_URL = 'https://github.com/mossyleaf-studio/website/pull';
const USER_SECTIONS = ['Features', 'Bug Fixes', 'Performance Improvements'];

export const pullRequestUrl = (number) => `${PULL_REQUEST_URL}/${number}`;
export const isUserSection = (section) => USER_SECTIONS.includes(section.title);
