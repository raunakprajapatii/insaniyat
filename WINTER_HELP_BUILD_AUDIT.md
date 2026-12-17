# Insaniyat (इंसानियत) — build audit and execution plan

Prepared 12 December 2026, IST. Working name and architecture are proposed decisions. This document covers the newly selected people-and-animals concept and supersedes the earlier Shelter Check plan for implementation decisions.

## 1. Audit result

### Revised product direction, 16 December

**Proposed visual identity.** Pair warm cream with deep indigo. Use familiar landmarks and locality names in directions. Choose the regional language alongside English once the pilot city is selected.

This direction supersedes the earlier list-first home screen and the earlier decision to defer maps, photos and alerts. Every member starts as a volunteer and can post a need immediately. The home screen shows the city map, nearby requests and a **Post & alert** button.

1. A member or participating NGO describes the need, quantity, urgency and address, confirms permission to share where relevant, and can attach a photo. Offer a preview of what members will see.
2. Publishing creates one request, one map marker and an in-app alert for members in that city. Phone notifications are a proposed opt-in addition. Use an approximate public-facing pin for sensitive locations and share exact directions with the assigned volunteer.
3. Tapping a marker opens the request. A member offers a quantity or claims a task, then opens Google Maps for directions to the agreed meeting point.
4. An NGO can name a collection point and request supplies from many volunteers. Track pledged and received quantities separately. Close a drive when the NGO confirms receipt.

**Hackathon demo** — Show two fictional requests in the same city. Members can post individual needs for people or animals. Use a dog needing dry bedding for the first recorded example and an NGO blanket drive for the second. NGO verification and phone notification delivery remain open implementation decisions.

### Kickoff notes for 16 December

**Demo story.** At fictional Cedar Lane, a neighbour requests two blankets with permission to share the need. Two volunteers see the request. One claims it and delivers one blanket. The reporter can see who helped and reopen the request for the remaining blanket. A second fictional request for dry dog bedding uses the same workflow. Both examples are proposed demo scenarios.

**Decision to validate today.** Who actually knows when help has arrived? Ask a neighbourhood volunteer to walk through their last delivery. Ask how they found out someone had taken the job, who confirmed the handoff, and what happened if supplies fell short. Record their words with permission. Use the answers to choose the labels for the claim and confirmation buttons.

| Build order | What we should be able to demonstrate |
| --- | --- |
| Thursday morning, after check-in | On a phone, a reporter signs in, submits the Cedar Lane request, refreshes, and sees it returned from AWS. The list shows the locality and quantity. |
| Friday | Two volunteers try to claim the same request. Only one succeeds and can view delivery directions. The volunteer records one blanket delivered. The reporter can reopen the case with one still needed. |
| Saturday | A coordinator reviews a report with uncertain permission. A released claim becomes available again. Retry a delivery update after a dropped connection and verify it appears once in the history. Rehearse both categories on a phone. |
| Sunday | Record the working handoff and AWS evidence. Check the repository and video while signed out, then submit by the team's 20:00 IST target. |

**Scope choice.** Use text, a locality filter, and request history for the demo. Give sign-in, private directions, competing claims, and partial deliveries time before considering photos, maps, or notifications. A real pilot partner and its handoff process still need confirmation.

The concept has a direct winter use case. A neighbour reports a specific cold-weather need, a suitable volunteer accepts it, and the group tracks the outcome. The proposed entry is a mobile-first web app serving one neighbourhood, with separate people and animal categories.

Readiness is **planning complete, implementation pending**. The workspace currently contains planning documents. The participant's account status, team roster, AWS access, and local partners have not been verified. Eligibility remains subject to those checks and organiser decisions.

Today's work is planning. Implementation begins on **17 December 2026 at 08:00 IST**. The published close is midnight at the end of **20 December 2026**, equivalent to 21 December 00:00 IST. Use 20 December 20:00 IST as our internal submission target. [Event schedule](https://www.wemakedevs.org/aws/winter)

## 2. Official constraints and evidence

The following is a concise compliance register based on the official pages checked today. Recheck both at opening and before submission.

