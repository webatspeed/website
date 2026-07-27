import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as ses from 'aws-cdk-lib/aws-ses';
import { Construct } from 'constructs';
import * as config from './config';

/** The three website-endpoint buckets predate S3's block-public-access defaults. */
const allowPublicPolicies = new s3.BlockPublicAccess({
  blockPublicAcls: false,
  blockPublicPolicy: false,
  ignorePublicAcls: false,
  restrictPublicBuckets: false,
});

const legacyOriginSslProtocols = [
  cloudfront.OriginSslPolicy.TLS_V1,
  cloudfront.OriginSslPolicy.TLS_V1_1,
  cloudfront.OriginSslPolicy.TLS_V1_2,
];

/** Nothing from the request in the cache key, 1 day default TTL, 1 year max. */
const cachePolicy = cloudfront.CachePolicy.CACHING_OPTIMIZED;

export class WebAtSpeedStack extends cdk.Stack {
  private readonly certificate: acm.ICertificate;

  constructor(scope: Construct, id: string, props: cdk.StackProps) {
    super(scope, id, props);

    this.certificate = acm.Certificate.fromCertificateArn(
      this,
      'ViewerCertificate',
      config.certificateArn,
    );

    const zone = new route53.PublicHostedZone(this, 'HostedZone', {
      zoneName: config.rootDomain,
    });
    zone.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN);

    this.certificateValidation(zone);
    this.siteDistribution(zone);
    this.apexRedirect(zone);
    this.legacyDistribution(zone);
    this.easypeasyDistribution(zone);
    this.japanRedirect(zone);
    this.email(zone);

