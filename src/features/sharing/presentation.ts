import type {ShareCard} from './types';
export const sharedGameTitle=(game:Pick<ShareCard,'whiteDisplayName'|'blackDisplayName'>)=>`${game.whiteDisplayName} vs ${game.blackDisplayName}`;
export const sharedGameSearchText=sharedGameTitle;
