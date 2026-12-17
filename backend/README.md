# Insaniyat backend foundation

Module 2 defines Cognito email registration and SRP sign-in, an authenticated HTTP API, a DynamoDB table, and profile read/update operations. Infrastructure is deployable through AWS SAM. Cloud deployment and device authentication still require verification.

## Local checks

Run from this directory.

```powershell
npm ci
npm test
npm run check
```

## Deploy

Install AWS CLI and AWS SAM CLI, authenticate your AWS account, and select the team's region. Mumbai (`ap-south-1`) is a suggested region. These resources use your AWS account and its billing.

```powershell
sam validate --lint
sam build
sam deploy --guided
```

Save the stack outputs for the mobile app. The app client has no secret. Keep AWS administrator credentials outside the app and repository. Cognito and DynamoDB are retained when deleting the stack, so remove them explicitly if you intend to remove their data.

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

The table uses `pk` and `sk`. Module 2 writes only `MEMBER#<Cognito sub>` / `PROFILE`. Future feature modules will introduce their records and indexes when implemented. Case summaries and private directions must use distinct records. Organisation memberships and coordinator grants must be server-managed. Case/drive transactions will include actor-scoped mutation IDs, history, and alerts as required by the specification.

## Verification status and credits

Unit tests use an injected database stub to verify identity boundaries, validation, conditional writes, and conflict responses. They do not verify Cognito or DynamoDB in AWS. After deployment, test email confirmation, two separate accounts, profile persistence, invalid tokens, and competing profile saves against the live API.

Built with assistance from OpenAI Codex. Runtime dependencies are the AWS SDK for JavaScript v3 (Apache-2.0). API Gateway authorization follows https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html.
