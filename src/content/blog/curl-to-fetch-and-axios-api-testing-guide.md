---
title: "From curl to Fetch and Axios: A Guide to API Testing"
description: "Translate curl requests into browser Fetch and Axios code, inspect responses, handle errors, and design repeatable API checks."
pubDate: 2026-11-30
category: "APIs & testing"
readingTime: "9 min read"
---

When an API request fails, a `curl` command is often the quickest way to reproduce it. The next step may be to implement the same request in a browser using Fetch, or in a Node.js service using Fetch or Axios. Translating between these tools is not just syntax conversion: headers, JSON encoding, redirects, cookies, timeouts, and error handling can behave differently. This guide builds the same request in each style and shows how to test the result reliably.

## Start with a clear curl request

Suppose an endpoint creates a task and expects JSON with a bearer token. A minimal request could be:

```sh
curl --request POST "https://api.example.test/v1/tasks" \
  --header "Authorization: Bearer $API_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"title":"Review import","priority":"normal"}'
```

Use an environment variable or a local secret manager rather than saving a real token directly in a shell history or shared document. The URL uses a reserved example domain; replace it with an endpoint you are authorized to test. Include the method, request headers, and body explicitly so the command is easy to reproduce.

For debugging, ask curl to show response headers and a useful error message:

```sh
curl --include --fail-with-body \
  --header "Authorization: Bearer $API_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"title":"Review import","priority":"normal"}' \
  "https://api.example.test/v1/tasks"
```

`--fail-with-body` returns a failing exit status for HTTP error responses while retaining the body, which is often useful when checking API validation messages. Avoid verbose output if it could expose credentials in a shared terminal log; redact authorization headers before sharing diagnostics.

## Translate to browser Fetch

Fetch is built into modern browsers and supported by current Node.js versions:

```js
const response = await fetch("https://api.example.test/v1/tasks", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiToken}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    title: "Review import",
    priority: "normal",
  }),
});

const body = await response.json();
if (!response.ok) {
  throw new Error(`Request failed (${response.status}): ${JSON.stringify(body)}`);
}
console.log(body);
```

A key difference from curl and many HTTP clients: Fetch generally resolves its promise for HTTP statuses such as 404 or 500. It rejects for network-level failures, but you must check `response.ok` or `response.status` to treat HTTP errors as failures. Also choose the response parser that matches the API: `json()`, `text()`, `blob()`, or another appropriate format. Calling `json()` on an empty or non-JSON response will itself fail.

In a browser, a cross-origin request may be blocked by CORS even when the same URL works in curl. curl is not subject to browser CORS enforcement. The API server must send the right CORS response headers for browser JavaScript, and preflight requests may be required when using custom headers or non-simple methods. Do not try to “fix” CORS by disabling browser security in production.

## Translate to Axios

Axios is a widely used HTTP client for browser and Node.js applications. Its API can make JSON handling concise:

```js
import axios from "axios";

const response = await axios.post(
  "https://api.example.test/v1/tasks",
  { title: "Review import", priority: "normal" },
  {
    headers: { Authorization: `Bearer ${apiToken}` },
    timeout: 10_000,
  },
);

console.log(response.data);
```

Axios typically serializes plain objects as JSON and exposes the response body as `response.data`. By default, it rejects the promise for status codes outside its configured success range, unlike Fetch. Its error object can contain a response for an HTTP error, a request with no response, or configuration details. Handle these cases deliberately rather than printing the entire error object, which could include sensitive request data.

Both clients need a timeout strategy. Axios provides a `timeout` option; Fetch supports cancellation with `AbortController`:

```js
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 10_000);

try {
  const response = await fetch(url, { signal: controller.signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.json();
} finally {
  clearTimeout(timeoutId);
}
```

Timeouts are not retries. If you add retries, consider idempotency, backoff, jitter, and which status codes or network errors are safe to retry. Retrying a payment or create request without an idempotency key can duplicate an operation.

## Match curl behavior deliberately

When moving a request between tools, compare the effective request—not only the code. Confirm the HTTP method, URL encoding, content type, body bytes, authorization scheme, and any required custom headers. A JSON body should be encoded once; do not stringify a value that the HTTP library already serializes unless that is explicitly required.

Check redirects and cookies too. curl, browsers, and Node clients can differ in redirect defaults, cookie storage, and credential behavior. Browser Fetch does not automatically send cross-origin credentials in the same way as same-origin requests; its `credentials` option and the server’s CORS configuration affect this. Never add cookies or credentials to a cross-origin request without understanding the security and privacy implications.

## Make API checks repeatable

A manually executed curl command is useful for exploration, but automated tests should make assumptions explicit. Keep a safe test environment and synthetic credentials. Verify status, important response fields, content type, and expected side effects. Include failure cases such as invalid input, unauthorized requests, timeouts, and rate limits.

A small shell check can assert a status code without exposing the full response:

```sh
status=$(curl --silent --output /tmp/task-response.json \
  --write-out "%{http_code}" \
  --header "Authorization: Bearer $API_TOKEN" \
  "https://api.example.test/v1/tasks")

test "$status" = "200"
```

This example writes a response file and leaves cleanup and secure handling to the calling test environment. In CI, use its secret store, avoid echoing tokens, and remove temporary output even on failures. For a test suite, an HTTP mocking library or a disposable local API can make tests faster and more deterministic than relying on a live network.

Browser-based API clients are useful when exploring endpoints, but inspect how a service stores or transmits request data before sending credentials. The [SortsToolStack DevTools collection](https://devtools.sortstoolstack.in) provides browser-based developer utilities for common workflows. Use synthetic payloads and an approved environment for anything sensitive.

## A practical troubleshooting sequence

1. Reproduce the issue with a minimal curl command.
2. Confirm status and response headers; compare the response body safely.
3. Translate method, URL, headers, and payload into the application client.
4. Check client-specific behavior for HTTP errors, timeouts, CORS, cookies, and redirects.
5. Add assertions for both success and expected failures.
6. Keep tokens out of source control, logs, and bug reports.

This sequence isolates server behavior from client behavior. curl tells you whether an endpoint can respond to a particular request; Fetch or Axios show how your application behaves under its runtime’s rules. Test both intentionally, and your API debugging becomes repeatable instead of guesswork.
