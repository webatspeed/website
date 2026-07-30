// An unresolved account synthesizes an environment-agnostic stack, which is a different
// template, so this fails rather than falling back to a token.
function resolveAccount(): string {
  const account = process.env.CDK_DEFAULT_ACCOUNT ?? process.env.AWS_ACCOUNT_ID;
  if (!account) {
    throw new Error('No AWS account: run via the CDK CLI with credentials, or set AWS_ACCOUNT_ID.');
  }
  return account;
}

export const account = resolveAccount();
export const primaryRegion = 'eu-central-1';
const certificateRegion = 'us-east-1';

export const rootDomain = 'webatspeed.de';
export const wwwDomain = `www.${rootDomain}`;
export const legacyDomain = `legacy.${rootDomain}`;
export const microDomain = `micro.${rootDomain}`;
export const easypeasyDomain = `easypeasy.${rootDomain}`;
export const japanDomain = `japan.${rootDomain}`;
export const mailFromDomain = `mail.${rootDomain}`;

export const spfRecord = 'v=spf1 include:amazonses.com ~all';

// Referenced, not declared: CloudFormation cannot import an ACM certificate, and
// declaring one would swap the viewer certificate on all five distributions. Interpolated
// rather than built with Stack.formatArn, which renders an Fn::Join and rewrites them.
const certificateId = 'eb3c547f-ced9-4004-8ab9-ecc58c5220a2';
export const certificateArn = `arn:aws:acm:${certificateRegion}:${account}:certificate/${certificateId}`;

export const certificateValidationRecord = {
  name: '_d5855c02b97921fa79d7b174de405528.webatspeed.de',
  value: '_a1bfd0fded5c56c77a38905d2a18bcd6.cgjkngvbbl.acm-validations.aws',
};

// SESv2 verifies through the DKIM CNAMEs; this older token is kept so the record stays
// owned by the stack.
export const sesVerificationToken = '4Hy2DyFofB5530EWvXakNs0BSIjeALof21K5hkDinAI=';
