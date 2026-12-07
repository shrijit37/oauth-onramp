import { claim, ev, finalizeGuide, source, tierReason, VERIFIED_AT } from "../helpers";

const sources = [
  source(
    "composio-slack",
    "Composio toolkit: Slack",
    "https://docs.composio.dev/toolkits/slack",
    "composio",
  ),
  source(
    "slack-oauth",
    "Slack Developer Docs: Installing with OAuth",
    "https://docs.slack.dev/authentication/installing-with-oauth",
    "official",
  ),
  source(
    "slack-dist",
    "Slack Developer Docs: Distributing your app",
    "https://docs.slack.dev/app-management/distribution",
    "official",
  ),
  source(
    "slack-review",
    "Slack Developer Docs: Slack Marketplace review process",
    "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide",
    "official",
  ),
  source(
    "slack-scopes",
    "Slack Developer Docs: Scopes",
    "https://docs.slack.dev/reference/scopes",
    "official",
  ),
];

export const slackGuide = finalizeGuide({
  slug: "slack",
  app: {
    name: "Slack",
    website: "https://slack.com",
    category: "Team communication",
    description:
      "Workspace chat and workflow automation. Easy to install unlisted, but the only provider here with a published functional-review queue measured in weeks.",
    mark: "SL",
    accent: "#611f69",
  },
  summary: claim(
    "A Slack app takes 20–40 minutes to build and install unlisted. Listing in the Slack Marketplace is the long pole: up to 10 business days for preliminary review and up to 10 weeks for functional review.",
    "sourced",
    "slack-review",
    "Currently, the preliminary part of the review takes up to 10 business days to receive feedback, while the functional review takes up to 10 weeks for new submissions and 6 weeks for published apps resubmitting changes.",
  ),
  decision: {
    tier: 2,
    tierReason: tierReason(
      "Self-serve for unlisted installs, with sharp edges: HTTPS-only redirects, exact matching, user-token scopes, and workspace admins who can block installs. Public listing is a separate, slow review.",
      "slack-oauth",
      "The redirect_uri must use HTTPS. Alternatively, you can configure a Redirect URL in the App Management page under OAuth & Permissions. A Redirect URL must also use HTTPS.",
    ),
    yourTime: {
      minutesMin: 20,
      minutesMax: 40,
      label: "20–40 min for an unlisted app, including a tunnel and a second-workspace install",
      evidence: ev(
        "inferred",
        undefined,
        undefined,
        "Estimated from the Slack app form, OAuth setup and a redirect test. Slack does not publish a setup-time estimate.",
      ),
    },
    providerWait: {
      label: "0 days unlisted · up to ~12 weeks for Marketplace",
      daysMin: 0,
      daysMax: 84,
      evidence: ev(
        "sourced",
        "slack-review",
        "Currently, the preliminary part of the review takes up to 10 business days to receive feedback, while the functional review takes up to 10 weeks for new submissions and 6 weeks for published apps resubmitting changes.",
      ),
    },
    internalUse: claim(
      "Install unlisted on your own workspace in minutes. No Slack review. A workspace admin may still need to allow the app.",
      "sourced",
      "slack-dist",
      "Distributing your unlisted app is perfect for when you want to test out your app by running a pilot for early customers",
    ),
    publicUse: claim(
      "You can share an install link with any workspace that permits unlisted apps. The Slack Marketplace is optional, reviewed, and requires 10 active workspaces before you can even submit.",
      "sourced",
      "slack-review",
      "Your app has been installed on 10 or more active workspaces and the service has been tested on those workspaces in accordance with the above bullet.",
    ),
    managedAuth: {
      status: "available",
      toolkitUrl: "https://docs.composio.dev/toolkits/slack",
      note: "Composio has two Slack apps. Standard is approved by Slack but misses four message triggers. Legacy receives every trigger but is not approved and can trigger Marketplace warnings. Choose before you build.",
      evidence: ev(
        "sourced",
        "composio-slack",
        "Slack has two managed apps. Slack has approved Standard and gives it higher rate limits, but it does not receive the four message triggers. Legacy is not approved by Slack and gets lower rate limits, but it receives every Slack trigger.",
      ),
    },
    needOwnApp: claim(
      "Use managed auth for a prototype that sends messages and reads channels. Bring your own app for branding, exact scope control, message triggers without the Legacy warning, or workspaces that block unlisted apps.",
      "inferred",
      "composio-slack",
      undefined,
      "A recommendation from the documented Standard-vs-Legacy tradeoff, not a Slack requirement.",
    ),
  },
  requirements: {
    account: claim(
      "A Slack workspace and permission to install apps. In many workspaces only an owner or admin can approve an install, so a member may see a request screen instead of a consent screen.",
      "sourced",
      "slack-dist",
      "Some workspaces will restrict app installation so that only workspace administrators can provide authorization.",
    ),
    appType: claim(
      "A Slack app created from scratch, with bot and/or user scopes. The Composio Slack toolkit acts as the connecting user, so its scopes live under User Token Scopes.",
      "sourced",
      "composio-slack",
      "The Slack toolkit acts as the connecting user, and some default scopes, such as `search:read`, exist only as user scopes.",
    ),
    redirectUris: {
      httpsOnly: true,
      localhost: false,
      exactMatch: true,
      notes: claim(
        "Slack requires HTTPS, including for local development; no localhost exception is documented. With multiple redirect URLs, the authorize and token-exchange values must be identical. A configured URL may also accept a subdirectory.",
        "sourced",
        "slack-oauth",
        "The redirect_uri must use HTTPS. Alternatively, you can configure a Redirect URL in the App Management page under OAuth & Permissions. A Redirect URL must also use HTTPS.",
      ),
    },
    pkce: claim(
      "Slack's documented OAuth flow uses the client secret at token exchange and does not document PKCE. Treat PKCE as unsupported unless your own test shows otherwise.",
      "inferred",
      "slack-oauth",
      undefined,
      "Inferred from the OAuth flow's required client_secret exchange; no PKCE parameters appear in Slack's docs.",
    ),
    tokenLifetime: claim(
      "Tokens do not expire by default; they are revoked on uninstall, user removal or deactivation. Token rotation is an opt-in feature that returns expiring tokens plus refresh tokens.",
      "sourced",
      "slack-oauth",
      "OAuth tokens do not expire. If they are no longer needed, they can be revoked.",
    ),
    scopes: [
      {
        scope: "user token scopes",
        why: "Act as the person who installed the app. Required for scopes that only exist for users, including search.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "slack-scopes",
          "User scopes let your app act on behalf of the user who installed or authorized it, accessing only what that user can.",
        ),
      },
      {
        scope: "bot token scopes",
        why: "Act as the app's own bot identity. Most apps use bot scopes, but the Composio Slack toolkit expects user scopes.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "slack-scopes",
          "Bot scopes grant permissions to your app's bot user, which acts with its own identity. Most apps use bot scopes.",
        ),
      },
      {
        scope: "search:read",
        why: "Search messages. Exists only as a user scope, which makes a bot-only setup fail.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "composio-slack",
          "some default scopes, such as `search:read`, exist only as user scopes",
        ),
      },
      {
        scope: "chat:write",
        why: "Send messages as the app. An agent that only posts may need nothing else.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "composio-slack",
          "an agent that only sends messages may need just `chat:write`",
        ),
      },
      {
        scope: "admin.* / search:read / triggers:*",
        why: "The Marketplace review guide calls out extensive or coded-workflow scopes that are not accepted for listing.",
        reviewTrigger: true,
        evidence: ev(
          "sourced",
          "slack-review",
          "In addition, you’ll also need to ensure that your app does not request legacy/restricted scopes, scopes that provide extensive access to workspace data, or coded workflow scopes (e.g. `identity.*`, `workflow.steps:execute`, `read`, `post`, `client`, `admin.*`, `search:read`, `triggers:*`).",
        ),
      },
    ],
  },
  steps: [
    {
      title: "Create the app from scratch",
      detail:
        "Open api.slack.com/apps → Create New App → From scratch, name it and pick a development workspace.",
      url: "https://api.slack.com/apps",
      actor: "you",
      whyNotAgent:
        "Slack app creation is behind a workspace login. An agent can draft the manifest and values, but a human must create and own the app.",
      evidence: ev(
        "sourced",
        "composio-slack",
        "Go to [Slack API: Your Apps](https://api.slack.com/apps) and click **Create New App** → **From scratch**.",
      ),
    },
    {
      title: "Add an HTTPS redirect URL",
      detail:
        "Under OAuth & Permissions, add the exact callback. Slack requires HTTPS; use a tunnel such as ngrok or Cloudflare Tunnel for local development.",
      actor: "you",
      evidence: ev(
        "sourced",
        "slack-oauth",
        "The redirect_uri must use HTTPS. Alternatively, you can configure a Redirect URL in the App Management page under OAuth & Permissions. A Redirect URL must also use HTTPS.",
      ),
    },
    {
      title: "Add the scopes the app will request",
      detail:
        "Add every scope to the Slack app before requesting it. If you use Composio's Slack toolkit, add them under User Token Scopes.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-slack",
        "On the same page, under **Scopes** → **User Token Scopes**, add the scopes your auth config will request.",
      ),
    },
    {
      title: "Copy the client credentials",
      detail:
        "Copy the Client ID and Client Secret from Basic Information. Put the secret in your backend secret store or Composio auth config, never in the client bundle.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-slack",
        "Under **Credentials**, choose **Your Own Credentials** and paste the Client ID and Client Secret.",
      ),
    },
    {
      title: "Build the authorize URL",
      detail:
        "Use https://slack.com/oauth/v2/authorize with client_id, comma-separated scope and/or user_scope, redirect_uri and state. Keep the client secret server-side.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "slack-oauth",
        "Include both your app's client ID, which is found in the App Management page, and a comma-separated list of scopes, such as: scope=incoming-webhook,commands.",
      ),
    },
    {
      title: "Exchange the code",
      detail:
        "POST the temporary code to oauth.v2.access within ten minutes. Send the same redirect_uri used in the authorize step. Store the user token, not just the bot token.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "slack-oauth",
        "Parse the HTTP request that lands at your Redirect URL for a code field. That's your temporary authorization code, which expires after ten minutes.",
      ),
    },
    {
      title: "Install in a second workspace",
      detail:
        "Test with a workspace that is not your development workspace, including the admin-approval path and the uninstall path. Then decide whether you need Marketplace listing.",
      actor: "either",
      evidence: ev(
        "sourced",
        "slack-review",
        "You've tested, tested, tested! This means you have thoroughly confirmed your app's installation flow, set-up process, and end-to-end functionality, _including uninstalling it_, on a workspace that is not your development workspace",
      ),
    },
  ],
  blockers: [
    {
      title: "bad_redirect_uri",
      detail:
        "Slack requires HTTPS and the token exchange must repeat the same redirect_uri used in authorization. A trailing slash or an http:// localhost URL is enough to fail.",
      fix: "Use an HTTPS tunnel, register the exact callback, and send the same value in both requests. Check for a trailing slash.",
      evidence: ev(
        "sourced",
        "slack-oauth",
        "When there are multiple Redirect URL values configured, the redirect_url parameter must be sent in both the Authorize and Access steps described below, and the parameter value must be the same for both steps — otherwise, you will encounter a bad_redirect_uri error",
      ),
    },
    {
      title: "Scope errors after install",
      detail:
        "Every scope the auth config requests must also be configured on the Slack app. A missing user scope is easy to miss because the same name may exist as a bot scope.",
      fix: "Diff the auth config's scope list against OAuth & Permissions, add the missing entries, then reconnect the account.",
      evidence: ev(
        "sourced",
        "composio-slack",
        "Every scope the auth config requests must also be added to the Slack app, or users see scope errors.",
      ),
    },
    {
      title: "The workspace blocks non-Marketplace apps",
      detail:
        "Workspaces can require apps to be in the Slack Marketplace, or require an admin to approve each install. Your OAuth flow is not broken; policy is intercepting it.",
      fix: "Ask the workspace admin to allow the app, or list in the Slack Marketplace. For Composio managed auth, switch Standard/Legacy or disable the workspace restriction.",
      evidence: ev(
        "sourced",
        "composio-slack",
        "Slack may show a Marketplace warning when the OAuth app is not listed or approved in Slack Marketplace. The OAuth flow can still work if the workspace allows non-Marketplace apps, but workspaces with stricter app policies may require admin approval before the connection can complete.",
      ),
    },
    {
      title: "You cannot submit to the Marketplace yet",
      detail:
        "Slack blocks submissions from apps installed on fewer than 10 active workspaces. A pilot with two friendly customers does not qualify.",
      fix: "Run an unlisted pilot until you have 10 active workspaces, then submit. Do not wait for listing to launch your unlisted install link.",
      evidence: ev(
        "sourced",
        "slack-review",
        "Please note: apps that do not meet this requirement will be blocked from submitting to the Marketplace",
      ),
    },
    {
      title: "The functional review is measured in weeks",
      detail:
        "Preliminary feedback takes up to 10 business days; functional review takes up to 10 weeks for new submissions. Resubmitting after preliminary feedback resets your queue position.",
      fix: "Submit as early as possible and keep the unlisted install path live. Build the launch plan around 8–12 weeks, not days.",
      escalateWhen:
        "If the submission page shows a materially different estimate, trust the page and tell the reviewer your launch date before you submit.",
      evidence: ev(
        "sourced",
        "slack-review",
        "Currently, the preliminary part of the review takes up to 10 business days to receive feedback, while the functional review takes up to 10 weeks for new submissions and 6 weeks for published apps resubmitting changes.",
      ),
    },
    {
      title: "The managed app is missing triggers",
      detail:
        "Composio's Standard Slack app is approved but does not receive four message triggers. Legacy receives them but is not approved by Slack and may show a warning.",
      fix: "Use Standard unless you need message triggers. If you need triggers without warnings, bring your own Slack app.",
      evidence: ev(
        "sourced",
        "composio-slack",
        "Slack has approved Standard and gives it higher rate limits, but it does not receive the four message triggers.",
      ),
    },
  ],
  testMode: [
    {
      title: "Localhost is not a shortcut",
      detail:
        "Unlike GitHub, Google and HubSpot, Slack's docs require HTTPS for redirect URLs. Plan for a tunnel before you write the callback handler.",
      fix: "Run a tunnel, register its HTTPS URL, and keep a separate production callback. Do not ship an http:// localhost callback.",
      evidence: ev(
        "sourced",
        "slack-oauth",
        "The redirect_uri must use HTTPS.",
      ),
    },
    {
      title: "Test the admin-approval path",
      detail:
        "On restricted workspaces, a member's install becomes an approval request. That is a different UX from a consent screen and can stall a demo.",
      fix: "Create a second workspace with approval requirements, install as a member, and verify the admin sees the request.",
      evidence: ev(
        "sourced",
        "slack-dist",
        "Workspaces can also enable admin approval requirements so that users can't directly install apps, but can request installation via a guided interface.",
      ),
    },
    {
      title: "Test revocation and reinstall",
      detail:
        "Slack revokes tokens when the app is uninstalled or the authorizing user is deactivated. A stale token can look like an API bug.",
      fix: "Uninstall and reinstall the app in a test workspace. Confirm your app prompts for reconnection on invalid_auth.",
      evidence: ev(
        "sourced",
        "slack-oauth",
        "Revocation of an OAuth token happens if a workspace owner fully uninstalls the app, a user individually removes their configurations, or the account of the user who initially authenticated the Slack app is deactivated.",
      ),
    },
  ],
  evidenceSummary: {
    tested: [
      "Every sourced quote was checked against the fetched page text on 2026-12-07.",
      "api.slack.com/apps and the Slack docs URLs were checked for reachability. No Slack app was created and no credentials were used.",
    ],
    sourced: [
      "OAuth flow, HTTPS redirects, exact matching, ten-minute code and token revocation: Slack, Installing with OAuth.",
      "Unlisted vs Marketplace distribution and workspace admin controls: Slack, Distributing your app.",
      "Marketplace prerequisites and review timelines: Slack, Slack Marketplace review process.",
      "Bot vs user scopes: Slack, Scopes.",
      "Managed app differences, scope errors and setup steps: Composio, Slack toolkit.",
    ],
    reported: [],
    inferred: [
      "The 20–40 minute hands-on estimate is ours; Slack does not publish one.",
      "No PKCE support is inferred from the documented client-secret exchange and the absence of PKCE parameters.",
      "The recommendation to launch unlisted while Marketplace review runs is ours.",
    ],
    unknown: [
      "Slack does not publish a total approval time beyond the preliminary and functional review windows.",
      "Whether a given workspace requires admin approval or Marketplace-only apps is workspace policy, not visible before install.",
    ],
  },
  sources,
  meta: {
    generatedBy: "human",
    reviewed: true,
    lastVerified: VERIFIED_AT,
    generator: "Curated from Slack's developer docs and Composio's Slack toolkit page",
    notes:
      "No Slack workspace or app was created. Quotes are exact excerpts from the fetched pages; the quote verifier re-checks them.",
  },
});
