import { create } from 'zustand';
import { checkPermissionStatus, requestGeolocationOnce, requestMicrophonePermission, type PermissionName } from '../utils/permissionUtils';

type PendingAction = 'start_voice' | 'get_location' | null;

interface PermissionsState {
  // Dialog state
  isDialogOpen: boolean;
  dialogPermission: PermissionName | null;
  dialogTitle?: string;

  // Permission cache
  micGranted: boolean | null; // null = unknown
  geoGranted: boolean | null;

  // Pending action to run after approval
  pendingAction: PendingAction;

  // Actions
  openDialog: (permission: PermissionName, opts?: { title?: string; pending?: PendingAction }) => void;
  closeDialog: () => void;
  approve: () => Promise<boolean>;
  cancel: () => void;

  // Helpers
  ensureMicrophone: () => Promise<boolean>;
  ensureGeolocation: () => Promise<boolean>;
}

export const usePermissionsStore = create<PermissionsState>((set, get) => ({
  isDialogOpen: false,
  dialogPermission: null,
  dialogTitle: undefined,
  micGranted: null,
  geoGranted: null,
  pendingAction: null,

  openDialog: (permission, opts) => {
    set({
      isDialogOpen: true,
      dialogPermission: permission,
      dialogTitle: opts?.title,
      pendingAction: opts?.pending ?? null,
    });
  },

  closeDialog: () => {
    set({ isDialogOpen: false, dialogPermission: null, dialogTitle: undefined, pendingAction: null });
  },

  cancel: () => {
    set({ isDialogOpen: false, pendingAction: null });
  },

  approve: async () => {
    const { dialogPermission } = get();
    if (!dialogPermission) return false;
    let granted = false;
    if (dialogPermission === 'microphone') {
      granted = await requestMicrophonePermission();
      set({ micGranted: granted });
    } else {
      granted = await requestGeolocationOnce();
      set({ geoGranted: granted });
    }
    set({ isDialogOpen: false });
    return granted;
  },

  ensureMicrophone: async () => {
    const cached = get().micGranted;
    if (cached === true) return true;
    const status = await checkPermissionStatus('microphone');
    if (status.state === 'granted') {
      set({ micGranted: true });
      return true;
    }
    if (status.state === 'denied') {
      set({ micGranted: false });
      return false;
    }
    // prompt state -> request
    const ok = await requestMicrophonePermission();
    set({ micGranted: ok });
    return ok;
  },

  ensureGeolocation: async () => {
    const cached = get().geoGranted;
    if (cached === true) return true;
    const status = await checkPermissionStatus('geolocation');
    if (status.state === 'granted') {
      set({ geoGranted: true });
      return true;
    }
    if (status.state === 'denied') {
      set({ geoGranted: false });
      return false;
    }
    const ok = await requestGeolocationOnce();
    set({ geoGranted: ok });
    return ok;
  },
}));


