# Shelter Check — Winter Hacks project plan

Prepared on 12 December 2026. This is a planning document. Project implementation begins when the hackathon opens.

## Product decision

Build a mobile-first web app for volunteers maintaining outdoor shelters for community dogs and cats. Make it installable as a progressive web app (PWA) if the core workflow is complete. People should be able to open a shared link on their phone and immediately understand which shelter needs attention.

The working name is **Shelter Check**. The pitch is **“Help a neighbourhood volunteer group keep animal shelters checked, dry, and covered through winter.”**

This plan assumes a solo builder or a small team with basic JavaScript knowledge. It focuses on one campus or neighbourhood. The name, scope, and stack are proposed choices that can change after talking to volunteers.

| Format | Assessment for this project |
| --- | --- |
| Mobile-first web app | Recommended. Easy to share, test on phones, and demonstrate. One interface can serve volunteers and coordinators. |
| Installable PWA | A useful enhancement after the main workflow works. Add a manifest and app icons. Treat offline writes as a separate feature. |
| Native Android/iOS app | Adds packaging and distribution work within a short event. Consider later if volunteers need deeper device integration. |
| Gamified app | Use a small shared progress indicator if testing shows it helps. Keep reporting and completing visits central. |
| Game | A winter animal-care game could fit the theme, but it would serve an educational purpose rather than this volunteer coordination goal. |

## The problem and the user

A volunteer group looks after several outdoor animal shelters. Messages about damaged shelters, wet bedding, completed checks, and planned visits get scattered across conversations. A coordinator needs to know what was observed, when it was observed, and who is handling it.

The primary user is a volunteer with limited time before an evening round. A coordinator adds shelter locations and reviews unresolved reports.

Validate these assumptions before committing to the workflow. Ask one or two local feeders or campus volunteers how they handled their last winter round, which information they missed, and how they told the next person a visit was complete. Record their actual answers and obtain permission before quoting them in the submission.

## The experience to build

1. A volunteer opens the dashboard and sees shelters with reported problems and overdue checks.
2. Each shelter displays its latest observation, the time of that observation, and any active volunteer assignment.
3. The volunteer opens a shelter, reads the access instructions, and claims a visit.
4. Other volunteers see that someone has accepted it.
5. After visiting, the volunteer records what they observed and what they did. An optional photo supports the update.
6. The dashboard updates. Any unresolved issue remains visible even when the visit itself is complete.

Example demo data can include three fictional shelters. One has a recent dry observation, one has a reported bedding problem, and one has an overdue check. Label these as demonstration records.

## Minimum version

| Feature | Completion condition |
| --- | --- |
| Sign-in | Volunteers can sign in and the server identifies who is making an update. |
| Shelter dashboard | Shows shelter name, locality, latest observation time, unresolved issue, and assignment. |
| Shelter details | Shows observations in order and basic location/access information. |
| Claim a visit | Only one active volunteer can claim a shelter at a time, including simultaneous attempts. |
| Submit an observation | A volunteer records observed condition and actions taken. A successful submission appears after a page refresh. |
| Release an assignment | A volunteer can give up their visit and make it available again. |
| Coordinator controls | A coordinator can add/edit shelter records and release abandoned assignments. |

Keep shelter condition, observation freshness, and assignment status as separate fields. Completing a visit does not automatically resolve a damaged shelter. An old observation must retain its timestamp and acquire a “check overdue” label when appropriate.

Use a configurable review interval, initially 24 hours for demonstration. This is a product assumption to validate with volunteers, not an animal welfare standard. Sort reported unresolved problems first, then overdue checks, then recently checked shelters. Show the reason beside every priority label.

## Features to add only after the minimum version works

Choose at most one substantial enhancement for the hackathon.

- **QR check-in.** A QR code opens the corresponding shelter page. This makes a short, clear phone demonstration.
- **Photo history.** Volunteers compare recent observations. Keep photos private to the group and use authenticated access.
- **Shared daily progress.** Show how many planned checks the group completed and which remain open. Count unique shelter checks rather than repeated submissions.
- **Map view.** Add it if volunteers say finding shelters is a real difficulty. The list view remains the main queue.

