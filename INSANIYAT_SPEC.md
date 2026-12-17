# Insaniyat | Hackathon design specification

Planning edition · 16 December 2026 · Android app design | React Native, Expo and TypeScript

## 1. Product and event scope

Insaniyat helps neighbours act on winter needs affecting people and community animals. Everyone joins as a volunteer. One member can report a need this morning and answer someone else's request this evening. NGOs can ask many members to contribute to a single collection drive.

### Minimum demonstration

Use one Indian city, fictional records, two member sessions and one approved demo NGO representative. Show a city map, optional photo upload, a city alert feed, Google Maps directions, a completed individual request and a partially fulfilled NGO drive. Use recognisable landmarks and localities. Try cream surfaces and indigo controls, with text labels for every map status. Select the pilot city and regional language with the team.

### Event boundary

16 December is for planning, learning and unrelated practice. Begin project code, assets, repository and deployment on 17 December at 08:00 IST. Stop and submit by midnight at the end of 20 December IST. Use 20:00 IST on the 20th as the team's submission target. Confirm each participant's individual tour registration and student verification before opening, then check in. Teams have one to four eligible students aged 18 or older studying in India.

The submission needs a public repository, short writeup and public or unlisted YouTube demo under three minutes showing actual AWS use. Credit external assets and libraries, record licences and disclose AI coding tools. These designs describe intended behaviour. Deployment, partner participation and user testing remain unverified.

