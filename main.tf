module "static" {
  source                = "./static"
  root_domain_name      = local.root_domain
  www_domain_name       = local.subdomain
  legacy_domain_name    = local.legacy_domain
  easypeasy_domain_name = local.easypeasy_domain
  japan_domain_name     = local.japan_domain
}

module "routing" {
  source = "./routing"

  aws_region                            = var.aws_region
  static_endpoint                       = module.static.website_endpoint
  static_endpoint_apex                  = module.static.website_endpoint_apex
  static_endpoint_japan                 = module.static.website_endpoint_japan
  legacy_bucket_regional_domain_name    = module.static.legacy_bucket_regional_domain_name
  easypeasy_bucket_regional_domain_name = module.static.easypeasy_bucket_regional_domain_name
  root_domain_name                      = local.root_domain
  www_domain_name                       = local.subdomain
  legacy_domain_name                    = local.legacy_domain
  easypeasy_domain_name                 = local.easypeasy_domain
  japan_domain_name                     = local.japan_domain
}
