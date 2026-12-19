# Insaaniyat project knowledge base

## Purpose

Insaaniyat helps neighbours in Bhopal coordinate winter support for people and community animals. Members can report needs, volunteer, and track outcomes. NGO collection drives are deferred unless time permits. Use fictional records for the demo.

## Project structure and status

- `app/` is the Expo, React Native and TypeScript Android client.
- `backend/` contains AWS SAM infrastructure and Lambda code.
- GitHub repository: https://github.com/raunakprajapatii/insaniyat
- Figma: https://www.figma.com/design/Y8SpuK9ZNNaPR0PLjzsxkk/Insaaniyat
- Login, signup, verification, and recovery UI are implemented. The profile API and infrastructure are deployed in AWS region `ap-southeast-2`. The app calls Cognito and the protected API. Live account testing is pending.
- Account forms call Cognito. Verification uses a six-digit email code. Password recovery uses a code and new-password screen.
- Bhopal is the selected pilot city. The backend accepts Bhopal and defaults new profiles to it.

## Module roadmap

| Module | Scope | Status |
|---|---|---|
| 1. App foundation | Theme, navigation, reusable controls, loading and errors | Auth foundation implemented |
| 2. Sign-in and AWS | Cognito, API Gateway, Lambda, DynamoDB, protected profiles | AWS stack and client integrated, live account testing pending |
| 3. Report a need | Category, quantity, locality, private address, consent, preview and save | Frontend and request API implemented; live account test pending |
| 4. Discover needs | City map, request list, filters and details | Home map, list, filters, empty state and detail screen implemented; Android verification pending |
| 5. Review reports | Coordinator approval, clarification, withdrawal and duplicates | People consent review and flagged Animal review implemented; coordinator account and live test pending |
| 6. Claim and complete | Claim, release, expiry, directions, outcome, confirm and reopen | Backend, app flow and optional delivery photo implemented; live two-account app test pending |
| 7. Photos | Optional upload, validation, metadata removal and private S3 storage | Backend and mobile picker connected; device upload test pending |
| 8. City map | Interactive Bhopal map, approximate markers and list fallback | Map UI and pin API deployed; Android build verification pending |
| 9. NGO drives | Approved representatives, creation, pledges, receipts and closure | Deferred; optional if time permits |
| 10. My activity | Reports, assignments and history | My Requests and My Commitments implemented |
| 11. Android verification | APK, two-account tests, concurrency and persistence | Planned |
| 12. Submission | Writeup, credits, video, link checks and receipt | Planned |

The current build focuses on individual people and animal requests. Frontend screens accompany the relevant feature module. NGO work is optional after the core flow is verified.

## Screen flow

```mermaid
flowchart TD
    A[Welcome] --> B[Log in or create account]
    B --> C[Verify email]
    B --> F[Forgot password]
    F --> G[Reset password]
    G --> B
    B --> D[Profile setup: name and Bhopal]
    C --> D
    D --> H[Home: map and list]
    H --> P[Post a need]
    P --> V[Preview and consent]
    V --> S[Published or awaiting review]
    H --> R[Request details]
    R --> I[I can help]
    I --> N[Directions or release]
    N --> O[Record outcome]
    O --> Q[Reporter confirms or reopens]
    H --> M[My activity]
    H --> Y[Profile]
    Y --> W[Coordinator: review reports]
```

## Figma screen guidance

Use Home for discovery and keep My activity and Profile accessible from navigation. Home has the Bhopal map, People/Animals filters, request cards and a prominent Post & alert action. A separate Alerts page is out of scope because it would repeat the Home request list.

| Screen | Controls |
|---|---|
| Login | Email, password, show/hide, forgot password, log in, sign up |
| Signup | Full name, email, password, password guidance, sign up, log in |
| Verify email | Code, verify, resend |
| Recovery | Email, send code, code and new password, reset |
| Profile setup | Name, Bhopal preselected, continue |
| Post | Category, need, quantity, observation time, locality, private address/pin, landmark, optional photo, consent and preview |
| Request detail | Status, history, claim, directions, release, outcome, confirm or reopen as permitted |
| Coordinator review | Approve, request clarification, withdraw or mark duplicate |
| My activity | Reports, assignments and history |
| Profile | Edit name/city and sign out |

