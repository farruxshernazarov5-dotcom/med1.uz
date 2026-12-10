import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ native: true, isAvailable: vi.fn(), verifyIdentity: vi.fn() }));
vi.mock('./nativeApp', () => ({ isNativeApp: () => m.native }));
vi.mock('@capgo/capacitor-native-biometric', () => ({ NativeBiometric: m }));
import { isBiometricPromptActive, verifyNativeBiometric } from './nativeBiometric';
beforeEach(() => { vi.clearAllMocks(); m.native = true; m.isAvailable.mockResolvedValue({ isAvailable: true }); });
describe('Android biometric prompt', () => {
  it('coalesces simultaneous requests without cancelling the system prompt', async () => {
    let finish!: () => void;
    m.verifyIdentity.mockImplementation(() => new Promise<void>(r => { finish = r; }));
    const first = verifyNativeBiometric('Open');
    const second = verifyNativeBiometric('Open again');
    expect(first).toBe(second);
    await vi.waitFor(() => expect(m.verifyIdentity).toHaveBeenCalledTimes(1));
    expect(isBiometricPromptActive()).toBe(true);
    finish();
    expect(await first).toBe(true);
    expect(isBiometricPromptActive()).toBe(false);
  });
  it('never unlocks on a cancelled or unavailable biometric check', async () => {
    m.verifyIdentity.mockRejectedValue(new Error('cancelled'));
    expect(await verifyNativeBiometric('Open')).toBe(false);
    m.isAvailable.mockResolvedValue({ isAvailable: false });
    expect(await verifyNativeBiometric('Open')).toBe(false);
    expect(m.verifyIdentity).toHaveBeenCalledTimes(1);
  });
  it('does not invoke phone APIs on the website', async () => {
    m.native = false;
    expect(await verifyNativeBiometric('Open')).toBe(false);
    expect(m.isAvailable).not.toHaveBeenCalled();
  });
});
