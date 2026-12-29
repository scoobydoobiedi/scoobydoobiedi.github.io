# scoobydoobiedi.github.io

© 2026 Andrei Dorofte. All rights reserved. You may look at this page and its code, but you may not copy, change, publish or reuse them without written permission.

The portfolio of Andrei Dorofte. One page of HTML, CSS and JavaScript, with no build step.

## Versions

| Version | Live | Where it is kept |
| --- | --- | --- |
| 2 | from 29 December 2026 | branch `version-2` |
| 1, the yellow page | 22 to 29 December 2026 | branch `version-1` |

To look at version 1, open the branch `version-1`. To bring it back, make a new commit on `main` that restores its files:

    git checkout main
    git rm -r .
    git checkout origin/version-1 -- .
    git commit -m "Bring back version 1"
    git push

## When you edit

- Raise the `?v=` number on `style.css`, `script.js` and `lily.js` in `index.html` whenever one of them changes, so that no browser mixes old and new files.
- Keep `photo-sorter/` and the pictures it uses. Links shared on LinkedIn point there.

## Rights

The notice at the top covers the design, code, words, pictures and films. There is no open-source licence here on purpose.

It does not cover two things that belong to others and keep their own terms: the Commissioner font (SIL Open Font License, in `media/commissioner-LICENSE.txt`) and The Met's Open Access pictures and data (CC0).
