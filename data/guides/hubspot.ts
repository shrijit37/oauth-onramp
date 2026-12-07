import { claim, ev, finalizeGuide, source, tierReason, VERIFIED_AT } from "../helpers";

const sources = [
  source(
    "composio-hubspot",
    "Composio toolkit: HubSpot",
    "https://docs.composio.dev/toolkits/hubspot",
    "composio",
  ),
  source(
    "hubspot-oauth",
    "HubSpot Developer Docs: Working with OAuth",
    "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/oauth/working-with-oauth",
    "official",
  ),
  source(
    "hubspot-tokens",
    "HubSpot Developer Docs: Manage OAuth tokens",
    "https://developers.hubspot.com/docs/api-reference/legacy/authentication/manage-oauth-tokens",
    "official",
  ),
  source(
    "hubspot-scopes",
    "HubSpot Developer Docs: Scopes",
    "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/scopes",
    "official",
  ),
  source(
    "hubspot-market",
    "HubSpot Developer Docs: App listing requirements",
    "https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/app-marketplace-listing-requirements",
    "official",
  ),
];

export const hubspotGuide = finalizeGuide({
  slug: "hubspot",
  app: {
    name: "HubSpot",
    website: "https://www.hubspot.com",
    category: "CRM",
    description:
      "CRM, marketing and sales software. Self-serve OAuth with a scope-category trap; the Marketplace is a separate manual review that can take up to 60 days.",
    mark: "HS",
    accent: "#ff5c35",
  },
  summary: claim(
    "A HubSpot OAuth app is self-serve and takes about half an hour. Required and optional scopes must match the app configuration exactly, and a public Marketplace listing adds a manual review of up to 60 days.",
    "sourced",
    "hubspot-market",
    "Once you submit your listing, the HubSpot Ecosystem Quality team will complete an initial review within 10 business days.",
  ),
  decision: {
    tier: 3,
    tierReason: tierReason(
      "Self-serve for your own OAuth app. Public distribution through the Marketplace is manually reviewed, and a mismatch between required and optional scopes breaks installs.",
      "hubspot-market",
      "App listing submissions are manually reviewed by the HubSpot Ecosystem Quality team and will be rejected if they do not meet the criteria outlined below.",
    ),
    yourTime: {
      minutesMin: 20,
      minutesMax: 35,
      label: "20–35 min for an app and a test install, before listing materials",
      evidence: ev(
        "inferred",
        undefined,
        undefined,
        "Estimated from the HubSpot app form, scope setup and a local callback test. HubSpot does not publish a setup-time estimate.",
      ),
    },
    providerWait: {
      label: "0 days for your app · 10–60 days for a Marketplace listing",
      daysMin: 0,
      daysMax: 60,
      evidence: ev(
        "sourced",
        "hubspot-market",
        "Once you submit your listing, the HubSpot Ecosystem Quality team will complete an initial review within 10 business days.",
      ),
    },
    internalUse: claim(
      "Instant. Create a developer account and an app, copy the credentials and install it in a test portal. No HubSpot review is in that path.",
      "sourced",
      "hubspot-oauth",
      "Create a new app. After creating the app, you’ll be able to find the app’s client ID and client secret on the _Auth_ page of your app settings.",
    ),
    publicUse: claim(
      "Any portal can install your app with an OAuth install URL. A Marketplace listing is optional but manually reviewed, and the initial review is quoted at 10 business days.",
      "sourced",
      "hubspot-market",
      "The entire app review and feedback process should take no more than 60 days from the time feedback is shared.",
    ),
    managedAuth: {
      status: "available",
      toolkitUrl: "https://docs.composio.dev/toolkits/hubspot",
      note: "Composio's managed HubSpot app is still awaiting HubSpot approval and shows an unverified-app warning. The connection works after the user accepts, but this is a rough demo experience.",
      evidence: ev(
        "sourced",
        "composio-hubspot",
        "HubSpot shows this warning because the default Composio-managed HubSpot OAuth app is still awaiting HubSpot approval. The connection can still work, but HubSpot asks the user to explicitly accept the warning before continuing.",
      ),
    },
    needOwnApp: claim(
      "Use managed auth for a quick internal prototype if the warning is acceptable. Bring your own app for a clean consent screen, a different scope set, or a production rollout your team controls.",
      "inferred",
      "composio-hubspot",
      undefined,
      "A recommendation from the documented warning and managed-scope limits, not a HubSpot requirement.",
    ),
  },
  requirements: {
    account: claim(
      "A HubSpot developer account. Public apps must belong to a developer account, not a personal portal.",
      "sourced",
      "composio-hubspot",
      "HubSpot public apps must belong to a developer account.",
    ),
    appType: claim(
      "A public app created in the developer account, with OAuth credentials and required, conditionally required or optional scopes. A private app uses static auth and is a different product.",
      "sourced",
      "hubspot-scopes",
      "Apps configured with static auth can only define required scopes.",
    ),
    redirectUris: {
      httpsOnly: true,
      localhost: true,
      exactMatch: true,
      notes: claim(
        "HTTPS is required in production; plain HTTP is allowed for localhost testing. The redirect must use a domain, not an IP address, and must match the URL configured on the app's Auth tab.",
        "sourced",
        "hubspot-oauth",
        "For security reasons, this URL must use `https` in production. (When testing using `localhost`, `http` can be used.) You also must use a domain, as IP addresses are not supported.",
      ),
    },
    pkce: claim(
      "HubSpot's documented OAuth flow uses a client secret at token exchange and does not document PKCE. Treat PKCE as unsupported unless you verify otherwise.",
      "inferred",
      "hubspot-oauth",
      undefined,
      "Inferred from the documented client-secret exchange and the absence of PKCE parameters in HubSpot's OAuth guide.",
    ),
    tokenLifetime: claim(
      "Access tokens expire after 30 minutes. Refresh tokens are the long-lived credential; exchange one for a new access token rather than sending the user through consent again.",
      "sourced",
      "hubspot-tokens",
      "This token is provided as a _Bearer_ token in the request, and expires after 30 minutes.",
    ),
    scopes: [
      {
        scope: "required scopes",
        why: "Must be authorized and must appear in the scope parameter, or the install fails. If you mark a scope required in HubSpot, every install URL must request it.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "hubspot-scopes",
          "Required scopes: scopes that must be authorized by the user and must be present in the scope query parameter in your app’s install URL for successful installation.",
        ),
      },
      {
        scope: "optional scopes",
        why: "Requested through optional_scope and can be dropped if the portal cannot grant them. Use these for feature-specific permissions.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "hubspot-scopes",
          "Optional scopes: scopes that are not required to successfully install your app. These scopes are included in the optional_scope query parameter in your app’s install URL.",
        ),
      },
      {
        scope: "crm.objects.contacts.read",
        why: "Read contacts. A typical starting scope; add write access only when the agent edits records.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "composio-hubspot",
          "Scopes in Composio `scopes` must be configured in HubSpot as **Required** or **Conditionally required**.",
        ),
      },
      {
        scope: "transactional-email / marketing.campaigns.*",
        why: "Composio's default auth config puts these in optional_scopes. They must be optional in HubSpot too, or installs fail.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "composio-hubspot",
          "Scopes in Composio `optional_scopes` must be configured in HubSpot as **Optional**.",
        ),
      },
    ],
  },
  steps: [
    {
      title: "Create a developer account",
      detail:
        "Public HubSpot apps live in a developer account. A normal CRM portal is not enough.",
      actor: "you",
      whyNotAgent:
        "Account creation requires your email, password and HubSpot terms acceptance. An agent can open the signup page and prepare the app details.",
      evidence: ev(
        "sourced",
        "composio-hubspot",
        "Create a developer account in the [HubSpot developer portal](https://developers.hubspot.com/get-started). HubSpot public apps must belong to a developer account.",
      ),
    },
    {
      title: "Create the app",
      detail:
        "In the developer account, open Apps and create a new app. Note the app ID and the Auth tab.",
      actor: "you",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "Create a new app. After creating the app, you’ll be able to find the app’s client ID and client secret on the _Auth_ page of your app settings.",
      ),
    },
    {
      title: "Add the redirect URL",
      detail:
        "On the Auth tab, add an HTTPS production URL. For local development, an http://localhost URL is allowed, but an IP address is not.",
      actor: "you",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "For security reasons, this URL must use `https` in production. (When testing using `localhost`, `http` can be used.) You also must use a domain, as IP addresses are not supported.",
      ),
    },
    {
      title: "Configure scopes by category",
      detail:
        "Mark permissions required, conditionally required or optional to match how your install URL will request them. Put feature-specific scopes in optional_scope.",
      actor: "you",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "Any scopes that you’ve checked off in your app’s _Auth_ settings will be treated as required, and you’ll need to include them in this parameter or the authorization page will display an error.",
      ),
    },
    {
      title: "Copy the client credentials",
      detail:
        "Copy the client ID and client secret from the Auth tab. Keep the secret in your backend or Composio auth config.",
      actor: "you",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "you’ll be able to find the app’s client ID and client secret on the _Auth_ page of your app settings",
      ),
    },
    {
      title: "Build the authorize URL",
      detail:
        "Use https://app.hubspot.com/oauth/authorize with client_id, a space-separated scope list, optional_scope, redirect_uri and state. Add the portal ID to the path to pin an account.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "https://app.hubspot.com/oauth/authorize?client_id=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx&scope=contacts%20automation&redirect_uri=https://www.example.com/",
      ),
    },
    {
      title: "Exchange the code at /oauth/v3/token",
      detail:
        "POST code, redirect_uri, client_id, client_secret and grant_type=authorization_code. Store the access token and refresh token together.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "You’ll then make an API request to `/oauth/v3/token` with a request body that includes the `code`, the `redirect_uri`, your app’s `client_id` and `client_secret`, and a `grant_type` of `authorization_code`",
      ),
    },
    {
      title: "Refresh every 30 minutes",
      detail:
        "Access tokens are short-lived. Refresh proactively, store the rotated tokens, and retry once on a 401.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "hubspot-tokens",
        "The access token will be used to authenticate requests that your app makes, while the refresh token will be used to get a new access token when the current one expires.",
      ),
    },
    {
      title: "Install in a second portal, then decide on listing",
      detail:
        "Test with a portal that does not have every scope. Required scopes should fail loudly; optional scopes should be dropped. Then submit a Marketplace listing only if discovery is worth the review.",
      actor: "either",
      evidence: ev(
        "sourced",
        "hubspot-scopes",
        "If a conditionally required scope is present in your app install URL and a user without access to the associated feature attempts to install your app using that URL, the installation will fail.",
      ),
    },
  ],
  blockers: [
    {
      title: "The install URL requests the wrong scope category",
      detail:
        "HubSpot rejects the authorization if a scope in `scope` is marked optional in the app, or a scope in `optional_scope` is marked required. This is not a typo problem; it is a configuration mismatch.",
      fix: "Make the categories identical in HubSpot and Composio. Put mandatory permissions in `scopes`, feature-specific ones in `optional_scopes`, then reconnect.",
      evidence: ev(
        "sourced",
        "composio-hubspot",
        "The scope category must match between Composio and your HubSpot developer app.",
      ),
    },
    {
      title: "A required scope is missing from the URL",
      detail:
        "Any scope checked as required on the Auth tab must be requested in the install URL. Otherwise HubSpot shows an error instead of the consent screen.",
      fix: "List every required scope in the `scope` parameter, space-separated and URL-encoded. Diff the list against the Auth tab before every release.",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "Any scopes that you’ve checked off in your app’s _Auth_ settings will be treated as required, and you’ll need to include them in this parameter or the authorization page will display an error.",
      ),
    },
    {
      title: "The redirect URL is rejected",
      detail:
        "HubSpot requires HTTPS in production and does not accept IP addresses. Plain HTTP works only for localhost.",
      fix: "Use an HTTPS domain in production and http://localhost for local development. Register the exact URL on the Auth tab.",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "For security reasons, this URL must use `https` in production. (When testing using `localhost`, `http` can be used.) You also must use a domain, as IP addresses are not supported.",
      ),
    },
    {
      title: "Users see an unverified-app warning",
      detail:
        "Composio's managed HubSpot app is still awaiting HubSpot approval. Users must explicitly accept the warning before connecting.",
      fix: "Accept it for an internal prototype. For a customer-facing launch, use your own app and own the consent experience.",
      evidence: ev(
        "sourced",
        "composio-hubspot",
        "HubSpot shows this warning because the default Composio-managed HubSpot OAuth app is still awaiting HubSpot approval.",
      ),
    },
    {
      title: "The Marketplace listing is not a quick launch path",
      detail:
        "Listings are manually reviewed against minimum requirements, and the entire review can run up to 60 days after feedback. A listing is optional; an install URL is not.",
      fix: "Launch with the OAuth install URL and submit a listing in parallel. Do not promise customers a Marketplace badge on a fixed date.",
      escalateWhen:
        "If feedback has been open for more than 60 days, reply in the listing review thread with the outstanding items and your launch constraint.",
      evidence: ev(
        "sourced",
        "hubspot-market",
        "The entire app review and feedback process should take no more than 60 days from the time feedback is shared.",
      ),
    },
    {
      title: "The listing is rejected for a product requirement",
      detail:
        "HubSpot rejects listings that redirect to another app, duplicate an existing listing, use multiple app IDs, or omit setup documentation and pricing.",
      fix: "Read the minimum requirements before you submit. Keep one public app ID and one use case per listing, and publish a setup guide.",
      evidence: ev(
        "sourced",
        "hubspot-market",
        "Access: the listing must not redirect to a different public or private app or require another public or private app to function.",
      ),
    },
    {
      title: "New scopes do not apply to existing connections",
      detail:
        "An existing connected account keeps the scopes granted during its original authorization. Adding a scope does not upgrade the connection.",
      fix: "Reconnect affected accounts after every scope change and verify the granted scope list before calling a new tool.",
      evidence: ev(
        "sourced",
        "composio-hubspot",
        "After changing scopes, reconnect affected HubSpot accounts. Existing connected accounts keep the scopes granted during the original authorization.",
      ),
    },
  ],
  testMode: [
    {
      title: "Localhost HTTP is allowed",
      detail:
        "HubSpot is friendlier than Slack here: http://localhost works while testing, but the production URL must be HTTPS and use a domain.",
      fix: "Register a localhost callback for development and a different HTTPS callback for production. Keep both on the Auth tab.",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "When testing using `localhost`, `http` can be used.",
      ),
    },
    {
      title: "Test with a portal that lacks a scope",
      detail:
        "Optional scopes can be silently dropped, which produces a connection that looks healthy until a tool needs the missing permission.",
      fix: "Install in a free portal without the optional feature, then inspect the granted scopes and confirm your app degrades gracefully.",
      evidence: ev(
        "sourced",
        "hubspot-oauth",
        "Optional scopes will be automatically dropped from the authorization request if the user selects a HubSpot account that doesn’t have access to that tool",
      ),
    },
    {
      title: "Refresh before the 30-minute mark",
      detail:
        "A demo that runs longer than half an hour will hit an expired access token. Test the refresh path before the live demo.",
      fix: "Refresh at 25 minutes or on a 401, persist the new tokens, and log refresh failures separately from API errors.",
      evidence: ev(
        "sourced",
        "hubspot-tokens",
        "Access tokens are short-lived (30 minutes)",
      ),
    },
  ],
  evidenceSummary: {
    tested: [
      "Every sourced quote was checked against the fetched page text on 2026-12-07.",
      "The HubSpot developer docs URLs were checked for reachability. No HubSpot developer account or app was created.",
    ],
    sourced: [
      "OAuth setup, redirect rules, scope categories and token exchange: HubSpot, Working with OAuth.",
      "Access-token lifetime: HubSpot, Manage OAuth tokens.",
      "Required, conditionally required and optional scopes: HubSpot, Scopes.",
      "Marketplace review timelines and listing requirements: HubSpot, App listing requirements.",
      "Developer-account requirement, managed warning and scope-category matching: Composio, HubSpot toolkit.",
    ],
    reported: [],
    inferred: [
      "The 20–35 minute hands-on estimate is ours; HubSpot does not publish one.",
      "No PKCE support is inferred from the documented client-secret flow.",
      "The recommendation to launch with an install URL while the Marketplace review runs is ours.",
    ],
    unknown: [
      "HubSpot does not publish a precise approval date; 10 business days is an initial-review target and 60 days is a ceiling.",
      "Whether a portal can grant a given optional scope depends on its plan and permissions.",
    ],
  },
  sources,
  meta: {
    generatedBy: "human",
    reviewed: true,
    lastVerified: VERIFIED_AT,
    generator: "Curated from HubSpot's developer docs and Composio's HubSpot toolkit page",
    notes:
      "No HubSpot account or app was created. Quotes are exact excerpts from the fetched pages; the quote verifier re-checks them.",
  },
});
