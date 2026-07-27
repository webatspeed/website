output "certificate_arn" {
  value = aws_acm_certificate.webatspeed_cert.arn
}

output "routes" {
  value = [
    var.www_domain_name,
    var.root_domain_name,
    var.legacy_domain_name,
    var.easypeasy_domain_name,
    var.japan_domain_name,
  ]
}