[Official event overview and schedule](https://www.wemakedevs.org/aws/winter) · [Official rules](https://www.wemakedevs.org/aws/winter/rules)

## 2. Member journey and screens

### Join and find needs

Install the demo APK on Android, launch Insaniyat, sign in, choose a city and arrive on the home map. Every member can report or respond immediately. Map markers and a readable list below the map represent the same published records. Filters cover people, animals and NGO drives. Each preview gives the need, locality, time and current status. Choosing a city manually also works when device location is unavailable.

### Post and alert

Tap Post & alert. Choose people or animals, describe what is needed, add quantity if relevant, observation time, city, locality, precise address or pin, landmark and optional photo. For a person, record permission to share the request and separately confirm permission for identifiable imagery. Preview the group-visible content and private directions. Submit once. Uncertain permission routes the report to coordinator review. Show the reporter its status and preserve their input on failure.

### Respond and follow through

A city member opens the in-app alert or marker. I can help reserves the visit. The assignee sees the agreed meeting point and can tap Directions to open Google Maps. If plans change, release the visit. After the visit, record the action, quantity delivered where applicable and remaining need. The reporter or coordinator confirms completion or reopens the case. A reopened request keeps its original history.

### Coordinate an NGO drive

An approved representative chooses Create drive, names one item and unit, sets the target, deadline and collection point, then previews and publishes. Members receive a city alert and can pledge units independently. Show open quantity, promised units awaiting delivery and units received. The representative confirms actual arrivals. Close a fulfilled drive or end it early with a recorded reason.

## 3. Use cases and acceptance examples

**UC01 · Join and discover.** Given a signed-in member with a selected city, opening Home shows that city's published pins and matching list. If the map fails, the list still opens details. An empty city offers Post & alert.

**UC02 · Report a need.** A member submits a fictional shelter's wet bedding report with a photo. Success creates one visible request and one alert. An uncertain human-consent report appears only to its author and coordinator pending review. A failed upload offers retry or explicit removal before posting.

**UC03 · Review and publish.** A coordinator checks a pending report, corrects or requests clarification, approves it, or closes it as a duplicate with a linked case and reason. Only approval makes the report visible on the city map and creates the publication alert.

**UC04 · Claim and navigate.** Two members claim the same open visit. Exactly one receives the assignment and private directions. The other sees the updated status. Release or expiry restores availability and removes the former assignee's access.

**UC05 · Confirm the outcome.** A volunteer logs one blanket against a request for two. The reporter sees one still needed and reopens the request. A subsequent delivery can complete it. Repeating a saved outcome leaves one history entry.

**UC06 · Publish a drive.** An approved NGO representative publishes a target of ten blankets. City members see its collection point and deadline. A regular member attempting to publish for that NGO receives a permission error.

**UC07 · Pledge and receive.** A member pledges two blankets. The screen shows two promised, zero received and eight available to pledge. When the NGO confirms one arrived, it shows one promised, one received and eight available. Cancelling the outstanding unit makes nine available.

**UC08 · End a drive.** Once ten have arrived, the NGO can confirm closure. At the deadline new pledges stop. The representative reconciles outstanding pledges and records any shortfall before closing. Closed drives retain their totals and history.

## 4. Business rules

**BR01 · Authority.** Membership enables posting, claiming and pledging. A coordinator approves NGO representatives and handles reviews and disputes. Only an authorised representative acts for that organisation. Scope every permission check to the relevant record and authenticated actor.

**BR02 · Visibility.** City members see need, locality, approximate pin and approved media. Exact directions and consent notes are private. Return precise directions only to the reporter, current assignee or coordinator. Keep consent notes limited to reporter and coordinator. NGOs explicitly designate their shared collection point. City alerts contain a short summary and link.

**BR03 · Photos.** Offer a photo for either workflow. Prefer an image of supplies, bedding or surroundings. Review uncertain consent before publication. Proposed demo limits are one JPEG or PNG up to 5 MB. Check file content and size on the server, strip image metadata and serve approved images from private storage through short-lived links.

**BR04 · Publication.** One published case or drive creates one city alert and one map marker. Opening the feed retrieves alerts for the selected city. Proposed demo delivery is in-app refresh or polling. Device push, SMS and cross-city broadcasts are outside the four-day baseline.

**BR05 · Individual cases.** One active assignee per case. Use server time and a configurable expiry, initially two hours for the demo. Release or expiry makes the case available. Submitting an outcome ends the assignment and starts confirmation. Only the reporter or coordinator decides closure or reopening. Coordinator cancellation requires a reason.

**BR06 · Drives.** Accept positive whole units and one item type per drive. Available = target minus received minus outstanding promises. A receipt transfers units from outstanding to received. Cancellation releases only outstanding units. Disallow pledges above the remaining quantity needed, receipts above a pledge balance and decreases in target below already committed units. Freeze the target after publication for the demo.

**BR07 · Consistency.** Use server timestamps, a version and a unique mutation ID. Save state, history and any publication alert together. Retrying the same action returns its prior result. A stale edit reloads current state before the member chooses what to do next.

## 5. High-level design

### Components and responsibilities

**Android client.** React Native and Expo render the screens on the device. The app sends a Cognito access token with protected API calls. Use Android's photo picker for an optional image and open Google Maps from the authorised destination. Members can enter a landmark and select a pin manually.

**Android distribution.** During the event, use an Expo internal-distribution build profile that produces a signed APK. Install it on the demo phone and verify that it starts from the launcher and connects to AWS without a development server. Keep the signing credentials outside the repository. [Expo APK build guide](https://docs.expo.dev/build-reference/apk/)

**Identity and application API.** Amazon Cognito signs members in. Amazon API Gateway validates the token and forwards requests to AWS Lambda. Lambda validates membership, NGO authority, consent, assignment, quantity and workflow rules before each read or write.

**Storage.** Amazon DynamoDB stores profiles, organisation memberships, cases, drives, pledges, events and alerts. Keep precise coordinates and consent separate from city summaries. A private Amazon S3 bucket stores photo uploads and display copies. Serve a copy only after validation and publication checks.

**Maps and directions.** Proposed map provider: Amazon Location Service supplies the city basemap to a compatible native map component bundled in the APK. Verify rendering, attribution and restricted map access on the signed build on day one. Place the approximate pin or NGO's agreed collection point using server-provided display coordinates. Directions opens a Google Maps destination link. Keep the precise destination out of city feed responses and tile requests for the overview.

**Backend operations.** Use AWS IAM roles to limit Lambda access to the relevant tables and bucket. Use Amazon CloudWatch Logs to diagnose failed requests using request IDs. Omit exact addresses, tokens and consent details from logs. In-app city alerts use the existing API and database.

### Two representative paths

**Publication.** Member previews post → API validates → Lambda writes record, event and city alert atomically → city members refresh their feed → selecting the alert opens the same record as the marker.

**Collection.** Member opens NGO drive → submits pledge → Lambda reserves available units → NGO opens pledge and records receipt → DynamoDB updates pledge, totals and history together → member refreshes and sees confirmed progress.

**Failure boundaries.** If tiles fail, keep the city list usable. If media processing fails, preserve the draft. If a response is lost after a write, reuse the mutation ID. If cloud deployment slips, prioritise one working authenticated AWS write and read and report the actual demo coverage.

## 6. Low-level design | records and states

**Profile and NGO membership.** Store member ID, selected city and coordinator grant. Organisation membership links NGO ID, member ID, approval status and approving coordinator. Use the verified token subject as the acting member.

**Case and private detail.** Case ID, reporter ID, city, locality, display pin, category, need, quantity, remaining need, observation time, media ID, state, assignee, claim expiry and version. Private detail keyed by case ID holds exact address, destination and consent. City index uses city and publication time for paginated discovery of published summaries.

**Drive and pledge.** Drive ID, NGO ID, city, item, unit, target, received, outstanding, collection point, deadline, state and version. Each pledge has its own ID, drive ID, member ID, units promised, received and cancelled. Outstanding units equal promised minus received minus cancelled. Index pledges by drive and by member for receipt management and My activity.

**Event, alert, photo and retry record.** Events use parent ID and time plus event ID for ordered history. Keep actor, action and reason. Alerts use city and publication time, with a unique parent reference. Media records hold owner, private object key and approval state. Retry records use actor plus mutation ID, request fingerprint and saved result.

### Allowed transitions

**Case.** Submission → open or review. Review → open on approval, or closed on withdrawal or duplicate. Open → claimed on acceptance. Claimed → open on release or expiry, or awaiting confirmation on outcome. Awaiting confirmation → closed or open. A coordinator may close an active case with a reason. Preserve prior outcomes on every transition.

**Drive.** Draft → open on authorised publication. Open → intake ended at deadline or when the NGO stops new pledges. Reaching zero available disables pledging while outstanding deliveries are reconciled. A cancellation can free capacity before the deadline. Close after all pledges are settled and the representative confirms fulfillment or records a shortfall.

## 7. Low-level design | API and transactions

**Discovery.** GET /cities/{city}/requests and GET /cities/{city}/alerts return paginated summaries. GET /cases/{id} and GET /drives/{id} include authorised detail and history. GET /cases/{id}/directions checks current assignment and expiry on each request. GET /me/activity lists the actor's reports, assignments and pledges.

**Publication.** POST /media starts an authenticated upload. POST /cases accepts the need, location, consent and validated media reference. POST /cases/{id}/review records the coordinator decision. POST /drives publishes for an approved NGO representative. Reject invalid coordinates, unsupported categories and past drive deadlines.

**Individual actions.** POST /cases/{id}/claim, /release, /outcome and /decision accept a mutation ID and expected version. Claim conditionally updates an open or expired assignment. Record expired ownership in history with the replacement. Outcome requires the same active owner and unexpired claim. A decision accepts confirm or reopen and a reason.

**Drive actions.** POST /drives/{id}/pledges takes units. POST /pledges/{id}/cancel releases the member's outstanding amount. POST /pledges/{id}/receipts takes units actually received and verifies NGO membership for the parent drive. POST /drives/{id}/close records settlement and reason. Evaluate capacity and deadline using server state.

**Write contract.** Read actor-scoped retry record first. Matching payload returns the saved result. A changed payload with the same key fails. Transactionally check version and capacity, change parent and child balances, append event and store retry result. On a competing transaction, recheck the retry record before reporting a conflict. Return updated state, totals and version.

**Client feedback.** Show saving until acknowledged. Use validation errors for invalid detail or quantity, sign-in prompts for expired sessions, permission errors for restricted operations and a refreshed record for conflicts. Preserve draft fields after a timeout. Reloading a successful operation must show the persisted result.

## 8. Build sequence and demonstration

**17 December, after opening.** Check in, create the repo, build and install the first Expo APK, connect sign-in and save a request from Android to AWS. Publish a fictional case and verify a second member can see its marker, list entry and alert after refresh.

**18 December.** Finish photo, claim, directions, release, expiry, outcome and confirmation. Test concurrent claims and verify the losing member cannot retrieve private directions. Exercise review with an uncertain-consent report.

**19 December.** Build the NGO flow with a manually approved demo organisation. Test concurrent pledges against the final two units, duplicate receipts, cancellation and deadline handling. Install the updated APK on a physical Android device. Run both workflows, switch to Maps and back, deny optional photo access, then relaunch and check the saved state. Keep phone push, additional cities, multilingual UI and NGO self-service onboarding as follow-up work.

**20 December.** Resolve demo failures, rehearse on a phone, record the video, check public links signed out, and submit. Save the receipt. State which checks passed and credit tools and sources in the writeup.

### Recording plan | 2 minutes 45 seconds

**0:00-0:15** Launch Insaniyat from its Android icon and show the city map. Identify the fictional neighbourhood and NGO.

**0:15-1:20** Post a dry-bedding request for a community dog. Switch accounts, open the alert, claim and show directions. Record the visit and have the reporter confirm closure. The same form supports a person's request for winter supplies.

**1:20-2:20** Publish an NGO drive for ten blankets. Pledge two, then record their arrival as the NGO. Show two received and eight still needed. Return to the home map to contrast the closed visit with the active drive.

**2:20-2:45** Refresh and show the corresponding AWS-backed record or event. End with the next pilot step. Obtain consent before using any real partner, person, image or location.

**Decisions for opening day.** Confirm team, verified accounts, AWS region and billing visibility, pilot city, map credentials and demo accounts. Success means the two workflows run from the installed APK, persist after refresh and preserve assignment, quantity and location permissions.
