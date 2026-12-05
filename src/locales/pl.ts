import type { Locale } from './types';

// Normalizing removes most Polish accents, but "ł" is a letter of its own and stays.
export const pl: Locale = {
  reject: [
    'Odrzuć wszystkie', 'Odrzuć wszystko', 'Odrzuć wszystkie pliki cookie', 'Odrzuć wszystkie pliki cookies',
    'Odrzuć wszystkie cookies', 'Odrzuć pliki cookie', 'Odrzuć pliki cookies', 'Odrzuć cookies',
    'Odrzuć opcjonalne', 'Odrzuć opcjonalne pliki cookie', 'Odrzuć opcjonalne cookies',
    'Kontynuuj bez akceptacji', 'Kontynuuj bez akceptowania',
    'Tylko niezbędne', 'Tylko niezbędne pliki cookie', 'Tylko niezbędne pliki cookies', 'Tylko niezbędne cookies',
    'Zaakceptuj niezbędne', 'Akceptuj tylko niezbędne', 'Zaakceptuj tylko niezbędne', 'Zezwól tylko na niezbędne',
    'Używaj tylko niezbędnych plików cookie', 'Zgadzam się tylko na niezbędne cookie',
  ],
  platformReject: ['Odrzuć', 'Odmów', 'Nie akceptuję'],
  manage: [
    'Zarządzaj opcjami', 'Zarządzaj preferencjami', 'Zarządzaj zgodami', 'Zarządzaj plikami cookie',
    'Zarządzaj plikami cookies', 'Zarządzaj cookies', 'Ustawienia plików cookie', 'Ustawienia plików cookies',
    'Ustawienia cookies', 'Zmień ustawienia cookies', 'Przejdź do ustawień cookie', 'Ustawienia zaawansowane',
    'Ustawienia', 'Preferencje', 'Dostosuj', 'Dostosuj zgody',
  ],
  platformManage: ['Zobacz preferencje', 'Dowiedz się więcej i dostosuj', 'Ustawienia lub odrzuć'],
  moreOptions: ['Więcej opcji'],
  save: [
    'Zapisz preferencje', 'Zapisz moje preferencje', 'Zapisz ustawienia', 'Zapisz wybór', 'Zapisz mój wybór',
    'Zapisz moje wybory', 'Zapisz i wyjdź', 'Potwierdź moje wybory', 'Potwierdź wybór', 'Potwierdź wybory',
    'Zatwierdź wybór', 'Zezwól na wybór', 'Zezwól na wybrane', 'Zgadzam się na wybrane cookie',
    'Zapisz i kontynuuj',
  ],
  dismiss: ['Później', 'Może później', 'Nie teraz', 'Nie dziękuję', 'Nie, dziękuję', 'Odrzuć powiadomienia', 'Zablokuj powiadomienia'],

  cookie: /\b(cookie|ciasteczk)\w*\b/,
  notification: /powiadomien/,
  permission: /zezwol|zezwal|pozwol|zgod|subskry/,

  optOut: /sprzeciw|\bnie (sprzedawaj|udostepniaj|zezwalaj)/,
  nonEssential: /\bnie\W?(sa )?(niezbedn|obowiazkow|konieczn)|\b(inne niz|poza) niezbedn/,
  necessary: /\b(niezbedn|obowiazkow|konieczn)/,
  optional: /reklam|marketing|analityczn|analiz|statysty|wydajnosc|personaliz|funkcjonaln|preferenc|społecznosciow|uzasadnion\w* interes|lokalizac|opcjonaln|doswiadczen|pomiar/,
};
