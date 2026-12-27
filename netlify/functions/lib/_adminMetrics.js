function parseMetrics(text) {
  let total = null;
  let available = null;
  let load = null;
  let idle = 0;
  let seconds = 0;
  let cores = 0;
  for (const line of text.split('\n')) {
    if (!line.startsWith('node_')) continue;
    const match = /^(node_memory_MemTotal_bytes|node_memory_MemAvailable_bytes|node_load1|node_cpu_seconds_total)(?:\{([^}]*)})?\s+(\S+)/.exec(line);
    if (!match) continue;
    const [, name, labels = '', sample] = match;
    if (labels.includes('service_type=') && !labels.includes('service_type="db"')) continue;
    const value = Number(sample);
    if (!Number.isFinite(value) || value < 0) continue;
    if (name === 'node_memory_MemTotal_bytes') total = value;
    if (name === 'node_memory_MemAvailable_bytes') available = value;
    if (name === 'node_load1') load = value;
    // Guest je već uključen u user.
    if (name === 'node_cpu_seconds_total' && !labels.includes('mode="guest')) {
      seconds += value;
      if (labels.includes('mode="idle"')) {
        idle += value;
        cores++;
      }
    }
  }
  const memory = total > 0 && available !== null && available <= total ? { total, used: total - available } : null;
  const cpu = cores && seconds >= idle ? { cores, idle, seconds } : null;
  return { memory, load, cpu, sampledAt: Date.now() };
}

function createSampler(request) {
  let current;
  let expires = 0;
  return function sample(base, key) {
    if (current && Date.now() < expires) return current;
    expires = Date.now() + 60_000;
    current = (async () => {
      const url = new URL('/customer/v1/privileged/metrics', base);
      if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co')) return null;
      const authorization = 'Basic ' + Buffer.from('service_role:' + key).toString('base64');
      const response = await request(url, {
        headers: { authorization }, redirect: 'error', signal: AbortSignal.timeout(4500),
      });
      if (!response.ok) return null;
      return parseMetrics(await response.text());
    })().catch(() => null);
    return current;
  };
}

module.exports = { createSampler, parseMetrics };
