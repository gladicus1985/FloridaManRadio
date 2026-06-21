// Utility for playing raw 24kHz PCM base64 audio and synthesizing sound effects via Web Audio API

let activeAudioSource: AudioBufferSourceNode | null = null;
let activeAudioCtx: AudioContext | null = null;

export function stopAllPlayback() {
  if (activeAudioSource) {
    try {
      activeAudioSource.stop();
    } catch (e) {
      // already stopped or not started
    }
    activeAudioSource = null;
  }
  if (activeAudioCtx && activeAudioCtx.state !== 'closed') {
    // We don't necessarily close ctx immediately to allow soundboard
  }
  // Also stop native SpeechSynthesis
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Plays 24kHz PCM 16-bit little-endian audio returned by Gemini TTS
 */
export async function playPcmAudio(base64Data: string, onEnded?: () => void): Promise<AudioContext | null> {
  stopAllPlayback();

  try {
    const binaryString = atob(base64Data);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Convert little-endian 16-bit PCM bytes to float32
    const numSamples = len / 2;
    const floatData = new Float32Array(numSamples);
    const dataView = new DataView(bytes.buffer);

    for (let i = 0; i < numSamples; i++) {
      // 16-bit little-endian PCM is read at offset i * 2
      const sample = dataView.getInt16(i * 2, true);
      // Normalize to [-1.0, 1.0]
      floatData[i] = sample / 32768.0;
    }

    // Create AudioContext (Gemini TTS returns 24000Hz)
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass({ sampleRate: 24000 });
    activeAudioCtx = ctx;

    const audioBuffer = ctx.createBuffer(1, numSamples, 24000);
    audioBuffer.getChannelData(0).set(floatData);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    
    activeAudioSource = source;

    source.onended = () => {
      if (onEnded) onEnded();
    };

    source.start(0);
    return ctx;
  } catch (err) {
    console.error("Failed to decode or play PCM audio:", err);
    return null;
  }
}

/**
 * Uses Web Speech API as fallback narration
 */
export function speakNarrativeFallback(
  text: string, 
  beerLevel: number, 
  onStart?: () => void, 
  onEnd?: () => void
) {
  stopAllPlayback();

  if (typeof window === 'undefined' || !window.speechSynthesis) {
    console.error("SpeechSynthesis not supported in this browser");
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  
  // Set rate & pitch based on Gary's beer consumption level
  // Sober: normal speed, higher alert pitch
  // High brewery level: slower, slightly slurred lower pitch
  const speeds = [1.1, 1.05, 0.95, 0.85, 0.75, 0.65];
  const pitches = [1.05, 1.0, 0.9, 0.82, 0.75, 0.68];

  utterance.rate = speeds[Math.min(beerLevel, speeds.length - 1)];
  utterance.pitch = pitches[Math.min(beerLevel, pitches.length - 1)];

  // Look for a Southern/English male voice if available!
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice = voices.find(v => 
    v.name.toLowerCase().includes('google us english') ||
    v.name.toLowerCase().includes('southern') || 
    v.lang.startsWith('en-US') && v.name.toLowerCase().includes('male')
  ) || voices.find(v => v.lang.startsWith('en'));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  utterance.onstart = () => {
    if (onStart) onStart();
  };

  utterance.onend = () => {
    if (onEnd) onEnd();
  };

  utterance.onerror = (e) => {
    console.error("SpeechSynthesis utterance error:", e);
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
}

/**
 * Synthesizes glorious retro sound effects natively using Web Audio API!
 */
export function synthesizeSound(effectType: string) {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    
    const now = ctx.currentTime;

    switch (effectType) {
      case 'gator_growl': {
        // Low rumbly swamp growl
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(65, now);
        // Add random tremolo for rumble
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        mod.frequency.setValueAtTime(14, now);
        modGain.gain.setValueAtTime(30, now);
        
        mod.connect(modGain);
        modGain.connect(osc.frequency);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.4, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.2);
        
        osc.start(now);
        mod.start(now);
        osc.stop(now + 1.2);
        mod.stop(now + 1.2);
        break;
      }
      case 'police_siren': {
        // Classic sheriff air horn / siren sweep
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.linearRampToValueAtTime(950, now + 0.3);
        osc.frequency.linearRampToValueAtTime(350, now + 0.6);
        osc.frequency.linearRampToValueAtTime(950, now + 0.9);
        osc.frequency.linearRampToValueAtTime(100, now + 1.3);

        osc.connect(gain);
        gain.connect(ctx.destination);

        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.4);

        osc.start(now);
        osc.stop(now + 1.4);
        break;
      }
      case 'beer_shatter': {
        // High pitch cracking popping noise
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2200, now);
        osc.frequency.exponentialRampToValueAtTime(1100, now + 0.15);

        // White noise layer for the pop
        const bufferSize = ctx.sampleRate * 0.2; // 0.2 seconds
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.setValueAtTime(2000, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.3, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

        whiteNoise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(ctx.destination);

        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        whiteNoise.start(now);
        whiteNoise.stop(now + 0.2);
        osc.start(now);
        osc.stop(now + 0.15);
        break;
      }
      case 'lawnmower': {
        // Dual buzzy square wave oscillators
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'square';
        osc2.type = 'sawtooth';

        osc1.frequency.setValueAtTime(82, now);
        osc2.frequency.setValueAtTime(84, now); // slightly detuned for phasing

        // Lawnmower throttle rev
        osc1.frequency.exponentialRampToValueAtTime(130, now + 0.4);
        osc2.frequency.exponentialRampToValueAtTime(132, now + 0.4);
        osc1.frequency.linearRampToValueAtTime(80, now + 1.2);
        osc2.frequency.linearRampToValueAtTime(82, now + 1.2);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(280, now);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.3);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.3);
        osc2.stop(now + 1.3);
        break;
      }
      case 'hurricane_thunder': {
        // Low pitch rumbling rumble wind filter
        const bufferSize = ctx.sampleRate * 2.0; // 2 seconds
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(120, now);
        // add thunderstorm dynamic pitch shake
        lowpass.frequency.linearRampToValueAtTime(45, now + 0.6);
        lowpass.frequency.linearRampToValueAtTime(150, now + 1.4);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.35, now + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.9);

        whiteNoise.connect(lowpass);
        lowpass.connect(gain);
        gain.connect(ctx.destination);

        whiteNoise.start(now);
        whiteNoise.stop(now + 2.0);
        break;
      }
      case 'shotgun_click': {
        // High click and metallic slide
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.setValueAtTime(100, now + 0.1);
        osc.frequency.setValueAtTime(600, now + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        gain.gain.setValueAtTime(0.1, now);
        gain.gain.setValueAtTime(0.01, now + 0.08);
        gain.gain.setValueAtTime(0.12, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

        osc.start(now);
        osc.stop(now + 0.3);
        break;
      }
    }
  } catch (err) {
    console.error("Synthesizer failed to spin up:", err);
  }
}
