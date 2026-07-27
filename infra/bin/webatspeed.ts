#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { WebAtSpeedStack } from '../lib/webatspeed-stack';
import * as config from '../lib/config';

const app = new cdk.App();

new WebAtSpeedStack(app, 'WebAtSpeedStack', {
  env: { account: config.account, region: config.primaryRegion },
  description: 'Static site hosting for webatspeed.de: S3, CloudFront, Route 53 and SES',
});
