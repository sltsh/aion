import { APPS } from '../apps.js';
import { CONTENT } from '../content.js';
import { CAPTURES } from './scenes.js';

/** Three apps at full size. Pressing one shows its steps in the section below. */
export const renderWindows = (): string => `<section class="windows" aria-labelledby="windows-title" data-windows><h2 class="slt-heading" id="windows-title">${CONTENT.windows.title}</h2>
  <ul>${(Object.keys(CAPTURES) as (keyof typeof CAPTURES)[]).map((id) => `<li><a href="#${id}"><span class="window">${CAPTURES[id]}</span><b class="slt-link">${APPS.find((app) => app.id === id)!.name}</b></a></li>`).join('')}</ul></section>`;
