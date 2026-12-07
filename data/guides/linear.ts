import { claim, ev, finalizeGuide, source, tierReason, VERIFIED_AT } from "@/data/helpers";

const sources = [
  source(
    "composio-linear",
    "Composio toolkit: Linear",
    "https://docs.composio.dev/toolkits/linear",
    "composio",
  ),
  source(
    "linear-oauth",
    "Linear Developers: OAuth 2.0 authentication",
    "https://linear.app/developers/oauth-2-0-authentication",
    "official",
  ),
  source(
    "linear-manifest",
    "Linear Developers: OAuth application manifests",
    "https://linear.app/developers/oauth-app-manifests",
    "official",
  ),
  source(
    "linear-directory",
    "Linear Docs: Integration Directory",
    "https://linear.app/docs/integration-directory",
    "official",
  ),
  source(
    "linear-api",
    "Linear Docs: API and Webhooks",
    "https://linear.app/docs/api-and-webhooks",
    "official",
  ),
  source(
    "linear-approvals",
    "Linear Docs: Third-Party App Approvals",
    "https://linear.app/docs/third-party-application-approvals",
    "official",
  ),
];

export const linearGuide = finalizeGuide({
  slug: "linear",
  app: {
    name: "Linear",
    website: "https://linear.app",
    category: "Project management",
    description:
      "Fast issue tracking for product teams. A modern OAuth app with a private-by-default distribution switch and a 24-hour access token.",
    mark: "LI",
    accent: "#5e6ad2",
  },
  summary: claim(
    "Linear is a 15-minute OAuth app with one invisible trap: new apps are private to one workspace. Flip distribution to public before you demo to another workspace, and build refresh-token handling from day one.",
    "sourced",
    "linear-manifest",
    "Whether the application is private to one workspace or publicly installable.",
  ),
  decision: {
    tier: 2,
    tierReason: tierReason(
      "Self-serve, but workspace-admin gated. New apps default to private, tokens expire in 24 hours, and customer-side app approvals can look like a broken connect button.",
      "linear-api",
      "Create and manage webhooks and OAuth applications in Settings > Administration > API. Admin permissions in your workspace are necessary to view this page.",
    ),
    yourTime: {
      minutesMin: 10,
      minutesMax: 25,
      label: "10–25 min, including a dedicated workspace and a refresh test",
      evidence: ev(
        "inferred",
        undefined,
        undefined,
        "Estimated from the form and a token-refresh test. Linear does not publish a setup-time estimate.",
      ),
    },
    providerWait: {
      label: "None. Public distribution is a setting, not a review.",
      daysMin: 0,
      daysMax: 0,
      evidence: ev(
        "sourced",
        "linear-manifest",
        "Whether the application is private to one workspace or publicly installable.",
      ),
    },
    internalUse: claim(
      "Instant for a workspace admin. A dedicated workspace is recommended so every admin can reach the app, not only the person who created it.",
      "sourced",
      "linear-oauth",
      "It is highly recommended you create a workspace for the purpose of managing the OAuth2 Application, as each admin user will have access.",
    ),
    publicUse: claim(
      "Set the app's distribution to public; other workspaces can then install it. Linear does not review a public OAuth app. A listing in Linear's Integration Directory is optional and curated separately.",
      "sourced",
      "linear-directory",
      "We'll accept integrations that we think are useful to the community and are built by formal companies.",
    ),
    managedAuth: {
      status: "available",
      toolkitUrl: "https://docs.composio.dev/toolkits/linear",
      note: "Composio manages a Linear OAuth app. Use it for a prototype; bring your own for your consent-screen name, public distribution, custom scopes, or an app-actor agent.",
      evidence: ev(
        "sourced",
        "composio-linear",
        "Composio-managed OAuth available?** Yes",
      ),
    },
    needOwnApp: claim(
      "Only if you need your own consent-screen identity, public distribution, a scope Composio does not request, or a dedicated app actor. For an internal prototype, managed auth is faster.",
      "inferred",
      "composio-linear",
      undefined,
      "A product recommendation from the managed-vs-custom tradeoff.",
    ),
  },
  requirements: {
    account: claim(
      "A Linear account with workspace admin permissions. OAuth applications live under Settings → Administration → API.",
      "sourced",
      "linear-api",
      "Create and manage webhooks and OAuth applications in Settings > Administration > API. Admin permissions in your workspace are necessary to view this page.",
    ),
    appType: claim(
      "An OAuth2 application. Choose private distribution for one workspace, public for other workspaces. The app can act as the authorizing user or as an app for agents and service accounts.",
      "sourced",
      "linear-oauth",
      "Selects the identity the application acts as. The actor is not a permission; request permissions using scope: user - (Default) Resources are created as the user who authorized the application.",
    ),
    redirectUris: {
      httpsOnly: false,
      localhost: true,
      exactMatch: true,
      notes: claim(
        "Linear's own examples use `http://localhost:3000/oauth/callback`, so HTTP loopback works for development. The redirect URI in the token exchange must be the same value used in the authorize request.",
        "sourced",
        "linear-oauth",
        "redirect_uri=http%3A%2F%2Flocalhost%3A3000%2Foauth%2Fcallback",
      ),
    },
    pkce: claim(
      "Supported. Linear accepts `code_challenge` and `code_challenge_method` with `plain` or `S256`.",
      "sourced",
      "linear-oauth",
      "Linear supports the PKCE flow. To use this flow, you'll need to include two additional parameters as part of your /authorize request",
    ),
    tokenLifetime: claim(
      "Authorization-code access tokens last 24 hours; refresh tokens last 30 days. Every refresh returns a new access token and a new refresh token, so store both.",
      "sourced",
      "linear-oauth",
      "The access token is valid for 24 hours and will need to be refreshed when it expires.",
    ),
    scopes: [
      {
        scope: "read",
        why: "Default read access to the user's account. Always present.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "linear-oauth",
          "read - (Default) Read access for the user’s account. This scope will always be present.",
        ),
      },
      {
        scope: "write",
        why: "Write access to the user's account. Broad; prefer targeted scopes when possible.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "linear-oauth",
          "write - Write access for the user’s account. If your application only needs to create comments, use a more targeted scope",
        ),
      },
      {
        scope: "issues:create",
        why: "Create and update issues, attachments, subscriptions and uploads.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "linear-oauth",
          "issues:create - Allows creating and updating issues, creating their attachments, subscribing and unsubscribing from issues, and uploading files and images.",
        ),
      },
      {
        scope: "comments:create",
        why: "Create comments and upload files without general write access.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "linear-oauth",
          "comments:create - Allows creating new issue comments and uploading files and images. Does not allow editing comments.",
        ),
      },
      {
        scope: "admin",
        why: "Admin-level endpoints. User actor only; cannot be combined with `actor=app`.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "linear-oauth",
          "admin - User actor only. Grants access to admin-level endpoints. Request it only when needed.",
        ),
      },
    ],
  },
  steps: [
    {
      title: "Create a dedicated workspace",
      detail:
        "Put the OAuth app in its own Linear workspace so every admin can reach it, not only the person who created it.",
      actor: "you",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "It is highly recommended you create a workspace for the purpose of managing the OAuth2 Application, as each admin user will have access.",
      ),
    },
    {
      title: "Open Settings → Administration → API",
      detail: "Create a new OAuth application. Only workspace admins can see this page.",
      url: "https://linear.app/settings/api",
      actor: "you",
      whyNotAgent:
        "The page is behind a workspace-admin login. An agent can prepare the name, icon and redirect URLs, but an admin must create the app.",
      evidence: ev(
        "sourced",
        "linear-api",
        "Admin permissions in your workspace are necessary to view this page.",
      ),
    },
    {
      title: "Fill the app profile and callbacks",
      detail:
        "Add a developer name, app name, description, icon and redirect callback URLs. Linear rejects app names containing 'Linear' or a URL.",
      actor: "you",
      evidence: ev(
        "sourced",
        "linear-manifest",
        "Must not contain Linear",
      ),
    },
    {
      title: "Choose distribution",
      detail:
        "Private is the default and works only in the creating workspace. Switch to public before another workspace tries to install it.",
      actor: "you",
      evidence: ev(
        "sourced",
        "linear-manifest",
        "Whether the application is private to one workspace or publicly installable.",
      ),
    },
    {
      title: "Copy the credentials",
      detail:
        "Copy the client ID and client secret into Composio or your secret manager. Keep the secret server-side.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-linear",
        "copy the Client ID and Client Secret",
      ),
    },
    {
      title: "Build the authorize URL",
      detail:
        "Choose `actor=user` or `actor=app`, request comma-separated scopes, add state and a PKCE challenge. Do not put the client secret in the browser.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "(required) Comma separated list of scopes",
      ),
    },
    {
      title: "Exchange the code and refresh every 24 hours",
      detail:
        "POST the code with the same redirect_uri, store the refresh token, and rotate both tokens on every refresh. Handle the 30-minute retry window if a refresh response is lost.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "A successful refresh returns a new access token and refresh token, with a new 30-day refresh-token lifetime.",
      ),
    },
    {
      title: "Install in a second workspace",
      detail:
        "Test a public install from a different workspace. If the workspace requires third-party app approvals, an admin has to approve the request before the connection completes.",
      actor: "either",
      evidence: ev(
        "sourced",
        "linear-approvals",
        "When a workspace member tries to install a third-party app, Linear will display a screen which allows the member to request approval and optionally include a reason for their request.",
      ),
    },
  ],
  blockers: [
    {
      title: "The app works only in your workspace",
      detail:
        "New OAuth applications are private by default. A user in another workspace cannot authorize the app, and the flow does not always explain that distribution is the cause.",
      fix: "Open the app settings and set distribution to public. Do this before you share the install link.",
      evidence: ev(
        "sourced",
        "linear-manifest",
        "Allowed values: private, public",
      ),
    },
    {
      title: "Only a workspace admin can create the app",
      detail:
        "OAuth applications live under Settings → Administration → API, which requires admin permissions.",
      fix: "Ask a workspace admin to create the app, or create a dedicated workspace where you are the admin.",
      evidence: ev(
        "sourced",
        "linear-api",
        "Admin permissions in your workspace are necessary to view this page.",
      ),
    },
    {
      title: "401s after the first day",
      detail:
        "Access tokens last 24 hours. A one-shot authorization test will pass today and fail tomorrow.",
      fix: "Refresh before expiry, store the rotated refresh token, and retry once on a 401. The refresh token itself expires after 30 days.",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "Each refresh token expires 30 days after issuance. A successful refresh returns a new access token and refresh token, with a new 30-day refresh-token lifetime.",
      ),
    },
    {
      title: "invalid_scope with a valid-looking list",
      detail:
        "Linear expects a comma-separated scope list. A space-separated list looks correct but is rejected.",
      fix: "Use `scope=read,comments:create`, not `scope=read comments:create`. Check the exact casing.",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "(required) Comma separated list of scopes",
      ),
    },
    {
      title: "actor=app and admin cannot be combined",
      detail:
        "Admin scope is user-actor only. An agent installed with `actor=app` cannot request it.",
      fix: "Drop `admin` from app-actor scopes. If you need admin endpoints, use a user-actor install or a separate app.",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "admin - User actor only. Grants access to admin-level endpoints.",
      ),
    },
    {
      title: "The connect button turns into an approval request",
      detail:
        "Paid workspaces can enable third-party app approvals. The customer's admin then approves or denies the install; this is customer-side, not a Linear app review.",
      fix: "Tell the customer's admin to approve the app under Settings → Applications. You cannot register around this setting.",
      escalateWhen:
        "If the customer cannot find the request, ask them to check Settings → Administration → Security and the Applications page.",
      evidence: ev(
        "sourced",
        "linear-approvals",
        "Requiring approval for third-party applications ensures that the people with permission to manage apps control which applications can access the workspace and its data.",
      ),
    },
  ],
  testMode: [
    {
      title: "Use a separate workspace, not a personal one",
      detail:
        "A dedicated workspace keeps the app reachable by every admin and makes it safe to test installs and revokes.",
      fix: "Create a test workspace, invite a second admin, and install the app there before touching production.",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "It is highly recommended you create a workspace for the purpose of managing the OAuth2 Application, as each admin user will have access.",
      ),
    },
    {
      title: "Localhost is allowed",
      detail:
        "Linear's OAuth examples use `http://localhost:3000/oauth/callback`, so you can develop without a tunnel.",
      fix: "Register the exact localhost callback you use, and switch to an HTTPS production callback before launch.",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "GET https://linear.app/oauth/authorize?client_id=client1&redirect_uri=http%3A%2F%2Flocalhost%3A3000%2Foauth%2Fcallback&response_type=code&scope=read,write",
      ),
    },
    {
      title: "Test refresh rotation and the lost-response window",
      detail:
        "A refresh returns a new refresh token. If the response is lost, retrying with the old token works only within 30 minutes of the original successful refresh.",
      fix: "Persist the new token atomically, and implement a retry that reuses the old refresh token only inside the documented window.",
      evidence: ev(
        "sourced",
        "linear-oauth",
        "If a refresh succeeds but its response is lost, retry with the same refresh token within 30 minutes of the original successful refresh to recover the replacement credentials.",
      ),
    },
  ],
  evidenceSummary: {
    tested: [
      "Every sourced quote in this guide was checked against the fetched page text on 2026-12-07.",
      "The developer settings URL was checked for reachability. No Linear workspace or OAuth app was created.",
    ],
    sourced: [
      "Authorization flow, scopes, PKCE, token lifetimes: Linear Developers, OAuth 2.0 authentication.",
      "Private/public distribution and app naming rules: Linear Developers, OAuth application manifests.",
      "Admin requirement: Linear Docs, API and Webhooks.",
      "Customer-side approvals: Linear Docs, Third-Party App Approvals.",
      "Directory listing is optional and curated: Linear Docs, Integration Directory.",
    ],
    reported: [],
    inferred: [
      "The 10–25 minute hands-on estimate is ours.",
      "The recommendation to use managed auth for an internal prototype is ours.",
      "No Linear OAuth review is inferred from public distribution being a setting and the directory being a separate curated listing.",
    ],
    unknown: [
      "Linear does not publish a time for Integration Directory review.",
      "Whether a given customer workspace has third-party app approvals enabled is customer-side and not visible before install.",
    ],
  },
  sources,
  meta: {
    generatedBy: "human",
    reviewed: true,
    lastVerified: VERIFIED_AT,
    generator: "Curated from Linear's developer docs and Composio's Linear toolkit page",
    notes:
      "No Linear account was created. Quotes are exact excerpts from the fetched pages; the quote verifier re-checks them.",
  },
});
