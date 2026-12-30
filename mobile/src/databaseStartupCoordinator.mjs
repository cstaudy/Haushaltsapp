export const DATABASE_STARTUP_TIMEOUT_CODE = 'DATABASE_STARTUP_TIMEOUT';

export function isDatabaseStartupTimeout(error) {
  return error?.code === DATABASE_STARTUP_TIMEOUT_CODE;
}

export function createDatabaseStartupCoordinator(operation, onFailure = () => {}) {
  if (typeof operation !== 'function') throw new TypeError('Database startup operation is required');
  if (typeof onFailure !== 'function') throw new TypeError('Database startup failure handler must be a function');

  let inFlight;
  let completed = false;
  let result;

  return Object.freeze({
    reset() {
      inFlight = undefined;
      completed = false;
      result = undefined;
    },
    run({ timeoutMs = 12000 } = {}) {
      if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) throw new RangeError('Database startup timeout must be a positive integer');
      if (completed) return Promise.resolve(result);

      if (!inFlight) {
        const operationPromise = Promise.resolve().then(operation);
        inFlight = operationPromise.then(
          value => {
            result = value;
            completed = true;
            inFlight = undefined;
            return value;
          },
          error => {
            inFlight = undefined;
            try { onFailure(error); } catch {}
            throw error;
          },
        );
      }

      const current = inFlight;
      let timeout;
      const timed = new Promise((_, reject) => {
        timeout = setTimeout(() => {
          const error = new Error('Die lokale Datenbank antwortet nicht.');
          error.code = DATABASE_STARTUP_TIMEOUT_CODE;
          reject(error);
        }, timeoutMs);
      });
      return Promise.race([current, timed]).finally(() => clearTimeout(timeout));
    },
  });
}
