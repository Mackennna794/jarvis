import { describe, expect, it } from 'vitest';
import { useJarvisStore } from '../stores/jarvis-store.js';

describe('useJarvisStore', () => {
  it('updates assistant state, calm mode, and panel selection cleanly', () => {
    const store = useJarvisStore.getState();
    store.setActivePanel('rea-workbench');
    store.setCalmMode(true);
    store.setAssistantState('greeting');

    const updated = useJarvisStore.getState();
    expect(updated.activePanel).toBe('rea-workbench');
    expect(updated.calmMode).toBe(true);
    expect(updated.assistantState).toBe('greeting');
  });

  it('caps message history length to prevent unbounded memory growth', () => {
    const store = useJarvisStore.getState();
    for (let i = 0; i < 40; i += 1) {
      store.addMessage({
        id: `m-${i}`,
        role: 'user',
        text: `cmd ${i}`,
        timestamp: new Date().toISOString()
      });
    }
    expect(useJarvisStore.getState().messages.length).toBeLessThanOrEqual(25);
  });
});