    new cdk.CfnOutput(this, 'Addresses', {
      value: [
        config.wwwDomain,
        config.rootDomain,
        config.legacyDomain,
        config.easypeasyDomain,
        config.japanDomain,
      ]
        .map((domain) => `https://${domain}`)
        .join(', '),
    });
  }

  /**
   * ACM re-validates against this record every time it renews the wildcard certificate.
   * The certificate is referenced rather than declared, so this record is the part of it
   * the stack can own.
   */
  private certificateValidation(zone: route53.IPublicHostedZone) {
    new route53.CnameRecord(this, 'CertificateValidation', {
      zone,
      recordName: config.certificateValidationRecord.name,
      domainName: config.certificateValidationRecord.value,
      ttl: cdk.Duration.minutes(10),
    });
  }

  /** www.webatspeed.de — the site itself, served from a public S3 website endpoint. */
  private siteDistribution(zone: route53.IPublicHostedZone) {
    const bucket = this.websiteBucket('WwwBucket', config.wwwDomain, {
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: '404.html',
    });
    this.allowPublicReads(bucket);

    const distribution = this.distribution('WwwDistribution', {
      domainName: config.wwwDomain,
      origin: this.websiteOrigin(bucket, config.wwwDomain),
      defaultRootObject: 'index.html',
    });

    this.aliasRecord('WwwAlias', zone, distribution, config.wwwDomain);
  }

  /** webatspeed.de — an empty bucket whose only job is a redirect to www. */
  private apexRedirect(zone: route53.IPublicHostedZone) {
    const bucket = this.websiteBucket('ApexBucket', config.rootDomain, {
      websiteRedirect: { hostName: config.wwwDomain, protocol: s3.RedirectProtocol.HTTPS },
    });
    this.allowPublicReads(bucket);

    const distribution = this.distribution('ApexDistribution', {
      domainName: config.rootDomain,
      origin: this.websiteOrigin(bucket, config.rootDomain),
      defaultRootObject: 'index.html',
    });

    this.aliasRecord('ApexAlias', zone, distribution);
  }

  /** legacy.webatspeed.de — archived site in a private bucket, reachable only via OAC. */
  private legacyDistribution(zone: route53.IPublicHostedZone) {
    const bucket = this.privateBucket('LegacyBucket', config.legacyDomain);

    const distribution = this.distribution('LegacyDistribution', {
      domainName: config.legacyDomain,
      origin: this.oacOrigin(bucket, 'LegacyOriginAccessControl', config.legacyDomain),
      defaultRootObject: 'index.html',
    });
    this.retainBucketPolicy(bucket);

    this.aliasRecord('LegacyAlias', zone, distribution, config.legacyDomain);
  }

  /** easypeasy.webatspeed.de — Angular app; deep links must fall through to index.html. */
  private easypeasyDistribution(zone: route53.IPublicHostedZone) {
    const bucket = this.privateBucket('EasypeasyBucket', config.easypeasyDomain);

    // A private S3 origin answers 403 rather than 404 for keys that do not exist,
    // so client-side routes need both mapped onto the app shell.
    const clientSideRouting = [403, 404].map((httpStatus) => ({
      httpStatus,
      responseHttpStatus: 200,
      responsePagePath: '/index.html',
      ttl: cdk.Duration.seconds(0),
    }));

    const distribution = this.distribution('EasypeasyDistribution', {
      domainName: config.easypeasyDomain,
      origin: this.oacOrigin(bucket, 'EasypeasyOriginAccessControl', config.easypeasyDomain),
      defaultRootObject: 'index.html',
      errorResponses: clientSideRouting,
    });
    this.retainBucketPolicy(bucket);

    this.aliasRecord('EasypeasyAlias', zone, distribution, config.easypeasyDomain);
  }

  /** japan.webatspeed.de — redirect-only bucket pointing at easypeasy. */
  private japanRedirect(zone: route53.IPublicHostedZone) {
    const bucket = this.websiteBucket('JapanBucket', config.japanDomain, {
      websiteRedirect: { hostName: config.easypeasyDomain, protocol: s3.RedirectProtocol.HTTPS },
    });

    const distribution = this.distribution('JapanDistribution', {
      domainName: config.japanDomain,
      origin: this.websiteOrigin(bucket, config.japanDomain),
    });

    this.aliasRecord('JapanAlias', zone, distribution, config.japanDomain);
  }

  /**
   * SES sending identity for webatspeed.de. Passing the hosted zone makes CDK own the
   * three DKIM CNAMEs and the MAIL FROM MX/TXT pair, so only the apex SPF record is
   * left to declare by hand.
   */
  private email(zone: route53.IPublicHostedZone) {
    const identity = new ses.EmailIdentity(this, 'EmailIdentity', {
      identity: ses.Identity.publicHostedZone(zone),
      mailFromDomain: config.mailFromDomain,
      mailFromBehaviorOnMxFailure: ses.MailFromBehaviorOnMxFailure.USE_DEFAULT_VALUE,
    });
    identity.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN);

    new route53.TxtRecord(this, 'DomainSpf', {
      zone,
      ttl: cdk.Duration.minutes(10),
      values: [config.spfRecord],
    });

    new route53.TxtRecord(this, 'SesVerification', {
      zone,
      recordName: `_amazonses.${config.rootDomain}`,
      ttl: cdk.Duration.minutes(10),
      values: [config.sesVerificationToken],
    });
  }

  private websiteBucket(id: string, bucketName: string, website: s3.BucketProps) {
    return new s3.Bucket(this, id, {
      bucketName,
      encryption: s3.BucketEncryption.S3_MANAGED,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      blockPublicAccess: allowPublicPolicies,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      ...website,
    });
  }

  private privateBucket(id: string, bucketName: string) {
    return new s3.Bucket(this, id, {
      bucketName,
      encryption: s3.BucketEncryption.S3_MANAGED,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
  }

  private allowPublicReads(bucket: s3.Bucket) {
    bucket.addToResourcePolicy(
      new iam.PolicyStatement({
        actions: ['s3:GetObject'],
        principals: [new iam.StarPrincipal()],
        resources: [bucket.bucketArn, bucket.arnForObjects('*')],
      }),
    );
    this.retainBucketPolicy(bucket);
  }

  /**
   * An OAC origin writes its grant while it is being bound to a distribution, so for the
   * private buckets there is only a policy to mark once their distribution exists.
   */
  private retainBucketPolicy(bucket: s3.Bucket) {
    bucket.policy?.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN);
  }

  private websiteOrigin(bucket: s3.Bucket, originId: string) {
    return new origins.S3StaticWebsiteOrigin(bucket, {
      originId,
      protocolPolicy: cloudfront.OriginProtocolPolicy.HTTP_ONLY,
      originSslProtocols: legacyOriginSslProtocols,
    });
  }

  private oacOrigin(bucket: s3.Bucket, oacId: string, name: string) {
    const originAccessControl = new cloudfront.S3OriginAccessControl(this, oacId, {
      originAccessControlName: name,
      signing: cloudfront.Signing.SIGV4_ALWAYS,
    });
    originAccessControl.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN);

    return origins.S3BucketOrigin.withOriginAccessControl(bucket, {
      originId: name,
      originAccessControl,
    });
  }

  private distribution(
    id: string,
    props: {
      domainName: string;
      origin: cloudfront.IOrigin;
      defaultRootObject?: string;
      errorResponses?: cloudfront.ErrorResponse[];
    },
  ) {
    const distribution = new cloudfront.Distribution(this, id, {
      domainNames: [props.domainName],
      certificate: this.certificate,
      defaultRootObject: props.defaultRootObject,
      errorResponses: props.errorResponses,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL,
      sslSupportMethod: cloudfront.SSLMethod.SNI,
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1,
      httpVersion: cloudfront.HttpVersion.HTTP2,
      enableIpv6: false,
      defaultBehavior: {
        origin: props.origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD,
        cachePolicy,
        compress: true,
      },
    });
    distribution.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN);

    new cdk.CfnOutput(this, `${id}Id`, {
      value: distribution.distributionId,
      description: `Distribution serving ${props.domainName}`,
    });

    return distribution;
  }

  private aliasRecord(
    id: string,
    zone: route53.IPublicHostedZone,
    distribution: cloudfront.IDistribution,
    recordName?: string,
  ) {
    return new route53.ARecord(this, id, {
      zone,
      recordName,
      target: route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution)),
    });
  }
}
