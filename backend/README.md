# Insaniyat backend foundation

## Bhopal request API

The deployed API supports authenticated posting, city discovery, alerts and request details. Each call uses `Authorization: Bearer <Cognito access token>` and the API URL below.

`POST /cases` accepts a client-generated UUID `id`, `category` (`people` or `animals`), `need`, positive whole `quantity`, `city` (`Bhopal`), `locality`, `landmark`, `preciseAddress` and an ISO `observedAt` time. A human request also requires boolean `consentToShare`. Uncertain human permission uses `false` and enters `review`. Save the same UUID with the draft and reuse it on retry. A matching retry returns the existing result, while changed details with the same ID return 409. The member must first save a name through `PUT /me`.

`GET /cities/Bhopal/requests` returns up to 30 public summaries, newest first, plus `nextToken` for pagination. `GET /cities/Bhopal/alerts` returns the latest 30 publication alerts. `GET /cases/{id}` returns a public summary and adds the private address and consent only for the reporter. Review cases are visible only to their reporter. Published records may take a moment to appear in city lists because DynamoDB updates its city index asynchronously.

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

Observation time must be within the past seven days or five minutes ahead of server time. The API rejects unrecognised fields. Photos and pins are reserved for their later modules. The public case, private detail and publication alert are saved atomically. There is currently no coordinator review action or claim action.

The foundation defines Cognito email registration and SRP sign-in, an authenticated HTTP API, a DynamoDB table, and profile read/update operations. The request API was deployed to AWS on 18 December 2026. Device authentication and an authenticated profile request still require verification.

## Deployed development stack

- Region: `ap-southeast-2`
- Stack: `insaniyat-backend`
- API URL: `https://gf7lrl624m.execute-api.ap-southeast-2.amazonaws.com`
- Cognito user pool ID: `ap-southeast-2_mOR1vS61n`
- Cognito app client ID: `3nc4udqitf3ssa8m0758bskn1r`

These IDs and URL are client configuration, not credentials. The deployed stack reached `UPDATE_COMPLETE`. Unsigned API requests returned HTTP 401. A direct Lambda smoke test with synthetic claims and a temporary DynamoDB profile verified request creation, the Bhopal feed, an alert and private address protection; its test records were removed. A real Cognito account and authenticated API write still require testing.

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

The table uses `pk` and `sk`. Profiles use `MEMBER#<Cognito sub>` / `PROFILE`. Requests use separate public `CASE#<id>` / `META` and private `CASE#<id>` / `PRIVATE` records. Published requests also create `ALERT#<id>` / `META`; the `CityFeed` index lists published requests and alerts. Organisation memberships and coordinator grants must be server-managed in later modules. Claiming, history, drives and outcome recording are still pending.

## Verification status and credits

Unit tests use an injected database stub to verify identity boundaries, validation, conditional writes, conflict responses, request publication and privacy. A direct Lambda smoke test verified the request code against live DynamoDB and removed its synthetic records. It did not verify Cognito token issuance or an authenticated API Gateway request. Test email confirmation, two separate accounts, profile persistence, invalid tokens, and competing profile saves against the live API.

Built with assistance from OpenAI Codex. Runtime dependencies are the AWS SDK for JavaScript v3 (Apache-2.0). API Gateway authorization follows https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html.
