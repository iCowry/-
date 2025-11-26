import { Injectable, signal, computed } from '@angular/core';
import { en } from '../i18n/en';
import { zh } from '../i18n/zh';

export type Lang = 'en' | 'zh';
type TranslationKeys = keyof typeof en;

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private translations: { [key in Lang]: { [key in TranslationKeys]?: string } } = { en, zh };
  
  currentLang = signal<Lang>(this.getInitialLang());

  private getInitialLang(): Lang {
    const storedLang = localStorage.getItem('debt_app_lang');
    if (storedLang === 'en' || storedLang === 'zh') {
      return storedLang;
    }
    // Default to browser language if available, else 'en'
    const browserLang = navigator.language.split('-')[0];
    return browserLang === 'zh' ? 'zh' : 'en';
  }

  setLang(lang: Lang) {
    this.currentLang.set(lang);
    localStorage.setItem('debt_app_lang', lang);
  }

  translate(key: TranslationKeys) {
    return computed(() => {
      return this.translations[this.currentLang()][key] || this.translations['en'][key] || key;
    });
  }
  
  // A helper to create a dictionary of computed signals for a component
  getTranslator<T extends TranslationKeys>(keys: T[]) {
    const translator: { [key in T]: () => string } = {} as any;
    for (const key of keys) {
        translator[key] = this.translate(key);
    }
    return translator;
  }
}
