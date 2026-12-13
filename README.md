![changeLume Logo](./frontend/assets/logo.png)

**Manage changes with clarity and control.**

Change Management &amp; Execution Platform.

changeLume is an open-source Change Management and Execution Platform designed to help engineering teams plan, approve, execute, and audit changes across their software and infrastructure environments.

The goal is to connect change-management workflows with the tools engineers already use—such as GitLab, Jira, and monitoring platforms—so change requests are based on real engineering activity rather than manual copy-and-paste.

> **Project status:** Early development / planning. Features described below represent the project vision and may not yet be implemented.

## Why changeLume?

Changes to applications, databases, infrastructure, and security configuration can introduce operational risk. Teams need a consistent way to understand what is changing, who approved it, how it will be executed, and whether the environment remains healthy afterward.

changeLume aims to provide one place to coordinate that process, with traceability from the original engineering work through execution and post-change validation.

## Main features

### Change request management

- Create and manage change requests through a centralized workflow.
- Capture the purpose, scope, risk, affected services, planned window, and implementation details.
- Generate or pre-fill change requests using information from connected engineering tools.
- Maintain a complete history of changes and their status.

### Reusable change templates

- Define templates for common change types, such as:
  - Application deployments
  - Database migrations
  - Infrastructure changes
  - Security and configuration changes
  - Certificate rotations
  - Emergency changes
- Standardize required information, approvals, execution steps, and validation checks for each type.

### Integrations

- Connect to source-control, issue-tracking, CI/CD, and observability tools.
- Start with GitLab and design a provider-independent connector layer for future integrations such as Jira and Taiga.
- Link change requests to issues, merge requests, commits, and pipeline executions.
- Keep integration-specific logic separate from the core change-management workflow.

### Approval workflows

- Configure approval requirements based on change type, risk, service, or environment.
- Record approvers, decisions, comments, and timestamps.
- Support clear visibility into pending, approved, rejected, and emergency changes.

### Execution plans

- Represent a change as an ordered plan of execution steps.
- Support manual and automated steps.
- Track step ownership, status, output, evidence, and timestamps.
- Include timeouts, retries, and explicit checkpoints.
- Pause execution when a required approval or validation is missing.

### Health checks and execution gates

- Run basic checks before, during, and after a change.
- Support HTTP checks and extensible health-check integrations.
- Evaluate configurable conditions such as service availability, error rates, and latency.
- Pause a workflow or request human intervention when a health check fails.
- Keep rollback decisions explicit and auditable rather than automatically reverting production changes by default.

### Audit trail and evidence

- Record who requested, approved, and executed each change.
- Preserve execution results, validation outcomes, timestamps, and relevant evidence.
- Link changes to source issues, merge requests, commits, and CI/CD pipelines.
- Make deviations from the approved plan visible.

### Reporting and operational insights

- Track successful and failed changes.
- Measure change execution duration and approval lead time.
- Report emergency changes and rollback frequency.
- Help teams understand change failure trends and the services affected.

## Design principles


### Brand Colors

