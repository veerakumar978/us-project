# Non-Functional Requirements

These describe how well the platform should work. The brief makes no performance or availability commitment and excludes an SLA (§8), so every number below is a **proposed target for discussion**, not a guarantee.

| ID | Area | Requirement | Proposed POC check | Class |
|---|---|---|---|---|
| NFR-PERF-01 | Performance | Common read requests should feel immediate | 95% under 500 ms on the POC server with demo data and 10 concurrent users | RECOMMENDATION (Q-20) |
| NFR-PERF-02 | Performance | Main content appears quickly | Largest Contentful Paint within 2.5 s on a typical desktop connection | RECOMMENDATION (Q-20) |
| NFR-PERF-03 | Performance | Lists never load without limit | Every list endpoint has a server-side maximum page size | RECOMMENDATION |
| NFR-REL-01 | Reliability | A failure in one module does not block the others | Stop one module's service responses; the shell and other modules still work | RECOMMENDATION |
| NFR-REL-02 | Reliability | User text is not lost when saving fails | Force an error; form and message text remain | RECOMMENDATION |
| NFR-AVL-01 | Availability | Available for agreed demonstrations; no wider commitment | Pre-demonstration check and reset procedure | CONFIRMED that no SLA applies (§8) |
| NFR-SCL-01 | Scalability | Module boundaries allow later separation | No module reads another module's tables | CONFIRMED direction (§6) |
| NFR-SEC-01 | Security | Encrypted transport when hosted | HTTP redirects to HTTPS | CONFIRMED §10 |
| NFR-SEC-02 | Security | Validation and authorisation on the server | Direct service calls that break each rule are refused | CONFIRMED §10 |
| NFR-SEC-03 | Security | No secrets in source control | Automated secret scan | CONFIRMED §10 |
| NFR-SEC-04 | Security | Known-vulnerable dependencies are identified | Dependency scan on each build; high findings reviewed | CONFIRMED §10 |
| NFR-PRV-01 | Privacy | Collect only the data needed | Every personal field appears with a reason in [security-privacy.md](../06-TECHNICAL-ARCHITECTURE/security-privacy.md) | CONFIRMED §10 |
| NFR-PRV-02 | Privacy | Demonstrations use synthetic data | Review of seed data before each demonstration | CONFIRMED §10 |
| NFR-ACC-01 | Accessibility | Design and test towards WCAG 2.2 AA | Automated scan plus keyboard and screen-reader pass on the POC journeys | RECOMMENDATION (Q-15) |
| NFR-MNT-01 | Maintainability | Module boundaries are checked automatically | Build fails if a module uses another's internals | RECOMMENDATION |
| NFR-MNT-02 | Maintainability | Another team can run the project from its documents | A developer outside the team completes setup unaided | RECOMMENDATION |
| NFR-USE-01 | Usability | First-time users can complete core tasks unaided | 5 participants attempt Journeys A, D and E; problems logged | RECOMMENDATION |
| NFR-CMP-01 | Compatibility | Current and previous major versions of Chrome, Edge, Safari and Firefox | Journeys A to F on each | RECOMMENDATION (Q-20) |
| NFR-MON-01 | Monitoring | The team can see whether the POC is healthy | Health check and error count available | RECOMMENDATION |
| NFR-AUD-01 | Auditability | Security-relevant actions are traceable | ADMIN-005 acceptance criteria | CONFIRMED §7, §10 |
| NFR-ERR-01 | Error handling | Errors are understandable and reveal nothing internal | Users see plain text and a reference; details stay in logs | RECOMMENDATION, from §10 |
| NFR-INT-01 | Data integrity | The database itself prevents duplicates and orphans | Repeating a request creates no duplicate proposal, application, reaction or connection | RECOMMENDATION |

Passing these checks does not make the POC production-ready or security-certified.
