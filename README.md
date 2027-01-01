# scoobydoobiedi.github.io

© 2026 Andrei Dorofte. All rights reserved. You may look at this page and its code, but you may not copy, change, publish or reuse them without written permission.

The portfolio of Andrei Dorofte. One page of HTML, CSS and JavaScript, with no build step.

## Versions

| Version | Live | Where it is kept |
| --- | --- | --- |
| 2, the threads page | from 29 December 2026 | branch `version-2` |
| 1, the yellow page | 22 to 29 December 2026 | branch `version-1` |

To look at version 1, open the branch `version-1`. To bring it back, make a new commit on `main` that restores its files:

    git checkout main
    git rm -r .
    git checkout origin/version-1 -- .
    git commit -m "Bring back version 1"
    git push

### The steps within version 2

| Version | Live from | What changed | Commit |
| --- | --- | --- | --- |
| 2.17 | 1 Jan 2027, 23:16 | One article taken off the blog | the newest on `version-2` |
| 2.16 | 1 Jan 2027, 17:08 | Fix: Lily could turn into a black box | `2b508a6` |
| 2.15 | 1 Jan 2027, 13:35 | Lily’s mandarin game on the blog | `c4a5c0e` |
| 2.14 | 1 Jan 2027, 13:24 | Lily dresses up on the blog, and opens it as Neo | `7d69a49` |
| 2.13 | 1 Jan 2027, 03:28 | A blog, with Lily on the title | `54c1d83` |
| 2.12 | 30 Dec 2026, 08:32 | No link to the Collections Chat code | `814d56c` |
| 2.11 | 29 Dec 2026, 21:34 | Shorter Collections Chat text beside the film | `c725b34` |
| 2.10 | 29 Dec 2026, 21:33 | Collections Chat film without the “plain English” line | `7d9cd4e` |
| 2.9 | 29 Dec 2026, 19:34 | Only the name and one line on the Collections Chat share picture | `e1eb28b` |
| 2.8 | 29 Dec 2026, 19:30 | Shorter words on the Collections Chat share link | `7c42f29` |
| 2.7 | 29 Dec 2026, 19:24 | A link to share for the Collections Chat film | `78b2cb0` |
| 2.6 | 29 Dec 2026, 19:05 | Light mode on a calmer white, called Cloud | `1299aa6` |
| 2.5 | 29 Dec 2026, 18:54 | All rights reserved | `5fd7952` |
| 2.4 | 29 Dec 2026, 16:31 | Petting Lily no longer switches fun mode on by accident | `6b8f7f9` |
| 2.3 | 29 Dec 2026, 16:28 | Lily reacts when you stroke her | `856a811` |
| 2.2 | 29 Dec 2026, 16:14 | "Serious mode" and the new ending of the rocket film | `4056740` |
| 2.1 | 29 Dec 2026, 15:31 | Safari no longer darkens the dark page twice | `9f90b50` |
| 2.0 | 29 Dec 2026, 14:47 | The threads page | `a692395` |

To go back to a step, use the restore commands above with its commit in place of `origin/version-1`.

## When you edit

- Give the change the next number: add a row to the table above, with the commit of the one before it, and change the number at the top of `index.html`.
- Raise the `?v=` number on `style.css`, `script.js` and `lily.js` in `index.html` whenever one of them changes, so that no browser mixes old and new files.
- Keep `photo-sorter/`, `collections-chat/` and the pictures they use. Links shared on LinkedIn and elsewhere point there.

## Rights

The notice at the top covers the design, code, words, pictures and films. There is no open-source licence here on purpose.

It does not cover two things that belong to others and keep their own terms: the Commissioner font (SIL Open Font License, in `media/commissioner-LICENSE.txt`) and The Met's Open Access pictures and data (CC0).
