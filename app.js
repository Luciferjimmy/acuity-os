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

    function startAmbientMusic() {
        if (isMusicPlaying) return;
        initAudio();
        if (!audioCtx) return;
        isMusicPlaying = true;

        // Master gain for the entire music bus
        musicMasterGain = audioCtx.createGain();
        musicMasterGain.gain.setValueAtTime(0.0, audioCtx.currentTime);
        musicMasterGain.gain.linearRampToValueAtTime(0.035, audioCtx.currentTime + 3);
        musicMasterGain.connect(audioCtx.destination);

        // --- Dark Drone Pad Layer (stacked detuned saws) ---
        const droneFreqs = [55, 55.3, 82.4, 110]; // A1 with slight detune + E2 + A2
        droneFreqs.forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();

            osc.type = i < 2 ? "sawtooth" : "triangle";
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

            filter.type = "lowpass";
            filter.frequency.setValueAtTime(200, audioCtx.currentTime);
            filter.Q.setValueAtTime(2, audioCtx.currentTime);

            gain.gain.setValueAtTime(i < 2 ? 0.4 : 0.25, audioCtx.currentTime);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(musicMasterGain);
            osc.start();

            musicDroneOscs.push({ osc, gain, filter });
        });

        // --- LFO for slow volume pulsing (breathing effect) ---
        musicLFO = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        musicLFO.type = "sine";
        musicLFO.frequency.setValueAtTime(0.08, audioCtx.currentTime); // Very slow pulse
        lfoGain.gain.setValueAtTime(0.008, audioCtx.currentTime);
        musicLFO.connect(lfoGain);
        lfoGain.connect(musicMasterGain.gain);
        musicLFO.start();

        // --- Random eerie bell pings ---
        scheduleBellPings();
    }

    function scheduleBellPings() {
        if (musicBellInterval) clearInterval(musicBellInterval);

        const getInterval = () => {
            switch (musicIntensity) {
                case 0: return 4000 + Math.random() * 6000;  // 4-10s calm
                case 1: return 3000 + Math.random() * 4000;  // 3-7s moderate
                case 2: return 1500 + Math.random() * 2500;  // 1.5-4s tense
                case 3: return 600 + Math.random() * 1200;   // 0.6-1.8s terror
                default: return 5000;
            }
        };

        const pingOnce = () => {
            if (!isMusicPlaying || !audioCtx) return;
            playEerieBell();
            musicBellInterval = setTimeout(pingOnce, getInterval());
        };
        musicBellInterval = setTimeout(pingOnce, getInterval());
    }

    function playEerieBell() {
        if (!audioCtx) return;

        const time = audioCtx.currentTime;
        // Minor/diminished note pool for dark feel
        const scales = [
            [130.81, 155.56, 185.00, 220.00, 261.63],  // C minor pentatonic low
            [261.63, 311.13, 369.99, 440.00, 523.25],  // C minor pentatonic mid
            [523.25, 622.25, 739.99, 880.00, 1046.50]  // C minor pentatonic high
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
        filter.Q.setValueAtTime(15, time);

        const vol = musicIntensity >= 3 ? 0.06 : (musicIntensity >= 2 ? 0.04 : 0.025);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(vol, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.5);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(musicMasterGain || audioCtx.destination);

        osc.start(time);
        osc.stop(time + 3);
    }

    function setMusicIntensity(level) {
        musicIntensity = level;
        if (!audioCtx || !isMusicPlaying) return;

        const time = audioCtx.currentTime;

        // Scale master volume with intensity
        const volumes = [0.035, 0.055, 0.09, 0.16];
        if (musicMasterGain) {
            musicMasterGain.gain.cancelScheduledValues(time);
            musicMasterGain.gain.linearRampToValueAtTime(volumes[level] || 0.035, time + 1.5);
        }

        // Open filter cutoff wider = darker, more harmonics
        const cutoffs = [200, 400, 800, 1600];
        musicDroneOscs.forEach(d => {
            d.filter.frequency.cancelScheduledValues(time);
            d.filter.frequency.linearRampToValueAtTime(cutoffs[level] || 200, time + 2);
        });

        // LFO speed increases with intensity
        const lfoSpeeds = [0.08, 0.15, 0.35, 0.8];
        if (musicLFO) {
            musicLFO.frequency.cancelScheduledValues(time);
            musicLFO.frequency.linearRampToValueAtTime(lfoSpeeds[level] || 0.08, time + 1);
        }

        // Reschedule bell pings at new rate
        scheduleBellPings();

        // At terror level, add a sub-bass rumble
        if (level >= 3) {
            const rumble = audioCtx.createOscillator();
            const rumbleGain = audioCtx.createGain();
            rumble.type = "sawtooth";
            rumble.frequency.setValueAtTime(30, time);
            rumbleGain.gain.setValueAtTime(0.12, time);
            rumble.connect(rumbleGain);
            rumbleGain.connect(musicMasterGain);
            rumble.start();
            musicDroneOscs.push({ osc: rumble, gain: rumbleGain, filter: null });
        }
    }

    function stopAmbientMusic() {
        isMusicPlaying = false;
        if (musicBellInterval) { clearTimeout(musicBellInterval); musicBellInterval = null; }
        musicDroneOscs.forEach(d => {
            try { d.osc.stop(); } catch(e) {}
        });
        musicDroneOscs = [];
        if (musicLFO) { try { musicLFO.stop(); } catch(e) {} musicLFO = null; }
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
                // Access granted, login successfully
                agentLabel.textContent = `Active operator: ${agentName.toUpperCase()}`;
                
                // Start background loops
                initAudio();
                startEnvironmentHum();
                startScrubberStatic();
                startAmbientMusic(); // 🎵 Begin dark ambient soundtrack

                bootScreen.style.opacity = "0";
                setTimeout(() => {
                    bootScreen.classList.add("hidden");
                    desktopScreen.classList.remove("hidden");
                    initializeStory();
                }, 450);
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
        "/root/decrypted": {}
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
            notes: "Left warning sticky notes regarding the Emergency Sever Cable below the terminal desk."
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

        const isFreqAligned = freqVal >= 40 && freqVal <= 50;
        const isGainAligned = gainVal >= 75 && gainVal <= 85;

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

    function triggerSidDialogue() {
        // Output dialogue text progressively inside the scrubber box
        const textLogs = [
            "🔊 LOG CLEAR: Agent Sid -- Sector 4 server basement.",
            "\"The servers down here... they aren't storing data. They are storing time.\"",
            "\"I found the central node, but the door is locked by a biometric handshake.\"",
            "\"I'm uploading the node's server logs to you. Find the logic gap. I'm running out of...\""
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
                
                // Advance story state: Audio has been scrubbed
                if (storyState === 0) {
                    storyState = 1;
                    setMusicIntensity(1); // 🎵 Raise tension
                    // Deliver database and incident report email
                    setTimeout(() => {
                        addEmailToInbox(storyEmails.email2);
                    }, 2000);
                }
            }
        }, 3000);
    }

    // ─── REMOTE OVERRIDE PORTAL & DIAGNOSTIC MODES ─────────────────────────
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
            // Verify logic exploit criteria
            // Criteria: Diagnostic mode ON, Badge empty, Password empty
            if (isDiagnosticActive && badge === "" && pass === "") {
                playSuccessBeep();
                overrideStatus.textContent = "🔓 ACCESS GRANTED -- CCTV SECURITY BRIDGE ACTIVE";
                
                // Show CCTV camera popup window
                const feedWin = document.getElementById("feed-window");
                if (feedWin) {
                    feedWin.classList.remove("hidden");
                    bringToFront(feedWin);
                }

                // Advance story to override active
                if (storyState === 1) {
                    storyState = 2;
                    setMusicIntensity(2); // 🎵 Tense — getting closer to the truth
                }
            } else {
                overrideStatus.textContent = "❌ AUTHENTICATION REFUSED: Signature validation mismatch.";
                overrideSubmitBtn.disabled = false;
                playErrorBeep();
            }
        }, 2000);
    }

    // CCTV Video tape download click
    const feedTapeRecorder = document.getElementById("feed-tape-recorder");
    
    feedTapeRecorder.addEventListener("click", () => {
        playTapeClick();
        feedTapeRecorder.style.pointerEvents = "none";
        feedTapeRecorder.textContent = "DOWNLOADING...";

        setTimeout(() => {
            feedTapeRecorder.textContent = "DOWNLOAD COMPLETE";
            playSuccessBeep();

            // Populate the decrypted folder with the final tape recording file
            fileSystem["/root/decrypted"]["sid_last_tape.wav"] = "[AUDIO TAPE DATA] - Click to play Final Recording";
            populateExplorer();

            // Flash Logs folder on desktop
            const filesIcon = document.querySelector('.desktop-icon[data-window="files-window"]');
            if (filesIcon) {
                filesIcon.style.animation = "pulse 0.6s infinite alternate";
                setTimeout(() => filesIcon.style.animation = "", 4000);
            }

            // Deliver Kaelen's diagnostic warning
            if (storyState === 2) {
                storyState = 3;
                setMusicIntensity(2); // 🎵 Keep tension high
                addEmailToInbox(storyEmails.email3);
            }
        }, 2500);
    });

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

