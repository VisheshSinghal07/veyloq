# Publishing VEYLOQ on Google Play

Check each step against the current [Play Console help](https://support.google.com/googleplay/android-developer): Google changes these rules.

## Files

| What | Where |
| --- | --- |
| App bundle to upload | `mobile/dist/veyloq.aab` (not in git) |
| App icon, 512 × 512 | `mobile/store/icon-512.png` |
| Feature graphic, 1024 × 500 | `mobile/store/feature-graphic.png` |
| Phone screenshots (at least 2) | `mobile/store/screen-*.png` |

## Store listing

**App name:** VEYLOQ

**Short description** (80 characters at most):
Your digital business card: one link, QR and NFC for you and your companies.

**Full description:**
VEYLOQ is a digital business card for business owners.

• One page that introduces you and all your companies
• Share it by link, QR code or NFC card
• Write your link to a blank NFC card from your phone
• Scan paper business cards and keep the contacts
• Receive details from people who visit your page
• Save pages others share with you

Create an account in the app, publish your page when it is ready, and change it whenever you like. Your link stays the same.

**Category:** Business
**Contact email:** veyloqinfo@gmail.com
**Privacy policy:** https://veyloqinfo.vercel.app/privacy

## App content forms

**Account deletion URL:** https://veyloqinfo.vercel.app/delete-account
**Ads:** none. **In-app purchases:** none. **Target audience:** 18 and over.

**App access:** sign-in is required, so give Google the test account below. Enter its email and password in Play Console only, and never write the password here: this repository is public. Do not change the password or delete the account during a review.

| Demo account | |
| --- | --- |
| Email | `veyloqinfo+playreview@gmail.com` |
| password | 'Test@13245' |
| Profile page | https://veyloqinfo.vercel.app/u/7483062892 |
| Company page | https://veyloqinfo.vercel.app/5459911233 |

Note for the reviewer:

> Open the app and sign in with this email and password. No code or extra step is needed. The account has a published sample page. NFC writing needs a phone with NFC and a blank card; all other features work without it.

**Data safety.** Data is encrypted in transit, users can ask for deletion, and nothing is sold or used for advertising.

| Data | Collected | Why |
| --- | --- | --- |
| Name, email address | Yes | Account and the public page |
| Phone number, address | Yes, optional | Shown on the page |
| Photos and documents | Yes, optional | Shown on the page |
| Contacts typed or scanned from paper cards | Yes, optional | Saved for the user |
| App interactions (page views, button taps) | Yes | Counts shown to page owners |

The app does not read the phone's contact list or location. A scanned card photo is read on the phone and not uploaded.

**Permissions:** camera (photos and card scanning), NFC (writing cards), internet, vibration. On Android 9 and older, taking a photo also asks for storage.

## Release steps

1. Register at https://play.google.com/console (one-time fee, identity check).
2. Create the app, then fill in the listing and forms above.
3. **Play App Signing:** choose to use your own key and follow Google's instructions to add the key from `veyloq-signing`. Then people who installed the APK from the website can update from the Play Store. Otherwise they must uninstall first.
4. New personal developer accounts must run a closed test (12 testers for 14 days at the time of writing) before asking for production access.
5. After the first upload, open **App integrity** and copy the app signing SHA-256. If it differs from the one in `public/.well-known/assetlinks.json`, add it there, or profile links will not open in the Play version.

## Every update

Raise `versionCode` in `mobile/app.json`, rebuild the bundle, and upload it.
