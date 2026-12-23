import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReaTargetKind } from '@jarvis/shared';
import { BrainRouter } from './brain/brain-router.js';
import { AuthGateModal } from './components/hud/AuthGateModal.js';
import { HudOverlay } from './components/hud/HudOverlay.js';
import { JarvisCanvas } from './components/scene/JarvisCanvas.js';
import { webEnv } from './config/env.js';
import { apiClient } from './services/api-client.js';
import { ClapDetector } from './services/clap-detector.js';
import { VoiceEngine, speakJarvis } from './services/voice-engine.js';
import { useJarvisStore } from './stores/jarvis-store.js';

export function App() {
  const voiceRef = useRef<VoiceEngine | null>(null);
  const clapRef = useRef<ClapDetector | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [clapActive, setClapActive] = useState(false);
  const [clapPulse, setClapPulse] = useState(0);

  const calmMode = useJarvisStore(s => s.calmMode);
  const authModalOpen = useJarvisStore(s => s.authModalOpen);

  const setAssistantState = useJarvisStore(s => s.setAssistantState);
  const setActivePanel = useJarvisStore(s => s.setActivePanel);
  const setBrainHealth = useJarvisStore(s => s.setBrainHealth);
  const addToolEvent = useJarvisStore(s => s.addToolEvent);
  const setTranscript = useJarvisStore(s => s.setTranscript);
  const setLastError = useJarvisStore(s => s.setLastError);
  const setCalmMode = useJarvisStore(s => s.setCalmMode);
  const setListening = useJarvisStore(s => s.setListening);
  const addMessage = useJarvisStore(s => s.addMessage);
  const clearMessages = useJarvisStore(s => s.clearMessages);
  const setAuthSession = useJarvisStore(s => s.setAuthSession);
  const setAuthModalOpen = useJarvisStore(s => s.setAuthModalOpen);
  const setReaCapabilities = useJarvisStore(s => s.setReaCapabilities);
  const setReaResult = useJarvisStore(s => s.setReaResult);
  const setReaLoading = useJarvisStore(s => s.setReaLoading);

  const brainRouter = useMemo(
    () =>
      new BrainRouter(
        state => setAssistantState(state),
        event => addToolEvent(event)
      ),
    [addToolEvent, setAssistantState]
  );

  const refreshBrainHealth = useCallback(async () => {
    try {
      const health = await apiClient.getBrainHealth();
      setBrainHealth(health);
    } catch {
      // Offline safe
    }
  }, [setBrainHealth]);

  useEffect(() => {
    void (async () => {
      try {
        const session = await apiClient.getSession();
        setAuthSession(session);
        if (session.authRequired && !session.authenticated) {
          setAuthModalOpen(true);
        }
        const [caps, health] = await Promise.all([
          apiClient.getReaCapabilities(),
          apiClient.getBrainHealth()
        ]);
        setReaCapabilities(caps);
        setBrainHealth(health);
      } catch {
        // Offline-safe
      }
    })();
  }, [setAuthModalOpen, setAuthSession, setBrainHealth, setReaCapabilities]);

  const settleIdleOrListening = useCallback(() => {
    const isMicOn = useJarvisStore.getState().listening;
    setAssistantState(isMicOn ? 'listening' : 'idle');
  }, [setAssistantState]);

  const handleAnalyzeRea = useCallback(
    async (targetPath: string, kind: ReaTargetKind) => {
      setLastError(null);
      setReaLoading(true);
      setActivePanel('rea-workbench');
      setAssistantState('tool_running');
      const start = performance.now();
      try {
        const result = await apiClient.analyzeWithRea({ targetPath, kind });
        setReaResult(result);
        addToolEvent({
          id: `tel-${Date.now()}`,
          tool: `rea/analyze:${kind}`,
          status: result.mode === 'cli' ? 'ok' : 'mock',
          latencyMs: Math.round(performance.now() - start),
          summary: `${result.targetLabel} (${result.evidence.length} items)`,
          timestamp: result.analyzedAt
        });
        addMessage({
          id: `rea-${Date.now()}`,
          role: 'jarvis',
          text: `Inspection complete for ${result.targetLabel} (${result.evidence.length} findings, ${result.durationMs}ms).`,
          timestamp: result.analyzedAt
        });
      } catch (err) {
        setLastError(err instanceof Error ? err.message : 'REA analysis failed.');
      } finally {
        setReaLoading(false);
        settleIdleOrListening();
      }
    },
    [
      addMessage,
      addToolEvent,
      setActivePanel,
      setAssistantState,
      setLastError,
      setReaLoading,
      setReaResult,
      settleIdleOrListening
    ]
  );

  const handleWake = useCallback(
    (source: 'voice' | 'clap' | 'button' = 'voice') => {
      setLastError(null);
      setAssistantState('greeting');
      const greeting =
        source === 'clap'
          ? 'Hi sir. Clap detected — J.A.R.V.I.S. is online and ready.'
          : 'Hi sir. All systems are online and standing by.';
      addMessage({
        id: `greet-${Date.now()}`,
        role: 'jarvis',
        text: greeting,
        timestamp: new Date().toISOString()
      });
      const isMuted = useJarvisStore.getState().muted;
      speakJarvis(greeting, isMuted, settleIdleOrListening);
    },
    [addMessage, setAssistantState, setLastError, settleIdleOrListening]
  );

  const handleCommand = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      setLastError(null);
      addMessage({
        id: `usr-${Date.now()}`,
        role: 'user',
        text: cleaned,
        timestamp: new Date().toISOString()
      });

      try {
        const activeBrain = useJarvisStore.getState().activeBrain;
        const activePanel = useJarvisStore.getState().activePanel;
        const routed = await brainRouter.send(activeBrain, cleaned, activePanel);

        if (routed.command?.action.type === 'clear_chat') {
          clearMessages();
        } else {
          addMessage({
            id: routed.command?.id ?? `msg-${Date.now()}`,
            role: 'jarvis',
            text: routed.reply,
            timestamp: routed.command?.timestamp ?? new Date().toISOString()
          });
        }

        const act = routed.command?.action;
        if (act?.type === 'open_panel' && act.panelId) {
          setActivePanel(act.panelId);
        } else if (act?.type === 'set_calm_mode' && typeof act.value === 'boolean') {
          setCalmMode(act.value);
        } else if (act?.type === 'set_muted' && typeof act.value === 'boolean') {
          if (useJarvisStore.getState().muted !== act.value) {
            useJarvisStore.getState().toggleMuted();
          }
        } else if (act?.type === 'run_rea_scan') {
          void handleAnalyzeRea(act.targetPath ?? './samples/demo-app', 'javascript-app');
        }

        const isMuted = useJarvisStore.getState().muted;
        if (routed.speak && !isMuted) {
          setAssistantState('speaking');
          speakJarvis(routed.reply, false, settleIdleOrListening);
        } else {
          settleIdleOrListening();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach J.A.R.V.I.S. API.';
        setLastError(msg);
        addMessage({
          id: `err-${Date.now()}`,
          role: 'jarvis',
          text: 'Sir, I could not reach the API server right now. Check that localhost:8787 is running.',
          timestamp: new Date().toISOString()
        });
        setAssistantState('error');
      }
    },
    [
      addMessage,
      brainRouter,
      clearMessages,
      handleAnalyzeRea,
      setActivePanel,
      setAssistantState,
      setCalmMode,
      setLastError,
      settleIdleOrListening
    ]
  );

  const handleMintGeminiToken = useCallback(async () => {
    setLastError(null);
    try {
      const res = await brainRouter.mintGeminiSession();
      addMessage({
        id: `tok-${Date.now()}`,
        role: 'jarvis',
        text: `Gemini Live ephemeral session ready (${res.mode} mode, model ${res.model}).`,
        timestamp: new Date().toISOString()
      });
      settleIdleOrListening();
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'Failed to mint Gemini token.');
      setAssistantState('error');
    }
  }, [addMessage, brainRouter, setAssistantState, setLastError, settleIdleOrListening]);

  const handleAskChatGptTool = useCallback(async () => {
    const lastUser =
      [...useJarvisStore.getState().messages].reverse().find(m => m.role === 'user')?.text ??
      'Provide a concise architecture review of J.A.R.V.I.S.';
    setLastError(null);
    try {
      const res = await brainRouter.invokeChatGptTool({
        prompt: lastUser,
        purpose: 'second-opinion'
      });
      addMessage({
        id: res.id,
        role: 'jarvis',
        text: res.reply,
        timestamp: res.timestamp
      });
      settleIdleOrListening();
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'ChatGPT tool request failed.');
      setAssistantState('error');
    }
  }, [addMessage, brainRouter, setAssistantState, setLastError, settleIdleOrListening]);

  const handleInterrupt = useCallback(() => {
    brainRouter.interrupt();
    window.setTimeout(settleIdleOrListening, 900);
  }, [brainRouter, settleIdleOrListening]);

  const handleToggleListening = useCallback(async () => {
    setLastError(null);
    if (voiceRef.current) {
      voiceRef.current.stop();
      voiceRef.current = null;
      setAssistantState('idle');
      return;
    }

    const engine = new VoiceEngine(
      {
        onTranscript: text => setTranscript(text),
        onWakeWord: () => handleWake('voice'),
        onCommand: cmd => void handleCommand(cmd),
        onError: msg => setLastError(msg),
        onListeningChange: active => {
          setListening(active);
          if (!active) {
            voiceRef.current = null;
            setAssistantState('idle');
          } else {
            setAssistantState('listening');
          }
        }
      },
      webEnv.VITE_WAKE_PHRASE
    );
    voiceRef.current = engine;
    const started = await engine.start();
    if (!started) {
      voiceRef.current = null;
    }
  }, [handleCommand, handleWake, setAssistantState, setLastError, setListening, setTranscript]);

  const handleToggleClap = useCallback(async () => {
    setLastError(null);
    if (clapRef.current) {
      clapRef.current.stop();
      clapRef.current = null;
      setClapPulse(0);
      return;
    }

    const detector = new ClapDetector({
      mode: 'double',
      onClapDetected: count => {
        setClapPulse(count);
        window.setTimeout(() => setClapPulse(0), 1000);
      },
      onTrigger: () => handleWake('clap'),
      onError: msg => setLastError(msg),
      onActiveChange: active => {
        setClapActive(active);
        if (!active) {
          clapRef.current = null;
          setClapPulse(0);
        }
      }
    });
    clapRef.current = detector;
    const started = await detector.start();
    if (!started) {
      clapRef.current = null;
    }
  }, [handleWake, setLastError]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      } else if (event.key === 'Escape') {
        voiceRef.current?.stop();
        voiceRef.current = null;
        clapRef.current?.stop();
        clapRef.current = null;
        brainRouter.interrupt();
        setAssistantState('idle');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      voiceRef.current?.stop();
      clapRef.current?.stop();
    };
  }, [brainRouter, setAssistantState]);

  const handleLogin = useCallback(
    async (passkey: string) => {
      const session = await apiClient.login(passkey);
      setAuthSession(session);
      const [caps, health] = await Promise.all([
        apiClient.getReaCapabilities(),
        apiClient.getBrainHealth()
      ]);
      setReaCapabilities(caps);
      setBrainHealth(health);
    },
    [setAuthSession, setBrainHealth, setReaCapabilities]
  );

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden ${calmMode ? 'calm-mode' : 'animate-holo-flicker'}`}
    >
      <div className="fixed inset-0 z-0">
        <JarvisCanvas />
      </div>

      <div className="holo-scanlines" aria-hidden="true" />

      <HudOverlay
        inputRef={inputRef}
        clapActive={clapActive}
        clapPulse={clapPulse}
        onToggleListening={() => void handleToggleListening()}
        onToggleClap={() => void handleToggleClap()}
        onWakeSimulate={() => handleWake('button')}
        onInterrupt={handleInterrupt}
        onMintGeminiToken={() => void handleMintGeminiToken()}
        onAskChatGptTool={() => void handleAskChatGptTool()}
        onRefreshBrainHealth={() => void refreshBrainHealth()}
        onSubmitCommand={cmd => void handleCommand(cmd)}
        onAnalyzeRea={(path, kind) => void handleAnalyzeRea(path, kind)}
      />

      <AuthGateModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLogin={handleLogin}
      />
    </div>
  );
}
