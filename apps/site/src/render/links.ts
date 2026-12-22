import { REPO } from '../content.js';
import type { SiteFlags } from '../flags.js';

/** Before a release the stores have nothing to show, so their links explain the local build. */
export const storeLink = (href: string, { released }: SiteFlags): string => released || !href.startsWith('https:') ? href : `${REPO}#install`;
export const downloadAttribute = (href: string): string => href.startsWith('/downloads/') ? ' download' : '';
