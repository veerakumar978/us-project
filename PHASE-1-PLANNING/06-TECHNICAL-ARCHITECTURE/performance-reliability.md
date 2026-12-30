# Performance and Reliability Recommendations

Proposed targets are in [non-functional-requirements.md](../01-PROJECT-REQUIREMENTS/non-functional-requirements.md). They need client review and are not guarantees.

| ID | Topic | POC recommendation | When to do more |
|---|---|---|---|
| PRF-01 | API efficiency | Send only fields the screen needs; get list and author data together | A page needs more than about four requests |
| PRF-02 | Queries | Add the indexes in [database-design.md](database-design.md); check for repeated queries per row | A query is slow with realistic data |
| PRF-03 | Pagination | 20 items by default, 50 maximum; cursor for feed and messages | – |
| PRF-04 | Search | PostgreSQL filters and text search | Large data, spelling tolerance or relevance ranking is needed |
| PRF-05 | Caching | Browser cache for versioned files; short cache for skills and categories | Measurements show repeated costly reads |
| PRF-06 | Images | Small bundled images with fixed dimensions | Uploads are approved |
| PRF-07 | Chat polling | 5 seconds when visible, stopped when hidden; ask only for newer messages | Many simultaneous conversations, or a real-time need |
| PRF-08 | Request limits | Sign-in, verification, messages, posts | Public access |
| PRF-09 | Loading | Placeholders; each dashboard block loads alone | – |

Private data is never stored in a shared cache.

## Reliability

| ID | Topic | Recommendation |
|---|---|---|
| REL-01 | Data integrity | One transaction for each business action; unique rules in the database |
| REL-02 | Repeated requests | Safe to retry without duplicates |
| REL-03 | Partial failure | One module's error does not remove the shell or other blocks |
| REL-04 | Retry | Automatic for reads only, with limits; the user chooses for writes |
| REL-05 | Health | One check for the application and database |
| REL-06 | Monitoring | Error rate, response time, database connections, failed sign-ins |
| REL-07 | Demo recovery | One documented command to reset data; tested before each demonstration |
| REL-08 | Backup | Seed scripts are enough for the POC; the MVP needs tested database backups |

## Scaling path

The application keeps no important data in its own memory (sessions are stored in the database), so more copies can run behind the load balancer. If use grows, a sensible order is: tune queries, add application copies, add a cache, move chat to real-time delivery, and only then consider separating a module. Each step should follow a measurement.

A light test with 10 simultaneous demo users is enough to check the POC. It is not evidence of production capacity.
