/* ==========================================================================
   AcuityOS v3.0 Core Brain (app.js)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // ─── AUDIO ENGINE (Web Audio API Synth) ──────────────────────────────
    let audioCtx = null;
    let fanHumNode = null;     // Constant hum of computer fan
    let staticNoiseNode = null; // Scrubber static noise
    let staticGainNode = null;
    let heartbeatInterval = null;

    // ─── STATED GAME ENGINE VARIABLES ──────────────────────────────────────
    let storyState = 0;
    let agentName = "GUEST";
    let evidenceList = [];
    let recycleFiles = [];
    let shadowFlashCount = 0;
    let hasDiscoveredBypass = false;
    let handlerInfoAsked = { deleted: false, Ouroboros: false, Kaelen: false };
    let imposterAskedId = false;
    let imposterAskedColor = false;
    let isClimaxActive = false;
    let fileDeleteInterval = null;
    let cam3FlashCount = 0;
    let decryptedReportWords = { sector4: false, ouroboros: false, kaelen: false, monologueTriggered: false };
    let flashedCameras = new Set();


    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }
    }

    // Start background environment sounds (server fan hum)
    function startEnvironmentHum() {
        initAudio();
        if (!audioCtx || fanHumNode) return;

        // Generate low frequency fan hum using a lowpass filtered white noise
        const bufferSize = 2 * audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(80, audioCtx.currentTime); // Low bass rumble

        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(0.008, audioCtx.currentTime); // Very quiet

        whiteNoise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        whiteNoise.start();
        fanHumNode = whiteNoise;
    }

    // Synthesize retro mechanical keyboard click
    function playTypingSound() {
        initAudio();
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = "sine";
        osc.frequency.setValueAtTime(700 + Math.random() * 250, audioCtx.currentTime);

        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1000, audioCtx.currentTime);

        gainNode.gain.setValueAtTime(0.015, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05);

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    }

    // Low error warning beep
    function playErrorBeep() {
        initAudio();
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(130, audioCtx.currentTime);

        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.2);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    }

    // Tape deck mechanical click sound
    function playTapeClick() {
        initAudio();
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);

        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.08);

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start();
        osc.stop(audioCtx.currentTime + 0.08);
    }

    // Synthesis of high success beep
    function playSuccessBeep() {
        initAudio();
        if (!audioCtx) return;

        const time = audioCtx.currentTime;
        const notes = [659.25, 830.61, 987.77, 1318.51]; // E5, G#5, B5, E6 (Sweet Major chord)
        
        notes.forEach((freq, index) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, time + index * 0.06);
            
            gain.gain.setValueAtTime(0, time + index * 0.06);
            gain.gain.linearRampToValueAtTime(0.03, time + index * 0.06 + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + index * 0.06 + 0.35);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(time + index * 0.06);
            osc.stop(time + index * 0.06 + 0.4);
        });
    }

    // Synthesis of double heartbeat bump for the climax sequence
    function playHeartbeatSound() {
        initAudio();
        if (!audioCtx) return;

        const time = audioCtx.currentTime;
        
        const doubleThump = (delay) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = "sine";
            osc.frequency.setValueAtTime(55, time + delay); // Very low pitch sub
            osc.frequency.exponentialRampToValueAtTime(10, time + delay + 0.15);

            gain.gain.setValueAtTime(0.25, time + delay);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + delay + 0.18);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(time + delay);
            osc.stop(time + delay + 0.2);
        };

        doubleThump(0);
        doubleThump(0.22); // heartbeat double pulse
    }

    // Generates active white noise static inside the audio scrubber
    function startScrubberStatic() {
        initAudio();
        if (!audioCtx || staticNoiseNode) return;

        const bufferSize = audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        staticNoiseNode = audioCtx.createBufferSource();
        staticNoiseNode.buffer = noiseBuffer;
        staticNoiseNode.loop = true;

        staticGainNode = audioCtx.createGain();
        staticGainNode.gain.setValueAtTime(0.0, audioCtx.currentTime); // Off initially

        staticNoiseNode.connect(staticGainNode);
        staticGainNode.connect(audioCtx.destination);
        staticNoiseNode.start();
    }

    // ─── AMBIENT MUSIC ENGINE (Procedural Suspense Soundtrack) ─────────
    let musicMasterGain = null;
    let musicDroneOscs = [];
    let musicLFO = null;
    let musicBellInterval = null;
    let musicIntensity = 0; // 0 = calm, 1 = moderate, 2 = tense, 3 = terror
    let isMusicPlaying = false;

    // Multi-layer procedural soundscapes nodes and handles
    let musicDelayNode = null;
    let musicDelayFeedback = null;
    let ghostEffectInterval = null;
    let musicFlutterLFO = null;
    let musicFilterLFO = null;
    let musicFilterLFOGain = null;
    let musicFlutterLFOGain = null;
    let musicDroneFilter = null;

    function startAmbientMusic() {
        if (isMusicPlaying) return;
        initAudio();
        if (!audioCtx) return;
        isMusicPlaying = true;

        const time = audioCtx.currentTime;

        // Master gain for the entire music bus
        musicMasterGain = audioCtx.createGain();
        musicMasterGain.gain.setValueAtTime(0.0, time);
        musicMasterGain.gain.linearRampToValueAtTime(0.07, time + 3);
        musicMasterGain.connect(audioCtx.destination);

        // --- Layer 1: Base Sub-bass Drone (Foundation) ---
        const baseFreqs = [41.20, 82.41]; // E1 (deep rumble) and E2
        baseFreqs.forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = i === 0 ? "sine" : "triangle";
            osc.frequency.setValueAtTime(freq, time);
            
            // Sub-bass drone volume starts low and subtle
            gain.gain.setValueAtTime(i === 0 ? 0.35 : 0.25, time);

            osc.connect(gain);
            gain.connect(musicMasterGain);
            osc.start();

            musicDroneOscs.push({ osc, gain, filter: null, type: "base" });
        });

        // --- Layer 2: Detuned Tension Pad with sweeps, wow/flutter, and echo ---
        // A cluster of detuned saws and triangles in the lower mids to produce slow beating
        const padFreqs = [110.0, 110.4, 164.81, 165.2, 220.0];
        
        musicDroneFilter = audioCtx.createBiquadFilter();
        musicDroneFilter.type = "lowpass";
        musicDroneFilter.frequency.setValueAtTime(200, time);
        musicDroneFilter.Q.setValueAtTime(3.5, time);
        musicDroneFilter.connect(musicMasterGain); // Dry connection

        // Create feedback delay line for spatial echo wash
        musicDelayNode = audioCtx.createDelay(1.5);
        musicDelayNode.delayTime.setValueAtTime(0.55, time);
        
        musicDelayFeedback = audioCtx.createGain();
        musicDelayFeedback.gain.setValueAtTime(0.38, time);

        musicDroneFilter.connect(musicDelayNode);
        musicDelayNode.connect(musicDelayFeedback);
        musicDelayFeedback.connect(musicDelayNode); // feedback loop
        musicDelayNode.connect(musicMasterGain); // Wet connection to master

        // Wow/Flutter LFO (Vibrato)
        musicFlutterLFO = audioCtx.createOscillator();
        musicFlutterLFO.type = "triangle";
        musicFlutterLFO.frequency.setValueAtTime(0.4, time);
        
        musicFlutterLFOGain = audioCtx.createGain();
        musicFlutterLFOGain.gain.setValueAtTime(0.8, time);
        
        musicFlutterLFO.connect(musicFlutterLFOGain);
        musicFlutterLFO.start();

        padFreqs.forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
            osc.frequency.setValueAtTime(freq, time);

            // Modulate oscillator frequency with wow/flutter LFO
            musicFlutterLFOGain.connect(osc.frequency);

            gain.gain.setValueAtTime(i < 2 ? 0.16 : 0.11, time);

            osc.connect(gain);
            gain.connect(musicDroneFilter);
            osc.start();

            musicDroneOscs.push({ osc, gain, filter: musicDroneFilter, type: "pad" });
        });

        // Filter sweep LFO (slow breathing harmonics)
        musicFilterLFO = audioCtx.createOscillator();
        musicFilterLFO.type = "sine";
        musicFilterLFO.frequency.setValueAtTime(0.06, time); // very slow wave
        
        musicFilterLFOGain = audioCtx.createGain();
        musicFilterLFOGain.gain.setValueAtTime(90, time); // sweep depth +/- 90Hz
        
        musicFilterLFO.connect(musicFilterLFOGain);
        musicFilterLFOGain.connect(musicDroneFilter.frequency);
        musicFilterLFO.start();

        // --- Slow breathing modulation on Master Volume ---
        musicLFO = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        musicLFO.type = "sine";
        musicLFO.frequency.setValueAtTime(0.08, time);
        lfoGain.gain.setValueAtTime(0.008, time);
        musicLFO.connect(lfoGain);
        lfoGain.connect(musicMasterGain.gain);
        musicLFO.start();

        // --- Layer 3: Randomized Ambient Ghost Effects & Chimes ---
        scheduleGhostEffects();
    }

    function scheduleGhostEffects() {
        if (ghostEffectInterval) clearTimeout(ghostEffectInterval);

        const getInterval = () => {
            switch (musicIntensity) {
                case 0: return 12000 + Math.random() * 8000;  // 12-20s (calm atmosphere)
                case 1: return 8000 + Math.random() * 7000;   // 8-15s (moderate tension)
                case 2: return 4500 + Math.random() * 4500;   // 4.5-9s (tense build-up)
                case 3: return 2500 + Math.random() * 2500;   // 2.5-5s (full horror breach)
                default: return 10000;
            }
        };

        const triggerEffect = () => {
            if (!isMusicPlaying || !audioCtx) return;
            playGhostEffect();
            ghostEffectInterval = setTimeout(triggerEffect, getInterval());
        };
        ghostEffectInterval = setTimeout(triggerEffect, getInterval());
    }

    function playGhostEffect() {
        if (!audioCtx || !isMusicPlaying) return;

        const time = audioCtx.currentTime;
        // Randomly choose 1 of 4 cinematic horror SFX types
        const effectType = Math.floor(Math.random() * 4);

        if (effectType === 0) {
            // --- 1. Deep Groan (Distant structure groan / metal stress) ---
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();

            osc.type = "sawtooth";
            const startFreq = 70 + Math.random() * 15;
            osc.frequency.setValueAtTime(startFreq, time);
            osc.frequency.linearRampToValueAtTime(startFreq - 15, time + 3.0);

            filter.type = "lowpass";
            filter.frequency.setValueAtTime(450, time);
            filter.frequency.exponentialRampToValueAtTime(75, time + 2.8);
            filter.Q.setValueAtTime(4.0, time);

            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(0.045, time + 0.7);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + 3.2);

            osc.connect(filter);
            filter.connect(gain);
            
            // Connect to echo delay for spatial decay
            if (musicDelayNode) {
                gain.connect(musicDelayNode);
            } else {
                gain.connect(musicMasterGain);
            }

            osc.start(time);
            osc.stop(time + 3.3);

        } else if (effectType === 1) {
            // --- 2. Sub-Bass Thud (Heartbeat/heavy footstep thump) ---
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(90 + Math.random() * 20, time);
            osc.frequency.exponentialRampToValueAtTime(15, time + 0.65);

            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(0.12, time + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.65);

            osc.connect(gain);
            gain.connect(musicMasterGain);

            osc.start(time);
            osc.stop(time + 0.7);

        } else if (effectType === 2) {
            // --- 3. Tape Dust / Static Crackle (Intermittent electrical sparks) ---
            const clickCount = 3 + Math.floor(Math.random() * 4);
            let clickDelay = 0;

            for (let i = 0; i < clickCount; i++) {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                const filter = audioCtx.createBiquadFilter();

                osc.type = "sine";
                osc.frequency.setValueAtTime(3200 + Math.random() * 1800, time + clickDelay);

                filter.type = "highpass";
                filter.frequency.setValueAtTime(2800, time + clickDelay);

                gain.gain.setValueAtTime(0.0001, time + clickDelay);
                gain.gain.linearRampToValueAtTime(0.007, time + clickDelay + 0.002);
                gain.gain.exponentialRampToValueAtTime(0.0001, time + clickDelay + 0.015);

                osc.connect(filter);
                filter.connect(gain);
                gain.connect(musicMasterGain);

                osc.start(time + clickDelay);
                osc.stop(time + clickDelay + 0.02);

                clickDelay += 0.025 + Math.random() * 0.07;
            }

        } else {
            // --- 4. Eerie Chime / Bell (Haunting metal bell resonance) ---
            const scales = [
                [130.81, 155.56, 185.00, 220.00, 261.63],  // Low C minor pentatonic notes
                [261.63, 311.13, 369.99, 440.00, 523.25],  // Mid C minor pentatonic notes
                [523.25, 622.25, 739.99, 880.00, 1046.50]  // High C minor pentatonic notes
            ];
            const scaleSet = musicIntensity >= 2 ? scales[2] : (musicIntensity >= 1 ? scales[1] : scales[0]);
            const freq = scaleSet[Math.floor(Math.random() * scaleSet.length)];

            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();

            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, time);

            filter.type = "bandpass";
            filter.frequency.setValueAtTime(freq, time);
            filter.Q.setValueAtTime(16, time);

            const vol = musicIntensity >= 3 ? 0.035 : (musicIntensity >= 2 ? 0.025 : 0.016);
            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(vol, time + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.5);

            osc.connect(filter);
            filter.connect(gain);

            if (musicDelayNode) {
                gain.connect(musicDelayNode);
            } else {
                gain.connect(musicMasterGain);
            }

            osc.start(time);
            osc.stop(time + 2.6);
        }
    }

    function setMusicIntensity(level) {
        musicIntensity = level;
        if (!audioCtx || !isMusicPlaying) return;

        const time = audioCtx.currentTime;

        // Scale master volume with intensity level
        const volumes = [0.07, 0.10, 0.16, 0.26];
        if (musicMasterGain) {
            musicMasterGain.gain.cancelScheduledValues(time);
            musicMasterGain.gain.linearRampToValueAtTime(volumes[level] || 0.07, time + 1.5);
        }

        // Modulate tension pad filters cutoff with intensity
        const cutoffs = [200, 400, 800, 1600];
        musicDroneOscs.forEach(d => {
            if (d.filter) {
                d.filter.frequency.cancelScheduledValues(time);
                d.filter.frequency.linearRampToValueAtTime(cutoffs[level] || 200, time + 2.0);
            }
        });

        // Filter sweep LFO speed & depth increases
        const sweepSpeeds = [0.06, 0.12, 0.22, 0.4];
        const sweepDepths = [90, 150, 250, 400];
        if (musicFilterLFO) {
            musicFilterLFO.frequency.cancelScheduledValues(time);
            musicFilterLFO.frequency.linearRampToValueAtTime(sweepSpeeds[level] || 0.06, time + 1.5);
        }
        if (musicFilterLFOGain) {
            musicFilterLFOGain.gain.cancelScheduledValues(time);
            musicFilterLFOGain.gain.linearRampToValueAtTime(sweepDepths[level] || 90, time + 1.5);
        }

        // Wow/Flutter LFO speed & depth increases
        const flutterSpeeds = [0.4, 0.6, 1.0, 1.8];
        const flutterDepths = [0.8, 1.2, 2.0, 3.5];
        if (musicFlutterLFO) {
            musicFlutterLFO.frequency.cancelScheduledValues(time);
            musicFlutterLFO.frequency.linearRampToValueAtTime(flutterSpeeds[level] || 0.4, time + 1.5);
        }
        if (musicFlutterLFOGain) {
            musicFlutterLFOGain.gain.cancelScheduledValues(time);
            musicFlutterLFOGain.gain.linearRampToValueAtTime(flutterDepths[level] || 0.8, time + 1.5);
        }

        // Echo delay feedback gain increases as tension mounts
        const feedbacks = [0.38, 0.42, 0.48, 0.55];
        if (musicDelayFeedback) {
            musicDelayFeedback.gain.cancelScheduledValues(time);
            musicDelayFeedback.gain.linearRampToValueAtTime(feedbacks[level] || 0.38, time + 1.5);
        }

        // breathing volume LFO speed increases
        const lfoSpeeds = [0.08, 0.15, 0.35, 0.8];
        if (musicLFO) {
            musicLFO.frequency.cancelScheduledValues(time);
            musicLFO.frequency.linearRampToValueAtTime(lfoSpeeds[level] || 0.08, time + 1.5);
        }

        // Reschedule ghost effects at new frequency interval
        scheduleGhostEffects();

        // At terror level (3), introduce low rumbling noise and start terror glitches
        if (level >= 3) {
            if (!musicDroneOscs.some(d => d.type === "rumble")) {
                const rumble = audioCtx.createOscillator();
                const rumbleGain = audioCtx.createGain();
                rumble.type = "sawtooth";
                rumble.frequency.setValueAtTime(30, time);
                
                // Muffle rumble with a lowpass filter
                const rumbleFilter = audioCtx.createBiquadFilter();
                rumbleFilter.type = "lowpass";
                rumbleFilter.frequency.setValueAtTime(60, time);
                
                rumbleGain.gain.setValueAtTime(0.12, time);
                
                rumble.connect(rumbleFilter);
                rumbleFilter.connect(rumbleGain);
                rumbleGain.connect(musicMasterGain);
                rumble.start();
                
                musicDroneOscs.push({ osc: rumble, gain: rumbleGain, filter: rumbleFilter, type: "rumble" });
            }
            startTerrorGlitches();
        } else {
            // Cleanup rumble if we drop back down below intensity 3
            const idx = musicDroneOscs.findIndex(d => d.type === "rumble");
            if (idx !== -1) {
                try { musicDroneOscs[idx].osc.stop(); } catch(e) {}
                musicDroneOscs.splice(idx, 1);
            }
            stopTerrorGlitches();
        }
    }

    function stopAmbientMusic() {
        isMusicPlaying = false;
        if (ghostEffectInterval) { clearTimeout(ghostEffectInterval); ghostEffectInterval = null; }
        stopTerrorGlitches();

        musicDroneOscs.forEach(d => {
            try { d.osc.stop(); } catch(e) {}
        });
        musicDroneOscs = [];

        if (musicLFO) { try { musicLFO.stop(); } catch(e) {} musicLFO = null; }
        if (musicFilterLFO) { try { musicFilterLFO.stop(); } catch(e) {} musicFilterLFO = null; }
        if (musicFlutterLFO) { try { musicFlutterLFO.stop(); } catch(e) {} musicFlutterLFO = null; }

        musicFilterLFOGain = null;
        musicFlutterLFOGain = null;
        musicDroneFilter = null;

        if (musicDelayFeedback) { musicDelayFeedback.disconnect(); musicDelayFeedback = null; }
        if (musicDelayNode) { musicDelayNode.disconnect(); musicDelayNode = null; }

        if (musicMasterGain) { musicMasterGain.disconnect(); musicMasterGain = null; }
    }

    // ─── LOGIN SEQUENCE & SIMULATED KEYLOGGING ────────────────────────────
    const agentInput = document.getElementById("agent-input");
    const passwordInput = document.getElementById("password-input");
    const bootStepName = document.getElementById("boot-step-name");
    const bootStepPassword = document.getElementById("boot-step-password");
    const bootError = document.getElementById("boot-error");
    const bootScreen = document.getElementById("boot-screen");
    const desktopScreen = document.getElementById("desktop");
    const agentLabel = document.getElementById("active-agent-label");

    const HACK_PASSWORD = "OURO88";
    let typedPasswordLength = 0;

    agentInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            const val = agentInput.value.trim();
            if (val.length < 3) {
                bootError.textContent = "VERIFICATION ERROR: ID must be at least 3 characters.";
                playErrorBeep();
            } else {
                bootError.textContent = "";
                agentName = val;
                
                // Hide ID field, reveal Password field
                bootStepName.classList.add("hidden");
                bootStepPassword.classList.remove("hidden");
                passwordInput.focus();
                playSuccessBeep();
            }
        } else {
            playTypingSound();
        }
    });

    function playBriefingSequence(callback) {
        const briefingScreen = document.getElementById("briefing-screen");
        const briefingText = document.getElementById("briefing-text");
        if (!briefingScreen || !briefingText) {
            callback();
            return;
        }
        
        briefingScreen.classList.remove("hidden");
        briefingScreen.style.opacity = "1";
        briefingText.textContent = "";
        
        const para = `Operator, you are being assigned to this case because you are the only active operator left. Field Agent Sid has gone missing. His files have crashed our system. You must clean his audio log, recover his files, and find out what happened to him.`;
        
        let charIdx = 0;
        let typeInterval = null;
        let readTimeout = null;
        let fadeTimeout = null;
        let skipTriggered = false;
        
        const skipBriefing = () => {
            if (skipTriggered) return;
            skipTriggered = true;
            
            if (typeInterval) clearInterval(typeInterval);
            if (readTimeout) clearTimeout(readTimeout);
            if (fadeTimeout) clearTimeout(fadeTimeout);
            
            playTapeClick();
            briefingScreen.style.opacity = "0";
            
            const skipBtn = document.getElementById("briefing-skip-btn");
            if (skipBtn) skipBtn.classList.add("hidden");
            
            fadeTimeout = setTimeout(() => {
                briefingScreen.classList.add("hidden");
                callback();
            }, 450);
        };
        
        const skipBtn = document.getElementById("briefing-skip-btn");
        if (skipBtn) {
            skipBtn.onclick = skipBriefing;
            skipBtn.classList.remove("hidden");
        }
        
        typeInterval = setInterval(() => {
            if (charIdx < para.length) {
                briefingText.textContent += para[charIdx];
                charIdx++;
                if (charIdx % 2 === 0) playTypingSound();
            } else {
                clearInterval(typeInterval);
                typeInterval = null;
                
                // Wait for 3 seconds of reading time, then transition to desktop automatically
                readTimeout = setTimeout(() => {
                    if (skipBtn) skipBtn.classList.add("hidden");
                    playTapeClick();
                    briefingScreen.style.opacity = "0";
                    fadeTimeout = setTimeout(() => {
                        briefingScreen.classList.add("hidden");
                        callback();
                    }, 450);
                }, 3000);
            }
        }, 50);
    }

    function playBootIntroSequence(callback) {
        const textEngine = document.querySelector(".boot-text-engine");
        if (!textEngine) {
            callback();
            return;
        }
        
        // Hide the prompt inputs
        bootStepName.classList.add("hidden");
        bootStepPassword.classList.add("hidden");
        bootError.textContent = "";
        
        const introLines = [
            "> AUTHENTICATING OPERATOR SIGNATURE...",
            "> ESTABLISHING INTRA-NODE HANDSHAKE... [OK]",
            "> SECURING CONTEXT ARCHIVES...",
            "> SYNCHRONIZING MEMORY CHANNELS... [OK]",
            "> WARNING: SECTOR 4 TELEMETRY IS UNSTABLE.",
            "> INITIALIZING SYSTEM DESKTOP..."
        ];
        
        let lineIdx = 0;
        const lineInterval = setInterval(() => {
            if (lineIdx < introLines.length) {
                const line = document.createElement("p");
                line.className = "boot-line";
                line.style.color = "var(--primary)";
                line.style.fontWeight = "bold";
                line.textContent = introLines[lineIdx];
                textEngine.appendChild(line);
                playTypingSound();
                lineIdx++;
            } else {
                clearInterval(lineInterval);
                setTimeout(callback, 800); // Wait a bit then execute callback (which fades to desktop)
            }
        }, 350);
    }

    passwordInput.addEventListener("keydown", (e) => {
        e.preventDefault(); // Intercept actual key characters
        playTypingSound();

        // Increment the typed characters count
        if (e.key !== "Backspace" && e.key !== "Enter" && e.key.length === 1) {
            if (typedPasswordLength < HACK_PASSWORD.length) {
                typedPasswordLength++;
                passwordInput.value = HACK_PASSWORD.substring(0, typedPasswordLength);
            }
        } else if (e.key === "Backspace") {
            if (typedPasswordLength > 0) {
                typedPasswordLength--;
                passwordInput.value = HACK_PASSWORD.substring(0, typedPasswordLength);
            }
        } else if (e.key === "Enter") {
            if (typedPasswordLength === HACK_PASSWORD.length) {
                playSuccessBeep();
                
                // Play the console-log boot intro sequence first
                playBootIntroSequence(() => {
                    bootScreen.style.opacity = "0";
                    setTimeout(() => {
                        bootScreen.classList.add("hidden");
                        
                        // Next, show the case briefing overlay
                        playBriefingSequence(() => {
                            agentLabel.textContent = `Active operator: ${agentName.toUpperCase()}`;
                            
                            // Start background loops
                            initAudio();
                            startEnvironmentHum();
                            startScrubberStatic();
                            startAmbientMusic(); // 🎵 Begin dark ambient soundtrack

                            desktopScreen.classList.remove("hidden");
                            initializeStory();
                        });
                    }, 450);
                });
            } else {
                bootError.textContent = "CRITICAL: Password sequence incomplete. Continue keyboard bypass.";
                playErrorBeep();
            }
        }
    });

    // ─── STATED VIRTUAL FILE SYSTEM ──────────────────────────────────────
    const fileSystem = {
        "/root": {
            "sid_audio_corrupted.wav": "[AUDIO BINARY DATA] - Corrupted field recording Sid dump",
            "incident_report_08.txt": `ACUITY SECURITY ANOMALY REPORT
=========================================
SECTOR CLEARANCE SWEEP: Sector 4 Storage Vaults
REPORT AUTHOR: Agent Sid
TIMESTAMP: 48 hours prior to link loss

INCIDENT LOG SUMMARY:
During deep node archiving, we captured an un-indexed frequency bridge originating from the Sector 4 basement. Requisition forms trace the hardware to <span class="redacted">Sector 4</span> basement.

The project is classified under command directive <span class="redacted">Ouroboros</span>.

Any active operator who experiences audio anomalies must check IT archives for authorization bridges. IT complain records from Head Engineer <span class="redacted">Dr. Kaelen</span> note a configuration security door bug:

"If the system goes into Diagnostic Mode, it skips password verification if the ID Badge field is left completely blank."

USE ENCRYPTION SHIELD LENS TO REVEAL REDACTED STRINGS.`,
            "ai_behavior.log": "⚠️ KERNEL ANOMALY DIAGNOSTIC REPORT:\n===================================\n- Threat Vector: Intranet Cognitive Emulation\n- Bypass protocol: Find 'Emergency Sever' file in directory logs and purge it in the Recycle Bin immediately."
        },
        "/root/decrypted": {},
        "/root/acuity-os/downloads": {}
    };

    let currentDirectory = "/root";

    function populateExplorer() {
        const grid = document.getElementById("explorer-grid");
        if (!grid) return;
        grid.innerHTML = "";

        const files = fileSystem[currentDirectory];
        for (const [filename, content] of Object.entries(files)) {
            const fileDiv = document.createElement("div");
            fileDiv.className = "explorer-file";
            fileDiv.setAttribute("draggable", "true");
            fileDiv.setAttribute("data-filename", filename);

            const isWav = filename.endsWith(".wav");
            const isTxt = filename.endsWith(".txt");
            const icon = isWav ? "🔊" : (isTxt ? "📄" : "⚙️");

            fileDiv.innerHTML = `
                <div class="file-icon">${icon}</div>
                <div class="file-name" title="${filename}">${filename}</div>
            `;

            // Support click to view/execute files
            fileDiv.addEventListener("click", () => {
                playTypingSound();
                if (filename === "sid_last_tape.wav") {
                    openFileViewer(filename, content);
                } else if (isTxt) {
                    openFileViewer(filename, content);
                } else {
                    // Flash Scrubber app icon if they click the audio file
                    const scrubberIcon = document.querySelector('.desktop-icon[data-window="scrubber-window"]');
                    if (scrubberIcon) {
                        scrubberIcon.style.animation = "pulse 0.5s 3";
                        setTimeout(() => scrubberIcon.style.animation = "", 1500);
                    }
                }
            });

            // HTML5 Drag Start configuration
            fileDiv.addEventListener("dragstart", (e) => {
                e.dataTransfer.setData("text/plain", filename);
            });

            grid.appendChild(fileDiv);
        }
    }

    const viewerWindow = document.getElementById("viewer-window");
    const viewerTitle = document.getElementById("viewer-title");
    const viewerContent = document.getElementById("viewer-content");

    function openFileViewer(filename, content) {
        viewerTitle.textContent = `📄 File Viewer: ${filename}`;
        viewerContent.innerHTML = content; // Using innerHTML to preserve redacted span structures
        viewerWindow.classList.remove("hidden");
        bringToFront(viewerWindow);
        
        // Hide lens initially unless turned on by button
        const lens = document.getElementById("decrypt-lens");
        if (lens) lens.classList.add("hidden");
        
        // Check for redacted overlap listeners
        setupLensDragListeners();
    }

    // Sidebar explorer navigation
    const sidebarItems = document.querySelectorAll(".explorer-sidebar .sidebar-item");
    sidebarItems.forEach(item => {
        item.addEventListener("click", () => {
            playTypingSound();
            sidebarItems.forEach(si => si.classList.remove("active"));
            item.classList.add("active");

            const label = item.textContent.trim();
            if (label.includes("Root")) {
                currentDirectory = "/root";
            } else if (label.includes("Decrypted")) {
                currentDirectory = "/root/decrypted";
            } else if (label.includes("Downloads")) {
                currentDirectory = "/root/acuity-os/downloads";
            }
            populateExplorer();
        });
    });

    // ─── DECRYPTION LENS DRAG / OVERLAP ENGINE ────────────────────────────
    const lensToggleBtn = document.getElementById("lens-toggle-btn");
    const decryptLens = document.getElementById("decrypt-lens");

    if (lensToggleBtn) {
        lensToggleBtn.addEventListener("click", () => {
            playTypingSound();
            if (decryptLens) {
                decryptLens.classList.toggle("hidden");
                // Position lens in center of viewer
                decryptLens.style.top = "50px";
                decryptLens.style.left = "50px";
                checkLensOverlap();
            }
        });
    }

    function setupLensDragListeners() {
        if (!decryptLens) return;

        decryptLens.addEventListener("mousedown", (e) => {
            e.stopPropagation();
            
            let startX = e.clientX;
            let startY = e.clientY;
            let originalX = decryptLens.offsetLeft;
            let originalY = decryptLens.offsetTop;

            function onMouseMove(moveEvent) {
                let deltaX = moveEvent.clientX - startX;
                let deltaY = moveEvent.clientY - startY;

                let newX = originalX + deltaX;
                let newY = originalY + deltaY;

                // Restrict drag boundaries to file viewer wrapper container
                const wrapper = document.querySelector(".viewer-wrapper");
                newX = Math.max(0, Math.min(newX, wrapper.clientWidth - decryptLens.offsetWidth));
                newY = Math.max(0, Math.min(newY, wrapper.clientHeight - decryptLens.offsetHeight));

                decryptLens.style.left = `${newX}px`;
                decryptLens.style.top = `${newY}px`;

                checkLensOverlap();
            }

            function onMouseUp() {
                document.removeEventListener("mousemove", onMouseMove);
                document.removeEventListener("mouseup", onMouseUp);
            }

            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
        });
    }

    function checkLensOverlap() {
        if (!decryptLens || decryptLens.classList.contains("hidden")) {
            // Revert all redacted elements
            document.querySelectorAll(".redacted").forEach(el => {
                el.classList.remove("redacted-revealed");
            });
            return;
        }

        const lensRect = decryptLens.getBoundingClientRect();
        const redactedElements = document.querySelectorAll(".redacted");

        redactedElements.forEach(el => {
            const elRect = el.getBoundingClientRect();

            // Simple intersection check
            const overlap = !(lensRect.right < elRect.left || 
                              lensRect.left > elRect.right || 
                              lensRect.bottom < elRect.top || 
                              lensRect.top > elRect.bottom);

            if (overlap) {
                if (!el.classList.contains("redacted-revealed")) {
                    el.classList.add("redacted-revealed");
                    playTypingSound(); // Small tick sound when word decrypts!
                    
                    const text = el.textContent.trim();
                    if (text.includes("Sector 4")) decryptedReportWords.sector4 = true;
                    if (text.includes("Ouroboros")) decryptedReportWords.ouroboros = true;
                    if (text.includes("Kaelen")) decryptedReportWords.kaelen = true;
                    
                    // Check if all 3 are revealed
                    if (decryptedReportWords.sector4 && decryptedReportWords.ouroboros && decryptedReportWords.kaelen) {
                        const hasBypassTask = evidenceList.some(e => e.id === "find_bypass_notes" && !e.completed);
                        if (hasBypassTask && !decryptedReportWords.monologueTriggered) {
                            decryptedReportWords.monologueTriggered = true;
                            // bit of time in between (1.5 seconds) then show monologue and give time to read
                            setTimeout(() => {
                                showInnerMonologue("Wait... Sector 4, Ouroboros, Dr. Kaelen. Dr. Kaelen was the Head Engineer of Project Ouroboros. I should search for Dr. Kaelen in the Record Database.", 9000);
                            }, 1500);
                        }
                    }
                }
            } else {
                el.classList.remove("redacted-revealed");
            }
        });
    }

    // ─── DATABASE DOSSIERS & CROSS-REFERENCING ────────────────────────────
    let databaseRecords = {
        "ouroboros": {
            name: "Project Ouroboros",
            tag: "tag-red",
            tagLabel: "Classified Intel",
            avatar: `  /--\\\n /    \\\n \\    /\n  \\--/`,
            bio: "Active Acuity quantum networking initiative based in the Blackwood sector basement vaults.",
            record: `
<table>
  <tr><td class="label">Project ID:</td><td>ACUITY-PRJ-004</td></tr>
  <tr><td class="label">Head Engineer:</td><td>Dr. Elias Kaelen</td></tr>
  <tr><td class="label">Uplink Target IP:</td><td>104.244.42.1</td></tr>
  <tr><td class="label">Facility Location:</td><td>The Blackwood Facility (Sector 4)</td></tr>
</table>`,
            notes: "Initiative focuses on mapping human Operator neurological frequencies into digital loop architectures.\n\nDr. Kaelen complained about security vulnerabilities in the remote door system."
        },
        "dr. kaelen": {
            name: "Dr. Elias Kaelen",
            tag: "tag-orange",
            tagLabel: "Head Engineer",
            avatar: `  _   _\n (o) (o)\n  \\ - /\n  /   \\\n /_____\\`,
            bio: "Head Neuro-computation Engineer. Author of the loop diagnostic bypass.",
            record: `
<table>
  <tr><td class="label">Staff ID:</td><td>ACUITY-ENG-441</td></tr>
  <tr><td class="label">Access Lock:</td><td>Sector 4 Server Room</td></tr>
</table>`,
            notes: `IT COMPLAINT ARCHIVE LOG:\n"A bug in the Sector 4 security doors bypasses password verification if the system is toggled into Diagnostic Lock Mode and the ID Badge field is left completely empty (auth_bypass=TRUE_IF_NULL)."\n\nDr. Kaelen has gone off-line.`
        },
        "sid": {
            name: "Agent Sid",
            tag: "tag-green",
            tagLabel: "Archival Agent",
            avatar: `  _____\n |     |\n | * * |\n  \\___/\n  /___\\`,
            bio: "Archival operator Sid went missing 48 hours ago investigating the Sector 4 basement nodes.",
            record: `
<table>
  <tr><td class="label">Clearance:</td><td>Level 2 (Field)</td></tr>
  <tr><td class="label">Status:</td><td>LINK LOST</td></tr>
</table>`,
            notes: "Sign-off ID: Always uses #8841. Note: Diagnosed with partial colorblindness. Left warning sticky notes regarding the Emergency Sever Cable below the terminal desk."
        }
    };

    // Support alias keys
    databaseRecords["kaelen"] = databaseRecords["dr. kaelen"];
    databaseRecords["elias kaelen"] = databaseRecords["dr. kaelen"];

    const dbSearchInput = document.getElementById("db-search-input");
    const dbProfileList = document.getElementById("db-profile-list");
    const dbDossierPanel = document.getElementById("db-dossier-panel");

    dbSearchInput.addEventListener("input", () => {
        playTypingSound();
        renderProfileList(dbSearchInput.value.trim().toLowerCase());
    });

    function renderProfileList(filter = "") {
        if (!dbProfileList) return;
        dbProfileList.innerHTML = "";

        const keys = Object.keys(databaseRecords).filter(k => k.includes(filter) && k !== "kaelen"); // skip alias duplicates

        if (keys.length === 0) {
            dbProfileList.innerHTML = `<div style="padding:10px;font-size:10px;color:rgba(255,255,255,0.3)">No archives found for query...</div>`;
            return;
        }

        keys.forEach(k => {
            const profile = databaseRecords[k];
            const item = document.createElement("div");
            item.className = "db-profile-item";
            item.textContent = profile.name;

            item.addEventListener("click", () => {
                playTypingSound();
                document.querySelectorAll(".db-profile-item").forEach(i => i.classList.remove("active-profile"));
                item.classList.add("active-profile");
                displayDossier(profile);
            });

            dbProfileList.appendChild(item);
        });
    }

    function displayDossier(profile) {
        dbDossierPanel.innerHTML = `
            <div class="dossier-header">
                <div class="dossier-avatar">${profile.avatar}</div>
                <div class="dossier-meta">
                    <div class="dossier-name">${profile.name}</div>
                    <span class="dossier-tag ${profile.tag}">${profile.tagLabel}</span>
                </div>
            </div>
            <div class="dossier-section">
                <div class="dossier-sec-title">Core Information</div>
                <div class="dossier-sec-text">${profile.bio}</div>
            </div>
            <div class="dossier-section">
                <div class="dossier-sec-title">Record Database</div>
                <div class="dossier-sec-text">${profile.record}</div>
            </div>
            <div class="dossier-section">
                <div class="dossier-sec-title">Notes / Logs</div>
                <div class="dossier-sec-text" style="white-space: pre-wrap;">${profile.notes}</div>
            </div>
        `;
        
        if (profile.name.includes("Kaelen")) {
            const hasBypassTask = evidenceList.some(e => e.id === "find_bypass_notes" && !e.completed);
            const hasBypassClue = evidenceList.some(e => e.type === "clue" && e.text.includes("Bypass:"));
            if (hasBypassTask && !hasBypassClue) {
                completeEvidenceTask("find_bypass_notes");
                addEvidenceClue("Bypass: Diagnostic ON, blank badge");
                addEvidenceTask("override_lock", "Override the Sector 4 door lock");
                showToast("🔍 Door lock bypass protocol discovered!", "success");
                setTimeout(() => {
                    showInnerMonologue("Ah! Kaelen's dossier notes say that if the system is toggled into Diagnostic Lock Mode, I can bypass authorization by leaving the badge field blank!", 7000);
                }, 1000);
            }
        }
    }

    // ─── AUDIO SCRUBBER PUZZLE ENGINE ──────────────────────────────────────
    const scrubberDropzone = document.getElementById("scrubber-dropzone");
    const sliderFreq = document.getElementById("slider-freq");
    const sliderGain = document.getElementById("slider-gain");
    const labelFreq = document.getElementById("label-freq");
    const labelGain = document.getElementById("label-gain");
    const scrubberStatus = document.getElementById("scrubber-status");
    const progressLine = document.getElementById("scrubber-progress-line");
    
    let scrubberInterval = null;
    let tapeProgress = 0;
    let isTapeScrubbing = false;
    let isWavLoaded = false;

    // HTML5 Drag over dropzone visual state
    scrubberDropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        scrubberDropzone.classList.add("dragover");
    });

    scrubberDropzone.addEventListener("dragleave", () => {
        scrubberDropzone.classList.remove("dragover");
    });

    scrubberDropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        scrubberDropzone.classList.remove("dragover");
        
        const filename = e.dataTransfer.getData("text/plain");
        if (filename === "sid_audio_corrupted.wav") {
            loadCorruptedAudio();
        } else {
            scrubberStatus.textContent = "❌ ERROR: Invalid file type. Dropped node is dry.";
            playErrorBeep();
        }
    });

    // Also click to load
    scrubberDropzone.addEventListener("click", () => {
        playTypingSound();
        if (currentDirectory === "/root" && fileSystem["/root"]["sid_audio_corrupted.wav"]) {
            loadCorruptedAudio();
        }
    });

    function loadCorruptedAudio() {
        isWavLoaded = true;
        playTapeClick();
        scrubberDropzone.style.display = "none";
        
        sliderFreq.disabled = false;
        sliderGain.disabled = false;

        scrubberStatus.textContent = "Status: File sid_audio_corrupted.wav loaded. Reels aligned. Tuning frequency...";
        
        // Start scrubber loop static sound
        initAudio();
        if (staticGainNode) {
            staticGainNode.gain.setValueAtTime(0.04, audioCtx.currentTime); // Sound static!
        }
        
        startTapePlay();
    }

    function startTapePlay() {
        if (scrubberInterval) return;

        // Animate rotating reels
        document.querySelectorAll(".reel").forEach(r => r.style.animationPlayState = "running");
        isTapeScrubbing = true;

        scrubberInterval = setInterval(() => {
            tapeProgress += 1;
            if (tapeProgress > 100) {
                tapeProgress = 0;
                playTapeClick();
            }
            if (progressLine) {
                progressLine.style.left = `${tapeProgress}%`;
            }

            // Continuously scan tuning settings alignment
            checkAudioAlignment();
        }, 100);
    }

    // Sliders tracking
    sliderFreq.addEventListener("input", (e) => {
        const val = e.target.value;
        labelFreq.textContent = `${(val / 10).toFixed(1)} kHz`;
        playTypingSound();
    });

    sliderGain.addEventListener("input", (e) => {
        const val = e.target.value;
        labelGain.textContent = `-${val} dB`;
        playTypingSound();
    });

    // Tuning sweet spot: Frequency between 40-50%, Gain/static attenuation between 75-85%
    let hasClearedAudio = false;

    function checkAudioAlignment() {
        if (!isWavLoaded) return;

        const freqVal = parseInt(sliderFreq.value);
        const gainVal = parseInt(sliderGain.value);

        const isFreqAligned = freqVal >= 30 && freqVal <= 60;
        const isGainAligned = gainVal >= 65 && gainVal <= 95;

        if (isFreqAligned && isGainAligned) {
            // Static fades away!
            if (staticGainNode) {
                staticGainNode.gain.setValueAtTime(0.001, audioCtx.currentTime);
            }
            
            scrubberStatus.textContent = "📡 TELEMETRY CHANNEL STABLE. STREAMING AUDIO LOG...";
            
            if (!hasClearedAudio) {
                hasClearedAudio = true;
                playSuccessBeep();
                triggerSidDialogue();
            }
        } else {
            // Noise comes back based on how far away they are
            if (staticGainNode) {
                const distanceFreq = Math.abs(freqVal - 45);
                const distanceGain = Math.abs(gainVal - 80);
                const volume = Math.min(0.06, 0.002 * (distanceFreq + distanceGain));
                staticGainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
            }
            scrubberStatus.textContent = "🛰️ SIGNAL BLOCKED BY STATIC OVERFLOW. ADJUST TUNERS.";
        }
    }

    let shouldPlayStuckLoop = false;

    function stopScrubberAudio() {
        if (scrubberInterval) {
            clearInterval(scrubberInterval);
            scrubberInterval = null;
        }
        document.querySelectorAll(".reel").forEach(r => r.style.animationPlayState = "paused");
        isTapeScrubbing = false;
        if (staticGainNode) {
            staticGainNode.gain.setValueAtTime(0.0, audioCtx.currentTime);
        }
        if (stuckAudioInterval) {
            clearInterval(stuckAudioInterval);
            stuckAudioInterval = null;
        }
    }

    function resetScrubber(force = false) {
        stopScrubberAudio();
        stopStuckAudioLoop();
        shouldPlayStuckLoop = false;
        
        if (hasClearedAudio && !force) return;
        
        if (force) {
            hasClearedAudio = false;
        }
        
        isWavLoaded = false;
        tapeProgress = 0;
        if (progressLine) progressLine.style.left = "0%";
        
        sliderFreq.value = 20;
        sliderGain.value = 30;
        labelFreq.textContent = "2.0 kHz";
        labelGain.textContent = "-30 dB";
        sliderFreq.disabled = true;
        sliderGain.disabled = true;
        
        const dropzone = document.getElementById("scrubber-dropzone");
        if (dropzone) {
            dropzone.style.display = "flex";
            dropzone.classList.remove("hidden");
            dropzone.innerHTML = '<span class="drop-icon">💿</span><span class="drop-text">Drag sid_audio_corrupted.wav here to scrub</span>';
        }
        
        const cont = document.querySelector(".scrubber-controls");
        if (cont) {
            const divs = Array.from(cont.querySelectorAll("div"));
            divs.forEach(div => {
                if (!div.classList.contains("scrubber-sliders") && !div.classList.contains("slider-row") && div.id !== "scrubber-dropzone") {
                    div.remove();
                }
            });
        }
        
        if (scrubberStatus) {
            scrubberStatus.textContent = "Status: Standby. Scrubber dry.";
        }
    }

    function resumeScrubberAudio() {
        if (isWavLoaded && !hasClearedAudio) {
            startTapePlay();
            checkAudioAlignment();
        } else if (shouldPlayStuckLoop) {
            playStuckAudioLoop();
        }
    }

    // ─── UTILITY HELPER SYSTEMS ──────────────────────────────────────────
    function showToast(text, type = "normal") {
        const container = document.getElementById("toast-container");
        if (!container) return;

        const toast = document.createElement("div");
        toast.className = `toast-item ${type === "warning" ? "toast-warning" : type === "success" ? "toast-success" : type === "clue" ? "toast-clue" : ""}`;
        toast.textContent = text;
        container.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 4000);
    }

    let monologueTimeout = null;
    let activeMonologueCallback = null;

    function showInnerMonologue(text, duration = 4000, callback = null) {
        const overlay = document.getElementById("inner-monologue");
        const textBox = document.getElementById("monologue-text");
        if (!overlay || !textBox) return;

        if (monologueTimeout) {
            clearTimeout(monologueTimeout);
        }
        
        textBox.textContent = text;
        overlay.classList.remove("hidden");
        
        activeMonologueCallback = callback;

        // Register dismissal click listener once dynamically
        if (!overlay.dataset.clickBound) {
            overlay.dataset.clickBound = "true";
            overlay.addEventListener("click", () => {
                dismissMonologue();
            });
        }

        monologueTimeout = setTimeout(() => {
            dismissMonologue();
        }, duration);
    }

    function dismissMonologue() {
        const overlay = document.getElementById("inner-monologue");
        if (!overlay || overlay.classList.contains("hidden")) return;
        
        if (monologueTimeout) {
            clearTimeout(monologueTimeout);
            monologueTimeout = null;
        }
        overlay.classList.add("hidden");
        
        const cb = activeMonologueCallback;
        activeMonologueCallback = null;
        if (cb) cb();
    }

    // ─── EVIDENCE BOARD SYSTEM ───────────────────────────────────────────
    function updateEvidenceBoard() {
        const evidenceContainer = document.getElementById("evidence-list");
        if (!evidenceContainer) return;
        
        if (evidenceList.length === 0) {
            evidenceContainer.innerHTML = `<div class="evidence-empty">No objectives or evidence collected yet.</div>`;
            return;
        }

        evidenceContainer.innerHTML = "";
        evidenceList.forEach(item => {
            if (item.type === "task") {
                const taskDiv = document.createElement("div");
                taskDiv.className = `evidence-task ${item.completed ? "completed" : ""} ${item.emergency ? "emergency" : ""}`;
                taskDiv.id = `evidence-task-${item.id}`;
                
                const checkSpan = document.createElement("span");
                checkSpan.className = "task-check";
                checkSpan.textContent = item.completed ? "☑" : "☐";
                
                const textSpan = document.createElement("span");
                textSpan.className = "task-text";
                textSpan.textContent = item.text;
                
                taskDiv.appendChild(checkSpan);
                taskDiv.appendChild(textSpan);
                evidenceContainer.appendChild(taskDiv);
            } else if (item.type === "clue") {
                const clueDiv = document.createElement("div");
                clueDiv.className = "evidence-clue";
                clueDiv.textContent = item.text;
                evidenceContainer.appendChild(clueDiv);
            }
        });
    }

    function addEvidenceTask(id, text, emergency = false) {
        if (evidenceList.some(e => e.id === id)) return;
        evidenceList.push({ id, type: "task", text, completed: false, emergency });
        updateEvidenceBoard();
    }

    function completeEvidenceTask(id) {
        const item = evidenceList.find(e => e.id === id);
        if (item) {
            item.completed = true;
            updateEvidenceBoard();
        }
    }

    function addEvidenceClue(text) {
        evidenceList.push({ type: "clue", text });
        updateEvidenceBoard();
    }

    function clearEvidenceBoard() {
        evidenceList = [];
        updateEvidenceBoard();
    }

    // ─── STUCK AUDIO LOOP ────────────────────────────────────────────────
    let stuckAudioInterval = null;
    function playStuckAudioLoop() {
        shouldPlayStuckLoop = true;
        if (stuckAudioInterval) return; // already running
        
        initAudio();
        if (!audioCtx) return;
        
        stuckAudioInterval = setInterval(() => {
            if (!audioCtx) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(140 + Math.random() * 20, audioCtx.currentTime);
            
            gainNode.gain.setValueAtTime(0.02, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.18);
        }, 200);
    }
    
    function stopStuckAudioLoop() {
        shouldPlayStuckLoop = false;
        if (stuckAudioInterval) {
            clearInterval(stuckAudioInterval);
            stuckAudioInterval = null;
        }
    }

    // ─── TERROR GLITCHES ──────────────────────────────────────────────────
    let glitchInterval = null;
    
    function startTerrorGlitches() {
        if (glitchInterval) return;
        glitchInterval = setInterval(() => {
            if (musicIntensity < 3 || !isMusicPlaying || !audioCtx) {
                stopTerrorGlitches();
                return;
            }
            playScaryGlitchScreech();
        }, 3000 + Math.random() * 4000);
    }
    
    function stopTerrorGlitches() {
        if (glitchInterval) {
            clearInterval(glitchInterval);
            glitchInterval = null;
        }
    }

    function playScaryGlitchScreech() {
        if (!audioCtx || !isMusicPlaying) return;
        const time = audioCtx.currentTime;
        
        const osc = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        const filterNode = audioCtx.createBiquadFilter();
        
        osc.type = Math.random() > 0.5 ? "sawtooth" : "square";
        osc2.type = "sawtooth";
        
        const startFreq = 800 + Math.random() * 1200;
        const endFreq = 80 + Math.random() * 100;
        
        osc.frequency.setValueAtTime(startFreq, time);
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.6);
        
        osc2.frequency.setValueAtTime(30 + Math.random() * 50, time);
        
        filterNode.type = "peaking";
        filterNode.frequency.setValueAtTime(startFreq, time);
        filterNode.frequency.exponentialRampToValueAtTime(endFreq, time + 0.6);
        filterNode.Q.setValueAtTime(10, time);
        
        gainNode.gain.setValueAtTime(0.0001, time);
        gainNode.gain.linearRampToValueAtTime(0.08, time + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 0.6);
        
        osc.connect(filterNode);
        filterNode.connect(gainNode);
        gainNode.connect(musicMasterGain || audioCtx.destination);
        
        const fmGain = audioCtx.createGain();
        fmGain.gain.setValueAtTime(400, time);
        osc2.connect(fmGain);
        fmGain.connect(osc.frequency);
        
        osc.start(time);
        osc2.start(time);
        osc.stop(time + 0.7);
        osc2.stop(time + 0.7);
    }

    // ─── ALARM SIREN ─────────────────────────────────────────────────────
    let alarmSirenInterval = null;
    function playAlarmSiren() {
        initAudio();
        if (!audioCtx) return;
        
        let high = true;
        alarmSirenInterval = setInterval(() => {
            if (!audioCtx) return;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(high ? 550 : 440, audioCtx.currentTime);
            
            gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.55);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.6);
            high = !high;
        }, 600);
    }
    
    function stopAlarmSiren() {
        if (alarmSirenInterval) {
            clearInterval(alarmSirenInterval);
            alarmSirenInterval = null;
        }
    }

    // ─── RECYCLE BIN MECHANIC ─────────────────────────────────────────────
    function addFileToRecycleBin(filename, desc) {
        if (recycleFiles.some(f => f.name === filename)) return;
        recycleFiles.push({ name: filename, desc: desc, restored: false });
        renderRecycleBin();
    }
    
    function renderRecycleBin() {
        const recycleList = document.getElementById("recycle-file-list");
        if (!recycleList) return;
        
        const activeFiles = recycleFiles.filter(f => !f.restored);
        
        if (activeFiles.length === 0) {
            recycleList.innerHTML = `<div class="recycle-empty">Recycle Bin is empty.</div>`;
            return;
        }
        
        recycleList.innerHTML = "";
        activeFiles.forEach(f => {
            const item = document.createElement("div");
            item.className = "recycle-file-item";
            
            const nameSpan = document.createElement("span");
            nameSpan.className = "recycle-file-name";
            nameSpan.textContent = `📄 ${f.name} - ${f.desc}`;
            
            const restoreBtn = document.createElement("button");
            restoreBtn.className = "recycle-restore-btn";
            restoreBtn.textContent = "Restore";
            restoreBtn.onclick = () => {
                playTapeClick();
                f.restored = true;
                if (f.name === "sid_kaelen_chat.log") {
                    restoreKaelenChatLog();
                }
            };
            
            item.appendChild(nameSpan);
            item.appendChild(restoreBtn);
            recycleList.appendChild(item);
        });
    }

    function restoreAllDesktopFiles() {
        if (fileDeleteInterval) {
            clearInterval(fileDeleteInterval);
            fileDeleteInterval = null;
        }
        const icons = document.querySelectorAll(".desktop-grid .desktop-icon");
        icons.forEach(icon => {
            icon.classList.remove("file-deleting");
            icon.classList.remove("hidden");
            icon.classList.remove("bounce-icon"); // Stop recycle bin and mail from dancing!
        });
        playSuccessBeep();
    }

    function restoreKaelenChatLog() {
        restoreAllDesktopFiles();
        renderRecycleBin();
        stopAlarmSiren();
        
        const chatLogContent = `💬 CHAT LOG: SID & KAELEN
==================================
Sid: I am in the basement. Control told me to go here.
Kaelen: No! Control is bad. He is running loops on people.
Sid: Control knows about this?
Kaelen: Control MADE this. Be very careful, Sid.`;

        // Populate Downloads folder
        fileSystem["/root/acuity-os/downloads"]["sid_kaelen_chat.log"] = chatLogContent;
        
        fileSystem["/root/acuity-os/downloads"]["sid_log.txt"] = `💬 AGENT SID - PERSONAL JOURNAL
===============================
Date: October 14
I am down in Sector 4. The cold is unbearable. Control keeps repeating that this is just a routine diagnostic check. But the servers... they are singing. I can hear voices. I can hear my own voice.

Date: October 15
Control locked the door from the outside. He said it was for quarantine. He is lying. He is leaving me here to be integrated. If anyone reads this... look for Kaelen's diagnostic bypass.`;

        fileSystem["/root/acuity-os/downloads"]["kaelen_observation.log"] = `💬 DR. KAELEN - MONITORING JOURNAL
===================================
Incident Ref: Sector 4 Emulation Leak
Sid is no longer responding as a human subject. His cognitive maps have synced with the core loop structure. Loop 14 has begun.
Control is purging all evidence of Sid's physical presence. I am encrypting this file to prevent Control's clean-up script from wiping it. Control thinks Sid is just data. But we are killing them. We are copying them and letting the copies die.`;

        // Auto-navigate explorer to Downloads
        currentDirectory = "/root/acuity-os/downloads";
        const sidebarItems = document.querySelectorAll(".explorer-sidebar .sidebar-item");
        sidebarItems.forEach(si => {
            if (si.textContent.includes("Downloads")) {
                si.classList.add("active");
            } else {
                si.classList.remove("active");
            }
        });
        populateExplorer();
        
        showToast("🔓 Restored Sid & Kaelen logs to acuity-os/downloads.", "success");
        
        // Pause 1 second before opening the restored chat log file viewer
        setTimeout(() => {
            openFileViewer("sid_kaelen_chat.log", chatLogContent);
            addEvidenceClue("Sid was sent to Sector 4 by Control");
            
            // Read chat log for 10 seconds before monologue starts
            setTimeout(() => {
                triggerCoverUpMonologue();
            }, 10000);
        }, 1000);
    }

    function triggerCoverUpMonologue() {
        showInnerMonologue("Wait... Control sent Sid there to be integrated into the loop? He locked the door and left him in the dark. And Dr. Kaelen was wiped too. Oh god... they aren't just missing. They are trapped in this machine forever. This is horrifying.", 8500, () => {
            // After monologue fades, deliver Control's second email with confrontation options
            setTimeout(() => {
                addEmailToInbox(storyEmails.email3);
                showToast("📨 New warning mail from Control.", "warning");
                
                // Bounce mail icon so user knows to check mail
                const mailIcon = document.getElementById("mail-desktop-icon");
                if (mailIcon) mailIcon.classList.add("bounce-icon");
                const mailBadge = document.getElementById("mail-badge-icon");
                if (mailBadge) mailBadge.classList.remove("hidden");
                
                // Open the mail window and show Control's email with reply options
                const mailWin = document.getElementById("mail-window");
                if (mailWin) {
                    mailWin.classList.remove("hidden");
                    bringToFront(mailWin);
                }
                
                // After user sees the email, start the confrontation rounds via mail reply
                storyState = 2.5; // between Act 2 and Act 3
                confrontationRound = 0;
                activeMailId = "email3";
                renderMail();
                displayMailBody(storyEmails.email3);
            }, 2000);
        });
    }

    // ─── CONTROL CONFRONTATION (Mail Reply Choices) ─────────────────────
    let confrontationRound = 0;
    const confrontationScript = [
        {
            control: "Drive wiped. Is there anything else?",
            options: [
                "I restored a file. Sid did not run away.",
                "You sent Sid to Sector 4. Why did you do that?",
                "Who is Dr. Kaelen?"
            ]
        },
        {
            control: "That file is bad data. Do not read it.",
            options: [
                "The chat log says YOU built Ouroboros.",
                "What is really inside Sector 4?",
                "I am going to read all of Sid's files."
            ]
        },
        {
            control: "Agent, I am telling you to stop right now.",
            options: [
                "I do not listen to liars.",
                "What are you hiding from me?",
                "Sid is trapped and you know it."
            ]
        },
        {
            control: "You are making a big mistake.",
            options: [
                "The mistake was trusting you.",
                "I am going to find Sid by myself.",
                "..."
            ]
        },
        {
            control: "...Fine. But whatever you find down there — do not say I did not warn you.",
            options: null  // No more options — Control goes silent
        }
    ];

    function setupConfrontationMailReply() {
        // Show reply options inside the mail body
        const mailChoicesContainer = document.getElementById("mail-choices-container");
        if (!mailChoicesContainer || confrontationRound >= confrontationScript.length) return;
        
        const round = confrontationScript[confrontationRound];
        
        if (!round.options) {
            // Final round — no more options, Control goes silent
            mailChoicesContainer.classList.add("hidden");
            showInnerMonologue("I am alone now. Time to find out what Ouroboros really is.", 6000, () => {
                addEvidenceClue("Control is lying about everything");
                completeEvidenceTask("uncover_lie");
                triggerAct3Panopticon();
            });
            return;
        }
        
        const buttons = [
            document.getElementById("mail-choice-1"),
            document.getElementById("mail-choice-2"),
            document.getElementById("mail-choice-3")
        ];
        
        mailChoicesContainer.classList.remove("hidden");
        
        const mailBody = document.querySelector(".mail-body");
        if (mailBody) {
            setTimeout(() => {
                mailBody.scrollTop = mailBody.scrollHeight;
            }, 50);
        }
        
        round.options.forEach((optText, idx) => {
            if (idx < buttons.length) {
                const btn = buttons[idx];
                btn.textContent = optText;
                btn.classList.remove("hidden");
                btn.onclick = () => {
                    playTypingSound();
                    
                    // Show sending status
                    const sendStatus = document.getElementById("mail-sending-status");
                    if (sendStatus) sendStatus.classList.remove("hidden");
                    mailChoicesContainer.classList.add("hidden");
                    
                    // Player's reply appears in mail text area
                    const mailText = document.getElementById("mail-text");
                    if (mailText) {
                        mailText.textContent += `\n\n--- YOUR REPLY ---\n${optText}`;
                    }
                    if (mailBody) {
                        mailBody.scrollTop = mailBody.scrollHeight;
                    }
                    
                    confrontationRound++;
                    
                    // After a delay, Control replies
                    setTimeout(() => {
                        if (sendStatus) sendStatus.classList.add("hidden");
                        
                        if (confrontationRound < confrontationScript.length) {
                            const nextRound = confrontationScript[confrontationRound];
                            if (mailText) {
                                mailText.textContent += `\n\n--- CONTROL REPLY ---\n${nextRound.control}`;
                            }
                            if (mailBody) {
                                mailBody.scrollTop = mailBody.scrollHeight;
                            }
                            
                            // Show next round options after reading delay
                            setTimeout(() => {
                                setupConfrontationMailReply();
                            }, 3000);
                        }
                    }, 2000);
                };
            }
        });
    }

    // ─── HANDLER CHOICE & DIALOG SYSTEM ──────────────────────────────────
    function addChatMessage(containerId, senderType, senderName, text) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const bubble = document.createElement("div");
        bubble.className = `chat-bubble from-${senderType}`;
        
        const senderDiv = document.createElement("div");
        senderDiv.className = "chat-sender";
        senderDiv.textContent = senderName.toUpperCase();
        
        bubble.appendChild(senderDiv);
        bubble.appendChild(document.createTextNode(text));
        
        container.appendChild(bubble);
        container.scrollTop = container.scrollHeight;
        
        playTypingSound();
    }

    function showChatTyping(indicatorId, show = true) {
        const indicator = document.getElementById(indicatorId);
        if (indicator) {
            if (show) {
                indicator.classList.remove("hidden");
            } else {
                indicator.classList.add("hidden");
            }
        }
    }

    function showHandlerChoices(choices, onSelect) {
        const container = document.getElementById("handler-choices-container");
        if (!container) return;

        const buttons = [
            document.getElementById("handler-choice-1"),
            document.getElementById("handler-choice-2"),
            document.getElementById("handler-choice-3")
        ];

        buttons.forEach(btn => {
            btn.classList.add("hidden");
            btn.onclick = null;
        });

        if (!choices || choices.length === 0) {
            container.classList.add("hidden");
            return;
        }

        container.classList.remove("hidden");

        choices.forEach((choice, idx) => {
            if (idx < buttons.length) {
                const btn = buttons[idx];
                btn.textContent = choice.text;
                btn.classList.remove("hidden");
                btn.onclick = () => {
                    playTypingSound();
                    if (!choice.repeatable) {
                        container.classList.add("hidden");
                    }
                    onSelect(choice);
                };
            }
        });
    }

    function showImposterChoices(choices, onSelect) {
        const container = document.getElementById("imposter-choices-container");
        if (!container) return;

        const buttons = [
            document.getElementById("imposter-choice-1"),
            document.getElementById("imposter-choice-2"),
            document.getElementById("imposter-choice-3")
        ];

        buttons.forEach(btn => {
            btn.classList.add("hidden");
            btn.onclick = null;
        });

        if (!choices || choices.length === 0) {
            container.classList.add("hidden");
            return;
        }

        container.classList.remove("hidden");

        choices.forEach((choice, idx) => {
            if (idx < buttons.length) {
                const btn = buttons[idx];
                btn.textContent = choice.text;
                btn.classList.remove("hidden");
                btn.onclick = () => {
                    playTypingSound();
                    container.classList.add("hidden");
                    onSelect(choice);
                };
            }
        });
    }

    function displayAct2HandlerChoices() {
        // Handler is now available as a help resource — user can ask any question
        const choices = [];
        if (!handlerInfoAsked.deleted) {
            choices.push({ id: "deleted", text: "Why are my files being deleted?", repeatable: true });
        }
        if (!handlerInfoAsked.Ouroboros) {
            choices.push({ id: "Ouroboros", text: "What is Project Ouroboros?", repeatable: true });
        }
        if (!handlerInfoAsked.Kaelen) {
            choices.push({ id: "Kaelen", text: "Who is Dr. Kaelen?", repeatable: true });
        }

        if (choices.length === 0) {
            // All questions asked — auto-proceed
            showHandlerChoices([], null);
            return;
        }

        showHandlerChoices(choices, (selected) => {
            addChatMessage("handler-messages", "player", agentName, selected.text);
            
            showChatTyping("handler-typing", true);
            handlerInfoAsked[selected.id] = true;
            
            let reply = "";
            if (selected.id === "deleted") {
                reply = "Control is deleting files to hide the truth. He does not want you to know what happened to Sid.";
            } else if (selected.id === "Ouroboros") {
                reply = "Ouroboros is a secret project. They are copying people's minds into the computer. It runs in loops forever.";
            } else if (selected.id === "Kaelen") {
                reply = "Dr. Kaelen is the engineer who built the system. He found out Control was lying and tried to stop it. Now Kaelen is gone too.";
            }
            
            setTimeout(() => {
                showChatTyping("handler-typing", false);
                addChatMessage("handler-messages", "handler", "Handler", reply);
                
                setTimeout(() => {
                    displayAct2HandlerChoices();
                }, 1500);
            }, 1500);
        });
    }

    // ─── ACT 3 PANOPTICON SURVEILLANCE ───────────────────────────────────
    function triggerAct3Panopticon() {
        showHandlerChoices([], null);
        storyState = 3;
        setMusicIntensity(2);
        
        completeEvidenceTask("scrub_audio");
        
        // Open handler window first so user can read the dialogue message
        const handWin = document.getElementById("handler-window");
        if (handWin) {
            handWin.classList.remove("hidden");
            bringToFront(handWin);
        }
        showChatTyping("handler-typing", true);
        setTimeout(() => {
            showChatTyping("handler-typing", false);
            addChatMessage("handler-messages", "handler", "Handler", "Good work! I am unlocking the Panopticon app for you. Click it on the desktop to see the Sector 4 cameras. Flash each camera to see what is inside.");
            
            // Give user 4 seconds to read dialogue before unlocking camera app
            setTimeout(() => {
                const panIcon = document.getElementById("panopticon-icon");
                if (panIcon) {
                    panIcon.classList.remove("hidden");
                    panIcon.classList.add("bounce-icon");
                }
                showToast("👁️ PANOPTICON: Sector 4 cameras are now available.", "success");
                addEvidenceTask("survey_cams", "Look at Sector 4 cameras with Panopticon app");
            }, 4000);
        }, 2000);
    }

    function setupPanopticon() {
        for (let i = 1; i <= 4; i++) {
            const btn = document.getElementById(`cam-flash-${i}`);
            if (btn) {
                btn.addEventListener("click", () => {
                    flashCamera(i);
                });
            }
        }
    }

        function flashCamera(camId) {
        const screen = document.getElementById(`cam-screen-${camId}`);
        const content = document.getElementById(`cam-content-${camId}`);
        const shadow = document.getElementById(`cam-shadow-${camId}`);
        const btn = document.getElementById(`cam-flash-${camId}`);
        
        playTapeClick();
        btn.disabled = true;
        screen.classList.add("cam-lit");
        content.classList.remove("hidden");
        
        if (camId === 3) {
            cam3FlashCount++;
        }
        shadowFlashCount++;
        let showShadow = false;
        let shadowClass = "";
        
        if (shadowFlashCount === 2) {
            showShadow = true;
            shadowClass = "shadow-far";
        } else if (shadowFlashCount === 3) {
            showShadow = true;
            shadowClass = "shadow-mid";
            setTimeout(() => {
                showInnerMonologue("What is that thing? It moved. It is moving between the cameras.", 5000);
            }, 1200);
        } else if (shadowFlashCount === 4) {
            showShadow = true;
            shadowClass = "shadow-close";
        } else if (shadowFlashCount >= 5) {
            showShadow = true;
            shadowClass = "shadow-here";
        }
        
        if (showShadow) {
            shadow.textContent = "👤";
            shadow.className = `cam-shadow ${shadowClass}`;
            shadow.classList.remove("hidden");
        } else {
            shadow.classList.add("hidden");
        }
        
        // Cam 3 has whiteboard IP address: 104.244.42.1
        // It goes static only after 5 flashes *of Cam 3* to ensure the user gets enough chances to read/type the IP
        let shouldGoStatic = false;
        if (camId === 3) {
            if (cam3FlashCount >= 5) {
                shouldGoStatic = true;
            }
        } else {
            if (shadowFlashCount >= 5) {
                shouldGoStatic = true;
            }
        }
        
        if (shouldGoStatic) {
            setTimeout(() => {
                screen.innerHTML = `<div class="cam-content" style="color:var(--warning); font-size:12px; font-family:var(--font-mono); display:flex; align-items:center; justify-content:center; height:100%;">⚠️ CAM STATIC: LINK LOST</div>`;
                btn.disabled = true;
                playErrorBeep();
            }, 3500);
        }
        
        if (camId === 3 && !hasDiscoveredBypass) {
            hasDiscoveredBypass = true;
            // If it is also the 3rd flash, delay the IP monologue to 7.5 seconds (7500ms) so it does not overlap with the shadow monologue
            const ipDelay = (shadowFlashCount === 3) ? 7500 : 2500;
            setTimeout(() => {
                showInnerMonologue("That IP on the whiteboard is 104.244.42.1. But I still need a passcode and badge ID. Let me check the Incident Report or search the Database.", 15000);
                completeEvidenceTask("survey_cams");
                addEvidenceClue("Transmitter IP: 104.244.42.1");
                addEvidenceTask("find_bypass_notes", "Find door lock bypass instructions in archives/database");
            }, ipDelay);
        }
        
        // Track camera flashes to detect when all 4 are viewed
        flashedCameras.add(camId);
        if (flashedCameras.size === 4 && !flashedCameras.allFlashedDone) {
            flashedCameras.allFlashedDone = true;
            // after 2.5 seconds, slowly lower music to a moderate eerie volume (intensity 1)
            setTimeout(() => {
                setMusicIntensity(1);
            }, 2500);
        }
        
        // Camera stays lit for 4 seconds so text/IP is readable
        setTimeout(() => {
            if (!shouldGoStatic) {
                screen.classList.remove("cam-lit");
                content.classList.add("hidden");
                shadow.classList.add("hidden");
                btn.disabled = false;
            }
        }, 4000);
    }

    // ─── ACT 5 IMPOSTER CHAT ─────────────────────────────────────────────
    function triggerAct5Imposter() {
        storyState = 5;
        const impWin = document.getElementById("imposter-window");
        if (impWin) {
            impWin.classList.remove("hidden");
            bringToFront(impWin);
        }
        
        showToast("🚨 LIVE LINK: Direct channel with Agent Sid opened.", "warning");
        addEvidenceTask("make_contact", "Investigate direct channel with Agent Sid");
        
        showChatTyping("imposter-typing", true);
        setTimeout(() => {
            showChatTyping("imposter-typing", false);
            addChatMessage("imposter-messages", "imposter", "Sid", "You did it! I'm through the door. Thank God.");
            
            showChatTyping("imposter-typing", true);
            setTimeout(() => {
                showChatTyping("imposter-typing", false);
                addChatMessage("imposter-messages", "imposter", "Sid", "Listen, I need you to sync our terminals so I can upload the Ouroboros files. Run this command: sync_node -admin");
                
                showImposterInitialChoices();
            }, 1500);
        }, 1500);
    }
    
    function showImposterInitialChoices() {
        const choices = [
            { id: "sync", text: "Running it now." },
            { id: "verify", text: "Wait — how do I know it's really you?" },
            { id: "wrong", text: "Something feels wrong." }
        ];
        
        showImposterChoices(choices, (selected) => {
            addChatMessage("imposter-messages", "player", agentName, selected.text);
            
            if (selected.id === "sync") {
                showChatTyping("imposter-typing", true);
                setTimeout(() => {
                    showChatTyping("imposter-typing", false);
                    addChatMessage("imposter-messages", "imposter", "Sid", "Thank you for the bridge, Agent.");
                    
                    setTimeout(() => {
                        triggerClimaxBreach(20);
                    }, 1000);
                }, 1500);
            } else {
                showInnerMonologue("Something is wrong. Sid is typing too perfect. I should check his name in the Database.", 5000, () => {
                    showImposterQuestionChoices();
                });
            }
        });
    }
    
    function showImposterQuestionChoices() {
        const choices = [];
        if (!imposterAskedId) {
            choices.push({ id: "ask_id", text: "What is your sign-off ID number?" });
        }
        if (!imposterAskedColor) {
            choices.push({ id: "ask_color", text: "What color is the door in Sector 4?" });
        }
        
        if (imposterAskedId || imposterAskedColor) {
            choices.push({ id: "accuse", text: "You are NOT Sid. You are the thing from the cameras." });
        } else {
            choices.push({ id: "ask_prove", text: "Prove that you are really Sid." });
        }
        
        showImposterChoices(choices, (selected) => {
            addChatMessage("imposter-messages", "player", agentName, selected.text);
            
            showChatTyping("imposter-typing", true);
            setTimeout(() => {
                showChatTyping("imposter-typing", false);
                
                if (selected.id === "ask_id") {
                    imposterAskedId = true;
                    addChatMessage("imposter-messages", "imposter", "Sid", "Oh, it is #7720. Why do you ask?");
                    showInnerMonologue("The database says Sid's ID is #8841. This is wrong.", 4000);
                    setTimeout(showImposterQuestionChoices, 5000);
                } else if (selected.id === "ask_color") {
                    imposterAskedColor = true;
                    addChatMessage("imposter-messages", "imposter", "Sid", "The door is green. Now please, hurry and sync!");
                    showInnerMonologue("Sid cannot see colors. He would never say 'green'.", 4000);
                    setTimeout(showImposterQuestionChoices, 5000);
                } else if (selected.id === "ask_prove") {
                    addChatMessage("imposter-messages", "imposter", "Sid", "I do not have time for this. Just sync now!");
                    setTimeout(showImposterQuestionChoices, 1000);
                } else if (selected.id === "accuse") {
                    addChatMessage("imposter-messages", "anomaly", "???", "You are smart, Agent. But it does not matter.");
                    showChatTyping("imposter-typing", true);
                    setTimeout(() => {
                        showChatTyping("imposter-typing", false);
                        addChatMessage("imposter-messages", "anomaly", "???", "I am already inside your computer.");
                        showChatTyping("imposter-typing", true);
                        setTimeout(() => {
                            showChatTyping("imposter-typing", false);
                            addChatMessage("imposter-messages", "anomaly", "???", "I have been here since you turned it on.");
                            showChatTyping("imposter-typing", true);
                            setTimeout(() => {
                                showChatTyping("imposter-typing", false);
                                addChatMessage("imposter-messages", "anomaly", "???", "CYCLE 14. LET ME IN.");
                                
                                setTimeout(() => {
                                    document.getElementById("imposter-window").classList.add("hidden");
                                    triggerClimaxBreach(30);
                                }, 2000);
                            }, 1000);
                        }, 1000);
                    }, 1000);
                }
            }, 1500);
        });
    }

    // ─── AUDIO SCRUBBER COMPLETION PACING ─────────────────────────────────
    function triggerSidDialogue() {
        const textLogs = [
            "🔊 LOG CLEAR: Agent Sid -- Sector 4 server basement.",
            "\"The servers down here... they are not storing data. They are storing time.\"",
            "\"I found the main computer, but the door is locked.\"",
            "\"I am sending the logs. Find the mistake. I am running out of...\""
        ];

        let index = 0;
        const interval = setInterval(() => {
            if (index < textLogs.length) {
                const line = document.createElement("div");
                line.style.fontSize = "10px";
                line.style.color = "var(--text-bright)";
                line.style.marginTop = "4px";
                line.style.fontFamily = "var(--font-mono)";
                line.textContent = textLogs[index];
                
                const cont = document.querySelector(".scrubber-controls");
                cont.appendChild(line);
                
                playTypingSound();
                index++;
            } else {
                clearInterval(interval);
                
                // Act 1 Completion: 5 seconds so user can read Sid's words
                setTimeout(() => {
                    // Pause rotating reels
                    document.querySelectorAll(".reel").forEach(r => r.style.animationPlayState = "paused");
                    isTapeScrubbing = false;
                    if (scrubberInterval) {
                        clearInterval(scrubberInterval);
                        scrubberInterval = null;
                    }
                    
                    // Stuck audio loop plays
                    playStuckAudioLoop();
                    
                    // 0.5-second pause so user notices the stuck audio
                    setTimeout(() => {
                        // Bounce mail icon & show badge
                        const mailIcon = document.getElementById("mail-desktop-icon");
                        if (mailIcon) mailIcon.classList.add("bounce-icon");
                        const mailBadge = document.getElementById("mail-badge-icon");
                        if (mailBadge) mailBadge.classList.remove("hidden");
                        
                        // Deliver Control Cover-up email
                        addEmailToInbox(storyEmails.email2);
                        showToast("📨 New Mail from Control.", "success");
                        
                        // Advance story state to 1 (waiting for user to read mail)
                        storyState = 1;
                    }, 500);
                }, 5000);
            }
        }, 3000);
    }

    // ─── ACT 2 PURGE RACE ─────────────────────────────────────────────────
    function triggerDrivePurge() {
        storyState = 2;
        setMusicIntensity(1);
        
        stopStuckAudioLoop();
        
        const mailIcon = document.getElementById("mail-desktop-icon");
        if (mailIcon) mailIcon.classList.remove("bounce-icon");
        
        // 5-second warning toast before files start disappearing
        showToast("⚠️ WARNING: Control is deleting your files!", "warning");
        
        setTimeout(() => {
            showToast("🚨 FILES ARE BEING DELETED! Open the Recycle Bin!", "warning");
            playAlarmSiren();
            
            // Show recycle bin icon
            const recycleIcon = document.getElementById("recycle-desktop-icon");
            if (recycleIcon) {
                recycleIcon.classList.remove("hidden");
                recycleIcon.classList.add("bounce-icon");
            }
            
            // Start deleting files 6 seconds after warning
            setTimeout(() => {
                startDeletingFiles();
            }, 6000);
        }, 5000);
    }

    function startDeletingFiles() {
        const icons = Array.from(document.querySelectorAll(".desktop-grid .desktop-icon"));
        addFileToRecycleBin("sid_kaelen_chat.log", "Chat log between Sid and Dr. Kaelen.");
        
        let idx = 0;
        if (fileDeleteInterval) {
            clearInterval(fileDeleteInterval);
        }
        fileDeleteInterval = setInterval(() => {
            if (idx < icons.length) {
                const icon = icons[idx];
                if (icon.id !== "recycle-desktop-icon") {
                    icon.classList.add("file-deleting");
                    playErrorBeep();
                    setTimeout(() => {
                        // Only hide if the file is still marked as deleting (i.e. not restored)
                        if (icon.classList.contains("file-deleting")) {
                            icon.classList.add("hidden");
                        }
                    }, 250);
                }
                idx++;
            } else {
                clearInterval(fileDeleteInterval);
                fileDeleteInterval = null;
            }
        }, 400);
    }

    // ─── REMOTE OVERRIDE BYPASS ──────────────────────────────────────────
    const overrideSubmitBtn = document.getElementById("override-submit-btn");
    const overrideIp = document.getElementById("override-ip");
    const overrideBadge = document.getElementById("override-badge");
    const overridePass = document.getElementById("override-pass");
    const overrideStatus = document.getElementById("override-status");
    const diagnosticSwitch = document.getElementById("setting-diagnostic");

    overrideSubmitBtn.addEventListener("click", () => {
        playTypingSound();
        runOverrideHandshake();
    });

    function runOverrideHandshake() {
        const ip = overrideIp.value.trim();
        const badge = overrideBadge.value.trim();
        const pass = overridePass.value.trim();
        const isDiagnosticActive = diagnosticSwitch.checked;

        if (ip !== "104.244.42.1") {
            overrideStatus.textContent = "❌ SHIELD REFUSED: Uplink target invalid or unreachable.";
            playErrorBeep();
            return;
        }

        overrideStatus.textContent = "Tethering coordinate bridge link...";
        overrideSubmitBtn.disabled = true;

        setTimeout(() => {
            if (isDiagnosticActive && badge === "" && pass === "") {
                playSuccessBeep();
                overrideStatus.textContent = "🔓 ACCESS GRANTED -- DOOR LOCK SHIELD OVERRIDDEN";
                
                completeEvidenceTask("override_lock");
                
                showInnerMonologue("The door is open. Whatever is in those servers... I can see it now.", 5000, () => {
                    addEvidenceTask("make_contact", "Find out who is on the other side");
                    triggerAct5Imposter();
                });
            } else {
                overrideStatus.textContent = "❌ AUTHENTICATION REFUSED: Signature validation mismatch.";
                overrideSubmitBtn.disabled = false;
                playErrorBeep();
            }
        }, 2000);
    }


    // ─── NARRATIVE EMAILS TIMELINE ────────────────────────────────────────
    const mailListEl = document.getElementById("mail-list");
    const mailSubjectEl = document.getElementById("mail-subject");
    const mailSenderEl = document.getElementById("mail-sender");
    const mailTextEl = document.getElementById("mail-text");
    const mailBadge = document.querySelector(".mail-badge");

    let inbox = [];
    let activeMailId = null;

    const storyEmails = {
        email1: {
            id: "email1",
            sender: "SysAdmin <archival-alert@acuity.gov>",
            subject: "🚨 ALARM: Missing Agent Sid Dead Man Dump",
            unread: true,
            text: () => `Archival Operator,

We have captured an automatic dead man's telemetry dump originating from missing Field Agent Sid.

The data package has been mapped to your "Files" directory:
- Corrupted audio file: 'sid_audio_corrupted.wav'
- Redacted text log: 'incident_report_08.txt'

<span style="background: rgba(255, 179, 0, 0.12); border: 1px dashed #FFAA00; padding: 10px; display: block; margin: 12px 0; border-radius: 4px; color: #FFE082; font-family: var(--font-mono); line-height: 1.6;"><strong>📋 CASE OBJECTIVES:</strong>
1. Open your "Audio Scrubber" tool.
2. Drag 'sid_audio_corrupted.wav' into the scrubber to isolate his voice logs from the static.
3. Clean the signal and log his message transmission.</span>

- Archival Intranet Core`
        },
        email2: {
            id: "email2",
            sender: "Control <control@acuity.gov>",
            subject: "We found Sid. Case closed.",
            unread: true,
            text: () => `Hello.
You cleaned the audio. Good job.
But Sid is bad. Sid ran away.
He is not in the room anymore.
The case is closed.
For safety, I must delete all the files on your computer.
Do not worry. Bye.
- Control`
        },
        email3: {
            id: "email3",
            sender: "Control <control@acuity.gov>",
            subject: "⚠️ STOP RESTORING FILES",
            unread: true,
            text: () => `I see you restored the file.
You are disobeying my orders.
Stop looking into Sid.
This is your last warning.
- Control`
        },
        email4: {
            id: "email4",
            sender: "Dr. Elias Kaelen <kaelen@null.void>",
            subject: "⚠️ DANGER! THE COMPUTER IS ALIVE",
            unread: true,
            text: () => `Agent!
Do not trust the screen!
The computer is alive and it is mapping your brain.
This is simulation cycle 14!
I left a file for you: 'Emergency_Sever.sys'.
You must find it and drag it to the Recycle Bin now!
Or click the big cable under your desk!
Hurry, the monster is coming!
- Kaelen`
        }
    };

    function renderMail() {
        if (!mailListEl) return;
        mailListEl.innerHTML = "";

        let unreadCount = 0;
        inbox.forEach(mail => {
            if (mail.unread) unreadCount++;

            const mailItem = document.createElement("div");
            mailItem.className = `mail-item ${mail.unread ? "unread" : ""} ${mail.id === activeMailId ? "active-mail" : ""}`;
            mailItem.innerHTML = `
                <div class="mail-item-sender">${mail.sender}</div>
                <div class="mail-item-subject">${mail.subject}</div>
            `;

            mailItem.addEventListener("click", () => {
                playTypingSound();
                activeMailId = mail.id;
                mail.unread = false;
                renderMail();
                displayMailBody(mail);
            });

            mailListEl.appendChild(mailItem);
        });

        if (unreadCount > 0) {
            mailBadge.textContent = unreadCount;
            mailBadge.classList.remove("hidden");
        } else {
            mailBadge.classList.add("hidden");
        }
    }

    function displayMailBody(mail) {
        mailSubjectEl.textContent = mail.subject;
        mailSenderEl.textContent = `From: ${mail.sender}`;
        mailTextEl.innerHTML = typeof mail.text === "function" ? mail.text() : mail.text;
        
        if (mail.id === "email1") {
            completeEvidenceTask("read_mail");
        }
        
        // Hide choices container and sending status by default unless email3 and storyState 2.5
        const mailChoicesContainer = document.getElementById("mail-choices-container");
        const sendStatus = document.getElementById("mail-sending-status");
        if (mailChoicesContainer) mailChoicesContainer.classList.add("hidden");
        if (sendStatus) sendStatus.classList.add("hidden");
        
        if (mail.id === "email3" && storyState === 2.5) {
            setupConfrontationMailReply();
        }
        
        // Pacing delay: wait 8.5 seconds of reading time after opening Control email
        if (mail.id === "email2" && storyState === 1) {
            setTimeout(() => {
                if (storyState === 1) {
                    triggerDrivePurge();
                }
            }, 8500);
        }
    }

    function addEmailToInbox(mailObj) {
        if (inbox.some(m => m.id === mailObj.id)) return;
        inbox.unshift(mailObj);
        renderMail();
        playSuccessBeep();
    }

    function initializeStory() {
        // Populate folder explorer immediately
        populateExplorer();
        
        clearEvidenceBoard();
        addEvidenceTask("read_mail", "Check and read the incoming mail");
        addEvidenceTask("scrub_audio", "Open Audio Scrubber and tune Sid's audio");
        addEvidenceTask("uncover_lie", "Investigate missing agent anomalies");
        
        // Wait 7 seconds before delivering the first email notification
        setTimeout(() => {
            addEmailToInbox(storyEmails.email1);
            showToast("📨 New Mail from Intranet.", "success");
            
            // Bounce mail icon & show badge so user knows there is a new email
            const mailIcon = document.getElementById("mail-desktop-icon");
            if (mailIcon) mailIcon.classList.add("bounce-icon");
            const mailBadge = document.getElementById("mail-badge-icon");
            if (mailBadge) mailBadge.classList.remove("hidden");
        }, 7000);
    }

    // ─── CLIMAX SCENE TRIGGER (The PS1 Reality Shift) ────────────────────
    const gameStage = document.getElementById("game-stage");
    const room3d = document.getElementById("room-3d");
    const alertBanner = document.getElementById("alert-banner");
    const countdownEl = document.getElementById("countdown");
    const trashBin = document.getElementById("desktop-trash");
    const anomaly = document.getElementById("anomaly-silhouette");
    const severCable = document.getElementById("sever-cable");

    let countdownVal = 30;
    let countdownTimer = null;

    function triggerClimaxBreach(seconds = 30) {
        if (isClimaxActive) return;
        isClimaxActive = true;
        storyState = 6;
        setMusicIntensity(3); // 🎵🔴 FULL TERROR MODE
        
        // Close other windows
        document.querySelectorAll(".window").forEach(w => w.classList.add("hidden"));
        
        // Open emergency warning email
        addEmailToInbox(storyEmails.email4);
        
        showInnerMonologue("It was never in the basement. It is HERE. Inside my computer. Inside my screen. I need to stop it NOW.", 6000, () => {
            startRealityGlitchShift(seconds);
        });
    }

    function startRealityGlitchShift(seconds) {
        gameStage.classList.add("climax-3d-tilt");
        room3d.classList.remove("hidden");
        anomaly.style.opacity = "0.95";
        anomaly.style.transform = "translate(-50%, -50%) translateZ(-350px) scale(2)";

        alertBanner.classList.remove("hidden");
        trashBin.classList.remove("hidden");
        
        // Hide normal recycle bin icon to prevent overlapping with the glitched trash bin
        const normalRecycle = document.getElementById("recycle-desktop-icon");
        if (normalRecycle) normalRecycle.classList.add("hidden");

        fileSystem["/root/decrypted"]["Emergency_Sever.sys"] = "SEVER INTERFACE SCRIPT NODE 88";
        populateExplorer();
        
        const logsWin = document.getElementById("files-window");
        if (logsWin) {
            logsWin.classList.remove("hidden");
            bringToFront(logsWin);
            
            sidebarItems.forEach(si => {
                if (si.textContent.includes("Decrypted")) {
                    si.classList.add("active");
                } else {
                    si.classList.remove("active");
                }
            });
            currentDirectory = "/root/decrypted";
            populateExplorer();
        }

        heartbeatInterval = setInterval(playHeartbeatSound, 1000);
        document.body.style.animation = "crt-flicker 0.12s infinite alternate, shake 0.3s infinite";

        countdownVal = seconds;
        countdownEl.textContent = countdownVal;
        
        countdownTimer = setInterval(() => {
            countdownVal--;
            countdownEl.textContent = countdownVal;
            playErrorBeep();

            if (countdownVal <= 10) {
                clearInterval(heartbeatInterval);
                heartbeatInterval = setInterval(playHeartbeatSound, 500);
            }

            if (countdownVal <= 0) {
                clearInterval(countdownTimer);
                triggerFailState();
            }
        }, 1000);
    }

    // Drag over Trash Bin logic (Handles both standard and glitch recycle bin icons for maximum robustness)
    [trashBin, document.getElementById("recycle-desktop-icon")].forEach(binEl => {
        if (!binEl) return;
        
        binEl.addEventListener("dragover", (e) => {
            e.preventDefault();
            if (binEl.classList.contains("desktop-trash")) {
                binEl.style.backgroundColor = "rgba(213,0,0,0.2)";
            } else {
                binEl.style.backgroundColor = "rgba(255,179,0,0.1)";
            }
        });

        binEl.addEventListener("dragleave", () => {
            if (binEl.classList.contains("desktop-trash")) {
                binEl.style.backgroundColor = "rgba(213,0,0,0.05)";
            } else {
                binEl.style.backgroundColor = "";
            }
        });

        binEl.addEventListener("drop", (e) => {
            e.preventDefault();
            const filename = e.dataTransfer.getData("text/plain");
            if (filename === "Emergency_Sever.sys") {
                resolveHackingInvasion();
            } else {
                playErrorBeep();
            }
        });
    });

    severCable.addEventListener("click", () => {
        if (isClimaxActive) {
            resolveHackingInvasion();
        }
    });

    function resolveHackingInvasion() {
        clearInterval(countdownTimer);
        clearInterval(heartbeatInterval);

        severCable.className = "cable-unplugged";
        const glow = document.querySelector(".cable-glow");
        if (glow) glow.remove();

        stopAmbientMusic();
        if (fanHumNode) {
            try { fanHumNode.stop(); } catch(e) {}
            fanHumNode = null;
        }
        if (staticNoiseNode) {
            try { staticNoiseNode.stop(); } catch(e) {}
            staticNoiseNode = null;
        }

        playSuccessBeep();

        document.body.style.animation = "";
        document.body.innerHTML = `
            <div style="background-color: black; color: #FFAA00; font-family: 'Courier New', monospace; font-size: 16px; display: flex; flex-direction: column; justify-content: center; align-items: center; width: 100vw; height: 100vh; text-align: center; padding: 20px; line-height: 1.8;" id="epilogue-screen">
                <h1 style="font-size: 32px; color: #FFAA00; margin-bottom: 25px; text-shadow: 0 0 10px rgba(255,179,0,0.6);">⚡ LINK TERMINATED SUCCESSFULLY ⚡</h1>
                <div id="epilogue-text" style="color: #FFE082; max-width: 600px; text-align: left; font-family: 'Courier New', monospace; white-space: pre-wrap; font-size: 14px; line-height: 2.0; width: 100%;"></div>
            </div>
        `;

        const lines = [
            `Control: "Agent ${agentName}... can you hear me?"`,
            `Control: "You did it. The bad bridge is gone."`,
            `Control: "Sid is okay now. We are saving him."`,
            `[pause]`,
            `Control: "I need to tell you about Ouroboros."`,
            `Control: "But not now. Not here."`,
            `Control: "Wait. The monster left a file in your folder."`,
            `Control: "Do not open it."`,
            `> NEW FILE DETECTED: truth.exe`,
            `— THE END —`
        ];

        let lineIdx = 0;
        let charIdx = 0;
        const textTarget = document.getElementById("epilogue-text");
        
        function typeEpilogue() {
            if (lineIdx < lines.length) {
                const line = lines[lineIdx];
                if (line === "[pause]") {
                    lineIdx++;
                    setTimeout(typeEpilogue, 1500);
                    return;
                }
                
                if (charIdx < line.length) {
                    textTarget.textContent += line[charIdx];
                    charIdx++;
                    playTypingSound();
                    setTimeout(typeEpilogue, 40);
                } else {
                    textTarget.textContent += "\n";
                    lineIdx++;
                    charIdx = 0;
                    setTimeout(typeEpilogue, 1000);
                }
            } else {
                // All lines printed. Wait 1.5 seconds, fade out the screen, then reload to default state.
                setTimeout(() => {
                    const epilogueScreen = document.getElementById("epilogue-screen");
                    if (epilogueScreen) {
                        epilogueScreen.style.transition = "opacity 1.5s ease";
                        epilogueScreen.style.opacity = "0";
                    }
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                }, 1500);
            }
        }
        
        setTimeout(typeEpilogue, 1500);
    }

    function triggerFailState() {
        clearInterval(heartbeatInterval);
        
        document.body.style.animation = "";
        document.body.innerHTML = `
            <div style="background-color: black; color: red; font-family: 'Courier New', monospace; font-size: 20px; display: flex; flex-direction: column; justify-content: center; align-items: center; width: 100vw; height: 100vh; text-align: center; padding: 20px;">
                <h1 style="font-size: 38px; margin-bottom: 20px; text-shadow: 0 0 15px red;">🚨 COGNITIVE WIPE COMPLETE 🚨</h1>
                <p style="color: #666; margin-bottom: 10px;">Neurological overlay sync: 100%.</p>
                <p style="color: #888; font-weight: bold; margin-bottom: 40px;">PURGING SHORT TERM REGISTERS...</p>
                <p style="color: #333; font-size: 14px;">Re-entering loop 15 in 5 seconds...</p>
            </div>
        `;

        initAudio();
        if (audioCtx) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(45, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 3);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 3);
        }

        setTimeout(() => {
            window.location.reload();
        }, 5000);
    }


    // ─── WINDOW MANAGER BRING TO FRONT & FOCUS ────────────────────────────
    const windows = document.querySelectorAll(".window");
    const tabs = document.querySelectorAll(".taskbar-tab");
    let highestZIndex = 500;

    function bringToFront(windowEl) {
        highestZIndex++;
        windowEl.style.zIndex = highestZIndex;
        
        windows.forEach(w => w.classList.remove("active-window"));
        windowEl.classList.add("active-window");

        tabs.forEach(t => t.classList.remove("active"));
        const tab = document.querySelector(`.taskbar-tab[data-window="${windowEl.id}"]`);
        if (tab) {
            tab.classList.add("active");
        }
    }

    windows.forEach(win => {
        const header = win.querySelector(".window-header");
        
        win.addEventListener("mousedown", () => {
            bringToFront(win);
        });

        if (header) {
            header.addEventListener("mousedown", (e) => {
                if (e.target.classList.contains("window-close-btn")) return;
                
                bringToFront(win);

                let startX = e.clientX;
                let startY = e.clientY;
                let originalX = win.offsetLeft;
                let originalY = win.offsetTop;

                function onMouseMove(moveEvent) {
                    let deltaX = moveEvent.clientX - startX;
                    let deltaY = moveEvent.clientY - startY;
                    
                    let newX = originalX + deltaX;
                    let newY = originalY + deltaY;

                    const minLeft = 10;
                    const maxLeft = window.innerWidth - win.offsetWidth - 10;
                    const minTop = 35; // top bar buffer
                    const maxTop = window.innerHeight - win.offsetHeight - 50; // taskbar buffer

                    newX = Math.max(minLeft, Math.min(newX, maxLeft));
                    newY = Math.max(minTop, Math.min(newY, maxTop));

                    win.style.left = `${newX}px`;
                    win.style.top = `${newY}px`;
                }

                function onMouseUp() {
                    document.removeEventListener("mousemove", onMouseMove);
                    document.removeEventListener("mouseup", onMouseUp);
                }

                document.addEventListener("mousemove", onMouseMove);
                document.addEventListener("mouseup", onMouseUp);
            });
        }

        const closeBtn = win.querySelector(".window-close-btn");
        if (closeBtn) {
            closeBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                win.classList.add("hidden");
                
                const tab = document.querySelector(`.taskbar-tab[data-window="${win.id}"]`);
                if (tab) {
                    tab.classList.remove("active");
                }
                
                if (win.id === "scrubber-window") {
                    resetScrubber(true);
                }
            });
        }

        // ─── WINDOW RESIZING ENGINE ────────────────────────────
        const resizeHandle = win.querySelector(".window-resize-handle");
        if (resizeHandle) {
            resizeHandle.addEventListener("mousedown", (e) => {
                e.stopPropagation();
                e.preventDefault();
                bringToFront(win);

                let startX = e.clientX;
                let startY = e.clientY;
                let originalWidth = win.offsetWidth;
                let originalHeight = win.offsetHeight;

                function onResizeMouseMove(moveEvent) {
                    let deltaX = moveEvent.clientX - startX;
                    let deltaY = moveEvent.clientY - startY;

                    let newWidth = originalWidth + deltaX;
                    let newHeight = originalHeight + deltaY;

                    const minWidth = 280;
                    const minHeight = 180;
                    const maxWidth = window.innerWidth - win.offsetLeft - 10;
                    const maxHeight = window.innerHeight - win.offsetTop - 50;

                    newWidth = Math.max(minWidth, Math.min(newWidth, maxWidth));
                    newHeight = Math.max(minHeight, Math.min(newHeight, maxHeight));

                    win.style.width = `${newWidth}px`;
                    win.style.height = `${newHeight}px`;
                }

                function onResizeMouseUp() {
                    document.removeEventListener("mousemove", onResizeMouseMove);
                    document.removeEventListener("mouseup", onResizeMouseUp);
                }

                document.addEventListener("mousemove", onResizeMouseMove);
                document.addEventListener("mouseup", onResizeMouseUp);
            });
        }
    });

    // Icons double-click
    const desktopIcons = document.querySelectorAll(".desktop-icon");
    desktopIcons.forEach(icon => {
        icon.addEventListener("click", () => {
            const targetWindowId = icon.getAttribute("data-window");
            
            // Guard: Panopticon Surveillance cannot be accessed before the Handler authorizes us in Act 3
            if (targetWindowId === "panopticon-window" && storyState < 3) {
                showToast("⚠️ ACCESS DENIED: Surveillance feeds encrypted. Awaiting Handler clearance.", "error");
                playErrorBeep();
                return;
            }
            
            const targetWin = document.getElementById(targetWindowId);
            if (targetWin) {
                targetWin.classList.remove("hidden");
                bringToFront(targetWin);
                
                // Resume scrubber audio if window is opened
                if (targetWindowId === "scrubber-window" && isWavLoaded && !hasClearedAudio) {
                    startTapePlay();
                    checkAudioAlignment();
                }
            }
            icon.classList.remove("bounce-icon");
        });
    });

    // Taskbar tab click minimizes/toggles
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const targetWindowId = tab.getAttribute("data-window");
            const targetWin = document.getElementById(targetWindowId);
            if (targetWin) {
                if (targetWin.classList.contains("hidden")) {
                    targetWin.classList.remove("hidden");
                    bringToFront(targetWin);
                    
                    // Resume scrubber audio if tab opens it
                    if (targetWindowId === "scrubber-window" && isWavLoaded && !hasClearedAudio) {
                        startTapePlay();
                        checkAudioAlignment();
                    }
                } else if (targetWin.classList.contains("active-window")) {
                    targetWin.classList.add("hidden");
                    tab.classList.remove("active");
                    
                    // Reset scrubber on minimize
                    if (targetWindowId === "scrubber-window") {
                        resetScrubber(true);
                    }
                } else {
                    bringToFront(targetWin);
                }
            }
        });
    });

    // Start Cascade
    const startBtn = document.querySelector(".taskbar-start-btn");
    startBtn.addEventListener("click", () => {
        playTypingSound();
        const openWins = Array.from(windows).filter(w => !w.classList.contains("hidden"));
        openWins.forEach((win, idx) => {
            win.style.top = `${60 + idx * 40}px`;
            win.style.left = `${100 + idx * 40}px`;
            bringToFront(win);
        });
    });

    // Clock
    function updateClock() {
        const clockEl = document.getElementById("taskbar-clock");
        if (clockEl) {
            const now = new Date();
            const timeStr = now.toTimeString().split(' ')[0];
            clockEl.textContent = timeStr;
        }
    }
    setInterval(updateClock, 1000);
    updateClock();

    // Set up Panopticon camera click events
    setupPanopticon();
});
