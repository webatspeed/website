output "bucket_name" {
  value = aws_s3_bucket.www_bucket.bucket_domain_name
}

output "website_endpoint" {
  value = aws_s3_bucket_website_configuration.www_bucket.website_endpoint
}

output "bucket_name_apex" {
  value = aws_s3_bucket.apex_bucket.bucket_domain_name
}

output "website_endpoint_apex" {
  value = aws_s3_bucket_website_configuration.apex_bucket.website_endpoint
}

output "legacy_bucket_id" {
  value = aws_s3_bucket.legacy_bucket.id
}

output "legacy_bucket_arn" {
  value = aws_s3_bucket.legacy_bucket.arn
}

output "legacy_bucket_regional_domain_name" {
  value = aws_s3_bucket.legacy_bucket.bucket_regional_domain_name
}

output "easypeasy_bucket_regional_domain_name" {
  value = aws_s3_bucket.easypeasy_bucket.bucket_regional_domain_name
}

output "website_endpoint_japan" {
  value = aws_s3_bucket_website_configuration.japan_bucket.website_endpoint
}