For gamification, start with shared progress and a simple thank-you after a completed check. Test whether this improves participation. Individual points, streaks, and leaderboards add incentive design and duplicate-reporting problems that need more time to evaluate.

AI is optional. The proposed prioritisation uses visible rules. A later language feature could turn a volunteer's voice note into a draft observation that they review before saving.

## Proposed implementation

Use React with TypeScript and a mobile layout. Host the frontend on AWS Amplify Hosting. Use Amazon Cognito for sign-in, API Gateway for the HTTP API, AWS Lambda for business logic, and DynamoDB for records. Add S3 if photo uploads make the final scope.

```mermaid
flowchart LR
    A[Volunteer phone browser] --> B[React app on Amplify Hosting]
    B --> C[Cognito sign-in]
    B --> D[API Gateway]
    D --> E[Lambda]
    E --> F[DynamoDB]
    E -. optional photo access .-> G[S3]
```

This is a proposed architecture, not a deployed system. Use the language and frontend framework the team already knows if that saves learning time. Prefer a simple documented setup for the event, with reusable deployment configuration if time permits.

### Records and operations

| Record | Important information |
| --- | --- |
| Shelter | ID, name, locality, access notes, coordinator, latest observation, review interval, active assignment, version |
| Observation | ID, shelter ID, volunteer ID, observed time, submitted time, condition, unresolved issues, actions taken, optional photo reference |
| Assignment | Shelter ID, volunteer ID, claimed time, expiry time, state |

The API needs operations to list shelters, read a shelter, claim/release a visit, submit an observation, and manage shelter details. Derive the acting volunteer from the verified sign-in token. Enforce coordinator permissions on the server.

Use a DynamoDB conditional write to accept a claim only when no current assignment exists or the previous one has expired. A second claimant receives a clear “already claimed” message. Check expiry explicitly in application logic. A database cleanup mechanism should not determine whether a claim is currently valid.

Save the observation and update the shelter consistently, using a transaction where necessary. Give submissions a unique request ID so retrying after a slow connection does not create duplicate observations. Prevent an older update from silently replacing a newer shelter summary.

Keep exact locations and contact information within the volunteer group. Use fictional locations in the public demo unless the group approves publication. Keep credentials out of the public repository. If uploads are included, restrict file size/type and grant access through the backend.

## What to study beforehand

Use small, unrelated practice exercises before the event. Keep this project's code and project-specific assets for the build window. Study time estimates depend on existing experience.

| Topic | What you need to understand | Practice exercise | Suggested time |
| --- | --- | --- | --- |
| JavaScript/TypeScript and React | Components, forms, state, async requests, loading/error states | Build a small reading-list form | 3–5 hours |
| Git and GitHub | Commits, branches, merging, public repo hygiene | Create and merge a practice change | 1 hour |
| AWS fundamentals | Regions, IAM roles, credentials, service permissions, costs | Explore a separate tutorial account setup and billing controls | 1–2 hours |
| Lambda and API Gateway | Request validation, responses, logs, browser CORS | Deploy a small greeting endpoint and call it from a browser | 2–3 hours |
| DynamoDB | Keys, reads/writes, conditional updates, transactions | Make a practice booking where only one user can reserve a seat | 2–3 hours |
| Cognito | Sign-in tokens and API authorisation | Complete a sample authentication tutorial | 2–3 hours |
| Hosting and debugging | Deployment, environment variables, browser network panel, CloudWatch logs | Deploy the unrelated practice frontend | 1–2 hours |
| Optional S3 | Private objects, temporary upload/download access | Upload a sample image in a tutorial | 1 hour |

If time is tight, prioritise one browser-to-API-to-database round trip, authentication, and the conditional booking exercise. Those cover the main technical risks in this app.

