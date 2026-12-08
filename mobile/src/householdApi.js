// Entwicklungs-API-Client. Nicht mit echten Finanzdaten verwenden.
// Base URL auf dem Smartphone: LAN-IP des Entwicklungsrechners, nicht localhost.
export function createHouseholdApi(baseUrl, getSessionToken) {
  // Closed iPhone pilot: require TLS outside explicitly local development.
  if (process.env.EXPO_PUBLIC_REQUIRE_HTTPS === '1' && !/^https:\/\//i.test(baseUrl)) {
    throw new Error('Geschützter Testbetrieb erfordert eine HTTPS-Serveradresse');
  }
  async function request(method, endpoint, payload) {
    const token = await getSessionToken();
    // A mobile transport can close a read response while the local loopback,
    // Wi-Fi or server connection is settling. Retry only idempotent reads;
    // mutations remain single-shot and rely on their durable request_id.
    const retryDelays = method === 'GET' ? [0, 250, 750] : [0];
    let lastError;
    for (let attempt = 0; attempt < retryDelays.length; attempt += 1) {
      if (retryDelays[attempt]) await new Promise(resolve => setTimeout(resolve, retryDelays[attempt]));
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(`${baseUrl}${endpoint}`, {
          method,
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) { const error = new Error(data.error || `HTTP ${response.status}`); error.status = response.status; throw error; }
        return data;
      } catch (error) {
        lastError = error.name === 'AbortError' ? new Error('Zeitüberschreitung: Verbindung prüfen und erneut synchronisieren') : error;
        // Authentication, authorization, validation and conflict responses are
        // authoritative and must surface immediately without a blind retry.
        if (lastError.status || attempt === retryDelays.length - 1) throw lastError;
      } finally {
        clearTimeout(timeout);
      }
    }
    throw lastError;
  }
  return {
    register: (email, password, setupCode) => request('POST', '/auth/register', { email, password, setup_code: setupCode }),
    login: (email, password) => request('POST', '/auth/login', { email, password }),
    logout: () => request('POST', '/auth/logout'),
    logoutAllDevices: () => request('POST', '/auth/logout-all'),
    changePassword: (currentPassword, newPassword) => request('POST', '/auth/change-password', { current_password: currentPassword, new_password: newPassword }),
    me: () => request('GET', '/me'),
    getProfile: () => request('GET', '/profile'),
    updateProfile: profile => request('PATCH', '/profile', profile),
    getSyncSnapshot: () => request('GET', '/sync/snapshot'),
    getSyncReceipts: (requestIds) => request('POST', '/sync/receipts', { request_ids: requestIds }),
    createHousehold: (name) => request('POST', '/households', { name }),
    listHouseholds: () => request('GET', '/households'),
    inviteByEmail: (id, email) => request('POST', `/households/${encodeURIComponent(id)}/invitations`, { method: 'email', email }),
    listHouseholdInvitations: (id) => request('GET', `/households/${encodeURIComponent(id)}/invitations`),
    revokeInvitation: (householdId, invitationId) => request('POST', `/households/${encodeURIComponent(householdId)}/invitations/${encodeURIComponent(invitationId)}/revoke`),
    listInvitations: () => request('GET', '/invitations/inbox'),
    acceptInvitationById: (id) => request('POST', '/invitations/accept-by-id', { id }),
    createInviteCode: (id) => request('POST', `/households/${encodeURIComponent(id)}/invitations`, { method: 'code' }),
    previewInvite: (token) => request('POST', '/invitations/preview', { token }),
    acceptInvite: (token) => request('POST', '/invitations/accept', { token }),
    listPersonalEntries: () => request('GET', '/personal-entries'),
    addPersonalEntry: (entry) => request('POST', '/personal-entries', entry),
    updatePersonalEntry: (id, changes) => request('PATCH', `/personal-entries/${encodeURIComponent(id)}`, changes),
    queueDeletePersonalEntry: (id, payload) => request('POST', `/personal-entries/${encodeURIComponent(id)}/delete`, payload),
    deletePersonalEntry: (id) => request('DELETE', `/personal-entries/${encodeURIComponent(id)}`),
    listMembers: (id) => request('GET', `/households/${encodeURIComponent(id)}/members`),
    removeMember: (id, userId) => request('DELETE', `/households/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`),
    leaveHousehold: (id) => request('POST', `/households/${encodeURIComponent(id)}/leave`),
    transferHouseholdOwnership: (id, userId) => request('POST', `/households/${encodeURIComponent(id)}/transfer`, { user_id: userId }),
    listHouseholdAccounts: (id) => request('GET', `/households/${encodeURIComponent(id)}/accounts`),
    createHouseholdAccount: (id, account) => request('POST', `/households/${encodeURIComponent(id)}/accounts`, account),
    updateHouseholdAccount: (id, accountId, changes) => request('PATCH', `/households/${encodeURIComponent(id)}/accounts/${encodeURIComponent(accountId)}`, changes),
    deleteHouseholdAccount: (id, accountId, expectedVersion) => request('DELETE', `/households/${encodeURIComponent(id)}/accounts/${encodeURIComponent(accountId)}`, { expected_version: expectedVersion }),
    listHouseholdEntries: (id) => request('GET', `/households/${encodeURIComponent(id)}/entries`),
    addHouseholdEntry: (id, entry) => request('POST', `/households/${encodeURIComponent(id)}/entries`, entry),
    updateHouseholdEntry: (id, entryId, changes) => request('PATCH', `/households/${encodeURIComponent(id)}/entries/${encodeURIComponent(entryId)}`, changes),
    queueDeleteHouseholdEntry: (id, entryId, payload) => request('POST', `/households/${encodeURIComponent(id)}/entries/${encodeURIComponent(entryId)}/delete`, payload),
    deleteHouseholdEntry: (id, entryId) => request('DELETE', `/households/${encodeURIComponent(id)}/entries/${encodeURIComponent(entryId)}`),
    createSharedFinanceBooking: (id, entry) => request('POST', `/households/${encodeURIComponent(id)}/shared-bookings`, entry),
    getSharedFinanceSummary: (id) => request('GET', `/households/${encodeURIComponent(id)}/shared-bookings`),
    approveSharedFinanceBooking: (id, bookingId, expectedVersion) => request('POST', `/households/${encodeURIComponent(id)}/shared-bookings/${encodeURIComponent(bookingId)}/approve`, { expected_version: expectedVersion }),
    updateSharedFinanceBooking: (id, bookingId, requestId, expectedVersion, changes) => request('PATCH', `/households/${encodeURIComponent(id)}/shared-bookings/${encodeURIComponent(bookingId)}`, { request_id: requestId, expected_version: expectedVersion, changes }),
    getSharedPlan: (id) => request('GET', `/households/${encodeURIComponent(id)}/joint-plan`),
    saveSharedPlan: (id, plan) => request('PUT', `/households/${encodeURIComponent(id)}/joint-plan`, plan),
  };
}

