locals {
  root_domain   = "webatspeed.de"
  subdomain     = "www.${local.root_domain}"
  legacy_domain = "legacy.${local.root_domain}"
}
