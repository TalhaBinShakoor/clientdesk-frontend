# ClientDesk Case Study

## Executive Summary

ClientDesk is a production-deployed client portal for freelancers, agencies, and small service businesses. It brings client records, incoming work requests, delivery tasks, collaboration, attachments, quotes, and AI-assisted communication into one role-aware workspace.

The project was built as a realistic SaaS MVP rather than a disconnected feature demo. Its frontend, backend, database, attachment storage, security controls, automated verification, and cloud deployment work together through a public production environment.

[Open the stable ClientDesk demo](https://clientdesk-omega.vercel.app)

Role-specific credentials are supplied privately on request and are never published. The portfolio environment contains fictional data only.

## The Business Problem

Small service teams often coordinate work across spreadsheets, inboxes, chat threads, file-sharing services, and separate quoting tools. That fragmentation makes it difficult to answer basic operational questions:

- What has each client requested?
- Which work is urgent or overdue?
- Who is responsible for the next delivery step?
- What decisions, comments, and files belong to a request?
- Which commercial proposal is connected to the work?
- What can a client see or change compared with the delivery team?

ClientDesk creates a single source of truth for those workflows while preserving different responsibilities for administrators, team members, and clients.

## Target Users

### Freelancers and Agencies

Service providers can centralize client records, triage incoming requests, organize tasks, retain delivery context, share files, and prepare quotes without forcing clients into internal project-management tools.

### Delivery Teams

Team members can manage day-to-day work and communication while destructive actions remain restricted to administrators.

### Clients

Clients receive a focused portal for submitting requests, following progress, collaborating on authorized work, downloading shared files, and reviewing task and quote details.

## Product Workflow

1. A CLIENT submits a work request with a requested priority and requested due date.
2. The backend enforces an initial `NEW` status regardless of the submitted payload.
3. ADMIN or TEAM_MEMBER users triage the request and create delivery tasks.
4. Authorized users collaborate through comments, request activity, and authenticated attachments.
5. The delivery team creates quotes linked to clients and, where appropriate, specific work requests.
6. ADMIN and TEAM_MEMBER users can summarize request context or draft a client reply with visible AI-source information.

![ClientDesk client request intake](screenshots/client-request-intake.png)

## Role-Aware Product Design

ClientDesk supports three distinct experiences rather than relying on one interface with cosmetic permission changes.

### ADMIN

- Manages clients, requests, tasks, and quotes
- Uses the assistant and collaboration tools
- Performs supported destructive actions
- Reviews workspace-wide dashboard metrics

### TEAM_MEMBER

- Creates and updates clients, requests, tasks, and quotes
- Uses comments, attachments, and the assistant
- Coordinates delivery without delete access

### CLIENT

- Accesses only records associated with the assigned client account
- Submits requests that always begin as `NEW`
- Provides requested priority and due date values for team review
- Collaborates on authorized requests and tasks
- Views task and quote details in explicit read-only states
- Cannot access the AI assistant or destructive actions

Authorization is enforced by the backend. Frontend visibility and disabled states communicate permissions but are not treated as the security boundary.

## Production Architecture

```text
Browser
  → Angular frontend on Vercel
  → same-origin /api/* rewrite
  → Spring Boot backend on Render
  → Neon PostgreSQL 16
  → Cloudinary authenticated raw assets
```

The browser calls relative `/api/*` paths. Locally, Angular proxies those calls to the backend on port 8080. In production, Vercel rewrites them to Render. This keeps browser requests same-origin while the deployed services remain independently hosted.

## Technology Stack

### Frontend

- Angular 22 and TypeScript 6
- Standalone components, signals, and computed state
- Angular Router, RxJS, SCSS, and Vitest
- Vercel deployment and browser-security headers

### Backend

- Java 21 and Spring Boot 3.5
- Spring Security, Spring Data JPA, Hibernate, and validation
- PostgreSQL 16 and Flyway migrations
- Maven, JUnit, and Spring Security Test
- Render container deployment

### Managed Services

- Neon PostgreSQL 16
- Cloudinary authenticated raw assets
- Optional OpenAI provider with deterministic local fallback
- GitHub Actions, CodeQL, Gitleaks, Dependabot, and dependency review

## Key Engineering Challenges

### Enforcing Real Authorization Boundaries

The challenge was not merely hiding buttons. Requests and records needed server-side organization scoping, CLIENT-to-client assignment checks, role-specific write permissions, and protection against cross-organization identifier guessing.

The solution combines deny-by-default Spring Security routes with service-layer object access checks and scoped repository queries. Inaccessible records return not-found responses where appropriate to avoid confirming that another tenant's record exists.

### Building Safe Client Request Intake

CLIENT users need to express urgency and desired timing without controlling the team's internal workflow state.

The interface labels priority and due date as requested values, while the backend unconditionally assigns `NEW` to CLIENT-created requests. ADMIN and TEAM_MEMBER users retain responsibility for later triage and status changes.

### Maintaining Private Attachment Delivery

Production attachments could not rely on Render's ephemeral filesystem or public asset URLs.

ClientDesk uses authenticated Cloudinary raw assets in production and local storage for development. Uploads are authorized and validated by extension, MIME type, signature, size, request quota, and organization quota. Downloads are forced, non-cacheable, and protected by record access rules. Cleanup coordinates database and storage changes.

### Making AI Optional and Demonstrable

A public portfolio should not require a live paid AI provider to demonstrate its workflow.

ClientDesk supports bounded OpenAI calls with timeouts, response limits, `store: false`, and per-user and per-organization rate limits. When paid AI is disabled or the provider cannot supply a usable response, the application uses a deterministic local generator and returns explicit source metadata.

![ClientDesk AI-assisted request workspace](screenshots/admin-request-workspace.png)

The current public environment intentionally reports **Local fallback**. That is a safe configuration state, not a hidden failure.

## Security Approach

The portfolio MVP includes:

- BCrypt password hashing
- Server-side sessions and cookie-only tracking
- `HttpOnly`, `Secure`, and `SameSite=Lax` production cookies
- CSRF protection for state-changing requests
- Session rotation after login and invalidation on logout
- Exact-origin credentialed CORS
- Deny-by-default route authorization
- Organization and assigned-client object scoping
- Bounded validation, pagination, uploads, and request sizes
- Login, write, upload, download, and AI rate limits
- Safe centralized API errors
- Structured security events with sensitive-data exclusions
- Production startup guards for unsafe configuration
- Vercel Content Security Policy and related browser headers

This was a targeted engineering effort, not an independent audit or formal security certification. Provider backups, restore evidence, alert delivery, and external security testing remain operator-owned assurance activities.

## Delivery and Commercial Workflows

The four-state task board gives delivery teams a compact view of work that is to do, in progress, blocked, or complete.

![ClientDesk team task board](screenshots/team-task-board.png)

Quote records connect commercial context with clients and optional work requests. Line totals, subtotal, tax, and total are calculated by the backend rather than trusted from the browser.

![ClientDesk quote management](screenshots/admin-quote-management.png)

## Deployment and Automation

The backend is packaged with a multi-stage Java 21 container build and runs as a non-root user on Render. Neon hosts PostgreSQL, Cloudinary stores authenticated attachments, and Vercel serves Angular with same-origin API rewrites and restrictive browser headers.

Both repositories use GitHub Actions for automated verification and security checks, including:

- Backend tests against PostgreSQL
- Frontend tests and production build
- Production dependency audit
- Dependency review
- Gitleaks full-history secret scanning
- CodeQL security analysis
- Dependabot updates

## Verification Results

The production application was packaged after the following final pre-packaging verification results:

- Backend suite: **99/99 tests passed**
- Frontend suite: **14/14 tests passed**
- Frontend optimized production build: **passed**
- GitHub Actions for the deployed backend and frontend revisions: **passed**
- Stable-domain QA for ADMIN, TEAM_MEMBER, and CLIENT: **passed**

These results describe the deployed application revisions before the documentation-only portfolio changes. Documentation edits did not modify runtime behavior.

## Portfolio Outcome

ClientDesk demonstrates the ability to take a business workflow from product framing through full-stack implementation and public deployment. The finished project combines:

- A client-facing business problem
- Role-aware UX and enforced backend authorization
- Relational data modeling and migrations
- File and AI integrations with safe fallbacks
- Cloud infrastructure and operational documentation
- Automated tests and security tooling
- Production QA and presentation-ready sample data

![ClientDesk portfolio dashboard](screenshots/admin-dashboard.png)

## Known Limitations

- Render free-tier cold starts can delay the first request.
- Production currently uses the deterministic local AI fallback.
- Mobile navigation and header presentation need further refinement before being presented as fully optimized.
- Task assignees are text values rather than validated organization-user references.
- Sessions and abuse-control state are local to one backend instance.
- Attachments do not yet have antivirus scanning or content disarm.
- MFA and password recovery flows are not implemented.

## Future Improvements

- Organization-user assignment and invitation flows
- Refined mobile navigation and header behavior
- Shared session and abuse-control storage
- MFA and password lifecycle flows
- Attachment malware scanning and lifecycle policies
- Centralized audit storage and operational alerting
- Email notifications and client approval workflows
- PDF quote export
- Advanced reporting, calendar, payment, and real-time collaboration integrations
