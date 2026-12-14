/* ═══ i18n/en-legal ═══
   Inglés (de Estados Unidos): los textos legales de StrataFit (data/legal), el Aviso legal y condiciones de uso y la Política
   de privacidad, con las tarjetas de su resumen, y el consentimiento informado para los datos de salud. Es una traducción:
   cada texto dice al empezar que, si hay diferencias, vale el español. Se descarga en lugar de data/legal con la app en inglés
   (core/lazy, loadLegal) y tiene sus mismos apartados, en el mismo orden (tests/legal.test.mjs lo comprueba). El formato, el
   de data/legal.
*/
import { setLegal } from '../profile/legal.js';
setLegal({
  terms: `
# Legal notice and terms of use

This is a translation provided for convenience. If there is any discrepancy, the Spanish version prevails.

## 1. Identification of the owner

StrataFit is a training, nutrition, and physical activity tracking application developed and managed by V. M. Rodriguez Mazuelas.

- Owner: [[NOMBRE_LEGAL_COMPLETO]].
- Tax identification and business address, where required: [[DATOS_IDENTIFICATIVOS_APLICABLES]].
- Direct contact: [[CONTACTO_PUBLICO]].
- In-app contact: [Profile → Bugs and suggestions](#contact); for matters concerning personal data, with the type “Privacy and data.”
- Official web channel: https://victorroma01.github.io/Fitflow/.

You can use these channels for questions, incidents, complaints, and reports of rights infringements. The direct contact also works if you cannot access your account.

## 2. Purpose

StrataFit helps you organize workouts, look up exercises, log food, track body measurements and progress, and plan activity and wellbeing habits. Its purpose is informational, organizational, and personal tracking; it does not provide diagnosis, treatment, or personalized medical advice and does not replace professional care.

## 3. Access and terms of use

You must use StrataFit in accordance with these terms and applicable law. You can read them before accepting them. To create an account, you must be 18 or older and expressly accept these terms, with the capacity to accept them. We keep the accepted version and its date and time.

During the testing phase, the service is free of charge, for personal and non-commercial use, through the official channels. Using it creates no payment obligation. This restriction on the use of the app does not restrict the rights in the open database described in section 9. You may stop using the service at any time, without prejudice to your rights.

## 4. Testing phase and availability

The service is under development. Some features may be experimental, incomplete, or subject to change. Errors, interruptions, incompatibilities, synchronization problems, or data loss may occur. We do not guarantee uninterrupted availability or the complete absence of errors. We will take reasonable and legally required measures to maintain security, fix issues, and reduce risks.

We recommend exporting independent copies of your important records. We may carry out maintenance and changes for technical, legal, security, or improvement reasons; we will communicate significant changes or the end of testing with reasonable advance notice where appropriate and possible. The testing phase does not remove legal obligations or non-waivable rights.

## 5. Account and security

Keep your credentials confidential and use a strong password that differs from those of other services. If your account has an email address, it must be yours and you must be able to access it; keep it up to date in Settings → Account: you use it to sign in and to recover your password. Report suspicious access as soon as possible. We may take proportionate measures in response to incidents. You can delete your account in Settings → Account → Delete account or in Privacy. Accounts with two years without activity are deleted automatically, as explained in the [Privacy policy](#privacy).

## 6. Permitted use and prohibited conduct

Use StrataFit lawfully and respect the rights of others. Unauthorized access to accounts or private data, bypassing security controls, introducing malicious code, impersonation, fraud, and deliberate interference with the service are prohibited. Abusive automated extraction that compromises its availability and the exploitation of protected elements without authorization are not allowed, except for uses permitted by law or by a license.

The food API requires authentication and applies technical request limits, per account, per connection, and in total, to protect availability. These limits do not restrict the lawful reuse of the derivative database, which is offered separately under the ODbL. The app may ask you to wait before repeating a request or temporarily restrict access in response to abuse.

## 7. Intellectual and industrial property

© 2026 V. M. Rodriguez Mazuelas. All rights reserved in StrataFit’s own elements. The code, visual identity, design, texts, illustrations, animations, and other original content are protected to the extent applicable law provides. The rights belong to the owner or to their respective authors and licensors.

A limited, non-exclusive, and non-transferable permission is granted to use the testing app for personal and non-commercial purposes, without transfer of ownership. Reproducing, transforming, modifying, distributing, communicating to the public, reselling, or exploiting its protected elements is not authorized without permission, a license, or a legal exception. A public repository does not in itself grant general rights; the specific licenses of its components prevail.

Third-party trademarks, libraries, images, fonts, and data are governed by their own licenses. We claim no exclusive rights over third-party materials, over user data, or over the open Library described in section 9.

## 8. Training, health, and nutrition

Routines, exercises, illustrations, animations, goals, calculations, and recommendations are for guidance, may contain simplifications or errors, and may not suit your circumstances. Consult a qualified professional before starting or changing a program, especially if you have injuries, illnesses, pregnancy, allergies, intolerances, or medical treatments.

Adapt technique, intensity, diet, and rest to your health and experience. If you experience unusual pain, dizziness, severe breathing difficulty, or other worrying symptoms, stop the activity and seek help; in an emergency, call the emergency services. Estimates are not clinical measurements and do not guarantee physical results. Visual references do not replace technical supervision when it is needed. Do not use StrataFit as the only source for decisions that may affect your health.

## 9. Food Library and Open Food Facts

The Library contains a derivative database of [Open Food Facts](https://world.openfoodfacts.org/), built from the revision published on October 10, 2025 ([source revision](https://huggingface.co/datasets/openfoodfacts/product-database/tree/7f75c003d7ba579cad106e0340fd03a4fe280f3c)). StrataFit has selected records, normalized fields and identifiers, grouped alternative codes, applied quality checks, and added an indicative classification into 16 categories. The revision date is not the date each product was last updated.

The derivative database is available under the [Open Database License 1.0 (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/). The individual source contents are subject to the [Database Contents License 1.0 (DbCL)](https://opendatacommons.org/licenses/dbcl/1-0/) and to any third-party rights that may apply. Open Food Facts images, if used, are separately governed by the applicable CC BY-SA license and other relevant rights. StrataFit is not affiliated with or endorsed by Open Food Facts.

You can download free of charge, without signing in, a copy of the derivative database in a reusable format, with its documentation and licenses, from its public repository: [StrataFit Food Library](https://github.com/victorroma01/stratafit-food-library). As of the date of these terms, the published version is [V1.0](https://github.com/victorroma01/stratafit-food-library/releases/tag/v1.0), released on December 7, 2026. Uses, including commercial reuse, are governed by the corresponding license; the API limits do not change those freedoms. This permission does not extend to StrataFit’s code, brand, or other own elements, or to users’ private data.

Collaborative information may be incomplete, outdated, or incorrect. Categories and code groupings are indicative. A record without warnings is not a certification. The Nutri-Score, when available, is a general indicator: it does not replace reading the label, does not prove the absence of allergens, and is not individual advice. A missing value is not zero. The reference per 100 g or per 100 ml may not be verified: check it on the packaging. Do not convert mass into volume without reliable density information. Blocked records are not offered for nutrition logging from the Library, and records flagged for review require an additional check.

Always verify the product, values, ingredients, and allergens on the packaging or with the manufacturer, especially if you have allergies or dietary needs. If you find an error, you can report it through the contact channel. If you use the available external search, its data has the same limitations and may differ from the Library’s.

**Source:** Open Food Facts — ODbL 1.0. Data adapted by StrataFit. [Reuse conditions](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/).

## 10. User content

You keep your rights over the records, photos, and other content you provide. You must have the necessary permissions for third-party materials and must not provide unlawful content. Using this data to provide the service to you does not imply a general transfer of rights or its inclusion in the public Library. Personal data is governed by the [Privacy policy](#privacy).

## 11. Third-party services and links

We use external providers for hosting, authentication, security, synchronization, and food lookups. Their services may have their own terms and limitations. We do not necessarily control their external content or guarantee its availability or accuracy; this does not exclude our obligations for selecting and integrating them.

## 12. Liability

Use the app prudently and bear its limitations in mind. To the extent permitted by law, the owner is not liable for harm attributable exclusively to unlawful or manifestly inappropriate use, to acts of third parties beyond their reasonable control, or to force majeure where the legal requirements are met. Nothing excludes liability for willful misconduct, for attributable personal injury where limiting it is prohibited, for data protection breaches, or in other legally non-waivable cases. The rights and guarantees of consumers and users remain intact.

## 13. Privacy

The [Privacy policy](#privacy) describes the purposes, data, providers, and rights. Accepting these terms is not consent to the processing of health data or to other operations that require consent: these are requested separately, like the [informed consent](#consent).

## 14. Suspension or termination

We may restrict or suspend access for serious breaches, security incidents, legal obligations, or the protection of the rights of others. Measures will be proportionate and communicated where appropriate, unless prevented by law or for security reasons. Suspension does not remove your rights over your data or authorize its unlawful deletion. The direct contact remains available to exercise them.

## 15. Updates and commercial evolution

We may update these terms for technical, functional, organizational, or legal changes. We will inform you of significant changes, their date, and their version, and we will request acceptance where necessary. If we offer paid features in the future, we will inform you of the total price, duration, renewal, cancellation, withdrawal, and refunds where applicable, and we will require express contracting. Using the free phase does not imply accepting future charges.

## 16. Applicable law, complaints, and jurisdiction

Spanish law applies, without prejudice to the mandatory protection rules of your place of habitual residence that may apply. You can use the direct contact, consumer bodies, and the competent courts. We do not impose a jurisdiction that deprives consumers of their legal rights.

© 2026 V. M. Rodriguez Mazuelas — StrataFit. Rights in own elements reserved, without prejudice to third-party licenses and rights.
`,
  privacy: `
# StrataFit privacy policy
> Your progress. Your data. Your privacy.

This is a translation provided for convenience. If there is any discrepancy, the Spanish version prevails.

This policy explains what data we process, why, how we protect it, and what rights you have. It complements the [Legal notice](#terms). During testing, the service is free of charge and for personal use; it does not describe processing for payments or subscriptions that do not exist yet.

## 1. Data controller

StrataFit, managed by V. M. Rodriguez Mazuelas. Controller: [[NOMBRE_LEGAL_COMPLETO]]. Direct privacy contact: [[CONTACTO_PUBLICO]], available even if you cannot access your account. You can also write from [Profile → Bugs and suggestions](#contact), with the type “Privacy and data.”

StrataFit has not appointed a data protection officer. Regulation (EU) 2016/679, the General Data Protection Regulation (GDPR), and Spanish Organic Law 3/2018 (LOPDGDD) apply.

## 2. Information we process

**Account.** Email address, username, account identifier, and credentials managed by Firebase Authentication. The email address is required when creating an account and optional for accounts created before it was requested, which keep an email-shaped identifier that is not a real mailbox until they add one. It is used to sign in, confirm account changes, and recover the password; Firebase Authentication stores it, not the database of your records. We do not require your real name, phone number, ID document, address, precise location, or bank details. Choose a username that does not identify you directly. The password you choose is not shown in the admin panel. If you forget it, you can choose a new one with a link sent to your email address. For an account without an email address, if you ask to reset it, the temporary password generated by the administrator may be visible to them for 24 hours, and you must change it when you sign in.

**Training, nutrition, and progress.** Routines, exercises, sets, repetitions, loads, effort, notes, sessions, records, history, foods, quantities, meals, calories, nutrients, water, goals, weight, measurements, age, height, sex, activity, and derived statistics, depending on the data you provide. This data may reveal health information, so we ask for your explicit consent before processing it. We do not ask for diagnoses, medication, or illnesses.

**Nutrition confirmations and Library picks.** When you confirm a label’s reference (per 100 g or per 100 ml), your account stores the product code, the confirmed reference, the data version and its fingerprint, and the date. It also stores the last products you chose in the Library (“Recently chosen”: code, name, unit, and quantity) and, if you copy a meal without being able to check it, what is pending a check. What you add with a barcode from the external search or from “My foods” keeps that code in your diary and in your Regulars, so that it can be checked again in the Library when you copy it or add it again. This is private data: it is not added to the Library.

**Profile and preferences.** Username, sex, optional photo, appearance, units, sound, welcome tour, and other settings. **Acceptance and consent:** versions, date and time of acceptance and, where applicable, of withdrawal.

**Bugs and suggestions.** Message, username, app version, and, if you authorize attaching them, technical browser information and recent errors. Avoid writing unnecessary health or private information in messages and diagnostics.

**Technical data and requests.** Operating system category of the last device (iPhone, Android, or other); connection data such as IP address, browser, session identifiers, and requests. Library requests and their counters are explained in sections 8, 10, and 15. Your email address is a direct identifier, and information linked to an account may also be personal data.

## 3. Purposes

Managing accounts and access; storing, recovering, and synchronizing records; personalizing the experience; calculating and showing fitness and nutrition tracking; looking up product information; remembering nutrition confirmations; handling messages and requests; sending the messages your account needs (confirming your email address, changing it, and resetting your password), with no commercial communications; protecting the infrastructure, preventing abuse, maintaining availability, improving technical compatibility, and complying with legal obligations.

We do not sell or rent personal data, commercialize your diaries, or use them for advertising. Unit confirmations are not reused to train models or to update the Library automatically.

## 4. Legal bases

- Article 6(1)(b) GDPR, performance of the service you request: account, authentication, ordinary requests, storage, synchronization, and necessary features.
- Article 6(1)(a), consent: the optional photo and the processing of health-related information for your personal tracking; for this data, the explicit consent of Article 9(2)(a) also applies, which is collected through the [informed consent](#consent). Requests that may reveal health information are only processed within that framework and to provide the feature you ask for.
- Article 6(1)(f), legitimate interest: security, abuse prevention, maintenance, and basic technical statistics, subject to necessity, minimization, and balancing of rights. It is not, on its own, an Article 9 exception for processing health data.
- Article 6(1)(c), applicable legal obligations.

A username, credentials and, for new accounts, an email address are necessary to have an account. StrataFit’s tracking features process health data: without consent they cannot be provided. Even so, reading the legal texts, exporting or erasing your data, deleting the account, and using the direct contact do not depend on that consent. Optional data may be omitted. You may withdraw your consent at any time, without affecting the lawfulness of prior processing.

## 5. Storage and synchronization

We combine storage on the device and in the cloud linked to the account. Synchronization helps recover records and use them on compatible devices, but it does not guarantee recovery in every case, especially during testing. Export copies and keep them safe.

Firebase (Google) manages authentication, storage, and synchronization; the main database for private records is configured in Madrid (Spain). Other Firebase services may operate outside the European Economic Area (EEA). Supabase hosts the food Library in Ireland (EU); the diary and personal confirmations stay in the account’s private system. See sections 12 and 13.

## 6. Access and confidentiality

Private records are not intended for other users. Ordinary access to them is protected by authentication and per-account access rules. The admin panel may show the username, sex, registration date, appearance, unit, and sound preferences, onboarding status, operating system category, the record of acceptance and consent, and the messages you send. The panel does not show the email address, the password you choose, workouts, meals, history, measurements, nutrition confirmations, backup, or photo.

Privileged technical access to the infrastructure and service logs may exist; it is limited to what is necessary for security, justified troubleshooting, or legal obligations, with confidentiality and controls. Authorized providers may act within their functions and contractual safeguards.

## 7. Profile photo

It is optional and personalizes your profile. It is uploaded to the cloud only with your authorization. It is not shown to other users or in the admin panel, and it is not used for advertising, facial recognition, biometric identification, public disclosure, or artificial intelligence training. You can remove it in Profile, subject to applicable residual retention.

## 8. Food search and scanner

The Library is an adapted copy of Open Food Facts hosted by Supabase. When you search for a product, browse categories, open a record, or scan a code, the necessary parameters (text, category, language, identifier or barcode, and page), a Firebase ID token, and connection data are transmitted. The token contains the account identifier and other technical authentication attributes, such as the email-shaped identifier and, if it has one, the role. It is used to authenticate the request and apply usage limits. Your password, refresh token, diary, measurements, and workout history are not sent for these requests.

We do not keep a search history: what you type in the search box is not kept in the app or in the Library. The provider’s technical logs may contain request information; a request linked to an account may be personal data and may sometimes reveal health information. We do not use it to build commercial profiles. Do not type diagnoses, people’s names, or other private data in the search box.

If you use the external internet search, the text or code and the information inherent to the connection are transmitted to Open Food Facts; we do not send it your credentials, the Firebase token, the diary, or measurements. Before you add a product with a barcode from it, or from “My foods,” that code is checked in the Library, with your session token, so that a blocked product is not logged. That check is repeated when you copy or re-add something logged with a code. Without a valid session it cannot be done: those products are not added, and copies are made and checked when you sign back in. Camera images used for scanning are processed on the device and are not transmitted to Supabase or Open Food Facts. You can revoke camera permission in the browser or device settings.

## 9. Security

We use HTTPS, Firebase authentication, cryptographic protection of credentials, encryption at rest in compatible services, per-account rules, API access controls, separation between the Library and private records, and abuse prevention mechanisms. There is no absolute security. Use a strong, unique password, sign out on shared devices, and report suspicious access. We will manage incidents and, where legally required, notify the authorities and affected people.

## 10. Protection against automated access

Firebase App Check and Google reCAPTCHA Enterprise protect compatible services and may process device, browser, connection, and request information to assess risks. Google processes that information on behalf of StrataFit, as a data processor.

The Library API checks the Firebase token and limits requests: per account, with a counter linked to a fingerprint of the identifier; per connection, with a fingerprint of the IP address computed with a secret key that changes every day (the IP is not stored); and in total, with a daily cap for all accounts measured with figures that contain no one’s data. An account that abuses the service may be blocked in the Library with that same fingerprint of the identifier. None of this amounts to anonymization or guarantees the absence of abuse.

## 11. Advertising, cookies, and local storage

We do not show third-party advertising or use advertising tracking or behavioral analytics tools such as Google Analytics. We use the device’s local storage, a temporary memory of requests, session identifiers, and the mechanisms necessary for authentication, operation, preferences, and security. reCAPTCHA may use technical cookies and process browser and connection information. Operating system statistics are technical, not commercial. If we add non-essential technologies that require consent, we will ask for it before enabling them.

## 12. Providers and recipients

- [Firebase (Google)](https://firebase.google.com/support/privacy): authentication (including sending account emails), storage, synchronization, security, and associated services.
- Google reCAPTCHA Enterprise: abuse prevention, on behalf of StrataFit, as a data processor.
- [GitHub Pages](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement): website hosting and technical access data.
- [Supabase](https://supabase.com/legal/customer-resources/data-processing-addendum): hosting and API of the Library, with the processing of requests, the token, and technical data, as a processor within the contracted service. Contracting entity: Supabase Pte. Ltd. (Singapore).
- [Open Food Facts](https://world.openfoodfacts.org/): source of the Library and recipient of the external requests you make.

We limit disclosures to the purposes described. Processors act under the applicable contractual safeguards; where a provider acts as an independent controller, its own policy applies. We may disclose data when legally required or upon a valid request from a competent authority.

## 13. International transfers

Although the main databases are in Madrid and Ireland, authentication, support, security, logs, and subprocessors may operate outside the EEA. Firebase Authentication uses infrastructure in the United States. Supabase publishes its [list of subprocessors](https://supabase.com/legal/customer-resources/subprocessor-list), with infrastructure that may be outside the EEA, such as the United States and Singapore.

Transfers are made in accordance with Chapter V of the GDPR. Supabase: the European Commission’s standard contractual clauses (Decision 2021/914, module 2, controller to processor), incorporated into its data processing addendum. Google (Firebase): the standard contractual clauses in its data processing terms and Google LLC’s certification under the EU-U.S. Data Privacy Framework. GitHub: the European Commission’s standard contractual clauses, according to its privacy statement. You can request information and a copy of the relevant safeguards through the privacy contact.

## 14. Diagnostics and backups

Diagnostic files and exportable copies are not sent to the administrator automatically: they are shared when you decide. The private cloud backup is linked to your account and has the same access controls. Review files before sharing them and keep them safe. The copies you export remain under your control, outside StrataFit’s direct control.

## 15. Retention

- Account, records, and synced nutrition confirmations: while they are necessary for the account and its purpose. If two years pass without activity, the account and all its data are deleted automatically; opening the app online while signed in counts as activity.
- Erasure, withdrawal of consent, and account deletion: the deletion of active records starts when you confirm it; disconnected devices apply the change when they reconnect. A monthly cleanup removes the remains of deleted accounts; it does not guarantee instant deletion from every medium.
- Messages and the record of acceptance and consent: while the account exists and, after its deletion, only when an obligation or a valid basis requires keeping limited evidence with restricted access.
- Temporary passwords: visible to the administrator for 24 hours; they are then deleted in the cleanup.
- Temporary memory of requests: only in the app’s memory, without being stored on the device. External searches are remembered for 10 minutes; Library lists, for 30 minutes; and Library records, for 24 hours. It is cleared when you close the app, sign out, or switch accounts, and it does not keep what you type in the search box outside that memory.
- Library: the request counters per account and per connection are pseudonymous (fingerprints, without the IP) and are deleted automatically; the target period is up to 25 hours after the last request if the cleanup job works correctly. Daily usage figures are totals, with no one’s data. The list of blocked accounts keeps the fingerprint of the identifier, the reason, and the dates while the block lasts. Supabase’s ordinary API and database logs are currently kept for one day under the contracted plan, without prejudice to other logs and the provider’s justified retention; there is no guarantee that all infrastructure data is deleted within that period.
- Firebase: its documentation provides for up to 180 days to remove authentication information from active systems and backups after a deletion request, and a few weeks for logged IP addresses.

There may be limited residual retention justified by security, backups, legal obligations, or the defense of rights, with restricted access. It is not used to reactivate deleted records.

## 16. Control and deletion

**Sign out.** Deletes the session and the private data on the current device; synced records stay in the account.

**Delete all data.** Deletes the active records on the device and in the account, nutrition confirmations, photo, sex, and the private cloud backup, without deleting the username, email address, credentials, preferences, messages, or records that must be kept. You are informed before confirming.

**Withdraw consent.** From Privacy → Your data → Withdraw consent. The processing that depends on it stops, records are deleted according to the erasure procedure, and the account remains. Prior export, erasure, and rights do not depend on consenting again. If you go back to tracking, you will be asked for new consent; deleted data is not restored automatically.

**Delete your account.** You can delete it yourself from Settings → Account → Delete account or from Privacy; it requires confirmation and, where applicable, authentication. It deletes access and active data, including records, confirmations, photo, profile, backup, and messages, with the residual limitations of section 15. It cannot be undone. You must delete the files you exported yourself. Devices honor the deletion and do not resynchronize old data.

## 17. Rights

You can exercise the rights of access, rectification, erasure, restriction, portability, and objection, and withdraw consent where applicable, as well as the rights regarding decisions based solely on automated processing with legal or similarly significant effects. The tracking calculations described do not make that kind of decision.

You can view and correct your records, export a CSV or a reusable copy, withdraw consent, and request deletion from the app. For other rights, or if you cannot sign in, use the direct contact. We will verify your identity proportionately and ask only for what is necessary. We normally respond within one month, extendable by two further months if the GDPR conditions are met and we tell you within the first month. You can file a complaint with the [Spanish Data Protection Agency](https://www.aepd.es/).

## 18. Minors

StrataFit is intended for people 18 or older. Age is declared at registration; no ID document or date of birth is requested to verify it. If we learn that an account belongs to someone under 18, we will take the necessary measures to stop the processing and delete it in accordance with the law.

## 19. Changes

We update this policy when features, technologies, security, regulations, or processing change. We will inform you of significant changes before applying them and will ask for new consent only when necessary. The current version is available in Privacy and can be read without an account from the sign-in screen.

## 20. Our commitment

Your information is processed to help you manage your tracking, not to turn it into a commercial product. Your effort belongs to you. So does your progress.

StrataFit — Training, nutrition, and personal progress.
`,
  consent: `
# Informed consent for the processing of health data

This is a translation provided for convenience. If there is any discrepancy, the Spanish version prevails.

This is the explicit consent you give by checking the separate, unchecked box “I expressly consent to the processing of my health data for the physical, sports, and nutrition tracking described in the informed consent of StrataFit. I know that I can withdraw it at any time” when you create your account or accept the terms. It complements the [Privacy policy](#privacy) and is not part of accepting the general terms. Controller: [[NOMBRE_LEGAL_COMPLETO]] (StrataFit). Contact: [[CONTACTO_PUBLICO]].

## 1. What you consent to

You expressly consent to the processing of the data about your health that you choose to provide, and of the data derived from it, to manage your personal physical, sports, and nutrition tracking. You do not authorize advertising, selling data, or its inclusion in the public Library.

## 2. What data it covers

- Training: routines, exercises, sets, repetitions, loads, effort, notes, and records.
- Nutrition: meals, foods and quantities, calories, nutrients, water, goals, and confirmations of the nutrition reference.
- Body: weight, measurements, sex, age, height, activity, and goal used in the calculations.
- Progress: history, personal records, achievements, and statistics derived from the above.
- Food requests: the text or code linked to your account, to the extent that it may reveal health information and is necessary for the request you make.

Diagnoses, illnesses, and medication are not requested. Avoid writing them in notes or search boxes.

## 3. What we use it for

To store and show your records, calculate estimates of calories, nutrients, loads, and progression, show your progress and records, look up food information for your records, remember nutrition confirmations, synchronize your devices, and keep your private backup. It is not used for advertising purposes or sold. These calculations do not produce decisions based solely on automated processing with legal or similarly significant effects on you.

## 4. Legal basis

The consent of Article 6(1)(a) and the explicit consent of Article 9(2)(a) of the General Data Protection Regulation (GDPR), for this tracking purpose. The other bases, which apply to the account, security, and legal obligations, are in the [Privacy policy](#privacy). Consent is voluntary, specific, and separate from the general terms.

## 5. Who can see it and where it is stored

Private records are stored on your device and in Firebase, linked to your account, with the main database in Madrid. Ordinary access is limited to your account. The StrataFit administrator does not see your workouts, meals, measurements, or backup, or your nutrition confirmations; they may see the profile data described in the Privacy policy, such as sex. Privileged technical access may exist, limited and subject to confidentiality safeguards.

Library requests transmit the necessary parameters and a Firebase token to Supabase, with the main database in Ireland. If you request the external search, the text or code goes to Open Food Facts. The diary and measurements are not sent to these providers to look up foods. Scanner images are processed on your device. Providers, retention, and transfer safeguards are explained in the Privacy policy.

## 6. If you do not give it

You can refuse, but without your consent you cannot use the app with your account, because all its tracking features process this data. Without giving it, you can still read the legal texts, export or erase your data, delete the account, and use the direct contact. You do not need to consent to the processing of health data to request the deletion of an account.

## 7. How to withdraw it

In Privacy → Your data → Withdraw consent, at any time and as easily as you gave it. The tracking processing based on it stops, and private records are deleted, including nutrition confirmations and the corresponding backups; disconnected devices apply the change when they reconnect. The account is kept. Justified residual periods, described in the Privacy policy, may apply. Withdrawing it does not affect the lawfulness of prior processing. If you want to keep your data, export a copy first; if you consent again, deleted data is not restored automatically.

## 8. Record

We keep the version of this text you accepted, the date and time of consent and, if you withdraw it, those of the withdrawal, linked to your account and for the periods described in the Privacy policy. You can view them in Privacy → Your data. If the purposes or conditions change in a way that requires new consent, we will ask for it expressly before the new processing.

## 9. Rights and contact

In addition to withdrawing consent, you can exercise the rights of access, rectification, erasure, restriction, portability, and objection where applicable. Use the [privacy contact](#contact) or the direct contact, even if you cannot access your account. You can file a complaint with the Spanish Data Protection Agency. Deadlines, recipients, and safeguards are in the Privacy policy.
`,
  cards: `
Sign-up with only the essentials|Email, username, and password, without your real name or phone number.
Protected information|Your records are tied to your account through authentication and security mechanisms.
Storage and syncing|Your records, in a database configured in Madrid; the food Library, in Ireland (EU). Other services may operate outside Spain.
No advertising or commercial tracking|We do not sell your data or use it to personalize ads.
Private scanner|The images used to scan food are processed on your device.
You are in control|Manage, export, or delete your information and exercise your privacy rights.
`
});
