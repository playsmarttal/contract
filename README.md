# @playsmart/contract

Thin HTTP contract shared by PlaySmart services. This package holds catalog, order, and label types, service-token headers, base URLs, and `serviceJson()`. Domain logic stays in each service.

## Install

```bash
npm install github:playsmarttal/contract
```

Consumers depend on `github:playsmarttal/contract`. Do not copy these helpers into a service repo.

## Service token

`requireServiceToken()` refuses every request on a deployed service (`NODE_ENV=production` or Render) when `SERVICE_TOKEN` is missing. Only local development may run without one.

To change the token without an outage:

1. On every service, set `SERVICE_TOKEN_PREVIOUS` to the current token.
2. On every service, set `SERVICE_TOKEN` to the new token. Requests with either token work during this step.
3. Remove `SERVICE_TOKEN_PREVIOUS` everywhere.

Finish each step on all services before starting the next.

## Checks

```bash
npm install
npm test
```
