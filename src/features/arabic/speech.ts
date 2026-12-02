import { useEffect, useState } from 'react';

/** An Arabic voice of the device, if any (none is downloaded or sent anywhere). */
function findArabicVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  return window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('ar'));
}

export function useArabicVoice() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | undefined>(findArabicVoice);
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const update = () => setVoice(findArabicVoice());
    window.speechSynthesis.addEventListener('voiceschanged', update);
    update();
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update);
  }, []);
  const speak = voice
    ? (text: string) => {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = 0.8;
        window.speechSynthesis.speak(u);
      }
    : undefined;
  return speak;
}
