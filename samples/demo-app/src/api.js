export async function fetchTelemetry() {
  return fetch('/api/sync').then(res => res.json());
}
