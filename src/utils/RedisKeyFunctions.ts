<<<<<<< HEAD
export function RATE_LIMIT_KEY(scope: string, kind: "ip" | "account", id: string) {
  // Redis Cluster evaluates multi-key scripts only when keys share a hash slot.
  return `rate-limit:v2:{${scope}}:${kind}:${id}`;
=======
export function RATE_LIMIT_KEY(id: number) {
  return `RATE_LIMIT:${id}`;
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
}
