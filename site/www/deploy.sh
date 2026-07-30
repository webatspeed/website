#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

BUCKET="www.webatspeed.de"
DISTRIBUTION_ID="E1I3JETEJR7M6F"

npm run build

aws s3 sync . "s3://${BUCKET}" --delete \
  --exclude 'src/*' --exclude 'node_modules/*' \
  --exclude 'package.json' --exclude 'package-lock.json' --exclude 'README.md' \
  --exclude 'deploy.sh'

aws cloudfront create-invalidation --distribution-id "${DISTRIBUTION_ID}" --paths '/*'
