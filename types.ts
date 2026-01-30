
export type GameStatus = 'menu' | 'playing_minigame' | 'pinball_intro' | 'playing_pinball' | 'ended';

export type MiniGameType = 'language' | 'age' | 'buttonSize' | 'volume' | null;

export type Language = 'zh-TW' | 'en' | 'zh-CN' | 'ja' | 'emoji';

export interface Translation {
  menu: {
    languageSetting: string;
    ageVerification: string;
    buttonSizeSetting: string;
    volumeSetting: string;
    startGame: string;
    settingComplete: string;
    confirmSettings: string;
    cancel: string;
  };
  languageGame: {
    skip: string;
    retry: string;
    confirm: string;
  };
  ageGame: {
    birthYear: string;
    age: string;
    target: string;
    kids: string;
    adult: string;
    verify: string;
    contentWarning: string;
    flaggedContent: string;
    showContent: string;
    tooOld: string;
    tooYoung: string;
    timePolice: string;
    notSelectElementError: string;
  };
  buttonSizeGame: {
    spin: string;
    width: string;
    retry: string;
    confirm: string;
  };
  volumeGame: {
    confirm: string;
  };
}


export interface CompletionStatus {
  language: boolean;
  age: boolean;
  buttonSize: boolean;
  volume: boolean;
}

export interface Settings {
  currentLanguage: Language;
  targetAge: number;
  buttonWidth: number;
  volume: number;
}

export interface GameProps {
  onComplete: (success: boolean, data?: Partial<Settings>) => void;
  currentSettings: Settings;
  onExit: () => void;
  onUpdateSettings?: (data: Partial<Settings>) => void;
}