Official starting points include [AWS getting started](https://aws.amazon.com/getting-started/), [AWS workshops](https://workshops.aws/), [React Learn](https://react.dev/learn), and the [AWS documentation index](https://docs.aws.amazon.com/). Consult the current documentation for the SDK and deployment approach you choose.

### Preparation schedule

- **12 December.** Confirm student verification and teammates. Review the brief. Identify a volunteer group to interview.
- **13 December.** Discuss the workflow with volunteers and practise React forms and Git.
- **14 December.** Practise API Gateway, Lambda, and DynamoDB using an unrelated example.
- **15 December.** Practise authentication, conditional writes, and deployment.
- **16 December.** Finalise the written scope, assign roles, and rehearse explaining the problem. Confirm account access and budget visibility.

## Execution during the event

The published window is 17 December 2026 at 8 AM IST through midnight at the end of 20 December. This spans four calendar days, approximately 88 hours. The theme and judging include seasonal usefulness, AWS use, usability, execution, and the demo. [Event overview](https://www.wemakedevs.org/aws/winter)

| Day | Work | Exit condition |
| --- | --- | --- |
| Thursday, 17 December | Create project repo after opening. Build app shell, deploy frontend, configure sign-in, create shelter data and list API. | A signed-in user sees data fetched from AWS on a deployed page. |
| Friday, 18 December | Build shelter details, atomic claim/release, observation submission, and server permissions. | Two browser sessions complete the main workflow without duplicate claims. |
| Saturday, 19 December | Handle retries and overdue checks. Improve phone usability. Test with a volunteer if available. Add one enhancement if the core is stable. | The complete demonstration works on a phone and handles a failed request clearly. |
| Sunday, 20 December | Fix concrete issues, record the demo, finish README/writeup, verify public links, and submit. | Submit by a personal target of 8 PM IST, leaving a buffer before the official midnight deadline. |

If working solo, choose text observations and a list-first interface. If working in a pair, split frontend/user testing and backend/deployment, then integrate daily. With three or four members, assign someone to authentication/data correctness and someone to usability/demo, while keeping everyone involved in integration.

## Checks that matter

- Two people claim the same shelter simultaneously. Exactly one succeeds.
- A user retries a completed submission after a connection problem. The observation appears once.
- An old observation remains dated and displays as overdue after the configured interval.
- A volunteer records a visit with an unresolved problem. The problem stays visible.
- A volunteer releases a claim. Another volunteer can accept it.
- An unsigned-in user or ordinary volunteer cannot perform coordinator actions.
- Refreshing the page preserves saved changes. Failed saves never show a success message.
- Buttons, forms, loading states, and errors are usable on a phone.

## How to make the entry convincing

Show a real coordination problem learned from a volunteer, a completed workflow, and one difficult case handled correctly. The simultaneous claim scenario demonstrates engineering depth. Timestamped observations and unresolved issues demonstrate thoughtful product design.

If a volunteer tests it, report the number of testers, the task they attempted, and what you changed. Measure whether someone can find an unchecked shelter and claim a visit without help. Treat any claimed reduction in wasted journeys or improvement in animal welfare as unmeasured until a real deployment provides evidence. These choices support a clear submission, but cannot predict judging outcomes.

### Demo outline, targeting 2 minutes 45 seconds

| Time | Content |
| --- | --- |
| 0–20 seconds | Introduce the volunteer and the winter coordination problem. |
| 20–50 seconds | Show the three shelters and explain why one needs attention first. |
| 50–90 seconds | Claim a visit and demonstrate the second user being prevented from taking the same assignment. |
| 90–120 seconds | Submit an observation and show the updated dashboard, including any unresolved issue. |
| 120–150 seconds | Show the AWS architecture and a real backend operation or log supporting the demonstrated flow. |
| 150–165 seconds | State testing feedback and the next pilot step. |

## Submission and event requirements

Every participant needs eligible student status and individual registration. Complete Builder Center verification before the event starts. Build new project work during the event. Submit a public repository, a short writeup, and a YouTube demo under three minutes. Show actual AWS usage. Disclose AI coding tools and credit external work. Check the video while signed out. [Official rules](https://www.wemakedevs.org/aws/winter/rules)

The README should explain the problem, users, features, architecture, setup, demonstration data, known limits, credits, and AI tool use. Include the live app URL if deployed and the demo URL. Use a private method for sharing any test credentials required by reviewers.

Recheck the event page and submission form during the hackathon for announcements or changed details. This document is based on the public pages read on 12 December 2026.
