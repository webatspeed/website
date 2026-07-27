# Web at Speed Website

Static site hosting for `webatspeed.de`, managed with AWS CDK in `infra/`.

- AWS S3, CloudFront, Route 53, ACM, SES
- One stack, `WebAtSpeedStack` (eu-central-1)
- The us-east-1 wildcard certificate is referenced by ARN rather than managed — CloudFormation cannot adopt an ACM certificate, so the stack owns its DNS validation record instead

## Domains

| Domain | Behaviour | Bucket |
| --- | --- | --- |
| `www.webatspeed.de` | serves the site | `www.webatspeed.de` (public read, S3 website endpoint) |
| `webatspeed.de` | redirects to `www` | `webatspeed.de` (empty, redirect-only website config) |
| `legacy.webatspeed.de` | serves the archived site | `legacy.webatspeed.de` (private, CloudFront OAC only) |
| `easypeasy.webatspeed.de` | serves the Angular app | `easypeasy.webatspeed.de` (private, CloudFront OAC only) |
| `japan.webatspeed.de` | redirects to `easypeasy` | `japan.webatspeed.de` (empty, redirect-only website config) |

A single ACM wildcard certificate (`*.webatspeed.de` + apex, issued in `us-east-1`) covers all five.

## Site content

Page content is tracked in git under `site/`:

```
site/www/        -> www.webatspeed.de
site/legacy/     -> legacy.webatspeed.de
site/easypeasy/  -> easypeasy.webatspeed.de
```

To re-pull from S3 if the buckets have drifted from the repo:

```
aws s3 sync s3://www.webatspeed.de site/www
aws s3 sync s3://legacy.webatspeed.de site/legacy
aws s3 sync s3://easypeasy.webatspeed.de site/easypeasy
```

## Deployment

There is no CI/CD. Edit the files under `site/`, then publish by hand:

```
aws s3 sync site/www s3://www.webatspeed.de --delete
aws cloudfront create-invalidation --distribution-id E1I3JETEJR7M6F --paths '/*'
```

```
aws s3 sync site/legacy s3://legacy.webatspeed.de --delete
aws cloudfront create-invalidation --distribution-id E3TWTVZQRYIGX0 --paths '/*'
```

```
aws s3 sync site/easypeasy s3://easypeasy.webatspeed.de --delete
aws cloudfront create-invalidation --distribution-id E3AG8LU1RIZKGP --paths '/*'
```

Notes:

- `--delete` removes remote files that no longer exist locally. Run without it first if unsure.
- Without an invalidation, CloudFront keeps serving the old copy for up to 24 hours (`default_ttl` 86400).
- The `webatspeed.de` and `japan.webatspeed.de` buckets are intentionally empty — they only hold a redirect configuration, so nothing is synced to them.

## Infrastructure

```
cd infra
npm install
npx cdk diff
npx cdk deploy
```

Domains and the certificate id live in `infra/lib/config.ts`. The AWS account is not
committed — it comes from the ambient credentials via `CDK_DEFAULT_ACCOUNT`, which the
CDK CLI sets for you, so the commands above need no extra setup beyond a working profile.
Running the app outside the CDK CLI needs `AWS_ACCOUNT_ID` instead; an unresolved account
fails loudly rather than synthesizing an environment-agnostic stack.

The buckets, hosted zone, certificate, distributions and SES identity all carry
`DeletionPolicy: Retain`. `cdk destroy` therefore removes the stack but leaves the
infrastructure — deliberate, because the hosted zone is shared with the `hanashite`
stack and the bucket names are the domain names.
