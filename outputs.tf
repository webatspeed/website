output "addresses" {
  value = [for route in module.routing.routes : "https://${route}"]
}
