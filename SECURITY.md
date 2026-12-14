# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |

## Built-In SDK Security Controls

- **Header-Only Credentials:** API keys are sent exclusively via `Authorization`, `X-Api-Token`, or `X-Api-Key` headers and never placed in URL query strings.
- **HTTPS Enforcement:** Plaintext `http://` base URLs are rejected by default for all non-localhost hosts.
- **Cross-Origin Redirect Blocking:** Redirects are handled manually (`redirect: 'manual'`), and cross-origin redirects are rejected so credentials are never leaked to third-party hosts.
- **Secret Redaction:** `Config` and `FitmentClient` redact `apiKey` in `toJSON()` and Node.js `util.inspect`.
- **Input & Path Hardening:** Path segments reject traversal tokens (`..`, `.`) and slashes; headers and API keys reject CR/LF/NUL characters.
- **Memory Protection:** Response bodies are bounded by `maxResponseBytes` (10 MB default).

## Reporting a Vulnerability

If you discover a security vulnerability in this SDK or in Fitment API, please report it responsibly by emailing **support@fitment-api.com** with the subject `[Security] fitment-sdk-js`.

Please do not open a public GitHub issue for security vulnerabilities. We will acknowledge your report within 48 hours.
