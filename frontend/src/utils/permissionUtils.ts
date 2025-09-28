/**
 * Permission utilities for microphone and geolocation
 */

export type PermissionName = 'microphone' | 'geolocation';

export interface PermissionStatusResult {
  state: PermissionState | 'unsupported';
  canPrompt: boolean;
}

/**
 * Check permission status via Permissions API when available
 */
export const checkPermissionStatus = async (
  name: PermissionName
): Promise<PermissionStatusResult> => {
  try {
    if (!('permissions' in navigator)) {
      return { state: 'unsupported', canPrompt: true };
    }

    const desc: PermissionDescriptor | any =
      name === 'microphone'
        ? ({ name: 'microphone' } as any)
        : ({ name: 'geolocation' } as any);

    const status = await (navigator as any).permissions.query(desc);
    const state: PermissionState = status.state as PermissionState;
    return {
      state,
      canPrompt: state === 'prompt',
    };
  } catch {
    return { state: 'unsupported', canPrompt: true };
  }
};

/**
 * Request microphone permission by invoking MediaDevices.getUserMedia
 */
export const requestMicrophonePermission = async (): Promise<boolean> => {
  if (!navigator.mediaDevices?.getUserMedia) {
    return false;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
};

/**
 * Request geolocation by calling getCurrentPosition once
 */
export const requestGeolocationOnce = async (): Promise<boolean> => {
  if (!('geolocation' in navigator)) return false;
  try {
    await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });
    });
    return true;
  } catch {
    return false;
  }
};

export const browserInstructionFor = (name: PermissionName): string[] => {
  const common = [
    'Chrome: Click the lock icon in the address bar → Site settings → Allow',
    'Safari (macOS): Safari → Settings → Websites → Permissions → Allow',
    'Edge: Lock icon → Permissions for this site → Allow',
    'Firefox: Click the permission icon → Allow',
  ];
  if (name === 'microphone') {
    return [
      'We use your microphone to capture your voice for AI routing.',
      'We never store raw audio; it’s only used to transcribe your request.',
      ...common,
    ];
  }
  return [
    'We use your location to center the map and provide nearby routes.',
    'Your precise coordinates are used in the session to calculate routes.',
    ...common,
  ];
};


