import { claim, ev, finalizeGuide, source, tierReason, VERIFIED_AT } from "../helpers";

const sources = [
  source(
    "composio-gmail",
    "Composio toolkit: Gmail",
    "https://docs.composio.dev/toolkits/gmail",
    "composio",
  ),
  source(
    "google-oauth2",
    "Google Identity: Using OAuth 2.0 to Access Google APIs",
    "https://developers.google.com/identity/protocols/oauth2",
    "official",
  ),
  source(
    "google-web",
    "Google Identity: Using OAuth 2.0 for Web Server Applications",
    "https://developers.google.com/identity/protocols/oauth2/web-server",
    "official",
  ),
  source(
    "google-prod",
    "Google Identity: OAuth app state overview",
    "https://developers.google.com/identity/protocols/oauth2/production-readiness/overview",
    "official",
  ),
  source(
    "google-verify",
    "Google Cloud Help: OAuth App Verification",
    "https://support.google.com/cloud/answer/13463073",
    "official",
  ),
  source(
    "google-faq",
    "Google Cloud Help: OAuth verification FAQ",
    "https://support.google.com/cloud/answer/13463817",
    "official",
  ),
  source(
    "gmail-scopes",
    "Gmail API: Choose Gmail API scopes",
    "https://developers.google.com/workspace/gmail/api/auth/scopes",
    "official",
  ),
];

