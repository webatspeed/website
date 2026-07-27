locals {
  root_domain      = "webatspeed.de"
  subdomain        = "www.${local.root_domain}"
  legacy_domain    = "legacy.${local.root_domain}"
  easypeasy_domain = "easypeasy.${local.root_domain}"
  japan_domain     = "japan.${local.root_domain}"
}