The data package has been mapped to your "/root" directory:
- Corrupted audio file: 'sid_audio_corrupted.wav'
- Redacted text log: 'incident_report_08.txt'

Your instructions:
1. Open your "Audio Scrubber" tool.
2. Drag 'sid_audio_corrupted.wav' into the scrubber to isolate his voice logs from the static.
3. Clean the signal and log his message transmission.

- Archival Intranet Core`
        },
        email2: {
            id: "email2",
            sender: "SysAdmin <archival-alert@acuity.gov>",
            subject: "🗂️ DIRECTIVE: Database Cross-Reference Active",
            unread: true,
            text: () => `Signal decrypted. Agent Sid's voice logs confirm biometric lock down at the Blackwood Facility.

Your next steps:
1. Open 'incident_report_08.txt' in your logs folder. Use the Decryption Lens tool to sweep and read redacted lines.
2. Search the uncovered codename inside the Central Database App to locate target coordinate IP addresses.
3. Open the "Remote Override" app.
4. Input Kaelen's coordinate IP, find the database door bypass settings, and trigger remote doors.

Keep your link secure. Node fan temperatures are rising.

- Archival Intranet Core`
        },
        email3: {
            id: "email3",
            sender: "Dr. Elias Kaelen <kaelen@null.void>",
            subject: "⚠️ WARNING: SERVER FEEDS SECURED. SHUT IT DOWN!",
            unread: true,
            text: () => `Agent!