export const googleGuide = finalizeGuide({
  slug: "gmail",
  app: {
    name: "Gmail (Google)",
    website: "https://workspace.google.com/products/gmail/",
    category: "Email",
    description:
      "Gmail through Google OAuth. The hardest common case here: restricted scopes, a 100-test-user ceiling, seven-day test tokens, and a security assessment before public launch.",
    mark: "GM",
    accent: "#c5221f",
  },
  summary: claim(
    "Google is easy to start and slow to finish. Internal or Testing mode works in under an hour, but Gmail read access is a restricted scope: public launch needs Google verification and, if you store mail data, a security assessment.",
    "sourced",
    "google-verify",
    "Apps that request access to scopes categorized as sensitive or restricted must complete Google's OAuth app verification before being granted access.",
  ),
  decision: {
    tier: 4,
    tierReason: tierReason(
      "Public Gmail access needs restricted-scope verification and a security assessment. The wait is measured in weeks, not days, and a Workspace admin can still block the app.",
      "google-oauth2",
      "A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of \"Testing\" is issued a refresh token expiring in 7 days, unless the only OAuth scopes requested are a subset of name, email address, and user profile",
    ),
    yourTime: {
      minutesMin: 45,
      minutesMax: 90,
      label: "45–90 min for a working test app, before verification materials",
      evidence: ev(
        "inferred",
        undefined,
        undefined,
        "Estimated from the Cloud Console setup, consent screen, scopes and a redirect test. Google does not publish a hands-on setup estimate.",
      ),
    },
    providerWait: {
      label: "0 days internal/testing · 6+ weeks restricted, plus assessment",
      daysMin: 0,
      daysMax: 42,
      evidence: ev(
        "sourced",
        "google-faq",
        "An additional Security assessment is required to demonstrate a minimum level of capability in handling data securely and deleting user data upon user request. | 6 weeks",
      ),
    },
    internalUse: claim(
      "Instant for a Google Workspace organization. Choose the Internal user type and every account in the organization can use it without Google verification.",
      "sourced",
      "google-prod",
      "All users within your organization can access. Verification is not required.",
    ),
    publicUse: claim(
      "Public access requires verification for sensitive or restricted scopes. Restricted Gmail scopes also need an annual security assessment if you store or transmit the data.",
      "sourced",
      "gmail-scopes",
      "If you store restricted scope data on servers (or transmit), then you must go through a security assessment.",
    ),
    managedAuth: {
      status: "available",
      toolkitUrl: "https://docs.composio.dev/toolkits/gmail",
      note: "Composio's managed Google app is the fastest path for a prototype. It still cannot grant a scope Google has not approved for that client; for a different Gmail scope you need your own verified OAuth app.",
      evidence: ev(
        "sourced",
        "composio-gmail",
        "Composio-managed OAuth available?** Yes",
      ),
    },
    needOwnApp: claim(
      "Use managed auth if your tools only need Composio's approved Gmail scopes. Bring your own app for your consent-screen identity, a dedicated quota, an unapproved scope, or when a Workspace admin requires your own client.",
      "inferred",
      "composio-gmail",
      undefined,
      "A recommendation from Composio's managed-vs-custom tradeoff and Google's verification rules, not a Google requirement.",
    ),
  },
  requirements: {
    account: claim(
      "A Google Cloud project that will own the OAuth client, plus the Gmail API enabled. If the project belongs to a Workspace organization, you need permission to edit OAuth settings.",
      "sourced",
      "composio-gmail",
      "Open the Google Cloud console and select the project that will own the OAuth app, or create one.",
    ),
    appType: claim(
      "An External app for users anywhere, or an Internal app limited to your Workspace organization. External starts in Testing; Internal skips verification but cannot serve outside accounts.",
      "sourced",
      "google-prod",
      "Apps for use inside a Google Workspace organization only: These applications are private and restricted to users within your own Google Workspace domain.",
    ),
    redirectUris: {
      httpsOnly: true,
      localhost: true,
      exactMatch: true,
      notes: claim(
        "The redirect URI must exactly match an authorized URI, including scheme, case and trailing slash. HTTPS is required except for loopback development, where Google's own examples use http://localhost:8080.",
        "sourced",
        "google-web",
        "Note that the http or https scheme, case, and trailing slash ('/') must all match.",
      ),
    },
    pkce: claim(
      "PKCE is not part of Google's documented web-server flow; the web flow uses a client secret and exact redirect matching. Native and installed apps use PKCE.",
      "inferred",
      "google-web",
      undefined,
      "Inferred from the web-server guide, which documents the client secret exchange and does not mention PKCE.",
    ),
    tokenLifetime: claim(
      "Access tokens last about an hour. Testing-mode External apps get refresh tokens that expire in 7 days; published apps generally keep refresh tokens until revocation or six months of disuse.",
      "sourced",
      "google-oauth2",
      "A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of \"Testing\" is issued a refresh token expiring in 7 days, unless the only OAuth scopes requested are a subset of name, email address, and user profile",
    ),
    scopes: [
      {
        scope: "gmail.readonly",
        why: "Read messages and settings. Restricted: public use requires Google verification and usually a security assessment.",
        reviewTrigger: true,
        evidence: ev(
          "sourced",
          "gmail-scopes",
          "https://www.googleapis.com/auth/gmail.readonly",
        ),
      },
      {
        scope: "https://mail.google.com/",
        why: "Full mailbox access, including permanent deletion. Restricted and hardest to justify under Google's minimum-scope policy.",
        reviewTrigger: true,
        evidence: ev(
          "sourced",
          "gmail-scopes",
          "Request this scope only if your application needs to immediately and permanently delete threads and messages, bypassing the trash. You can perform all other actions using less permissive scopes.",
        ),
      },
      {
        scope: "gmail.send",
        why: "Send email as the user. Sensitive rather than restricted, but still requires verification for public use.",
        reviewTrigger: true,
        evidence: ev(
          "sourced",
          "gmail-scopes",
          "Send email on your behalf.",
        ),
      },
      {
        scope: "gmail.metadata",
        why: "Headers and labels only. A restricted metadata scope that cannot be combined with content scopes in one request.",
        reviewTrigger: true,
        evidence: ev(
          "sourced",
          "composio-gmail",
          "Gmail treats `gmail.metadata` as a restricted metadata-only scope, and it is not compatible with broader content-access scopes such as `gmail.readonly`, `gmail.modify`, or `mail.google.com` in the same OAuth request.",
        ),
      },
    ],
  },
  steps: [
    {
      title: "Create or select the Google Cloud project",
      detail:
        "Use a dedicated project for the OAuth app. Enable the Gmail API under APIs & Services → Library.",
      actor: "you",
      whyNotAgent:
        "Cloud Console changes require your Google login and project permissions. An agent can prepare the exact console path and scope list, but cannot accept the project-level changes.",
      evidence: ev(
        "sourced",
        "composio-gmail",
        "Open the [Google Cloud console](https://console.cloud.google.com/) and select the project that will own the OAuth app, or create one.",
      ),
    },
    {
      title: "Configure branding and audience",
      detail:
        "Set the app name and support email under Google Auth Platform → Branding, then choose Internal or External under Audience. External starts in Testing.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-gmail",
        "An External app starts in **Testing**; add every account that will connect under **Test users**.",
      ),
    },
    {
      title: "Add the scopes",
      detail:
        "Under Data Access, add the exact scopes your tools request. Do not request full mailbox access when readonly is enough.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-gmail",
        "Under **Data Access**, click **Add or remove scopes** and add the scopes your auth config will request",
      ),
    },
    {
      title: "Create a Web application client",
      detail:
        "Create the OAuth client, add the exact authorized redirect URI, and copy the client ID and secret immediately.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-gmail",
        "Click **Create**. Copy the **Client ID** and **Client secret** before you close the dialog, and store the secret privately.",
      ),
    },
    {
      title: "Add test users",
      detail:
        "While External is in Testing, only listed test users can connect. Add every Google account used for development and demos.",
      actor: "you",
      evidence: ev(
        "sourced",
        "google-prod",
        "Only users explicitly added to the test user allowlist can access the app (limited to a hard cap of 100 test users).",
      ),
    },
    {
      title: "Build the authorize URL",
      detail:
        "Use the Google authorization endpoint with client_id, redirect_uri, response_type=code, scope and state. Request offline access if you need a refresh token.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "google-web",
        "The value must exactly match one of the authorized redirect URIs for the OAuth 2.0 client",
      ),
    },
    {
      title: "Exchange the code and store the refresh token",
      detail:
        "Exchange at the token endpoint, encrypt the refresh token, and refresh access tokens before they expire. Handle invalid_grant by sending the user through consent again.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "google-oauth2",
        "You must write your code to anticipate the possibility that a granted refresh token might no longer work.",
      ),
    },
    {
      title: "Publish and submit for verification",
      detail:
        "Move the app to In production and submit the sensitive or restricted scopes in the Verification Center. Include a privacy policy, homepage and scope justification.",
      actor: "you",
      evidence: ev(
        "sourced",
        "google-verify",
        "Apps that request access to scopes categorized as sensitive or restricted must complete Google's OAuth app verification before being granted access.",
      ),
    },
    {
      title: "Complete the security assessment if required",
      detail:
        "If you store or transmit restricted Gmail data, use a CASA-authorized assessor. The assessment is annual and its cost and duration vary.",
      actor: "you",
      whyNotAgent:
        "The assessment is a third-party audit of your production systems. An agent can prepare evidence and policy pages, but cannot stand in for the assessor or the letter of assessment.",
      evidence: ev(
        "sourced",
        "gmail-scopes",
        "If you store restricted scope data on servers (or transmit), then you must go through a security assessment.",
      ),
    },
  ],
  blockers: [
    {
      title: "The demo breaks after seven days",
      detail:
        "External apps in Testing get refresh tokens that expire in seven days. This looks like a random auth bug when a demo is prepared days in advance.",
      fix: "Reconnect before each demo, or move the app to production before you rely on long-lived tokens. Do not build a production integration on Testing tokens.",
      evidence: ev(
        "sourced",
        "google-oauth2",
        "A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of \"Testing\" is issued a refresh token expiring in 7 days",
      ),
    },
    {
      title: "Access denied for a valid Google account",
      detail:
        "External apps in Testing only allow listed test users. A teammate or customer who is not on the list gets access denied.",
      fix: "Add the account under Test users, or move to Internal if every user is in your Workspace. Remember the 100-test-user ceiling.",
      evidence: ev(
        "sourced",
        "google-prod",
        "Only users explicitly added to the test user allowlist can access the app (limited to a hard cap of 100 test users).",
      ),
    },
    {
      title: "Restricted scope verification blocks launch",
      detail:
        "gmail.readonly and https://mail.google.com/ are restricted. Verification takes weeks and a security assessment can be required before approval.",
      fix: "Start verification as early as possible, use the narrowest Gmail scope, and budget for an annual CASA assessment. Do not plan a launch date you cannot move.",
      escalateWhen:
        "If verification is rejected, respond to the reviewer's email with the requested evidence instead of resubmitting a new app.",
      evidence: ev(
        "sourced",
        "google-faq",
        "An additional Security assessment is required to demonstrate a minimum level of capability in handling data securely and deleting user data upon user request. | 6 weeks",
      ),
    },
    {
      title: "The 100-new-user cap exhausts sign-in",
      detail:
        "Unverified apps using sensitive or restricted scopes are capped at 100 new users. When the cap is exhausted, Google can disable sign-in for your users.",
      fix: "Verify before you market the app. Monitor the cap during beta and do not use it as a substitute for production verification.",
      evidence: ev(
        "sourced",
        "google-faq",
        "unverified apps that are accessing restricted or sensitive scopes have a 100 new-user cap restriction",
      ),
    },
    {
      title: "Brand verification can expire before you publish",
      detail:
        "Treat brand verification approval as perishable. Earlier research found a seven-day validity window on Google's verification help page, but that wording is no longer on the current page — so the window is unconfirmed, not repealed.",
      fix: "Have the production domain, privacy policy and screenshots ready before submitting. Publish branding as soon as approval lands, and confirm the current validity window in the Verification Center.",
      evidence: ev(
        "unknown",
        undefined,
        undefined,
        "Google's OAuth App Verification help page no longer contains the seven-day 'Need to re-verify' wording found during earlier research, so we could not re-verify the window. Check the Verification Center for the current rule.",
      ),
    },
    {
      title: "A Workspace admin blocks the app",
      detail:
        "Even a verified app can be limited or blocked by a customer's Workspace admin. Verification does not override their policy.",
      fix: "Document the scopes and data handling for the customer's admin. Ask them to trust the app in the Admin console if their policy allows it.",
      evidence: ev(
        "sourced",
        "google-prod",
        "Google Workspace administrators have significant control over how OAuth apps access their organization's data, regardless of the app's settings in the Google Cloud Console.",
      ),
    },
    {
      title: "Consent is blocked for a scope Google has not approved",
      detail:
        "Google can block consent when the client asks for scopes that are not approved for that client, including after you add scopes beyond the default set.",
      fix: "Check the Verification Center and the client's approved scopes, remove the unapproved scope, and reconnect. Use your own verified app if you need a scope the managed app lacks.",
      evidence: ev(
        "sourced",
        "composio-gmail",
        "Google can block consent when the OAuth client requests scopes that Google hasn't approved for that client.",
      ),
    },
  ],
  testMode: [
    {
      title: "Testing mode is a seven-day sandbox",
      detail:
        "It is fine for a build week and dangerous for a pilot. Every test user must be allowlisted, and tokens die weekly.",
      fix: "Use Testing only during development. Before a pilot, decide between Internal (Workspace-only) and production verification.",
      evidence: ev(
        "sourced",
        "google-oauth2",
        "A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of \"Testing\" is issued a refresh token expiring in 7 days",
      ),
    },
    {
      title: "Use Internal if everyone is in one Workspace",
      detail:
        "Internal apps skip verification, the test-user cap and the seven-day token rule, but only accounts in your organization can connect.",
      fix: "Choose Internal when the integration is for your own company. Choose External only when outside accounts must connect.",
      evidence: ev(
        "sourced",
        "google-prod",
        "All users within your organization can access. Verification is not required.",
      ),
    },
    {
      title: "Test quota and scopes with a second account",
      detail:
        "A single developer account will not reveal test-user, Workspace policy or refresh-token edge cases.",
      fix: "Test with a second account outside your Workspace, then with a Workspace account whose admin restricts apps.",
      evidence: ev(
        "inferred",
        "google-prod",
        undefined,
        "A testing recommendation derived from the documented test-user and Workspace admin controls.",
      ),
    },
  ],
  evidenceSummary: {
    tested: [
      "Every sourced quote was checked against the fetched page text on 2026-12-07.",
      "The Google Cloud Console and documentation URLs were checked for reachability. No Google Cloud project or OAuth client was created.",
    ],
    sourced: [
      "Testing token expiry, refresh-token invalidation and the six-month rule: Google Identity, Using OAuth 2.0 to Access Google APIs.",
      "Redirect URI matching: Google Identity, Web Server Applications.",
      "User types, 100-test-user cap and Workspace admin controls: Google Identity, OAuth app state overview.",
      "Verification requirement: Google Cloud Help, OAuth App Verification. (An earlier seven-day brand-validity wording was found on that page during research but is no longer present; the guide now marks the window unknown.)",
      "Verification timelines and the 100-new-user cap: Google Cloud Help, OAuth verification FAQ.",
      "Gmail scope categories and security assessment: Gmail API, Choose Gmail API scopes.",
      "App setup steps and managed-auth status: Composio, Gmail toolkit.",
    ],
    reported: [],
    inferred: [
      "The 45–90 minute hands-on estimate is ours; Google does not publish one.",
      "PKCE being outside the documented web-server flow is inferred from the web-server guide.",
      "The recommendation to use Internal for company-only integrations is ours.",
    ],
    unknown: [
      "Google does not publish a fixed security-assessment duration or cost; CASA assessors quote separately.",
      "Whether a specific customer's Workspace admin will trust or block a verified app is customer-side.",
      "The current brand-verification validity window: Google's help page no longer carries the seven-day wording found earlier in research.",
    ],
  },
  sources,
  meta: {
    generatedBy: "human",
    reviewed: true,
    lastVerified: VERIFIED_AT,
    generator: "Curated from Google Identity docs, Google Cloud Help and Composio's Gmail toolkit page",
    notes:
      "No Google Cloud project or OAuth client was created. Quotes are exact excerpts from the fetched pages; the quote verifier re-checks them.",
  },
});