Include loading, empty, error, retry and saving states. Show role-specific actions to authorised members. Keep private directions restricted to the reporter, active assignee and coordinator.

The login/signup design uses the exported wordmark and blush backdrop, Fraunces headings, Inter body text, plum gradient buttons, rounded white cards and tinted category chips. Preserve scrolling with the keyboard open. Signup heading was reduced slightly to fit the mobile width.

The updated Figma file includes Home (populated and empty), Post a need, Preview request, Request details (open and claimed), My Commitments and Record outcome. The Expo app has routes for these screens. Home, post, preview, details, claim, directions, commitments and outcome actions use the deployed Bhopal API. A My Requests screen lets reporters find deliveries awaiting confirmation. Photo and pin uploads remain unavailable.

## Backend and AWS

The planned request path is Cognito authentication, API Gateway JWT validation, Lambda business rules and DynamoDB persistence. S3 is planned for private photos. CloudWatch provides logs. Use server-managed roles and separate private directions from public summaries.

The API covers profiles, case creation/discovery with public pins, claim/release, private directions, delivery outcomes, reporter decisions, commitments, reporter history, coordinator review and private case photos. PUT /me uses expectedVersion for conditional updates. Case actions use mutation IDs, expected versions and transactional state/history writes. See [backend guide](backend/README.md) for setup and response contracts. Mobile review and photo screens are connected; live account and device verification remain. Drives are deferred.

Run frontend commands from app:

```powershell
npm ci
npm start
npx tsc --noEmit
npx expo lint
```

Run backend checks from backend:

```powershell
npm ci
npm test
npm run check
```

The SAM stack `insaniyat-backend` is deployed in `ap-southeast-2`. See the backend guide for its outputs and deployment commands. The AWS Console can inspect deployed resources. The event accepts AWS services or AWS open-source tools.

## Competition

Winter Hacks runs 17 December 08:00 IST through 20 December midnight IST. The internal target is 20 December 20:00 IST. Each eligible student registers and checks in individually and completes AWS Builder Center student verification. Teams contain one to four eligible university students in India aged 18 or older.

Submit once per team through https://www.wemakedevs.org/aws/winter/submit . The form may require sign-in and check-in. Provide a public repository, short writeup covering problem, build and AWS use, and a public or unlisted YouTube video under three minutes. Show working AWS use in the video. Credit external work and licences and disclose AI coding tools.

Official sources:
- [Event overview](https://www.wemakedevs.org/aws/winter)
- [Rules](https://www.wemakedevs.org/aws/winter/rules)
- [AWS account signup](https://aws.amazon.com/free/)
- [AWS Builder Center](https://builder.aws.com/)

## Demo plan

Target 2 minutes 45 seconds. Launch the Android app and show the Bhopal home screen. Post a fictional animal bedding request, switch accounts, claim it, show directions, record the outcome and confirm closure. Refresh and show the corresponding AWS-backed records. If time permits, demonstrate a second request for a person.

## Verification and sources

Local type checking, lint, Android bundle export, browser form checks and ten backend tests passed at the latest implementation. The cloud stack reached `UPDATE_COMPLETE`, and an unsigned API request returned HTTP 401. A direct Lambda smoke test against live DynamoDB verified request creation, the Bhopal feed, alerts and private address protection; its synthetic records were removed. Real device testing, live accounts and final recording remain pending. Three moderate Expo dependency audit findings were reported.

OpenAI Codex assisted with planning and implementation. Expo starter, React and React Native use MIT licences. AWS SDK and TypeScript use Apache-2.0. Inter and Fraunces use OFL-1.1. Confirm the source and licence of any external Figma artwork before submission. See [README](README.md) for credits and current build status.

## Planning references

- [Full specification](INSANIYAT_SPEC.md)
- [Specification PDF](output/pdf/INSANIYAT_SPEC.pdf)
- [Shelter check plan](SHELTER_CHECK_PLAN.md)
- [Build audit](WINTER_HELP_BUILD_AUDIT.md)
