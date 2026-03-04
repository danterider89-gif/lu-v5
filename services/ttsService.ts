
import { ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, TTS_PROVIDER } from '../constants';

const cleanTextForSpeech = (text: string): string => {
    return text
    .replace(/\[MOOD:.*?\]/g, '')
    .replace(/\[STATUS:.*?\]/g, '')
    .replace(/<internal>[\s\S]*?<\/internal>/g, '') 
    .replace(/[*_#`]/g, '') 
    .replace(/https?:\/\/\S+/g, '') 
    .trim();
};

const speakWithBrowser = (text: string): Promise<void> => {
    return new Promise((resolve) => {
        const synth = window.speechSynthesis;
        if (!synth) {
            console.error("Browser does not support TTS");
            resolve();
            return;
        }

        const doSpeak = () => {
            synth.cancel(); 

            const utterance = new SpeechSynthesisUtterance(text);
            const voices = synth.getVoices();
            const esVoices = voices.filter(v => v.lang.toLowerCase().includes('es'));

            // Algoritmo de selección de voz FEMENINA
            // Puntuamos las voces para encontrar la mejor candidata "Lucía-like"
            let bestVoice = null;
            let highestScore = -100;

            esVoices.forEach(voice => {
                let score = 0;
                const name = voice.name.toLowerCase();

                // Bonus por calidad
                if (name.includes('google') && !name.includes('android')) score += 5;
                if (name.includes('premium') || name.includes('natural')) score += 5;
                
                // Bonus por nombres femeninos comunes en TTS
                if (['mónica', 'monica', 'paulina', 'elena', 'laura', 'sabina', 'zira', 'yuri', 'helena', 'karen', 'veena'].some(n => name.includes(n))) {
                    score += 20;
                }
                
                // Bonus explícito si la voz se identifica como femenina
                if (name.includes('female') || name.includes('femenina') || name.includes('mujer')) score += 15;

                // PENALIZACIÓN SEVERA por nombres masculinos
                if (['pablo', 'raul', 'david', 'mark', 'george', 'stefan', 'male', 'hombre', 'masculino', 'unai'].some(n => name.includes(n))) {
                    score -= 50;
                }

                if (score > highestScore) {
                    highestScore = score;
                    bestVoice = voice;
                }
            });

            if (bestVoice) {
                utterance.voice = bestVoice;
                // console.log(`[TTS] Fallback Voice Selected: ${bestVoice.name} (Score: ${highestScore})`);
            } else if (esVoices.length > 0) {
                // Si no encontramos ninguna con buen score, cogemos la primera en español (mejor que nada)
                utterance.voice = esVoices[0];
            }

            utterance.lang = 'es-ES';
            utterance.rate = 1.15; // Velocidad ligeramente rápida (personalidad impaciente)
            utterance.pitch = 1.0; 
            utterance.volume = 1.0;

            utterance.onend = () => resolve();
            utterance.onerror = (e) => {
                console.error("Browser TTS Error", e);
                resolve();
            };

            synth.speak(utterance);
        };

        if (synth.getVoices().length === 0) {
            synth.onvoiceschanged = () => {
                doSpeak();
                synth.onvoiceschanged = null; 
            };
        } else {
            doSpeak();
        }
    });
};

export const speakText = async (text: string): Promise<void> => {
  const cleanText = cleanTextForSpeech(text);
  if (!cleanText) return;

  // Intentar ElevenLabs
  if (TTS_PROVIDER === 'ELEVENLABS' && ELEVENLABS_API_KEY) {
      try {
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVENLABS_VOICE_ID}/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': ELEVENLABS_API_KEY.trim(),
          },
          body: JSON.stringify({
            text: cleanText,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: 0.4,
              similarity_boost: 0.8,
              style: 0.5,
              use_speaker_boost: true
            },
          }),
        });

        if (!response.ok) {
          const status = response.status;
          if (status === 401 || status === 402 || status === 429) {
              console.warn(`[TTS] ElevenLabs Quota/Auth Error (${status}). Switching to Female Fallback.`);
              return speakWithBrowser(cleanText);
          }
          throw new Error(`ElevenLabs status: ${status}`);
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        
        return new Promise((resolve) => {
          audio.onended = () => {
            URL.revokeObjectURL(audioUrl);
            resolve();
          };
          audio.onerror = (e) => {
            console.error("Audio playback error:", e);
            URL.revokeObjectURL(audioUrl);
            resolve();
          };
          audio.play().catch(e => {
            console.error("Play error:", e);
            resolve();
          });
        });

      } catch (error) {
        console.error("TTS Service Failure (Network/API). Switching to Browser Fallback.", error);
        return speakWithBrowser(cleanText);
      }
  }

  return speakWithBrowser(cleanText);
};
