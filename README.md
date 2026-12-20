# Insaaniyat

### Connecting Winter Needs with Helping Hands

An Android app that helps neighbours and volunteers in **Bhopal** report winter needs for people and community animals, coordinate deliveries, and confirm that help arrived.

Built for **Winter Hacks 2026** by **ByteClub** — **Rounak Prajapati (team leader)** and **Pratik Prajapati**.

[Android APK build and download page](https://expo.dev/accounts/raunakprajapatii/projects/insaniyat/builds/0c9039af-14a8-4d18-a845-8925255ec90c) · [Backend documentation](backend/README.md) · [Development history](https://github.com/raunakprajapatii/insaniyat/commits/main/)

**Demo video:** link will be added after upload.

## Who it is for

A neighbour notices a family needing blankets. A community feeder finds an animal needing food or dry bedding. A student volunteer wants to help but needs to know which requests are still open.

Insaaniyat brings those people into a shared workflow. It records the need, who has taken responsibility, what was delivered, and what remains. The prototype focuses on Bhopal and supports English and Hindi.

## How it works

1. **Report:** describe a People or Animals request, specify quantity, optionally attach a photo, and choose an approximate public map pin. The precise address is stored separately.
2. **Discover:** browse nearby requests on the live map, filter by category, and refresh the feed.
3. **Volunteer:** a different member claims an open request and receives access to directions while their claim is valid.
4. **Deliver:** record the delivered item and quantity, with an optional proof photo.
5. **Confirm:** the reporter confirms a completed delivery or reopens the remaining need after a partial delivery.

People requests without confirmed permission enter coordinator review. Animal requests publish immediately and can be flagged for review. Coordinators can approve, ask for clarification, withdraw, or mark a report as a duplicate.

## Features

| Area | Implemented capabilities |
|---|---|
| Accounts | Email registration, verification, sign-in, password recovery, editable profiles and profile photos |
| Discovery | Full-screen Bhopal map, approximate pins, People/Animals filters and manual refresh |
| Posting | Dedicated location picker, request preview, optional photos and separate private address |
| Volunteering | Claims, claim release, expiry checks, directions and My Commitments |
| Delivery | Full or partial outcomes, optional delivery photos and reporter confirmation |
| Moderation | Coordinator access checks, clarification replies, flagging and review decisions |
| Accessibility | Persistent English/Hindi selection and layouts that retain scrolling for forms and keyboards |

## Where AWS fits

AWS provides authentication, shared application data, workflow execution and private photo storage. The map is supplied separately by MapLibre and OpenFreeMap using OpenStreetMap data.

```mermaid
flowchart TD
    App[Android app: Expo and React Native] --> Auth[Amazon Cognito: authentication]
    App -->|Access token| API[Amazon API Gateway]
    API --> Fn[AWS Lambda: validation and workflow]
    Fn --> DB[Amazon DynamoDB: requests, profiles, claims and history]
    Fn --> Photos[Amazon S3: private photos]
    Fn -->|Authorized photo URLs| App
    App --> Map[MapLibre and OpenFreeMap]
    SAM[AWS SAM / CloudFormation] -. deploys .-> API
    SAM -. deploys .-> Fn
    SAM -. deploys .-> DB
    SAM -. deploys .-> Photos
    SAM -. deploys .-> Auth
```

| Service | Responsibility |
|---|---|
| Amazon Cognito | Email accounts, verification, authentication and recovery |
| Amazon API Gateway | Validates access tokens and routes authenticated API calls |
| AWS Lambda | Enforces validation, permissions and request state transitions |
| Amazon DynamoDB | Persists requests, member profiles, claims, history and publication alerts |
| Amazon S3 | Stores request, delivery and profile photos privately |
| AWS SAM | Defines and deploys the backend infrastructure |

The deployed stack is **`insaniyat-backend`** in **`ap-southeast-2`**. Infrastructure is defined in [backend/template.yaml](backend/template.yaml).

### Coordination and privacy

- Version checks and conditional transactions protect competing claims and state changes.
- Mutation IDs make supported action retries idempotent.
- Public pins are approximate; access to precise directions depends on the member's role and current assignment.
- Coordinator permissions are checked on the server; members cannot grant themselves that role.
- Photos are stored in a private bucket and retrieved through authorized, short-lived URLs. Uploaded images are re-encoded to remove metadata.
- Delivery proof objects have a 30-day S3 lifecycle policy.

## Try the app

Open the [APK build page](https://expo.dev/accounts/raunakprajapatii/projects/insaniyat/builds/0c9039af-14a8-4d18-a845-8925255ec90c) and use its download/install option when the build is available. Install on Android, register and verify your email, then complete your profile.

To reproduce the main workflow, use **two different accounts**: one reporter and one volunteer. Post a clearly fictional request, refresh from the volunteer account, claim it, record an outcome, and confirm it from the reporter account. Coordinator tools require a server-granted role; see the [backend guide](backend/README.md).

An internet connection is required. The full app cannot run in Expo Go because it includes native MapLibre modules. Expo EAS produces the APK; AWS runs the backend.

## Run and build from source

Use Node.js 24 and npm for the mobile project, plus an Expo account for EAS builds.

```powershell
git clone https://github.com/raunakprajapatii/insaniyat.git
cd insaniyat/app
npm ci
npx tsc --noEmit
npx expo lint
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

The `preview` profile in [app/eas.json](app/eas.json) produces an Android APK.

The app's API URL and Cognito configuration live in [app/src/auth/aws.ts](app/src/auth/aws.ts). They currently point to the project deployment. To use your own backend, replace those values with your stack outputs before building. These client identifiers are not AWS administrator credentials.

### Backend setup and checks

Install AWS CLI and AWS SAM CLI, then authenticate to your own AWS account. From `backend/`:

```powershell
npm ci
npm test
npm run check
sam validate --lint
sam build --use-container
sam deploy --guided
```

Container builds require Docker and produce Linux-compatible native dependencies for Lambda's image processing. Deployment creates billable AWS resources. See [backend/README.md](backend/README.md) for configuration, endpoints, role setup and deployment details.

## Repository guide

| Path | Contents |
|---|---|
| `app/src/app/` | Expo Router screens: authentication, Home, posting, requests, outcomes and coordinator review |
| `app/src/components/` | Shared authentication layouts |
| `app/src/flow/` | API client, UI components, localization, map and photo helpers |
| `app/src/auth/` | Cognito/Amplify configuration and account helpers |
| `app/assets/figma/` | Design assets and Home icons |
| `backend/src/` | Lambda handlers and request workflow logic |
| `backend/test/` | Backend tests |
| `backend/template.yaml` | AWS infrastructure definition |

## Current scope

This is a Bhopal-focused hackathon prototype. The recorded demonstration exercises a request-to-delivery workflow with separate reporter and volunteer accounts. Automated checks do not establish production readiness or comprehensive device coverage.

Publication alerts are backend feed records; **phone push notifications are not implemented**. NGO drives, additional cities and real-world impact measurement are future work. No NGO partnership or beneficiary impact statistic is claimed.

## Team, credits and AI disclosure

**ByteClub:** Rounak Prajapati (team leader) and Pratik Prajapati.

OpenAI Codex assisted with planning, implementation, debugging, verification and documentation. The team supplied the Figma design direction and exported artwork.

- Expo starter: original notice retained in [app/LICENSE](app/LICENSE).
- Expo, React, React Native and MapLibre React Native: MIT licences.
- AWS Amplify, AWS SDK and Sharp: Apache-2.0 licences.
- Inter and Fraunces font files: SIL Open Font License 1.1; upstream notices accompany their packages.
- Map tiles: [OpenFreeMap](https://openfreemap.org/). Map data: [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under ODbL; attribution is displayed in the app.

Third-party components retain their respective licences. Demo request content is illustrative and does not represent a verified beneficiary case.
