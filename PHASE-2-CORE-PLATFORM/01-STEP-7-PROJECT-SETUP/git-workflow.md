# Git Workflow

`main` should always work. Every change is made on a short branch and reviewed before merging.

| Branch | Use |
|---|---|
| `main` | Reviewed, working code |
| `feature/<name>` | New work, for example `feature/step-8-identity` |
| `bugfix/<name>` | Corrections |
| `hotfix/<name>` | Urgent corrections after a release |

`develop` is not used. It adds a second merge without a benefit for a small team. Reconsider it if several releases must be maintained.

## Before opening a pull request

1. `npm run backend:check` and `npm run frontend:check` pass.
2. Behaviour changes have tests and updated documents.
3. The description gives the requirement ID, the change and how it was tested.
4. No `.env`, password, key, build folder or personal data is included.
5. Another person reviews it. Security and database changes need particular care.

Commit messages use a short type: `feat`, `fix`, `docs`, `test`, `chore`. Keep backend and frontend commits separate where practical.

Automated checks on GitHub are not configured yet, because nothing has been pushed. They should run the same commands.
