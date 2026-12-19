/**
 * Audio notification utility using Web Audio API
 * Generates an elegant, crystal-clear notification chime natively in-browser
 * with zero external dependencies and zero latency.
 */

import { withBase } from './basePath';

class SoundEffectManager {
  private audioCtx: AudioContext | null = null;
  private soundEnabled: boolean = true;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pbac_notification_sound');
      this.soundEnabled = saved === null ? true : saved === 'true';
    }
  }

  public isEnabled(): boolean {
    return this.soundEnabled;
  }

  public setEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('pbac_notification_sound', String(enabled));
      window.dispatchEvent(new CustomEvent('pbac-sound-setting-change', { detail: enabled }));
    }
  }

  public toggleSound(): boolean {
    this.setEnabled(!this.soundEnabled);
    return this.soundEnabled;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  /**
   * Plays an elegant modern two-tone chime (e.g. D5 -> A5)
   */
  public playNotificationChime(): void {
    if (!this.soundEnabled) return;

    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      // Note 1: 587.33 Hz (D5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.25, now + 0.03);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Note 2: 880 Hz (A5 - High harmony chime)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.12);
      gain2.gain.setValueAtTime(0, now + 0.12);
      gain2.gain.linearRampToValueAtTime(0.3, now + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.65);
    } catch (e) {
      console.warn('[SoundEffectManager] Audio playback prevented:', e);
    }
  }

  /**
   * Request browser permission to display system notifications outside the tab
   */
  public async requestSystemNotificationPermission(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const NotificationAPI = (window as any).Notification;
    if (!NotificationAPI) return false;

    try {
      if (NotificationAPI.permission === 'granted') return true;
      const permission = await NotificationAPI.requestPermission();
      return permission === 'granted';
    } catch (e) {
      console.warn('[SoundEffectManager] Permission request error:', e);
      return false;
    }
  }

  /**
   * Show a native OS/Browser notification (works even when tab is backgrounded)
   */
  public showSystemNotification(title: string, options?: NotificationOptions): void {
    if (typeof window === 'undefined') return;
    const NotificationAPI = (window as any).Notification;
    if (!NotificationAPI || NotificationAPI.permission !== 'granted') return;

    try {
      const notif = new NotificationAPI(title, {
        icon: withBase('/logo.png'),
        badge: withBase('/logo.png'),
        ...options,
      });
      notif.onclick = () => {
        window.focus();
        notif.close();
      };
    } catch (e) {
      console.warn('[SoundEffectManager] System notification error:', e);
    }
  }
}

export const soundManager = new SoundEffectManager();
export default soundManager;

