# ClientDesk Frontend

**Related repository:** [ClientDesk Backend](https://github.com/TalhaBinShakoor/clientdesk-backend)

ClientDesk is a production-deployed client portal for freelancers, agencies, and small service businesses. It centralizes client records, incoming work requests, delivery tasks, collaboration, files, quotes, and AI-assisted communication in one role-aware workspace.

The Angular frontend presents tailored ADMIN, TEAM_MEMBER, and CLIENT experiences while routing production API traffic through a same-origin Vercel rewrite to the Spring Boot backend.

## Live Application

[Open ClientDesk](https://clientdesk-omega.vercel.app)

The backend runs on Render's free service tier. The first request after inactivity may take longer while the service wakes up.

### Demo Access

ClientDesk uses separate portfolio accounts for the ADMIN, TEAM_MEMBER, and CLIENT roles. Demo credentials are supplied privately on request and are never published in the repository.

Do not enter real client, personal, or confidential information into the public portfolio environment.

## Product Overview

Service businesses often manage clients, requests, delivery work, files, commercial records, and communication across disconnected tools. ClientDesk brings those workflows into one secure workspace:

1. A client submits a work request.
2. The delivery team reviews its requested priority and due date.
3. Admins and team members organize delivery tasks.
4. Participants collaborate through comments, activity history, and attachments.
5. The team prepares quotes and uses the assistant to summarize context or draft a reply.
6. Each role sees only the records and actions it is authorized to access.

[Read the full ClientDesk case study](docs/CASE_STUDY.md)

## Screenshots

### Portfolio Dashboard

![ClientDesk admin dashboard](docs/screenshots/admin-dashboard.png)

### AI-Assisted Request Workspace

![ClientDesk request summary and drafted reply](docs/screenshots/admin-request-workspace.png)

The production assistant currently displays **Local fallback**. This is an intentional configuration state that keeps the demonstration available without external AI spending.

### Team Delivery Board

![ClientDesk team task board](docs/screenshots/team-task-board.png)

### Quote Management

![ClientDesk quote management](docs/screenshots/admin-quote-management.png)

### Client Request Intake

![ClientDesk client request intake](docs/screenshots/client-request-intake.png)

## Core Features

- Role-aware session authentication
- Client CRM records
- Client work-request intake and tracking
- Status, priority, client, request, and assignee filters
- Four-state delivery task board
- Request and task comments
- Request activity timeline
- Authenticated request attachments
- Quote management with calculated line-item totals
- AI-assisted request summaries and drafted replies
- Visible OpenAI versus local-fallback source labels
- Dashboard metrics for active clients, open requests, urgent work, and overdue tasks
- Loading, validation, empty, error, confirmation, and read-only states

## Roles and Permissions

| Capability | ADMIN | TEAM_MEMBER | CLIENT |
| --- | --- | --- | --- |
| View authorized business records | Yes | Yes | Assigned client only |
| Create and update clients | Yes | Yes | No |
| Submit work requests | Yes | Yes | Yes |
| Manage request status | Yes | Yes | No |
| Create and update delivery tasks | Yes | Yes | No |
| View task details | Yes | Yes | Read-only |
| Create and update quotes | Yes | Yes | No |
| View quote details | Yes | Yes | Read-only |
| Add comments and request attachments | Yes | Yes | Authorized records |
| Use the AI assistant | Yes | Yes | No |
| Delete supported business records | Yes | No | No |

CLIENT-created requests always start as `NEW`. Client-entered priority and due date values are presented as requested values for team review.

Authorization is enforced by the backend; frontend controls are not treated as the security boundary.

## Production Architecture

```text
Browser
  → Angular frontend on Vercel
  → same-origin /api/* rewrite
  → Spring Boot backend on Render
  → Neon PostgreSQL 16
  → Cloudinary authenticated raw assets
```

The frontend uses relative `/api` URLs in every environment:

- Local development proxies `/api/*` to `http://localhost:8080`.
- Production rewrites `/api/*` to the Render backend.
- Session cookies and CSRF requests remain same-origin from the browser's perspective.

## Frontend Technology

- Angular 22
- TypeScript 6
- Standalone components
- Angular signals and computed state
- Angular Router
- RxJS
- SCSS
- Vitest
- npm
- Vercel

## Security and UX Notes

- Authentication uses server-side sessions rather than browser-stored bearer tokens.
- Mutating requests include CSRF protection.
- Unauthorized responses clear local authentication state.
- Role-aware controls reflect backend permissions.
- CLIENT task and quote experiences use explicit read-only states.
- Destructive actions use application confirmation dialogs.
- Modal dialogs lock background scrolling.
- Production responses use restrictive browser-security headers.
- No passwords, API keys, session identifiers, or secret values belong in frontend source code.

See the backend repository for server authorization, rate limiting, attachment validation, AI safety controls, and production operations.

## Local Development

### Prerequisites

- Node.js 24
- npm 11
- The ClientDesk backend running on `http://localhost:8080`

### Install Dependencies

```bash
npm ci
```

### Start the Development Server

```bash
npm start
```

Open:

```text
http://localhost:4200
```

The Angular development server uses `proxy.conf.json` to forward `/api/*` requests to the local backend.

## Verification

Run the frontend test suite:

```bash
npm test -- --watch=false
```

Create the optimized production bundle:

```bash
npm run build
```

GitHub Actions also runs:

- Frontend tests
- Production build
- Production dependency audit
- Dependency review
- Gitleaks secret scanning
- CodeQL analysis

## Deployment

Vercel builds the application with:

```bash
npm run build
```

Production output:

```text
dist/clientdesk-frontend/browser
```

`vercel.mjs` defines:

- Angular build configuration
- Same-origin backend rewrites
- SPA route fallback
- Cache prevention for API responses
- Content Security Policy
- HSTS
- Frame denial
- MIME-sniffing protection
- Referrer and permissions policies

Only the stable production URL should be used for demonstrations and portfolio links.

## Known Limitations

- Render free-tier cold starts can delay the first backend request.
- Production currently uses the deterministic local assistant fallback.
- Mobile navigation and header presentation need additional refinement before being presented as fully optimized.
- Task assignees are currently text values rather than validated organization-user references.
- Existing Angular component stylesheet-budget warnings are non-blocking.

## Future Improvements

- Organization-user task assignment
- Refined mobile navigation and header behavior
- Email notifications
- Team invitations
- Client approval workflows
- Shared session and rate-limit storage for horizontal scaling
- Attachment malware scanning
- PDF quote export
- Advanced reporting
- Calendar and payment integrations

## Related Backend

The ClientDesk backend is a Java 21 and Spring Boot application responsible for authentication, authorization, business rules, PostgreSQL persistence, attachments, AI integration, security controls, and production operations.
