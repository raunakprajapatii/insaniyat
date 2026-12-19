# Insaaniyat

Insaaniyat is an Android app for neighbours in Bhopal to report winter needs for people and community animals, find nearby requests, and coordinate deliveries.

## Features

- Email sign-up, verification, password recovery, and member profiles with Amazon Cognito.
- An interactive Bhopal map with approximate request pins, powered by MapLibre and OpenFreeMap.
- Request posting, private addresses, case photos, and a public request feed.
- Volunteer claims, directions, delivery outcomes, proof photos, and reporter confirmation.
- Coordinator review and clarification for requests that need attention. Animal reports appear immediately unless flagged for review.

## Android app

Use Node.js 24 and npm. From `app/`:

```powershell
npm ci
npx tsc --noEmit
npx expo lint
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Install the APK from the Expo build link. This app uses native modules, so Expo Go cannot run its full Android workflow. The map needs an internet connection; it does not need a Google Maps API key.

## Backend

The backend uses AWS SAM, API Gateway, Lambda, DynamoDB, S3, and Cognito in `ap-southeast-2`. See [backend/README.md](backend/README.md) for deployment commands and the API contract. From `backend/`:

```powershell
npm ci
npm test
npm run check
sam validate --lint
```

## Credits

OpenAI Codex assisted with implementation and verification. The app began from Expo's TypeScript starter; its licence notice is retained in [app/LICENSE](app/LICENSE). Inter and Fraunces fonts use the SIL Open Font License. Map data comes from OpenStreetMap through OpenFreeMap, with attribution in the app. The team supplied the Figma design and exported artwork in `app/assets/figma`.
