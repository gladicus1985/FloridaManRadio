/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { 
  Radio, 
  Flame, 
  Volume2, 
  VolumeX, 
  RefreshCw, 
  Beer, 
  Skull, 
  Navigation, 
  Clock, 
  CloudRain, 
  Compass, 
  MapPin, 
  AlertTriangle 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Headline, NarrationResult } from "./types";
import { 
  playPcmAudio, 
  speakNarrativeFallback, 
  synthesizeSound, 
  stopAllPlayback 
} from "./audioUtils";

export default function App() {
  const [headlines, setHeadlines] = useState<Headline[]>([]);
  const [loadingHeadlines, setLoadingHeadlines] = useState(false);
  
  const [activeHeadline, setActiveHeadline] = useState<Headline | null>(null);
  const [narrativeData, setNarrativeData] = useState<NarrationResult | null>(null);
  const [narrating, setNarrating] = useState(false);
  const [loadingNarration, setLoadingNarration] = useState(false);
  
  const [beerCount, setBeerCount] = useState<number>(2); // Default hydration is 2 beers
  const [useServerVoice, setUseServerVoice] = useState(true);
  const [currentTime, setCurrentTime] = useState("");

  // Refs for tracking active visualizer ticks
  const [visualizerBars, setVisualizerBars] = useState<number[]>(Array(16).fill(15));
  const visualizerInterval = useRef<any>(null);

  // Florida time tick
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      // Format to Florida (Eastern Time)
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'America/New_York',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      };
      setCurrentTime(now.toLocaleTimeString('en-US', options));
    };
    
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch initial headlines
  useEffect(() => {
    fetchHeadlines();
  }, []);

  // Animate the visualizer bars when speaker is talking
  useEffect(() => {
    if (narrating) {
      visualizerInterval.current = setInterval(() => {
        setVisualizerBars(prev => 
          prev.map(() => Math.floor(Math.random() * 85) + 15)
        );
      }, 100);
    } else {
      clearInterval(visualizerInterval.current);
      setVisualizerBars(Array(16).fill(15));
    }
    return () => clearInterval(visualizerInterval.current);
  }, [narrating]);

  const fetchHeadlines = async () => {
    setLoadingHeadlines(true);
    try {
      const res = await fetch("/api/headlines");
      if (res.ok) {
        const data = await res.json();
        setHeadlines(data);
      } else {
        console.error("Headlines API returned error code:", res.status);
      }
    } catch (e) {
      console.error("Failed to fetch headlines from Express server:", e);
    } finally {
      setLoadingHeadlines(false);
    }
  };

  const startNarration = async (headline: Headline) => {
    if (loadingNarration) return;
    
    stopAllPlayback();
    setNarrating(false);
    setActiveHeadline(headline);
    setLoadingNarration(true);
    setNarrativeData(null);

    try {
      const res = await fetch("/api/narrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headlineId: headline.id,
          headlineTitle: headline.title,
          category: headline.category,
          hydrationLevel: beerCount
        })
      });

      if (res.ok) {
        const data: NarrationResult = await res.json();
        setNarrativeData(data);
        
        // Trigger specific sound effect if defined
        if (data.soundEffect) {
          synthesizeSound(data.soundEffect);
        }

        // Voice play
        if (useServerVoice && data.audioBase64) {
          setNarrating(true);
          await playPcmAudio(data.audioBase64, () => {
            setNarrating(false);
          });
        } else {
          // Speak fallback local SpeechSynthesis
          const combinedSpeechText = `Listen here! ${data.floridaStyleText}. And check out this: ${data.arrestStory}. ${data.funnyCommentary}`;
          setNarrating(true);
          speakNarrativeFallback(
            combinedSpeechText,
            beerCount,
            () => setNarrating(true),
            () => setNarrating(false)
          );
        }
      }
    } catch (e) {
      console.error("Narration failed:", e);
    } finally {
      setLoadingNarration(false);
    }
  };

  const handleStopGary = () => {
    stopAllPlayback();
    setNarrating(false);
  };

  const triggerSound = (type: string) => {
    synthesizeSound(type);
  };

  // Vibe descriptions based on Bud Light consumption
  const getBeerVibe = (beers: number) => {
    switch (beers) {
      case 0:
        return { label: "Sober & Sweaty", color: "text-red-400", desc: "Gary is hot, grumbly, and complains his denim jorts are chafing." };
      case 1:
        return { label: "Chilled Out Bubba", color: "text-amber-300", desc: "Feeling friendly, telling casual stories about his cousin Cleetus." };
      case 2:
        return { label: "Quintessential Giddy", color: "text-green-400", desc: "Optimal airboat fuel. Heavy Florida dialect and swamp energy." };
      case 3:
        return { label: "Fully Powered Gladesman", color: "text-blue-400", desc: "Gary rides gators backward and uses wild swamp metaphors." };
      case 4:
        return { label: "Absolute Legend", color: "text-indigo-400", desc: "His blood pressure is sweet tea. Speaks fluent raccoon." };
      case 5:
      default:
        return { label: "Swamp Deity Mode", color: "text-purple-400", desc: "Ascended beyond gravity. Highly slurred cosmic Florida wisdom." };
    }
  };

  const currentVibe = getBeerVibe(beerCount);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-900 overflow-x-hidden relative flex flex-col">
      {/* Decorative ambient background swamp glow */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-950/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-amber-950/20 rounded-full blur-3xl pointer-events-none" />

      {/* Main Broadcast Header */}
      <header className="border-b border-emerald-900/40 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute -inset-1 bg-amber-500 rounded-full blur opacity-40 animate-pulse" />
              <div className="w-12 h-12 bg-slate-950 rounded-full border border-amber-500 flex items-center justify-center text-amber-500 relative">
                <Radio className="w-6 h-6 animate-pulse" />
                <span className="absolute -top-1 -right-1 flex h-3.w-3">
                  <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-black tracking-tight text-amber-400 font-mono">
                  WGLD <span className="text-emerald-400">99.1 FM</span>
                </h1>
                <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-extrabold bg-red-950/80 border border-red-800 text-red-400 rounded">
                  SWAMP RADIO
                </span>
              </div>
              <p className="text-xs text-slate-400 italic">"Gator Warnings, Cold Beer & Slang-Infused Daily Headlines"</p>
            </div>
          </div>

          {/* Nixon style real-time clock and station indicators */}
          <div className="flex flex-wrap items-center gap-3 md:gap-4 text-xs font-mono self-start md:self-auto">
            <div className="bg-slate-950 px-3 py-1.5 rounded border border-emerald-950 text-slate-300 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>FLORIDA TIME:</span>
              <span className="text-amber-400 font-bold tracking-wider">{currentTime || "Loading..."}</span>
            </div>
            <div className="bg-slate-950 px-3 py-1.5 rounded border border-emerald-950 text-slate-300 hidden sm:flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-amber-500" />
              <span>AIRBOAT ACCEL:</span>
              <span className="text-emerald-400">87%</span>
            </div>
            <div className="bg-emerald-950/40 px-3 py-1.5 rounded border border-emerald-900/30 text-emerald-300 hidden md:flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>SIGNAL: DEEPLY HUMID</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 flex-1 w-full grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN - host studio controller (Gary & Soundboard) (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Radio Host Gary Broadcaster Panel */}
          <div className="bg-slate-900/90 border border-emerald-900/60 rounded-xl p-5 shadow-2xl relative overflow-hidden flex flex-col">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />

            {/* Title / Status */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <span className="text-xs uppercase tracking-widest font-black text-amber-500 font-mono">RADIO BOOTH #1</span>
              
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-slate-500">GARY STATUS:</span>
                <AnimatePresence mode="wait">
                  {narrating ? (
                    <motion.span 
                      key="onair"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="px-2 py-0.5 rounded text-[10px] font-mono font-extrabold bg-red-600 text-white animate-pulse shadow-lg shadow-red-600/30"
                    >
                      🎙️ LIVE ON AIR
                    </motion.span>
                  ) : (
                    <motion.span 
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-800 text-slate-400 border border-slate-700"
                    >
                      💤 SNOOZING IN JORTS
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Dynamic Host Visual Representation */}
            <div className="flex items-center gap-4 bg-slate-950/80 p-4 rounded-lg border border-slate-800 mb-4 h-32 relative group">
              
              {/* Animated caricature of Gary or fallback illustration */}
              <div className="w-24 h-24 rounded-md border border-amber-600/30 overflow-hidden relative flex-shrink-0 bg-emerald-950 flex flex-col items-center justify-center p-1 text-center">
                {narrating ? (
                  <motion.div 
                    animate={{ rotate: [0, -3, 3, -1, 1, 0], scale: [1, 1.03, 0.98, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="text-4xl filter drop-shadow"
                  >
                    🐊
                  </motion.div>
                ) : (
                  <div className="text-4xl filter grayscale drop-shadow">🐊</div>
                )}
                <span className="text-[10px] font-mono mt-1.5 font-bold text-amber-400">GARY DEEPLY VIBING</span>
              </div>

              {/* Host Commentary / Visualizer */}
              <div className="flex-1 flex flex-col justify-between h-full py-1">
                <div>
                  <h3 className="font-mono font-bold text-slate-200 flex items-center gap-1.5 text-sm">
                    Gary "The Gator-Rider"
                    <Flame className="w-3.5 h-3.5 text-amber-500 animate-bounce" />
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mt-1 italic">
                    {narrating 
                      ? "“Cleetus told me a manatee could bypass standard speed limits on the canal, so hold my cold one...”"
                      : "“Just sipping sweet tea and scanning the Mosquito Lagoon for suspicious turtles.”"
                    }
                  </p>
                </div>

                {/* Animated frequency visualizer bars */}
                <div className="flex items-end gap-[2px] h-7 w-full overflow-hidden bg-slate-900/50 p-1 rounded border border-slate-800">
                  {visualizerBars.map((h, i) => (
                    <motion.div
                      key={i}
                      animate={{ height: `${h}%` }}
                      transition={{ type: "spring", stiffness: 150, damping: 10 }}
                      className="flex-1 rounded-t-sm"
                      style={{
                        backgroundColor: i < 5 ? '#34d399' : i < 11 ? '#fbbf24' : '#ef4444'
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Bud Light Cooler (Hydration Meter) */}
            <div className="bg-slate-950/60 p-4 rounded-lg border border-emerald-950/50 mb-4 flex flex-col gap-2 relative">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1.5">
                  <Beer className="w-3.5 h-3.5 text-amber-500" />
                  BUD LIGHT HYDRATION STATION:
                </label>
                <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800 text-emerald-400">
                  {beerCount} BEERS DEEP
                </span>
              </div>

              {/* Styled Range Slider */}
              <input 
                type="range" 
                min="0" 
                max="5" 
                value={beerCount} 
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setBeerCount(val);
                  synthesizeSound('beer_shatter');
                }}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg outline-none"
              />

              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>0 (Sober)</span>
                <span>2 (Prime)</span>
                <span>5 (Swamp God)</span>
              </div>

              {/* Beer status feedback card */}
              <div className="bg-slate-900/80 p-2 rounded border border-slate-800 mt-1 flex flex-col gap-1 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className={`font-black uppercase tracking-wider ${currentVibe.color}`}>
                    {currentVibe.label}
                  </span>
                </div>
                <p className="text-slate-400 italic">"{currentVibe.desc}"</p>
              </div>
            </div>

            {/* Playback & Mode Controls */}
            <div className="flex items-center justify-between gap-3 mt-auto">
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-md border border-slate-800">
                <button
                  onClick={() => setUseServerVoice(true)}
                  className={`px-2 py-1 text-[10px] font-mono font-bold rounded ${useServerVoice ? 'bg-amber-500 text-slate-900' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  AI VOICE
                </button>
                <button
                  onClick={() => setUseServerVoice(false)}
                  className={`px-2 py-1 text-[10px] font-mono font-bold rounded ${!useServerVoice ? 'bg-amber-500 text-slate-900' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  BROWSER NATIVE
                </button>
              </div>

              {narrating ? (
                <button
                  onClick={handleStopGary}
                  className="px-4 py-2 bg-red-600/90 hover:bg-red-500 text-white font-mono font-bold text-xs rounded-md shadow-lg flex items-center gap-1.5 border border-red-500/20"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  SHUT GARY UP
                </button>
              ) : (
                <div className="text-[10px] font-mono text-slate-500 italic">Select a headline & load voice</div>
              )}
            </div>
          </div>

          {/* Retro Tactile Soundboard */}
          <div className="bg-slate-900/90 border border-emerald-900/60 rounded-xl p-5 shadow-xl">
            <h2 className="text-xs font-black tracking-widest uppercase font-mono text-emerald-400 mb-3 flex items-center gap-1.5">
              🗣️ RETRO BROADCAST SOUNDBOARD
            </h2>
            <p className="text-[11px] text-slate-400 mb-4 font-mono">
              Mash these clicky buttons to sound off custom Florida live-synthesized oscillators!
            </p>

            <div className="grid grid-cols-2 gap-3">
              {[
                { id: "gator_growl", emoji: "🐊", label: "Angry Tubby", desc: "Low swamp rumbles" },
                { id: "police_siren", emoji: "🚨", label: "Cleetus Approach", desc: "Sheriff frequency sweep" },
                { id: "beer_shatter", emoji: "🍺", label: "Beer Crack", desc: "Opening a cold one" },
                { id: "lawnmower", emoji: "🚜", label: "Airboat Engine", desc: "2-stroke engine rev" },
                { id: "hurricane_thunder", emoji: "⚡", label: "Swamp Storm", desc: "Low pitch thunder dome" },
                { id: "shotgun_click", emoji: "🤠", label: "Dinner Bell", desc: "Defend your Waffle House" }
              ].map((sfx) => (
                <button
                  key={sfx.id}
                  onClick={() => triggerSound(sfx.id)}
                  className="bg-slate-950 hover:bg-slate-800 transition border border-slate-800 hover:border-slate-700 p-2.5 rounded-lg text-left flex items-start gap-2.5 group relative active:scale-95"
                >
                  <span className="text-2xl group-hover:scale-110 transition">{sfx.emoji}</span>
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-black text-amber-400 capitalize truncate">
                      {sfx.label}
                    </div>
                    <div className="text-[9px] text-slate-400 font-mono truncate">{sfx.desc}</div>
                  </div>
                </button>
              ))}
            </div>
            
            <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-between items-center text-[9px] font-mono text-slate-500">
              <span>WAVE GENERATOR: ONLINE</span>
              <span>100% WEB AUDIO SYNTH</span>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN - news items list + active narrative teleprinter (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">

          {/* Active Broadcast Narrative Terminal (Gary's commentary display) */}
          <div className="bg-slate-900 border-2 border-amber-500/40 rounded-xl p-5 shadow-2xl min-h-[280px] flex flex-col justify-between relative bg-[linear-gradient(180deg,rgba(15,23,42,0.95)_0%,rgba(9,15,30,0.98)_100%)]">
            
            {/* Glowing background grid scanlines */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_800px_at_100%_200px,rgba(245,158,11,0.02),transparent)] rounded-xl pointer-events-none" />
            
            <div>
              {/* Box header */}
              <div className="flex items-center justify-between border-b border-amber-950 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-amber-400 animate-pulse" />
                  <span className="text-xs uppercase tracking-widest font-bold text-amber-400 font-mono">
                    LIVE NEWSFEED FEEDBACK TERMINAL
                  </span>
                </div>
                {activeHeadline && (
                  <span className="text-[10px] font-mono bg-amber-400/10 text-amber-300 px-2 py-0.5 rounded border border-amber-400/20">
                    ID: {activeHeadline.id}
                  </span>
                )}
              </div>

              {/* Main content viewport */}
              <AnimatePresence mode="wait">
                {loadingNarration ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-12 flex flex-col items-center justify-center gap-4"
                  >
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full border-4 border-emerald-900 border-t-amber-400 animate-spin" />
                      <div className="absolute inset-0 flex items-center justify-center text-xs">🐊</div>
                    </div>
                    <div className="text-center font-mono text-xs">
                      <p className="text-amber-400">Gary is fueling up the airboat...</p>
                      <p className="text-slate-500 text-[10px] mt-1 italic">"Cracking beers and translating language to absolute swamp dialect"</p>
                    </div>
                  </motion.div>
                ) : narrativeData ? (
                  <motion.div
                    key="narrative-content"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col gap-4"
                  >
                    {/* Active headline detail */}
                    <div className="bg-slate-950 p-3 rounded border border-emerald-950">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block mb-0.5">NARRATED HEADLINE:</span>
                      <h4 className="font-bold text-slate-100 text-sm leading-snug">{narrativeData.headlineTitle}</h4>
                    </div>

                    {/* Gary's written speech */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-wider block">🗣️ GARY'S BROADCAST SPEECH:</span>
                      <p className="text-slate-300 leading-relaxed text-sm bg-slate-950 p-4 rounded-lg border border-slate-800 italic relative font-mono shadow-inner">
                        "{narrativeData.floridaStyleText}"
                      </p>
                    </div>

                    {/* Arrest Story Special box */}
                    <motion.div 
                      initial={{ scale: 0.98, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.15 }}
                      className="bg-amber-950/20 border-2 border-red-500/40 p-4 rounded-lg flex flex-col gap-1.5 relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 py-1 px-2.5 bg-red-600 text-slate-900 border-b border-l border-red-800 text-[9px] font-mono font-extrabold uppercase tracking-wide">
                        🚨 POLICE DESK DISPATCH
                      </div>
                      <div className="flex items-center gap-2 text-xs font-black text-red-400 tracking-wider font-mono">
                        <AlertTriangle className="w-4 h-4" />
                        CRAZY FLORIDA ARREST OF THE DAY:
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-mono">
                        {narrativeData.arrestStory}
                      </p>
                    </motion.div>

                    {/* Closing remark signoff */}
                    <div className="text-xs font-mono text-right text-amber-400 py-1 flex items-center justify-end gap-1.5">
                      <span className="text-slate-500">— Gary's Wrap-up:</span>
                      <span className="font-bold italic">"{narrativeData.funnyCommentary}"</span>
                    </div>

                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-16 text-center text-slate-500 font-mono text-xs max-w-sm mx-auto flex flex-col items-center justify-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-full border border-slate-800 flex items-center justify-center text-slate-600">
                      📻
                    </div>
                    <div>
                      <p>WGLD Broadcaster is currently standing by...</p>
                      <p className="text-[10px] text-slate-600 mt-1 leading-relaxed">
                        Pick one of the daily headlines from the terminal below, feed Gary a cold Bud Light, and let him narrate the story!
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Signal warning footer */}
            {narrativeData && (
              <div className="border-t border-slate-800 mt-4 pt-3 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-red-500" />
                  STATION LOCATION: EVERGLADES OUTPOST
                </span>
                <span className="capitalize">SFX SUGGESTION: {narrativeData.soundEffect}</span>
              </div>
            )}
          </div>

          {/* Florida Man Daily News Terminal (headlines layout) */}
          <div className="bg-slate-900/95 border border-emerald-900/40 rounded-xl p-5 shadow-2xl flex-1 flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <h2 className="text-sm font-bold font-mono tracking-widest text-slate-300 uppercase">
                    DAILY NEWS TICKER (FLORIDA ANCHOR)
                  </h2>
                </div>
                
                <button
                  onClick={fetchHeadlines}
                  disabled={loadingHeadlines}
                  className="px-3 py-1.5 bg-emerald-900/80 hover:bg-emerald-800 disabled:opacity-50 text-emerald-300 text-xs font-mono font-bold rounded-lg border border-emerald-800 transition flex items-center justify-center gap-1.5 self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingHeadlines ? 'animate-spin' : ''}`} />
                  RESET NEWS DIAL
                </button>
              </div>

              {/* Headlines grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {loadingHeadlines ? (
                  Array(6).fill(0).map((_, i) => (
                    <div key={i} className="animate-pulse bg-slate-950 p-4 rounded-lg border border-slate-800 h-28 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="h-4 bg-slate-850 rounded w-3/4" />
                        <div className="h-3 bg-slate-850 rounded w-5/6" />
                      </div>
                      <div className="h-3 bg-slate-850 rounded w-1/4" />
                    </div>
                  ))
                ) : headlines.length > 0 ? (
                  headlines.map((hl) => {
                    const isCurrent = activeHeadline?.id === hl.id;
                    return (
                      <div
                        key={hl.id}
                        className={`bg-slate-950 p-4 rounded-xl border transition flex flex-col justify-between gap-3 relative ${isCurrent ? 'border-amber-500/80' : 'border-slate-800/80 hover:border-slate-700'}`}
                      >
                        {/* News source tag / Relative Published time */}
                        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
                          <span className="text-amber-500 leading-none">{hl.originalSource}</span>
                          <span className="text-slate-500 leading-none">{hl.publishedAt}</span>
                        </div>

                        {/* Story title & summary */}
                        <div>
                          <h3 className="font-bold text-slate-100 text-xs font-mono mt-1 leading-snug line-clamp-2">
                            {hl.title}
                          </h3>
                          <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed italic">
                            {hl.summary}
                          </p>
                        </div>

                        {/* Controls underneath news ticket */}
                        <div className="flex items-center justify-between mt-1">
                          {/* Badges */}
                          <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded flex items-center gap-1 border ${
                            hl.category === 'local' ? 'bg-emerald-950/60 border-emerald-800 text-emerald-400' :
                            hl.category === 'weather' ? 'bg-blue-950/60 border-blue-800 text-blue-400' :
                            hl.category === 'weird' ? 'bg-purple-950/60 border-purple-800 text-purple-400' :
                            hl.category === 'global' ? 'bg-indigo-950/60 border-indigo-800 text-indigo-400' :
                            'bg-slate-950/60 border-slate-800 text-slate-300'
                          }`}>
                            {hl.category === 'local' && "🏠 Local"}
                            {hl.category === 'weather' && "🌀 Weather"}
                            {hl.category === 'weird' && "👽 Weird"}
                            {hl.category === 'global' && "🌍 Global"}
                            {hl.category === 'national' && "🇺🇸 National"}
                          </span>

                          <button
                            onClick={() => startNarration(hl)}
                            disabled={loadingNarration}
                            className={`px-3 py-1 text-xs font-mono font-bold rounded-md shadow-md transition-all flex items-center gap-1.5 ${
                              isCurrent 
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-900 scale-[1.02]' 
                                : 'bg-slate-900 hover:bg-slate-800 text-slate-100 hover:text-amber-400 border border-slate-800 hover:border-amber-400/30'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            {isCurrent ? "REPLAY" : "TUNE IN"}
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-2 text-center py-12 text-xs font-mono text-slate-500">
                    No signals found. Click 'Reset News Dial' to search the radio waves!
                  </div>
                )}
              </div>
            </div>

            {/* Custom search warning note */}
            <div className="mt-5 pt-3 border-t border-slate-800 text-[10px] font-mono text-slate-500 leading-relaxed">
              * Broadcasts are dynamically calculated according to atmospheric pressure, gator feeding cycles, and 
              server-side LLM processing at WGLD-99.1.
            </div>
          </div>

        </div>

      </main>

      {/* Ticker marquee footer */}
      <footer className="bg-slate-950 border-t border-emerald-950 py-2.5 overflow-hidden">
        <div className="w-full flex items-center bg-slate-950 text-amber-500/80 text-xs font-mono tracking-widest uppercase">
          <div className="whitespace-nowrap flex animate-marquee">
            <span className="mx-4">⚠️ TRAFFIC STATE REPORT: 11-foot alligator currently sunbathing in middle of Interstate 4 near Orlando, state troopers throwing marshmallows under supervision</span>
            <span className="mx-4">🐊 WEATHER: Hotter than a fresh basket of hushpuppies, humidity at 112%, rain starting exactly at 3PM for seven minutes</span>
            <span className="mx-4">🦎 PUBLIC SAFETY: Always double check your pool for wild crocs, and stay away from that fella walking a pet raccoon in the gas station parkwayett</span>
            <span className="mx-4">🍔 DAILY INFLATION: Pub Subs up four cents, state residents demand immediate emergency sweet tea rations</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
