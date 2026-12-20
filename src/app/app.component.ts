import { OverlayContainer } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  signal,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { MatIcon, MatIconRegistry } from '@angular/material/icon';

import { MatIconAnchor, MatIconButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatToolbar } from '@angular/material/toolbar';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink, RouterOutlet } from '@angular/router';
import { environment } from 'src/environments/environment';

type Theme = 'light' | 'dark' | 'auto';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  host: { '[class]': 'className()' },
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatToolbar,
    MatIconButton,
    MatTooltip,
    MatMenuTrigger,
    MatIcon,
    MatMenu,
    MatMenuItem,
    RouterLink,
    MatIconAnchor,
    RouterOutlet,
  ],
})
export class AppComponent implements OnInit {
  protected readonly className = signal('');

  showRemoteSetting = environment.showRemoteSetting;
  showScheduledJobs = environment.electron;
  protected readonly theme = signal<Theme>('auto');
  languages = [
    {
      display: 'English',
      code: 'en-US',
    },
    {
      display: 'Afrikaans',
      code: 'af',
    },
    {
      display: 'العربية',
      code: 'ar',
    },
    {
      display: 'Català',
      code: 'ca',
    },
    {
      display: 'Čeština',
      code: 'cs',
    },
    {
      display: 'Dansk',
      code: 'da',
    },
    {
      display: 'Deutsch',
      code: 'de-DE',
    },
    {
      display: 'Ελληνικά',
      code: 'el',
    },
    {
      display: 'Español',
      code: 'es-ES',
    },
    {
      display: 'Suomi',
      code: 'fi',
    },
    {
      display: 'Français',
      code: 'fr',
    },
    {
      display: 'עברית',
      code: 'he',
    },
    {
      display: 'Magyar',
      code: 'hu',
    },
    {
      display: 'Italiano',
      code: 'it',
    },
    {
      display: '日本語',
      code: 'ja',
    },
    {
      display: '한국어',
      code: 'ko',
    },
    {
      display: 'Nederlands',
      code: 'nl',
    },
    {
      display: 'Norsk',
      code: 'no',
    },
    {
      display: 'Polski',
      code: 'pl',
    },
    {
      display: 'Português (Brasil)',
      code: 'pt-BR',
    },
    {
      display: 'Português (Portugal)',
      code: 'pt-PT',
    },
    {
      display: 'Română',
      code: 'ro',
    },
    {
      display: 'Русский',
      code: 'ru',
    },
    {
      display: 'Српски',
      code: 'sr',
    },
    {
      display: 'Svenska',
      code: 'sv-SE',
    },
    {
      display: 'Türkçe',
      code: 'tr-TR',
    },
    {
      display: 'Українська',
      code: 'uk',
    },
    {
      display: 'Tiếng Việt',
      code: 'vi',
    },
    {
      display: '简体中文',
      code: 'zh-CN',
    },
    {
      display: '繁體中文',
      code: 'zh-TW',
    },
  ];

  constructor(
    iconRegistry: MatIconRegistry,
    sanitizer: DomSanitizer,
    private overlay: OverlayContainer,
  ) {
    iconRegistry.addSvgIcon(
      'github',
      sanitizer.bypassSecurityTrustResourceUrl(
        'assets/icons/github-mark-white.svg',
      ),
    );
  }

  ngOnInit(): void {
    const theme = (localStorage.getItem('rwa-theme') as Theme) || 'auto';
    this.activateThemeSetting(theme);
  }

  activateThemeSetting(theme: Theme) {
    localStorage.setItem('rwa-theme', theme);
    this.theme.set(theme);
    if (theme === 'light') {
      this.activeLightTheme();
    } else if (theme === 'dark') {
      this.activeDarkTheme();
    } else if (theme === 'auto') {
      if (this.getBrowserPreferDarkTheme()) {
        this.activeDarkTheme();
      } else {
        this.activeLightTheme();
      }
    }
  }

  getBrowserPreferDarkTheme() {
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    return darkQuery.matches;
  }

  activeDarkTheme() {
    this.className.set('dark-theme dark-theme-basic');
    this.overlay.getContainerElement().classList.add('dark-theme');
  }

  activeLightTheme() {
    this.className.set('');
    this.overlay.getContainerElement().classList.remove('dark-theme');
  }

  activateLanguage(languageCode: string) {
    localStorage.setItem('rwa-language', languageCode);
    const hashtag = window.location.hash;
    const newUrl = new URL(
      `../${languageCode}/${hashtag}`,
      window.location.href,
    );
    window.location.href = newUrl.href;
  }
}