| Color | Name | CSS Variable | HEX |
|:---:|---|---|---|
| ![#F8FAFC](https://placehold.co/20x20/F8FAFC/F8FAFC.png) | Bright Snow | `--color-light` | `#F8FAFC` |
| ![#E2E8F0](https://placehold.co/20x20/E2E8F0/E2E8F0.png) | Alice Blue | `--color-background-alt` | `#E2E8F0` |
| ![#BAE6FD](https://placehold.co/20x20/BAE6FD/BAE6FD.png) | Icy Snow | `--color-secondary` | `#BAE6FD` |
| ![#0369A1](https://placehold.co/20x20/0369A1/0369A1.png) | Cornflower Ocean | `--color-primary` | `#0369A1` |

### Semantic Colors

| Color | Name | CSS Variable | HEX | Usage |
|:---:|---|---|---|---|
| 🟢 | Success | `--color-success` | `#25D867` | Successful operations and confirmations |
| 🟠 | Warning | `--color-warning` | `#E2A25A` | Warnings and attention-required states |
| 🔴 | Danger | `--color-danger` | `#DC2626` | Errors and destructive actions |
| 🔵 | Info | `--color-info` | `#2563EB` | Informational messages and notifications |

## Typography

The application uses two font families to establish a consistent visual hierarchy.

### Headings

**Manrope**

- CSS Variable: `--font-heading`
- Font Family: `"Manrope", sans-serif`
- Usage: Page titles, section headings, dashboard headings and important labels.

### Body Text

**Inter**

- CSS Variable: `--font-sans`
- Font Family: `"Inter", sans-serif`
- Usage: General text, descriptions, forms, tables, buttons and navigation.

## Contributing

Contributions are welcome. To keep code style, static types, and tests consistent across the backend and frontend, run the unified check script before opening a pull request:

```bash
./test.sh           # Run all backend & frontend linters, typecheckers, and tests
./test.sh backend   # Run only backend checks
./test.sh frontend  # Run only frontend checks
```

### Tooling stack

- **Backend (Python / FastAPI)** configured in [backend/pyproject.toml](./backend/pyproject.toml):
  - **Linter & Formatter**: `ruff check .` and `ruff format --check .`
  - **Typechecker**: `mypy .` (strict mode with `pydantic.mypy`)
  - **Tests**: `pytest`
- **Frontend (Angular / TypeScript)** configured in [frontend/eslint.config.js](./frontend/eslint.config.js) and [frontend/tsconfig.json](./frontend/tsconfig.json):
  - **Linter**: `npm run lint` (`eslint` + `angular-eslint` for TypeScript and HTML templates)
  - **Typechecker**: `npm run typecheck` (`ngc --noEmit` + `tsc --noEmit` in strict mode)
  - **Formatter**: `npm run format` / `npm run format:check` (`prettier`)
  - **Tests**: `npm test -- --watch=false` (`vitest`)

### Database migrations

The backend uses **SQLAlchemy 2.0** for database access and **Alembic** for database schema migrations.

All migration commands should be executed from the repository root.

#### Creating a migration

After modifying or adding SQLAlchemy models, generate a migration using:

```bash
alembic -c backend/alembic.ini revision --autogenerate -m "describe the schema change"
```

Alembic compares the SQLAlchemy metadata with the current database schema and generates a migration file inside `backend/migrations/versions/`.

**Always review autogenerated migrations before applying them.** Autogeneration is not perfect and may require manual adjustments, especially for column renames, data migrations, constraints, and indexes.

#### Applying migrations

Apply all pending migrations:

```bash
alembic -c backend/alembic.ini upgrade head
```

#### Inspecting migration history

Check the current database revision:

```bash
alembic -c backend/alembic.ini current
```

List available migration heads:

```bash
alembic -c backend/alembic.ini heads
```

Display the migration history:

```bash
alembic -c backend/alembic.ini history
```

#### Rolling back migrations

Revert the most recently applied migration:

```bash
alembic -c backend/alembic.ini downgrade -1
```

Return to the initial database state:

```bash
alembic -c backend/alembic.ini downgrade base
```

**Warning:** Downgrading can remove tables, columns, or data. Review the migration's downgrade operations before executing these commands.

#### Database configuration

The default database connection is configured in `backend/alembic.ini`.

To use another database, set the `DATABASE_URL` environment variable before executing Alembic commands:

```bash
DATABASE_URL="<your-database-url>" alembic -c backend/alembic.ini upgrade head
```

The Alembic environment must be configured to read `DATABASE_URL` from the environment.

For local development, SQLite can be used as the default database. PostgreSQL is intended for production deployments.

#### Migration best practices

- Commit migration files alongside the model changes that generated them.
- Review autogenerated migrations before applying them.
- Apply pending migrations before starting the application in a new environment.
- Avoid modifying migrations that have already been applied to shared environments.
- Use explicit database configuration to avoid accidentally migrating the wrong database.

**changeLume** — *Illuminate every change. Control every release.*