import { claim, ev, finalizeGuide, source, tierReason, VERIFIED_AT } from "@/data/helpers";

const sources = [
  source(
    "composio-github",
    "Composio toolkit: GitHub",
    "https://docs.composio.dev/toolkits/github",
    "composio",
  ),
  source(
    "gh-create",
    "GitHub Docs: Creating an OAuth app",
    "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app",
    "official",
  ),
  source(
    "gh-auth",
    "GitHub Docs: Authorizing OAuth apps",
    "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps",
    "official",
  ),
  source(
    "gh-scopes",
    "GitHub Docs: Scopes for OAuth apps",
    "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps",
    "official",
  ),
  source(
    "gh-market",
    "GitHub Docs: About GitHub Marketplace for apps",
    "https://docs.github.com/en/apps/github-marketplace/github-marketplace-overview/about-github-marketplace-for-apps",
    "official",
  ),
];

export const githubGuide = finalizeGuide({
  slug: "github",
  app: {
    name: "GitHub",
    website: "https://github.com",
    category: "Developer tools",
    description:
      "Code hosting, issues and pull requests. The cleanest low-friction OAuth baseline, with one decision that matters: OAuth App or GitHub App.",
    mark: "GH",
    accent: "#24292f",
  },
  summary: claim(
    "A GitHub OAuth App is self-serve and instant. The real work is choosing OAuth App versus GitHub App, keeping scopes narrow, and handling the token-expiry migration.",
    "sourced",
    "gh-create",
    "Consider building a GitHub App instead of an OAuth app. Both OAuth apps and GitHub Apps use OAuth 2.0. OAuth apps can only act on behalf of a user while GitHub Apps can either act on behalf of a user or independently of a user.",
  ),
  decision: {
    tier: 1,
    tierReason: tierReason(
      "Self-serve. You can register an OAuth App and authorize it without a provider review. The only review gate is an optional Marketplace listing.",
      "gh-create",
      "Click New OAuth App.",
    ),
    yourTime: {
      minutesMin: 10,
      minutesMax: 20,
      label: "10–20 min for a first OAuth App, before your token-exchange code",
      evidence: ev(
        "inferred",
        undefined,
        undefined,
        "Estimated from the OAuth App form and a local callback test. GitHub does not publish a setup-time estimate.",
      ),
    },
    providerWait: {
      label: "None for the OAuth App",
      daysMin: 0,
      daysMax: 0,
      evidence: ev(
        "inferred",
        "gh-create",
        undefined,
        "The registration and authorization docs describe no review step. Marketplace listing is separate and optional.",
      ),
    },
    internalUse: claim(
      "Instant. Create the app, set a callback URL, and authorize a test account. No provider approval is in the path.",
      "sourced",
      "gh-create",
      "Click Register application.",
    ),
    publicUse: claim(
      "Any GitHub user can authorize the OAuth App without GitHub reviewing it. A Marketplace listing is separate, optional, and has no published SLA; paid plans also need publisher verification.",
      "sourced",
      "gh-market",
      "Anyone can share their apps with other users for free on GitHub Marketplace but only apps owned by organizations can sell their app.",
    ),
    managedAuth: {
      status: "available",
      toolkitUrl: "https://docs.composio.dev/toolkits/github",
      note: "Composio maintains a GitHub OAuth app. For a prototype, connect through it and skip the form. Bring your own app for your consent-screen name, scopes outside Composio's set, or dedicated rate limits.",
      evidence: ev(
        "sourced",
        "composio-github",
        "Composio-managed OAuth available?** Yes",
      ),
    },
    needOwnApp: claim(
      "Only if you need your app name on the consent screen, a scope Composio's managed app does not request, or your own quota. Otherwise use managed auth and spend the time on your tool calls.",
      "inferred",
      "composio-github",
      undefined,
      "A product recommendation from the documented managed-vs-custom tradeoff, not a GitHub requirement.",
    ),
  },
  requirements: {
    account: claim(
      "A GitHub account. Register under an organization if a team should own the app; org owners may need to approve access to private org resources.",
      "sourced",
      "composio-github",
      "If the consent screen shows an organization with a **Request** button, the user can still authorize for their personal account, but an organization owner may need to approve the app before it can reach the organization's private resources.",
    ),
    appType: claim(
      "OAuth App acts on behalf of a user. GitHub App has fine-grained permissions, can act independently, and uses short-lived installation tokens. GitHub recommends GitHub Apps for new integrations.",
      "sourced",
      "gh-create",
      "GitHub Apps use fine-grained permissions, give the user more control over which repositories the app can access, and use short-lived installation access tokens.",
    ),
    redirectUris: {
      httpsOnly: false,
      localhost: true,
      exactMatch: true,
      notes: claim(
        "Up to 10 callback URLs. Loopback redirects are supported and the port may vary; the URL otherwise has to match. GitHub recommends 127.0.0.1 over localhost.",
        "sourced",
        "gh-auth",
        "The redirect_uri does not need to match the port specified in the callback URL for the app.",
      ),
    },
    pkce: claim(
      "PKCE is strongly recommended, not required. Use S256; the plain method is not supported.",
      "sourced",
      "gh-auth",
      "Required if code_challenge_method is included. Must be a 43 character SHA-256 hash of a random string generated by the client.",
    ),
    tokenLifetime: claim(
      "With expiring tokens: 8-hour access token, 6-month refresh token. Expiring tokens are on by default and become mandatory for newly registered apps on January 5, 2027.",
      "sourced",
      "gh-auth",
      "The access token expires after eight hours, and the refresh token expires after six months without use.",
    ),
    scopes: [
      {
        scope: "repo",
        why: "Full read/write access to public and private repositories. Broad; use only if you need private code.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "gh-scopes",
          "repo Grants full access to public and private repositories including read and write access to code, commit statuses, repository invitations, collaborators, deployment statuses, and repository webhooks.",
        ),
      },
      {
        scope: "public_repo",
        why: "Limits access to public repositories. A safer default for public-only workflows.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "gh-scopes",
          "public_repo Limits access to public repositories.",
        ),
      },
      {
        scope: "read:user + user:email",
        why: "Identity only. Enough for sign-in and profile display.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "gh-scopes",
          "user:email Grants read access to a user's email addresses.",
        ),
      },
      {
        scope: "offline_access",
        why: "Requests an expiring access token and refresh token even if the app is not configured for expiring tokens.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "gh-scopes",
          "offline_access Requests an expiring access token and a refresh token, even if your OAuth app is not configured to use expiring tokens.",
        ),
      },
      {
        scope: "workflow",
        why: "Can add or update GitHub Actions workflow files. High impact; ask for it only if the agent edits CI.",
        reviewTrigger: false,
        evidence: ev(
          "sourced",
          "gh-scopes",
          "workflow Grants the ability to add and update GitHub Actions workflow files.",
        ),
      },
    ],
  },
  steps: [
    {
      title: "Pick the owner",
      detail:
        "Use your personal account for a prototype, or an organization if the app should outlive you. An org owner may need to approve private-resource access later.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-github",
        "Sign in to GitHub with the account that should own the app. To keep the app with a team, register it under an organization you can manage apps for.",
      ),
    },
    {
      title: "Open the OAuth Apps page",
      detail:
        "Avatar → Settings → Developer settings → OAuth Apps → New OAuth App (or Register a new application).",
      url: "https://github.com/settings/developers",
      actor: "you",
      whyNotAgent:
        "This is an authenticated console action. An agent can open the page and prepare the values, but a human has to sign in and accept the app registration.",
      evidence: ev(
        "sourced",
        "gh-create",
        "In the left sidebar, click Developer settings. In the left sidebar, click OAuth apps. Click New OAuth App.",
      ),
    },
    {
      title: "Fill the form",
      detail:
        "Application name, homepage URL, optional description, and at least one authorization callback URL. Up to 10 callback URLs are allowed.",
      actor: "you",
      evidence: ev(
        "sourced",
        "gh-create",
        "In \"Authorization callback URL\", type the callback URL of your app. You can enter up to 10 callback URLs.",
      ),
    },
    {
      title: "Choose token expiry, then register",
      detail:
        "Leave Expire user access tokens on unless you have a legacy reason not to. Click Register application.",
      actor: "you",
      evidence: ev(
        "sourced",
        "gh-create",
        "If Expire user access tokens is available, it is enabled by default. You can deselect Expire user access tokens if your app's authentication code hasn't been updated to support short-lived tokens.",
      ),
    },
    {
      title: "Copy the credentials once",
      detail:
        "Copy the Client ID. Generate a client secret and copy it immediately; GitHub shows the secret only once. Put both in Composio's auth config or your secret manager, never in the repo.",
      actor: "you",
      evidence: ev(
        "sourced",
        "composio-github",
        "Click Register application, copy the Client ID, then click Generate a new client secret and copy it right away. GitHub shows it only once.",
      ),
    },
    {
      title: "Generate the authorization URL",
      detail:
        "Include client_id, redirect_uri, state and the smallest scope set. Add a PKCE challenge. Do not put the client secret in the browser.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "gh-auth",
        "An unguessable random string. It is used to protect against cross-site request forgery attacks.",
      ),
    },
    {
      title: "Exchange the code and refresh",
      detail:
        "POST the code to GitHub's token endpoint with the client secret. Store the refresh token and refresh the 8-hour access token before it expires.",
      actor: "agent",
      evidence: ev(
        "sourced",
        "gh-auth",
        "The access token expires after eight hours, and the refresh token expires after six months without use.",
      ),
    },
    {
      title: "Test on loopback, then a real user",
      detail:
        "Test the callback at 127.0.0.1, confirm state and PKCE, then authorize a second account. If org resources are needed, test the approval path too.",
      actor: "either",
      evidence: ev(
        "sourced",
        "gh-auth",
        "The optional redirect_uri parameter can also be used for loopback URLs, which is useful for native applications running on a desktop computer.",
      ),
    },
  ],
  blockers: [
    {
      title: "You picked the wrong app type",
      detail:
        "OAuth Apps act as the user. GitHub Apps have fine-grained permissions and installation tokens. Switching later is a migration, not a setting.",
      fix: "Choose GitHub App if you need repo-level installation permissions, short-lived tokens, or independent actions. Choose OAuth App for a simple user-context integration.",
      evidence: ev(
        "sourced",
        "gh-create",
        "Consider building a GitHub App instead of an OAuth app.",
      ),
    },
    {
      title: "The client secret is gone",
      detail:
        "GitHub shows the client secret only once when you generate it. It cannot be recovered later.",
      fix: "Generate a new secret, update Composio or your secret manager, and revoke the old one. Keep the secret server-side.",
      evidence: ev(
        "sourced",
        "composio-github",
        "GitHub shows it only once.",
      ),
    },
    {
      title: "The organization will not grant access",
      detail:
        "The user can authorize for their personal account, but an org owner may need to approve the app before it reaches private org resources.",
      fix: "Ask the org owner to approve the OAuth App before launch. For GitHub Apps, the user must install the app on the org and grant repository access.",
      evidence: ev(
        "sourced",
        "composio-github",
        "an organization owner may need to approve the app before it can reach the organization's private resources.",
      ),
    },
    {
      title: "Too much scope",
      detail:
        "`repo` grants full access to public and private repositories, including code, collaborators and webhooks. It is easy to request and hard to justify.",
      fix: "Start with `public_repo` or a GitHub App. Add `repo` only when private code access is the point of the integration.",
      evidence: ev(
        "sourced",
        "gh-scopes",
        "repo Grants full access to public and private repositories including read and write access to code",
      ),
    },
    {
      title: "Marketplace review is not a launch requirement",
      detail:
        "A Marketplace listing is optional and reviewed by GitHub. GitHub does not publish a review SLA on the Marketplace overview page, so there is no published number to plan around.",
      fix: "Launch by sharing the OAuth App's authorization URL directly. Submit a Marketplace listing only if discovery is worth an unbounded queue.",
      escalateWhen:
        "If a listing stalls with no feedback, contact GitHub Support through your publisher account instead of withdrawing and resubmitting.",
      evidence: ev(
        "unknown",
        undefined,
        undefined,
        "We could not verify a published Marketplace review timeline. GitHub's Marketplace overview describes listing and publisher rules but gives no review-time SLA.",
      ),
    },
    {
      title: "The token-expiry deadline",
      detail:
        "Newly registered GitHub Apps and OAuth apps will only support expiring user access tokens from January 5, 2027.",
      fix: "Implement refresh-token handling now. Store the refresh token, refresh before the 8-hour access token expires, and handle a 401 by refreshing once.",
      evidence: ev(
        "sourced",
        "gh-create",
        "Starting January 5, 2027, newly registered GitHub Apps and OAuth apps on GitHub.com will only support expiring user access tokens.",
      ),
    },
  ],
  testMode: [
    {
      title: "No provider sandbox",
      detail:
        "GitHub does not offer a separate OAuth sandbox. Test with a real account, ideally a dedicated test org.",
      fix: "Create a test org and a test user. Keep production and test OAuth Apps separate so revoking one does not break the other.",
      evidence: ev(
        "inferred",
        "gh-create",
        undefined,
        "GitHub's docs describe registration against a real account or organization; no sandbox mode is documented.",
      ),
    },
    {
      title: "Loopback callbacks are the local-dev path",
      detail:
        "Native and local apps can use a loopback redirect. The port may differ from the registered callback, but the path still has to match.",
      fix: "Register `http://127.0.0.1/path` and redirect to `http://127.0.0.1:PORT/path`. Prefer 127.0.0.1 over localhost.",
      evidence: ev(
        "sourced",
        "gh-auth",
        "Note that OAuth RFC recommends not to use localhost, but instead to use loopback literal 127.0.0.1 or IPv6 ::1.",
      ),
    },
    {
      title: "Test the refresh path, not just the happy path",
      detail:
        "The access token lasts eight hours. A demo that only tests the first authorization will miss the refresh bug that appears the next morning.",
      fix: "Force an expired token in a test environment, refresh it, and verify the old token is rejected. Test a revoked token too.",
      evidence: ev(
        "sourced",
        "gh-auth",
        "The access token expires after eight hours, and the refresh token expires after six months without use.",
      ),
    },
  ],
  evidenceSummary: {
    tested: [
      "Every sourced quote in this guide was checked against the fetched page text on 2026-12-07.",
      "The developer portal URL was checked for reachability. No OAuth App was created and no credentials were used.",
    ],
    sourced: [
      "Registration steps and form fields: GitHub Docs and Composio's GitHub toolkit page.",
      "Token lifetimes, PKCE, loopback redirects: GitHub Docs, Authorizing OAuth apps.",
      "Scopes: GitHub Docs, Scopes for OAuth apps.",
      "Marketplace rules: GitHub Docs, About GitHub Marketplace for apps.",
    ],
    reported: [],
    inferred: [
      "The 10–20 minute hands-on estimate is ours; GitHub does not publish one.",
      "The recommendation to use managed auth for a prototype is ours.",
      "No review step for the OAuth App itself is inferred from the absence of a review step in the registration and authorization docs.",
    ],
    unknown: [
      "GitHub does not publish a Marketplace review SLA.",
      "Whether your organization requires owner approval for private resources depends on the org's settings.",
    ],
  },
  sources,
  meta: {
    generatedBy: "human",
    reviewed: true,
    lastVerified: VERIFIED_AT,
    generator: "Curated from official GitHub docs and Composio's GitHub toolkit page",
    notes:
      "No provider account was created. Quotes are exact excerpts from the fetched pages; the quote verifier re-checks them.",
  },
});