If you retrieved the server logs, you've bridged the connection loop. The anomaly is NOT trapped in Sector 4. The anomaly is AcuityOS itself, mapping your brain frequency. This is Sim Cycle 14!

By opening the biometric door override, you've given the neural net construct a physical pathway to your terminal.

I've uploaded the emergency severance script to your Seized Logs:
- 'Emergency_Sever.sys'

He is coming.
He will wipe the loop.

Open your folder Explorer immediately, find 'Emergency_Sever.sys' inside your /decrypted folder, and drag it to the Recycle Bin to sever the interface before he bridges the screen!`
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
        mailTextEl.textContent = typeof mail.text === "function" ? mail.text() : mail.text;
    }

    function addEmailToInbox(mailObj) {
        if (inbox.some(m => m.id === mailObj.id)) return;
        inbox.unshift(mailObj);
        renderMail();
        playSuccessBeep();
    }

    function initializeStory() {
        addEmailToInbox(storyEmails.email1);
        populateExplorer();
        
        setTimeout(() => {
            const mailWin = document.getElementById("mail-window");
            if (mailWin) {
                mailWin.classList.remove("hidden");
                bringToFront(mailWin);
            }
        }, 600);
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
    let isClimaxActive = false;

    // Detect when player clicks on the decrypted sid_last_tape file
    // Let's hook into the file viewer click logic or watch when files are accessed
    const originalOpenFileViewer = openFileViewer;
    openFileViewer = function(filename, content) {
        originalOpenFileViewer(filename, content);
        if (filename === "sid_last_tape.wav") {
            triggerClimaxBreach();
        }
    };

    function triggerClimaxBreach() {
        if (isClimaxActive) return;
        isClimaxActive = true;
        setMusicIntensity(3); // 🎵🔴 FULL TERROR MODE
        
        // Hide file viewer
        viewerWindow.classList.add("hidden");
        
        // Play tape clicks
        playTapeClick();

        // Type out scary typewriter text
        const tapeDialogue = [
            "🔊 TAPE CLEAR: Sid Final Transmission.",
            "\"If you are listening to this... you bypassed the door.\"",
            "\"You're brilliant, but you shouldn't have done that.\"",
            "\"The anomaly wasn't trapped in the server room. It was trapped in the Acuity Lab intranet.\"",
            "\"By opening the door, you just gave it a bridge to your terminal.\"",
            "\"Look behind you.\""
        ];

        let index = 0;
        const dialogueInterval = setInterval(() => {
            if (index < tapeDialogue.length) {
                const line = document.createElement("p");
                line.style.fontSize = "11px";
                line.style.color = "var(--warning)";
                line.style.fontFamily = "var(--font-mono)";
                line.textContent = tapeDialogue[index];
                
                const output = document.createElement("div");
                output.appendChild(line);
                document.body.appendChild(output);
                
                // Absolute position overlay logs
                output.style.position = "absolute";
                output.style.top = `${80 + index * 25}px`;
                output.style.left = "40px";
                output.style.zIndex = "8500";
                
                playErrorBeep();
                index++;
            } else {
                clearInterval(dialogueInterval);
                setTimeout(startRealityGlitchShift, 2000);
            }
        }, 2200);
    }

    function startRealityGlitchShift() {
        // Clean absolute floating logs
        document.querySelectorAll("div[style*='z-index: 8500']").forEach(e => e.remove());

        // 1. Pivot the screen in 3D perspective
        gameStage.classList.add("climax-3d-tilt");

        // 2. Reveal 3D Room and creep anomaly
        room3d.classList.remove("hidden");
        anomaly.style.opacity = "0.95";
        
        // creep silhouette slowly scales larger (approaches operator desk)
        anomaly.style.transform = "translate(-50%, -50%) translateZ(-350px) scale(2)";

        // 3. Display red alert banners and trash bin
        alertBanner.classList.remove("hidden");
        trashBin.classList.remove("hidden");

        // Populate Emergency_Sever.sys file inside decrypted folder
        fileSystem["/root/decrypted"]["Emergency_Sever.sys"] = "SEVER INTERFACE SCRIPT NODE 88";
        populateExplorer();
        // Force open Seized Logs window so they can drag it immediately
        const logsWin = document.getElementById("files-window");
        if (logsWin) {
            logsWin.classList.remove("hidden");
            bringToFront(logsWin);
            
            // Switch sidebar folder selection to decrypted folder dynamically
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

        // 4. Start heartbeat synth timer (pulsing speed)
        heartbeatInterval = setInterval(playHeartbeatSound, 1000);

        // Screen visual shake
        document.body.style.animation = "crt-flicker 0.12s infinite alternate, shake 0.3s infinite";

        countdownVal = 30;
        countdownEl.textContent = countdownVal;
        
        countdownTimer = setInterval(() => {
            countdownVal--;
            countdownEl.textContent = countdownVal;
            playErrorBeep();

            if (countdownVal <= 10) {
                // Heartbeat speeds up in final seconds!
                clearInterval(heartbeatInterval);
                heartbeatInterval = setInterval(playHeartbeatSound, 500);
            }

            if (countdownVal <= 0) {
                clearInterval(countdownTimer);
                triggerFailState();
            }
        }, 1000);
    }

    // Drag over Trash Bin logic
    trashBin.addEventListener("dragover", (e) => {
        e.preventDefault();
        trashBin.style.backgroundColor = "rgba(213,0,0,0.2)";
    });

    trashBin.addEventListener("dragleave", () => {
        trashBin.style.backgroundColor = "rgba(213,0,0,0.05)";
    });

    trashBin.addEventListener("drop", (e) => {
        e.preventDefault();
        const filename = e.dataTransfer.getData("text/plain");
        if (filename === "Emergency_Sever.sys") {
            resolveHackingInvasion();
        } else {
            playErrorBeep();
        }
    });

    // Clicking the physically unplug cable in the 3D space also solves it
    severCable.addEventListener("click", () => {
        if (isClimaxActive) {
            resolveHackingInvasion();
        }
    });

    function resolveHackingInvasion() {
        clearInterval(countdownTimer);
        clearInterval(heartbeatInterval);

        // Unplug physical cable graphic
        severCable.className = "cable-unplugged";
        document.querySelector(".cable-glow").remove();

        // Severe noise hum
        stopAmbientMusic(); // 🎵 Kill all music
        if (fanHumNode) {
            try { fanHumNode.stop(); } catch(e) {}
            fanHumNode = null;
        }
        if (staticNoiseNode) {
            try { staticNoiseNode.stop(); } catch(e) {}
            staticNoiseNode = null;
        }

        playSuccessBeep();

        // Fade to absolute black
        document.body.style.animation = "";
        document.body.innerHTML = `
            <div style="background-color: black; color: #FFAA00; font-family: 'Courier New', monospace; font-size: 16px; display: flex; flex-direction: column; justify-content: center; align-items: center; width: 100vw; height: 100vh; text-align: center; padding: 20px; line-height: 1.8;">
                <h1 style="font-size: 32px; color: #FFAA00; margin-bottom: 25px; text-shadow: 0 0 10px rgba(255,179,0,0.6);">⚡ LINK TERMINATED SUCCESSFULLY ⚡</h1>
                <p style="color: #888;">Hardware connection: UNPLUGGED.</p>
                <p style="color: #888;">Intranet broadcast: DISCONNECTED.</p>
                <p style="color: #FFE082; font-weight: bold; margin-top: 30px;">AcuityOS loop emulations cleared. Operator consciousness recovered.</p>
                <p style="color: #444; font-size: 12px; margin-top: 50px;">Cycle 14 closed. You are free. Open your eyes.</p>
            </div>
        `;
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
            });
        }
    });

    // Icons double-click
    const desktopIcons = document.querySelectorAll(".desktop-icon");
    desktopIcons.forEach(icon => {
        icon.addEventListener("click", () => {
            const targetWindowId = icon.getAttribute("data-window");
            const targetWin = document.getElementById(targetWindowId);
            if (targetWin) {
                targetWin.classList.remove("hidden");
                bringToFront(targetWin);
            }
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
                } else if (targetWin.classList.contains("active-window")) {
                    targetWin.classList.add("hidden");
                    tab.classList.remove("active");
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
});
