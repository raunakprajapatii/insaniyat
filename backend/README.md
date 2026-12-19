# Insaniyat backend foundation

## Bhopal request API

The deployed API supports authenticated posting, city discovery, alerts and request details. Each call uses `Authorization: Bearer <Cognito access token>` and the API URL below.

`POST /cases` accepts a client-generated UUID `id`, `category` (`people` or `animals`), `need`, positive whole `quantity`, `city` (`Bhopal`), `locality`, `landmark`, `preciseAddress` and an ISO `observedAt` time. A human request also requires boolean `consentToShare`. Uncertain human permission uses `false` and enters `review`. Save the same UUID with the draft and reuse it on retry. A matching retry returns the existing result, while changed details with the same ID return 409. The member must first save a name through `PUT /me`.

`GET /cities/Bhopal/requests` returns up to 30 public summaries, newest first, plus `nextToken` for pagination. `GET /cities/Bhopal/alerts` returns the latest 30 publication alerts. `GET /cases/{id}` returns a public summary and adds private details for the reporter, current assignee, or coordinator as appropriate. Review cases are visible to their reporter and an active coordinator. Published records may take a moment to appear in city lists because DynamoDB updates its city index asynchronously.

Example request body:

```json
{
  "id": "b4e5192a-56f9-4eae-a71e-97621c78648b",
  "category": "animals",
  "need": "Dry bedding for a community dog",
  "quantity": 2,
  "city": "Bhopal",
  "locality": "Arera Colony",
  "landmark": "Community shelter",
  "preciseAddress": "Private meeting point",
  "observedAt": "2026-12-18T12:00:00.000Z"
}
```

Observation time must be within the past seven days or five minutes ahead of server time. The API rejects unrecognised fields. A new request may include `publicLocation: { latitude, longitude }` within the Bhopal bounds. This is an approximate public pin; the exact address remains private. The public case, private detail, initial history entry, reporter pointer and publication alert are saved atomically.

## Map, review and photo API

`GET /me/capabilities` returns whether the signed-in member is a coordinator. `GET /review/cases` and `POST /cases/{id}/review` are coordinator-only. A coordinator needs a server-created DynamoDB item with `pk: COORDINATOR#<Cognito sub>`, `sk: GRANT`, and `active: true`; clients cannot grant themselves access. Review decisions are `approve`, `clarify`, `withdraw`, and `duplicate`, with `expectedVersion` and a reason except for approval.

`clarify` stores the question and pauses further coordinator decisions. The reporter sees the question in My Requests and answers with `POST /cases/{id}/clarification`: `{ "response": "...", "expectedVersion": 2, "consentToShare": true }`. The response is required and limited to 1000 characters. `consentToShare` is optional and applies only to people reports. The reply, version change, and optional permission update are atomic. The report remains in review and becomes ready for the coordinator again. Both parties can read the question and answer in request history; other members cannot read that text. Stale versions and replies from anyone but the reporter are rejected.

`POST /cases/{id}/photo` and `GET /cases/{id}/photo` provide private photo upload and access.

Any signed-in member can flag an open Animal request with `POST /cases/{id}/flag` using `{ "reason": "...", "expectedVersion": 1 }`. Flagging removes the public request and alert from the city index, records the reason privately, and puts it into the coordinator review queue. Animal requests still publish immediately when first posted. A coordinator can then approve, clarify, withdraw, or mark the flagged report as a duplicate.

Volunteers may attach one optional delivery proof photo after recording an outcome with `POST /cases/{id}/outcome-photo` using base64 `data` and `expectedVersion`. The reporter and recording volunteer can read it through `GET /cases/{id}/outcome-photo` while the delivery awaits confirmation. The photo is private and expires from S3 after 30 days.

Photo upload accepts base64 image data and `expectedVersion` from the reporter. It limits input size and pixels, re-encodes JPEG/PNG/WebP as JPEG to remove metadata, and stores the result in a private S3 bucket. The read route returns a short-lived signed URL to an authorized member. The mobile app now selects and resizes a photo before upload, displays it in preview and request details, and lets the reporter add or replace it later. Deploy the image-processing Lambda from a Linux build environment or a SAM container so Sharp's native binary matches Lambda.

## Claim and completion API

