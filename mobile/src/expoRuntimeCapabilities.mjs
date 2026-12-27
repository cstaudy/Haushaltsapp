export function isExpoGoRuntime(appOwnership) {
  return appOwnership === 'expo';
}

export function nativeTestCapabilities(appOwnership) {
  const expoGo = isExpoGoRuntime(appOwnership);
  return Object.freeze({
    receiptOcr: !expoGo,
    localSpeech: !expoGo,
    nativeDatabase: true,
    reason: expoGo ? 'custom_native_modules_unavailable_in_expo_go' : null,
  });
}
