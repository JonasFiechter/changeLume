# changeLume

**Illuminate every change. Control every release.**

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

- **Integration-first:** connect to existing engineering tools instead of replacing them.
- **Provider-independent:** keep integrations behind well-defined connector interfaces.
- **Auditable by design:** make approvals, actions, and outcomes traceable.
- **Human-controlled execution:** use explicit gates and intervention points for operationally sensitive actions.
- **Incremental adoption:** allow teams to introduce changeLume without redesigning their delivery process.
- **Open source foundation:** build a useful self-hostable platform, with room for optional commercial services and enterprise capabilities.

## Planned technology direction

The initial technical direction is:

| Area | Candidate technology |
|---|---|
| Backend API | Python, Django, Django REST Framework |
| Background jobs | Celery |
| Database | PostgreSQL |
| Cache and broker | Redis |
| Frontend | React and TypeScript |
| Real-time updates | Server-Sent Events or WebSockets |
| Authentication | Keycloak / OpenID Connect |
| Containers | Docker |
| Deployment | Kubernetes |
| Observability | Prometheus and Grafana |
| Initial integration | GitLab |

These are proposed technologies, not a guarantee that every component is already implemented. The architecture may evolve as the project develops.

## High-level domain concepts

The initial domain model is expected to include:

- **ChangeRequest** — the change being proposed and managed.
- **ExecutionPlan** — the ordered plan for carrying out the change.
- **ExecutionStep** — an individual manual or automated action.
- **Approval** — a decision made by an authorized reviewer.
- **HealthCheck** — a validation of service or environment health.
- **Service** — an application or infrastructure component affected by changes.
- **Integration** — a connection to an external engineering or operations tool.
- **Evidence** — logs, outputs, links, and other records supporting the audit trail.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for the planned development milestones and goals.

The roadmap is directional and may change as the project is implemented and feedback is gathered.

## Getting started

The project is currently in its planning / early development stage. Setup instructions will be added as the initial application structure and development environment are established.

## Contributing

Contributions, ideas, and feedback will be welcome. Contribution guidelines, development setup, and coding standards will be documented as the repository takes shape.

## License

The project's open-source and commercial licensing strategy is still being finalized. A license will be added before the first public release. Until then, do not assume that the repository is available for unrestricted use, modification, or redistribution.

---

**changeLume** — *Illuminate every change. Control every release.*
