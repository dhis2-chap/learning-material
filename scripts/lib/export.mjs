// What `pnpm export` saves: the presentations named on the command line, by slug, <collection>/<slug> or a whole
// collection, or all of them with --all. Only decks can be exported: a page that does not draw its slides with
// renderPresentation (the glossary) is left out.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Whether a presentation is a deck: its main.tsx draws it with `renderPresentation`. */
export const isDeck = async (root, presentation) =>
    (await readFile(join(root, 'material', presentation.path, 'src/main.tsx'), 'utf8').catch(() => '')).includes('renderPresentation');

/**
 * The presentations to export, in the order of the site. Throws on a name that is neither a slug, a
 * <collection>/<slug> nor a collection, listing what there is.
 */
export const pickPresentations = (collections, names, all = false) => {
    const presentations = collections.flatMap(collection => collection.presentations);
    if (all) return presentations;
    const picked = names.flatMap(name => {
        const clean = name.replace(/\\/g, '/').replace(/^(\.\/)?material\//, '').replace(/\/+$/, '');
        const found = presentations.filter(item => item.slug === clean || item.path === clean || item.collection === clean);
        if (!found.length) {
            const known = collections.map(collection => `${collection.slug}: ${collection.presentations.map(item => item.slug).join(', ') || '(empty)'}`).join('\n  ');
            throw new Error(`No presentation or collection "${name}". There are:\n  ${known}`);
        }
        return found;
    });
    return picked.filter((item, index) => picked.indexOf(item) === index);
};
