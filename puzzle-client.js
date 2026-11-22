export class CalendarAPI {
  constructor(fetcher = fetch) { this.fetcher = (...args) => fetcher(...args); }
  async request(path, body) {
    const response = await this.fetcher(`./api/${path}`, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store',
      signal: AbortSignal.timeout(12000),
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json', 'X-Calendar-Request': '1' }, body: JSON.stringify(body) }),
    });
    const data = await response.json();
    if (!response.ok && !(response.status === 429 && Number.isFinite(data.lockedUntil))) {
      const error = new Error(data.message || 'Die Prüfung ist gerade nicht verfügbar. Dein Versuch wurde nicht gezählt.');
      error.status = response.status;
      throw error;
    }
    return data;
  }
  session() { return this.request('session'); }
  statuses() { return this.request('puzzles'); }
  openDoor(year, day) { return this.request(`opened/${year}/${day}`, {}); }
  resetOpened(year) { return this.request(`opened/${year}/reset`, { confirm: true }); }
  answer(year, day, answer) { return this.request(`puzzles/${year}/${day}/answer`, { answer }); }
  logout() { return this.request('logout', {}); }
  exportAccount() { return this.request('account/export'); }
  deleteAccount() { return this.request('account/delete', { confirm: true }); }
}

export function attemptMessage(status, now = Date.now()) {
  if (!status) return '';
  const maximum = status.maxAttempts || 5;
  const refreshed = status.resetAt && status.resetAt <= now;
  if (status.lockedUntil > now) {
    const seconds = Math.ceil((status.lockedUntil - now) / 1000);
    const countdown = `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    return `Alle ${maximum} Fehlversuche für heute verbraucht. Neue Versuche um 00:00 Uhr Berliner Zeit (in ${countdown}).`;
  }
  const remaining = refreshed ? maximum : status.remainingAttempts;
  return `Heute noch ${remaining} von ${maximum} Fehlversuchen – gemeinsam für alle Türchen. Richtige Antworten zählen nicht.`;
}

/** Reflect an answer's account-wide budget on every door without changing solutions. */
export function shareDailyAttemptStatus(statuses, result) {
  const next = {};
  for (const [day, status] of Object.entries(statuses)) {
    next[day] = { ...status, remainingAttempts: result.remainingAttempts, maxAttempts: result.maxAttempts,
      attemptScope: result.attemptScope, resetAt: result.resetAt, serverNow: result.serverNow,
      lockedUntil: !status.solved && result.remainingAttempts === 0 ? result.resetAt : 0 };
  }
  next[result.day] = result;
  return next;
}
