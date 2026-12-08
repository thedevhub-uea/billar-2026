# Non-functional requirements (NFR)

| ID | Category | Requirement | Measurable criterion | Tasks |
|---|---|---|---|---|
| NFR-01 | Cost | No mandatory paid services | List of dependencies and services with free or open licences | All |
| NFR-02 | Physics | Result independent of FPS | The same shot at 30, 60 and 144 FPS gives the same final positions (1e-6 m tolerance in the same browser) | T2-03, T2-05 |
| NFR-03 | Performance | Smoothness | 60 FPS on the classroom reference machine at high quality; at least 30 FPS at low quality | T2-06, T2-20 |
| NFR-04 | Performance | CPU doesn't block the UI | The CPU decides in 2 s or less (hard level) and the UI doesn't freeze | T2-11 |
| NFR-05 | Architecture | Independent core | `physics/`, `rules/`, `scoring/`, `run/` and `ai/` don't import DOM, React or Three.js (enforced by a lint rule) | T2-01, T2-02 |
| NFR-06 | Quality | Tests | At least 80% coverage in `physics`, `rules`, `scoring` and `run`; green CI required to merge | T2-01, all |
| NFR-07 | Reproducibility | Seeds | Same seed, version and inputs give the same events | T2-05, T2-14 |
| NFR-08 | Accessibility | Settings and readability | Volume, reduced motion, effect intensity; visible numbers on balls; nothing distinguished by colour alone | T1-11 |
| NFR-09 | Accessibility | Contrast | HUD text meets WCAG AA (4.5:1) | T1-01, T1-11 |
| NFR-10 | Portability | Browsers | Last 2 versions of Chrome, Firefox and Edge on Windows, macOS and Linux. Mobile: attempted, not guaranteed | T2-20 |
| NFR-11 | Offline | Local | Works without network after the first load (PWA). No CDNs at runtime | T2-20 |
| NFR-12 | Security | API | Session authentication and CSRF; the server doesn't accept absolute balances or scores sent by the client | T2-18, T2-19 |
| NFR-13 | Security | Secrets | No keys in the repository; `.env.example` and secret scanning in CI | T2-01, T2-21 |
| NFR-14 | Data | Saving | Versioned schema with migrations; import rejects invalid JSON | T2-17 |
| NFR-15 | Data | Privacy | Only username, optional email and progress are stored; accounts can be deleted | T2-18 |
| NFR-16 | Licensing | Assets | Licence manifest for every asset and dependency; no unlicensed code is copied | T1-12, T2-21 |
| NFR-17 | Maintainability | Style | ESLint + Prettier + strict TypeScript; small PRs (under 400 lines, as a guide) | T2-01 |
| NFR-18 | Operations | Club server | Other services aren't degraded: resource limits, rotated logs and tested backups | T2-21 |
| NFR-19 | UX | Load time | First playable frame in 5 s or less on a home connection | T2-20 |
| NFR-20 | UX | Robustness | If the WebGL context is lost, it recovers without losing the game | T2-20 |
