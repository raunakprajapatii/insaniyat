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

## Deployed map, review and photo backend

`GET /me/capabilities` returns whether the signed-in member is a coordinator. `GET /review/cases` and `POST /cases/{id}/review` are coordinator-only. A coordinator needs a server-created DynamoDB item with `pk: COORDINATOR#<Cognito sub>`, `sk: GRANT`, and `active: true`; clients cannot grant themselves access. Review decisions are `approve`, `clarify`, `withdraw`, and `duplicate`, with `expectedVersion` and a reason except for approval. Newly submitted review cases appear in the review queue. Existing review records need a one-time index backfill to appear there.

`clarify` stores the question and pauses further coordinator decisions. The reporter sees the question in My Requests and answers with `POST /cases/{id}/clarification`: `{ "response": "...", "expectedVersion": 2, "consentToShare": true }`. The response is required and limited to 1000 characters. `consentToShare` is optional and applies only to people reports. The reply, version change, and optional permission update are atomic. The report remains in review and becomes ready for the coordinator again. Both parties can read the question and answer in request history; other members cannot read that text. Stale versions and replies from anyone but the reporter are rejected.

`POST /cases/{id}/photo` and `GET /cases/{id}/photo` provide private photo upload and access.

Any signed-in member can flag an open Animal request with `POST /cases/{id}/flag` using `{ "reason": "...", "expectedVersion": 1 }`. Flagging removes the public request and alert from the city index, records the reason privately, and puts it into the coordinator review queue. Animal requests still publish immediately when first posted. A coordinator can then approve, clarify, withdraw, or mark the flagged report as a duplicate.

Volunteers may attach one optional delivery proof photo after recording an outcome with `POST /cases/{id}/outcome-photo` using base64 `data` and `expectedVersion`. The reporter and recording volunteer can read it through `GET /cases/{id}/outcome-photo` while the delivery awaits confirmation. The photo is private and expires from S3 after 30 days.

Photo upload accepts base64 image data and `expectedVersion` from the reporter. It limits input size and pixels, re-encodes JPEG/PNG/WebP as JPEG to remove metadata, and stores the result in a private S3 bucket. The read route returns a short-lived signed URL to an authorized member. The mobile app now selects and resizes a photo before upload, displays it in preview and request details, and lets the reporter add or replace it later. Deploy the image-processing Lambda from a Linux build environment or a SAM container so Sharp's native binary matches Lambda.

The updated stack reached `UPDATE_COMPLETE` in `ap-southeast-2` on 19 December 2026. The review route returned HTTP 401 without a token, and a read-only synthetic Lambda invocation returned HTTP 200 from the Bhopal feed. The new routes still need authenticated mobile tests, especially photo upload and coordinator decisions.

## Claim and completion API

Each action accepts a client-generated UUID `mutationId` and the `expectedVersion` from the last request detail. Keep the same mutation ID and body when retrying an uncertain response. A saved retry returns its original result; a changed request ID or stale version returns 409.

- `POST /cases/{id}/claim` reserves an open request for a member other than its reporter. One version-conditional transaction wins a simultaneous claim. Claims expire after two hours; a later claim can replace an expired assignee.
- `GET /cases/{id}/directions` returns the precise address only to the reporter or the current, unexpired assignee. `GET /cases/{id}` also includes that address for those actors, plus a history and flags for the current member.
- `POST /cases/{id}/release` lets the active assignee restore availability.
- `POST /cases/{id}/outcome` accepts `delivered` (text) and `quantityDelivered` (positive whole number no greater than the remaining need). It ends the assignment and waits for the reporter's decision.
- `POST /cases/{id}/decision` is reporter-only. `decision: "reopen"` accepts a partial delivery and makes the remaining quantity available again. `decision: "confirm"` closes a fully delivered request. An optional short `reason` is recorded with the decision.
- `GET /me/commitments` lists the member's active assignments. `GET /me/reports` lists requests they posted, including those awaiting a decision.

Example action bodies: `{ "mutationId": "b4e5192a-56f9-4eae-a71e-97621c78648b", "expectedVersion": 1 }` for claim/release; add `{ "delivered": "One blanket", "quantityDelivered": 1 }` for outcome or `{ "decision": "reopen", "reason": "One still needed" }` for a decision. Request history and retry records are written in the same transaction as each state change. Expiry is checked using server time when claiming or reading directions; an expired member loses address access even before another person claims the request.

The foundation defines Cognito email registration and SRP sign-in, an authenticated HTTP API, a DynamoDB table, and profile read/update operations. The request API was deployed to AWS on 18 December 2026. Device authentication and an authenticated profile request still require verification.

## Deployed development stack

- Region: `ap-southeast-2`
- Stack: `insaniyat-backend`
- API URL: `https://gf7lrl624m.execute-api.ap-southeast-2.amazonaws.com`
- Cognito user pool ID: `ap-southeast-2_mOR1vS61n`
- Cognito app client ID: `3nc4udqitf3ssa8m0758bskn1r`

These IDs and URL are client configuration, not credentials. The deployed stack reached `UPDATE_COMPLETE`. Unsigned API requests returned HTTP 401. Direct Lambda smoke tests with synthetic member claims verified posting, claiming, private directions, commitments, partial and full outcomes, reopening, closure and history against live DynamoDB; synthetic records were removed. A real Cognito account and authenticated API write still require testing.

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

## Data boundaries for later modules

The table uses `pk` and `sk`. Profiles use `MEMBER#<Cognito sub>` / `PROFILE`. Requests use separate public `CASE#<id>` / `META` and private `CASE#<id>` / `PRIVATE` records. Published requests create `ALERT#<id>` / `META`; the `CityFeed` index lists published requests and alerts. Per-member report and assignment pointers support My Requests and My Commitments. Case events preserve history; actor-scoped mutation records make retries safe. Organisation memberships and coordinator grants must be server-managed in later modules. Drives, photo storage and coordinator review are still pending.

## Verification status and credits

Unit tests use an injected database stub to verify identity boundaries, validation, conditional writes, competing claims, expiry, outcomes and privacy. Direct Lambda smoke tests verified request and claim code against live DynamoDB and removed their synthetic records. They did not verify Cognito token issuance or an authenticated API Gateway request. Test email confirmation, two separate accounts, profile persistence, invalid tokens, and competing profile saves against the live API.

Built with assistance from OpenAI Codex. Runtime dependencies are the AWS SDK for JavaScript v3 (Apache-2.0). API Gateway authorization follows https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html.
