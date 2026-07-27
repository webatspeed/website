# Web at Speed Website

Static site hosting for `webatspeed.de`, managed with Terraform (HCP Terraform workspace `webatspeed/webatspeed-prod`).

- AWS S3, CloudFront, Route 53, ACM, SES
- Two modules: `static/` (buckets) and `routing/` (DNS, certificate, distributions, SES)

## Domains

| Domain | Behaviour | CloudFront | Bucket |
| --- | --- | --- | --- |
| `www.webatspeed.de` | serves the site | `E1I3JETEJR7M6F` | `www.webatspeed.de` (public read, S3 website endpoint) |
| `webatspeed.de` | redirects to `www` | `E1WCWR062X1FUV` | `webatspeed.de` (empty, redirect-only website config) |
| `legacy.webatspeed.de` | serves the archived site | `E3TWTVZQRYIGX0` | `legacy.webatspeed.de` (private, CloudFront OAC only) |

A single ACM wildcard certificate (`*.webatspeed.de` + apex, issued in `us-east-1`) covers all three.

## Deployment

There is no CI/CD. Content is published by hand:

```
aws s3 sync ./site s3://www.webatspeed.de --delete
aws cloudfront create-invalidation --distribution-id E1I3JETEJR7M6F --paths '/*'
```

The apex bucket is intentionally empty — it only holds a redirect configuration, so nothing is synced to it.

## Infrastructure

```
terraform init
terraform apply
```

All variables have defaults; no `terraform.tfvars` is required.

## Notes

- The Route 53 zone `webatspeed.de` is created by this project but **also holds records owned by other stacks** (`hanashite.webatspeed.de`). Destroying the zone breaks them.
- SES for `webatspeed.de` (domain identity, DKIM, mail-from, SPF/MX records) is retained in `routing/`, but no application sends mail — the subscription service and its templates were removed.
- The `legacy` bucket is private. It is reachable only through CloudFront via Origin Access Control; the S3 website endpoint is disabled.
