---
title: "How to Decode and Debug JWT Tokens Safely"
description: "Learn what a JWT contains, how to inspect its header and claims, verify signatures correctly, and avoid common token-handling security mistakes."
pubDate: 2026-12-07
category: "Security fundamentals"
readingTime: "8 min read"
---

JSON Web Tokens (JWTs) are compact, URL-safe strings commonly used to carry signed claims between an identity provider and an application. They are useful for API authentication, but their three-part appearance can create a dangerous misconception: decoding a token is not the same as validating it. This guide shows how to inspect a token for debugging while keeping that distinction clear.

## What is inside a JWT?

A typical signed JWT has three Base64URL-encoded sections separated by periods:

```text
header.payload.signature
```

The header generally declares a token type and signing algorithm. The payload contains claims such as an issuer, subject, audience, and expiration time. The signature is calculated from the encoded header and payload using a key or secret, according to the selected algorithm. A signed JWT is usually readable by anyone who possesses it. Signing detects unauthorized changes; it does not encrypt the claims.

For example, the decoded sections might resemble:

```json
// Header
{ "alg": "HS256", "typ": "JWT" }

// Payload
{
  "sub": "user-42",
  "iss": "https://identity.example",
  "aud": "orders-api",
  "iat": 1796641200,
  "exp": 1796644800
}
```

This example contains no password, but even ordinary identifiers can be sensitive in context. Treat a bearer token like a password: anyone who obtains a valid token may be able to use it until it expires or is revoked.

## Decode locally for inspection

The payload uses Base64URL, which differs slightly from standard Base64: `-` and `_` replace `+` and `/`, and padding `=` is commonly omitted. A safe first step is to inspect the token in a trusted, local tool rather than pasting a live credential into a public website. A browser-based decoder in the [SortsToolStack DevTools collection](https://devtools.sortstoolstack.in) can be useful for non-sensitive examples; for real tokens, prefer a local script or an approved internal tool.

Here is a compact Node.js inspection function. It decodes but does not authenticate the token:

```js
function decodeJwtPart(part) {
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
}

function inspectJwt(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Expected three JWT sections");
  return {
    header: decodeJwtPart(parts[0]),
    claims: decodeJwtPart(parts[1]),
    signaturePresent: parts[2].length > 0,
  };
}
```

Use this to answer questions such as “Does this token have the audience I expect?” or “Is the expiration already in the past?” Do not use decoded claims alone to grant access. An attacker can edit a payload and re-encode it; the resulting signature will no longer match, but the JSON may still look convincing.

## Check time claims carefully

JWT time claims such as `iat` (issued at), `nbf` (not before), and `exp` (expiration) are NumericDate values: seconds since the Unix epoch, not milliseconds. JavaScript’s `Date` constructor commonly takes milliseconds, so convert explicitly:

```js
const expiresAt = new Date(claims.exp * 1000);
const expired = claims.exp <= Math.floor(Date.now() / 1000);
console.log({ expiresAt: expiresAt.toISOString(), expired });
```

Comparing a seconds value directly with `Date.now()` makes a token appear long expired because the units differ by a factor of one thousand. Also consider the clock on the issuing and validating systems. Libraries often support a small, configured clock tolerance for minor drift. Do not make that tolerance so large that it undermines expiration.

## Validate with a trusted library

Production verification must use a maintained JWT library and an explicit verification policy. The policy should come from trusted application configuration—not from untrusted token input. For example, an application should select the expected issuer, audience, allowed algorithms, and verification key independently, then ask its library to verify both the signature and relevant claims.

Conceptually, verification needs to establish all of the following:

1. The token is syntactically valid and uses an algorithm your application explicitly permits.
2. Its signature matches the trusted key for that issuer and algorithm.
3. The issuer (`iss`) is the expected identity provider.
4. The audience (`aud`) includes the service that is validating it.
5. Time constraints such as `exp` and `nbf` are satisfied.
6. Application-specific claims, roles, or scopes meet the action’s authorization rules.

Verification answers “Was this token issued as expected, and is it valid for this service?” Authorization separately answers “May this identity perform this operation?” A valid signature alone does not grant every user every permission.

Avoid writing your own signature verifier for production. Library APIs differ, and cryptographic details—key formats, rotation, algorithm selection, and claim validation—are easy to get wrong. Consult the library’s current documentation and the identity provider’s key-rotation guidance. If keys are fetched from a JSON Web Key Set (JWKS) endpoint, pin that endpoint to the expected issuer and handle key rotation through the supported `kid` mechanism.

## Debug common failures

When verification fails, inspect the context without exposing the token:

- **Malformed token:** Confirm that the Authorization header contains exactly `Bearer <token>` and that whitespace or line wrapping has not altered it.
- **Wrong audience:** The token may have been issued for a different API or client. Compare the `aud` claim with the resource server’s configured audience.
- **Expired token:** Check expiration in UTC and confirm seconds-versus-milliseconds handling. Refresh through the normal authentication flow rather than extending a token manually.
- **Unknown key ID:** A `kid` may refer to a key no longer cached by the verifier. Refresh trusted key metadata according to provider guidance.
- **Algorithm rejected:** The verifier may correctly reject an algorithm that the application does not allow. Do not “fix” this by blindly accepting whichever algorithm the header names.
- **Issuer mismatch:** Check environment configuration carefully; a development issuer and a production issuer are not interchangeable.

Log a short reason code, request identifier, and relevant non-secret configuration context. Never log the full token, its signature, or authorization headers. When a token has been shared accidentally, treat it as compromised and revoke or rotate the associated credentials where possible.

## Safer debugging habits

Use short-lived test tokens with synthetic claims in development. Keep production credentials out of screenshots, issue trackers, chat transcripts, browser history, and online decoding services. Redact values before sharing a decoded payload: a payload can still contain personal data even when the signature has been removed. Store signing keys in a managed secret store, rotate them on a defined schedule, and limit which services can access them.

If you simply need to inspect a non-sensitive sample, a local JWT decoder or an offline utility can make the structure easier to read. The [DevTools toolkit](https://devtools.sortstoolstack.in) includes browser-based utilities for common developer workflows; choose tools appropriate to the sensitivity of the data you enter.

## A practical checklist

Before calling a JWT integration complete, verify that your application rejects modified signatures, expired tokens, incorrect issuers, incorrect audiences, and disallowed algorithms. Confirm that authorization is checked separately, tokens are transported only over TLS, and secrets are never written to logs. Use the decoder for diagnosis, the trusted verifier for authentication, and a separate authorization rule for access decisions.

That separation is the key idea: inspection helps you understand a token, cryptographic verification establishes trust, and authorization determines what the trusted identity can do.
