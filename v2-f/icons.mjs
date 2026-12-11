// Shared action glyphs. Structural sidebar arrows and semantic movement badges retain their own roles.
const paths={
 add:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 edit:'<path d="m14.5 5.5 4 4M4 20l4.8-.9L20 7.9a2.8 2.8 0 0 0-4-4L4.9 15.1 4 20Z"/>',
 remove:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
 payment:'<path d="M4 6h5m4 0h7M4 12h9m4 0h3M4 18h2m4 0h10"/><circle cx="11" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 card:'<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M3 9h18m-9 5h6m-2-2 2 2-2 2"/>',
 'use-card':'<rect x="2" y="4" width="18" height="14" rx="2"/><path d="M2 9h18m-4 7h6m-3-3v6M6 14h3"/>',
 note:'<path d="M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9M8 8h4m-4 4h3m-3 4h6m2-13v6m-3-3h6"/>',
 'note-edit':'<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M8 8h3m-3 4h2m-2 4h6m2-11 2-2 3 3-7 7-4 1 1-4Z"/>',
 calendar:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 'chevron-left':'<path d="m15 5-7 7 7 7"/>',
 'chevron-right':'<path d="m9 5 7 7-7 7"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>'
};
export function icon(kind,size=18){
 if(!paths[kind]||![16,18,20].includes(size))throw Error('Unknown action icon or unsupported icon size');
 return '<svg class="action-glyph" data-icon="'+kind+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg>';
}
