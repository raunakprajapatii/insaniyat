# Insaaniyat

See the [project knowledge base](PROJECT_KNOWLEDGE_BASE.md) for the module roadmap, screen flow, design guidance and competition checklist.

Insaaniyat is an Android app being built for Winter Hacks 2026 to help neighbours in Bhopal report winter needs and coordinate support for people and community animals. The planned journey connects a request for supplies with a volunteer visit and a confirmed outcome. NGO collection drives will support contributions from multiple members.

## Current build

- Expo / React Native account screens and the Bhopal Home, request form, preview, detail, commitments, and outcome screens based on the team's Figma designs.
- AWS SAM infrastructure for Cognito, API Gateway, Lambda, DynamoDB, and CloudWatch logging.
- Protected profile read/update endpoints with Bhopal as the pilot city and version checks for competing saves.
- Authenticated request creation, Bhopal request feed, request details, and basic alert feed. Public and private request data are stored separately.

AWS infrastructure is deployed in `ap-southeast-2`. Account, profile, and request screens use the deployed services. Claims, delivery outcomes, photos, pins, NGO drives, live account testing, and physical-device testing remain pending. No completed winter-support workflow is claimed yet.

## Run the frontend

Use Node.js 24 LTS and npm. From the repository root, run the following commands.

```powershell
cd app
npm ci
npm start
```

Use `npm run web` for a browser preview. A compatible Expo development environment is required for Android. Verification of an installed APK is pending.

```powershell
npx tsc --noEmit
npx expo lint
npx expo export --platform android --output-dir dist-check
```

## AWS architecture

The intended path is Android → Cognito access token → API Gateway JWT authorization → Lambda → DynamoDB. The current API provides profile read/update, request creation and details, and Bhopal request and alert feeds. Identity comes from the verified token. Profile updates require the current version. Private request addresses are returned only to their reporter.

The infrastructure template defines these resources and was deployed on 18 December 2026. The latest stack update reached `UPDATE_COMPLETE`, and an unsigned API request returned HTTP 401. Setup commands, stack outputs, and the API contract are in [the backend guide](backend/README.md).

```powershell
cd backend
npm ci
npm test
npm run check
```

Local checks passed for ten backend tests, frontend type checking and lint, browser form interactions, and web and Android bundle exports. A direct Lambda smoke test against DynamoDB verified request creation, the Bhopal feed, alerts, and private address protection; its synthetic records were removed. Real Cognito account testing is pending. The SAM template passed CloudFormation lint. Dependency audit currently reports three moderate findings through Expo's dependency tree.

## Design and planning

The team supplied the account and request-flow designs through [the Insaaniyat Figma file](https://www.figma.com/design/Y8SpuK9ZNNaPR0PLjzsxkk/Insaaniyat). The logo, backdrop, and Bhopal map preview exports are bundled in `app/assets/figma`.

The [design specification](INSANIYAT_SPEC.md) and [PDF](output/pdf/INSANIYAT_SPEC.pdf) describe intended features. Planning documents dated 16 December predate implementation. Implementation began on 17 December 2026. These documents are planning records, and may include assumptions superseded by the current build and official event rules.

## Credits and AI disclosure

- OpenAI Codex assisted with planning, AWS infrastructure, backend code, frontend implementation, debugging, and verification.
- The app started from Expo's `blank-typescript` template. Expo, Expo Router, React, and React Native use the MIT licence. The starter's copyright notice is retained in [app/LICENSE](app/LICENSE).
- TypeScript and AWS SDK for JavaScript v3 use Apache-2.0 licences.
- Inter and Fraunces fonts use SIL Open Font License 1.1. Their Expo Google Fonts packages use MIT and OFL-1.1 licences. Upstream notices are included in the installed packages.
- The team supplied the Figma design and exported artwork. Any external sources used to create that artwork still need to be confirmed and credited by its author before submission.

Dependency versions are recorded in the frontend and backend package lockfiles. Dependencies retain their respective licences.

## Submission status

The public source repository is available. The final writeup must be updated to describe the implemented result, and the public/unlisted YouTube demo link will be added after recording. The video must run under three minutes and demonstrate actual AWS use. Submission through the event form and the confirmation receipt are pending.

The deadline is midnight IST at the end of 20 December 2026. The team must verify eligibility, individual registration/check-in, and student verification as required by the organizers. [Winter Hacks event page](https://www.wemakedevs.org/aws/winter) · [Official rules](https://www.wemakedevs.org/aws/winter/rules)
