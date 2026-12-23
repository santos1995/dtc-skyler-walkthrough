// Standalone entry: the same walkthrough with no framework, for a static host
// such as GitHub Pages. index.html mounts it into #stage.
import { mountExperience } from './scene/experience.js';
const host = document.getElementById('stage');
if (host) {
    try {
        const handle = mountExperience(host);
        window.__skly = handle;
    }
    catch (err) {
        const note = document.getElementById('fallback');
        if (note)
            note.hidden = false;
    }
}