| Official requirement | Evidence we will retain | Current status |
| --- | --- | --- |
| Indian university students, age 18+, verified Builder Center enrollment | Each member confirms eligibility and verification | Unverified |
| Individual tour registration and event check-in | Each member confirms registration/check-in | Unverified |
| Team of 1–4, one team per person, one submission per team | Final roster and named submitter | Unverified |
| New implementation within the event window | Honest Git history and dated work log | Pending opening |
| AWS usage demonstrated | Working flow plus AWS evidence in video | Planned |
| Credit external work and permitted licences | Credits and dependency record | Planned |
| Disclose AI coding tools | Writeup disclosure | Planned |
| Public repo, short writeup, YouTube video under three minutes | Signed-out access checks | Pending |
| Submit before strict deadline and follow conduct rules | Submission receipt and team review | Pending |

Planning, learning, and practice are allowed before opening. Existing projects are ineligible. Naming AWS only in the writeup is insufficient. [Official rules](https://www.wemakedevs.org/aws/winter/rules)

The winter purpose will appear in the main workflow. The demo will show usefulness, usability, working execution, and the AWS contribution. These are the event's published judging areas. [Brief and judging](https://www.wemakedevs.org/aws/winter)

This plan uses the stricter explicit rules if promotional wording elsewhere differs. Record any subsequent organiser clarification with its date and source. Request clarification for a material conflict rather than assuming an exception.

## 3. Product and scope

**Working pitch** — Winter Help connects neighbours with specific cold-weather needs affecting people and community animals, and keeps each request accountable through acceptance, action, and follow-up.

**Target pilot** — Start with requests in one neighbourhood. Anyone can join the app, including locals and people from elsewhere who can offer help. Interview one human-support organisation and one animal-care group where possible. Record who is actually willing to receive referrals. Demo cases remain fictional until a real participant has agreed to a pilot.

**Format decision** — A responsive web app gives reporters and volunteers a shareable phone link. Use a readable list with locality filters for the first version. A map and installable PWA can follow once the main flow works. Keep large touch targets, short forms, visible timestamps, and explicit saving/error states.

**Initial categories**

| Category | Example requests | Volunteer matching |
| --- | --- | --- |
| People | A requested blanket, warm clothing, or contact with a local support service | Volunteers offering supplies or confirmed organisation referrals |
| Dogs and cats | Bedding replacement, an observed cold-weather concern, or a professional referral | Animal-care volunteers and confirmed welfare contacts |

Wildlife reports can be routed by a coordinator to a confirmed professional contact. Keep the first prototype's field response focused on people, dogs, and cats. Campus shelter placement requires institution-specific review before a real pilot. The app records approved resources and contacts supplied by partners.

## 4. Roles and screens

| Role | Permissions |
| --- | --- |
| Reporter | Create a request, see own requests, clarify details, confirm or dispute an outcome |
| Volunteer (any signed-in member) | Browse open requests, choose one they can help with, claim or release it, and record what they provided and what is still needed |
| Coordinator | Review reports, handle duplicates/disputes, maintain verified partner contacts |

The same account can report a need and volunteer. Signing up gives a member access to both actions immediately. Locality and offered help are optional filters. Coordinator permissions must be enforced by the backend.

Five core screens are sign-in, requests list, create request, request detail/history, and my assignments. A small coordinator view supports review and referral handling.

Public landing content explains the service. Detailed requests require sign-in. Show locality to the group, and reveal precise directions only to the assigned volunteer and coordinator. Human photos are optional. Prefer descriptions of requested assistance and avoid identifiable public imagery. A report records whether help was requested or permission to share was obtained. An uncertain report goes to coordinator review.

These privacy and role choices are our product decisions for sensitive reports. They are separate from hackathon entry requirements.

## 5. End-to-end workflow

1. Reporter signs in and selects people or animals.
2. Reporter selects a concrete need, locality, optional private directions, observation time, and optional supporting details.
3. The app suggests possible duplicates from recent reports in the locality. The reporter may update an existing case or explain a distinct need.
4. A valid request enters the queue. Reports needing clarification enter coordinator review.
5. Volunteers filter by locality, category, and the help they can offer. Priority displays the stated need and time, with a visible explanation.
6. A volunteer claims a request. The server accepts one active assignment and rejects simultaneous competing claims clearly.
7. The volunteer contacts the reporter through agreed contact details and records progress. A release or expired assignment returns the request to the queue.
8. The volunteer records the action and any remaining need. The case becomes awaiting confirmation.
9. The reporter or coordinator confirms closure or reopens it. Professional referrals close only after a recorded handoff/outcome, not merely after viewing a phone number.

```mermaid
stateDiagram-v2
    [*] --> Review: clarification needed
    [*] --> Open: valid request
    Review --> Open: approved
    Review --> Closed: duplicate or withdrawn
    Open --> Claimed: accepted
    Claimed --> Open: released or expired
    Claimed --> InProgress: action started
    InProgress --> AwaitingConfirmation: outcome submitted
    AwaitingConfirmation --> Closed: confirmed
    AwaitingConfirmation --> Open: remaining need
```

Store a closure reason, timestamps, and the actor for every transition. Offer coordinator cancellation from active states with an explanation. Use server time for assignment expiry. Expired work is reopened by the next relevant operation or a scheduled worker, with history retained.

## 6. Minimum build and priorities

| Priority | Deliverable | Acceptance condition |
| --- | --- | --- |
| Essential | Authentication and roles | Backend checks identity on protected operations |
| Essential | Create and browse requests | Requests persist and locality/category filters work |
| Essential | Request history | Reports show observation time, updates, and remaining needs |
| Essential | Claim/release/expiry | Two simultaneous claims yield one successful assignment |
| Essential | Outcome and confirmation | Recorded action and confirmed closure remain distinct |
| Essential | Coordinator review | Duplicate, sensitive, or disputed cases can be handled |
| Essential | Deployed AWS workflow | Real browser-to-backend updates survive refresh |
| Optional | Private photos | Access follows the request's permissions |
| Optional | Email notification | Messages go only to consenting test participants |
| Optional | Map/PWA | Added after essential acceptance checks pass |

Prioritise matching, reliable handoffs, and clear status. Money collection, medical assessment, weather-based health scoring, and individual leaderboards would expand the scope. Revisit them after a tested pilot. The prototype can show shared progress using confirmed completed requests without competitive scoring.

## 7. Proposed AWS architecture

Use React with TypeScript for the frontend. Proposed services are Amplify Hosting, Cognito, API Gateway, Lambda, and DynamoDB. Add S3 for optional private photos. Confirm current service configuration and SDK documentation during implementation.

```mermaid
flowchart LR
    A[Phone browser] --> B[React app on Amplify Hosting]
    B --> C[Cognito sign-in]
    B --> D[API Gateway with token authorisation]
    D --> E[Lambda validation and workflow]
    E --> F[DynamoDB requests and history]
    E -. optional private media .-> G[S3]
```

Use one AWS region and the team's eligible account. Prefer existing familiarity when choosing tooling. Capture deployment setup so teammates can reproduce the environment. Inspect available credits and configure billing alerts before deploying. Budget alerts provide visibility and do not enforce a hard spending cap.

### Data and API design to implement during the window

| Record | Fields to plan for |
| --- | --- |
| Profile | Authenticated user ID, roles, localities, offered help, notification preferences |
| Request | ID, category, need, locality, observation time, reporter ID, state, version, active assignment, remaining need |
| Private request details | Precise directions, consent notes, permitted contact details, access controls |
| Event | Request ID, event ID, actor ID, server timestamp, action, outcome |
| Partner | Organisation, service area, categories, verified contact, last confirmed date |

Plan APIs for create/list/read, claim/release, submit outcome, confirm/reopen, and coordinator review. Derive identity from the verified token. Validate state transitions and category/need combinations on the server. Read private details only through authorised endpoints and omit them from ordinary list responses.

Use conditional writes for claims, version checks for conflicting edits, and a transaction for state plus history changes. Give each mutation a request ID to make retries idempotent. Coordinate outcome submission and claim expiry so an expired volunteer cannot silently overwrite a new assignment. A client error should preserve entered details for retry.

## 8. Preparation before 17 December

- Confirm every participant's registration, age/student eligibility, verification, and check-in. Keep personal identity documents outside the repository.
- Learn the selected framework, HTTP requests, authentication, database conditional writes, and deployment through unrelated tutorial exercises.
- Confirm access to GitHub, AWS, and YouTube, plus the designated submitter.
- Interview potential users and agree on a small set of need categories and useful status labels.
- Finish written scope and screen descriptions. Keep project code, project-specific executable prototypes, and deployment for the opening window.

This planning gate follows the official event clock. At opening, re-read the rules and create the project repository with an honest initial commit. Record external starter sources if used. Preserve original timestamps and credit AI coding assistance.

## 9. Four-day execution

| Date | Work | Required result |
| --- | --- | --- |
| 17 December, after 08:00 IST | Recheck rules, create repo, deploy shell, connect auth/API/database, build request creation/list | A signed-in user creates and reads a real AWS-backed request |
| 18 December | Add detail/history, atomic claim/release, outcome and confirmation | Two sessions complete the main workflow |
| 19 December | Coordinator tools, private detail permissions, expiry/retries, phone usability, user feedback | Essential checks pass and a demo rehearsal works |
| 20 December | Fix failures, record video, complete writeup/credits, verify links and submit by internal 20:00 target | Submission receipt saved before official close |

For one builder, keep photos and notifications optional. In a pair, split frontend and backend with daily integration. A larger team can assign a member to user validation, permissions, and the recorded demo while integrating throughout.

## 10. Verification checklist

- [ ] Two sessions claim one request simultaneously. Only one succeeds.
- [ ] Repeating a successful mutation produces one result and one event.
- [ ] Expiry/release makes a request claimable again without losing history.
- [ ] A late outcome from an old assignment cannot overwrite a new assignment.
- [ ] Ordinary users cannot grant themselves coordinator privileges.
- [ ] Unassigned users cannot retrieve precise location/contact details through direct API calls.
- [ ] Optional media access follows the same restrictions.
- [ ] A reporter can leave a need unresolved after some assistance has been supplied.
- [ ] Network errors preserve the form and never show false success.
- [ ] Refreshing and signing back in preserve saved state.
- [ ] Demo works on a phone with legible controls and timestamps.
- [ ] Repo, logs, screenshots, and video contain fictional data or authorised information and no credentials.

## 11. Demo and submission audit

Target a 2 minute 45 second recording. Use two signed-in accounts and label both examples as fictional.

| Time | What viewers see |
| --- | --- |
| 0:00–0:15 | Introduce the city map and the two ways members can respond to winter needs. |
| 0:15–1:20 | A member spots wet bedding at a community dog shelter and posts a request for dry bedding. A second member sees the city alert, opens the pin, claims the visit and taps Directions. After the visit, the volunteer logs the delivery and the reporter confirms closure. |
| 1:20–2:20 | An NGO posts a drive for ten blankets at its collection point. A volunteer pledges two. Show zero received until the NGO confirms delivery, then show two received and eight still needed. Other volunteers can keep contributing. |
| 2:20–2:45 | Refresh the map to show the individual request has closed and the drive remains open. Show the corresponding saved records in AWS and name the proposed pilot area. |

Explain actual implemented behaviour accurately. Label demonstration records. Record feedback only when someone has really tested it. Keep numerical impact claims tied to observed data.

| Submission artefact | Final audit |
| --- | --- |
| Public repository | Accessible signed out, honest event history, reproducible setup, no secrets |
| Short writeup | Problem, users, solution, AWS role, limits, credits, AI tool disclosure |
| YouTube video | Public/unlisted, under three minutes, opens signed out, shows AWS and working flow |
| Form | Correct team, one submission, all required fields, submitted before close |
| Receipt | Save confirmation and submitted URLs |

Final gates are participant eligibility, actual implementation within the window, functional AWS evidence, working demo, and a completed submission. Record each as passed or pending. The current audit leaves participant eligibility, account access, and all implementation/submission gates pending.

## 12. Sources and unresolved decisions

- [Winter Hacks overview, schedule, brief, judging](https://www.wemakedevs.org/aws/winter)
- [Winter Hacks official rules](https://www.wemakedevs.org/aws/winter/rules)

Product decisions made for this plan are the working name Insaniyat, support for both people and animals, one-neighbourhood scope, mobile web format, and the proposed AWS stack. These are adjustable implementation choices. Participant verification, team size, existing technical skills, AWS account readiness, partner availability, and real pilot location still need confirmation. Planning can continue while those details are gathered.
