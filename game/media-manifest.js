// Единый реестр аудио- и видеослотов для будущего отдельного приложения (iOS/Android) и веб-версии.
// Пока external.enabled === false, игра без задержек и 404-ошибок использует встроенную
// мистическую процедурную музыку и звуковые эффекты Web Audio API.
// Чтобы подключить настоящие MP3-треки и MP4-заставки: положите файлы в /audio и /video
// и переключите enabled: true.

export const MEDIA_MANIFEST = {
  externalAudio: {
    enabled: false,
    tracks: {
      castle: '/audio/eidemor-castle.mp3',
      ice: '/audio/eidemor-ice.mp3',
      duel: '/audio/eidemor-duel.mp3',
    },
    sfx: {
      spellCast: '/audio/sfx-spell-cast.mp3',
      shield: '/audio/sfx-shield.mp3',
      parry: '/audio/sfx-parry.mp3',
      hit: '/audio/sfx-hit.mp3',
      clue: '/audio/sfx-clue.mp3',
      victory: '/audio/sfx-victory.mp3',
    },
  },
  // Задел под короткие зацикленные видеосцены в будущей нативной сборке
  sceneVideos: {
    enabled: false,
    clips: {
      castle: '/video/castle-loop.mp4',
      train: '/video/train-loop.mp4',
      portrait: '/video/portrait-mist.mp4',
      duel_hall: '/video/duel-hall-loop.mp4',
    },
  },
};