Each action accepts a client-generated UUID `mutationId` and the `expectedVersion` from the last request detail. Keep the same mutation ID and body when retrying an uncertain response. A saved retry returns its original result; a changed request ID or stale version returns 409.

- `POST /cases/{id}/claim` reserves an open request for a member other than its reporter. One version-conditional transaction wins a simultaneous claim. Claims expire after two hours; a later claim can replace an expired assignee.
- `GET /cases/{id}/directions` returns the precise address only to the reporter or the current, unexpired assignee. `GET /cases/{id}` also includes that address for those actors, plus a history and flags for the current member.
- `POST /cases/{id}/release` lets the active assignee restore availability.
- `POST /cases/{id}/outcome` accepts `delivered` (text) and `quantityDelivered` (positive whole number no greater than the remaining need). It ends the assignment and waits for the reporter's decision.
- `POST /cases/{id}/decision` is reporter-only. `decision: "reopen"` accepts a partial delivery and makes the remaining quantity available again. `decision: "confirm"` closes a fully delivered request. An optional short `reason` is recorded with the decision.
- `GET /me/commitments` lists the member's active assignments. `GET /me/reports` lists requests they posted, including those awaiting a decision.

Example action bodies: `{ "mutationId": "b4e5192a-56f9-4eae-a71e-97621c78648b", "expectedVersion": 1 }` for claim/release; add `{ "delivered": "One blanket", "quantityDelivered": 1 }` for outcome or `{ "decision": "reopen", "reason": "One still needed" }` for a decision. Request history and retry records are written in the same transaction as each state change. Expiry is checked using server time when claiming or reading directions; an expired member loses address access even before another person claims the request.

## Deployed development stack

- Region: `ap-southeast-2`
- Stack: `insaniyat-backend`
- API URL: `https://gf7lrl624m.execute-api.ap-southeast-2.amazonaws.com`
- Cognito user pool ID: `ap-southeast-2_mOR1vS61n`
- Cognito app client ID: `3nc4udqitf3ssa8m0758bskn1r`

These IDs and URL are client configuration, not credentials.

## Local checks

Run from this directory.

```powershell
npm ci
npm test
npm run check
```

## Deploy

Install AWS CLI and AWS SAM CLI, authenticate your AWS account, and use the project's `ap-southeast-2` region. These resources use your AWS account and its billing.

```powershell
sam validate --lint
sam build
sam deploy --guided
```

The app client has no secret. Keep AWS administrator credentials outside the app and repository. Cognito and DynamoDB are retained when deleting the stack, so remove them explicitly if you intend to remove their data.

## Frontend contract

Use the Cognito SDK or Amplify Auth for sign-up, email confirmation and resend, SRP sign-in, password reset and confirmation, session refresh, and sign-out. Passwords go directly to Cognito. Configure the SDK with UserPoolId, UserPoolClientId, and Region from the stack outputs.

Send the Cognito **access token** as `Authorization: Bearer <token>` to ApiUrl. API Gateway verifies issuer, client, expiry, signature, and scope. Lambda additionally checks `token_use`. Never send a member ID or role as authority.

### GET /me

Returns `{ "profile": { "memberId": "...", "displayName": "", "city": "Bhopal", "version": 0 } }` before setup. Saved profiles also have `updatedAt`. Route version-zero users to profile/city setup.

### PUT /me

Body example

```json
{ "displayName": "Asha", "city": "Bhopal", "expectedVersion": 0 }
```

Returns the saved profile with an incremented version. Reuse the last read version for later saves. Unknown fields are rejected. Bhopal is the selected pilot city. New profiles default to Bhopal. Saves accept Bhopal case-insensitively with surrounding whitespace and store the canonical spelling. Other cities are rejected during the single-city pilot. Show Bhopal as preselected in the frontend. Client screens should preserve drafts on failure.

Errors use `{ "error": { "code": "VERSION_CONFLICT", "message": "...", "requestId": "..." } }`. API Gateway authentication errors may instead use its standard `{ "message": "..." }` envelope. Handle 401 by refreshing the session or returning to sign-in, 400 by showing validation feedback, and 409 by reloading and asking the member to reconcile changes. After an uncertain save response, GET /me before retrying. Profile saves are version-conditional, so duplicate delivery cannot overwrite a newer save.
