import { isNativeApp } from './nativeApp';

let pending: Promise<boolean> | null = null;
export const isBiometricPromptActive = () => pending !== null;

/** Android permits only one system biometric prompt at a time. */
export function verifyNativeBiometric(reason: string): Promise<boolean> {
  if (!isNativeApp()) return Promise.resolve(false);
  if (pending) return pending;
  pending = (async () => {
    try {
      const { NativeBiometric } = await import('@capgo/capacitor-native-biometric');
      if (!(await NativeBiometric.isAvailable()).isAvailable) return false;
      await NativeBiometric.verifyIdentity({ reason, title: 'MED ALL', subtitle: 'Barmoq izi yoki Face ID', useFallback: false });
      return true;
    } catch { return false; }
    finally { pending = null; }
  })();
  return pending;
}
