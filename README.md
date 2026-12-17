# Insaaniyat

Insaaniyat is an Android app being built for Winter Hacks 2026 to help neighbours in Bhopal report winter needs and coordinate support for people and community animals. The planned journey connects a request for supplies with a volunteer visit and a confirmed outcome. NGO collection drives will support contributions from multiple members.

## Current build

- Expo / React Native login and create-account screens implemented from the team's Figma designs, with navigation, input validation, password visibility, and responsive scrolling.
- AWS SAM infrastructure for Cognito, API Gateway, Lambda, DynamoDB, and CloudWatch logging.
- Protected profile read/update endpoints with Bhopal as the pilot city and version checks for competing saves.

AWS deployment, live authentication, physical-device testing, verification/recovery screens, and the request/NGO workflows are pending. The account buttons currently display a setup message after local validation. No live service or completed winter-support workflow is claimed yet.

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

The intended path is Android → Cognito access token → API Gateway JWT authorization → Lambda → DynamoDB. The current API provides `GET /me` and `PUT /me`. Identity comes from the verified token. Only the authenticated member's profile is accessed, and updates require the current version.

The infrastructure template defines these resources. Actual deployment and live AWS evidence remain pending. Setup commands and the API contract are in [the backend guide](backend/README.md).

```powershell
cd backend
npm ci
npm test
npm run check
```

Local checks passed for six backend tests, frontend type checking and lint, browser form interactions, and Android bundle export. The SAM template passed CloudFormation lint. Dependency audit currently reports three moderate findings through Expo's dependency tree.

## Design and planning

The team supplied the login/signup designs and branding through [the Insaaniyat Figma file](https://www.figma.com/design/Y8SpuK9ZNNaPR0PLjzsxkk/Insaaniyat). The original logo and backdrop exports are bundled in `app/assets/figma`.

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
