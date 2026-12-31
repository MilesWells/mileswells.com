# Feature map

| Route          | What a visitor can do                                                                                                                                                           | Spec                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `/`            | Read the resume, email, copy the email address, open LinkedIn, download the resume PDF, jump through a record to `/sweet-tunes` and back                                        | `tests/landing-page.spec.ts`, `tests/landing-page-size.spec.ts` |
| `/sweet-tunes` | Group the records by genre, artist, or decade, search and filter, flip through a crate or lay it out, return to all the crates, open a record and its copies, switch motion off | `tests/music.spec.ts`                                           |
