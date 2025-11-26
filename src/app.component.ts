import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { DebtManagerComponent } from './components/debt-manager/debt-manager.component';
import { RepaymentPlanComponent } from './components/repayment-plan/repayment-plan.component';
import { LogsComponent } from './components/logs/logs.component';
import { QuickAddComponent } from './components/quick-add/quick-add.component';
import { LanguageService, Lang } from './services/language.service';

type View = 'dashboard' | 'debts' | 'plan' | 'logs';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DashboardComponent,
    DebtManagerComponent,
    RepaymentPlanComponent,
    LogsComponent,
    QuickAddComponent
  ],
})
export class AppComponent {
  languageService = inject(LanguageService);
  
  currentView = signal<View>('dashboard');
  disclaimerClosed = signal(false);

  t = this.languageService.getTranslator([
    'app_title', 'dashboard', 'debt_manager', 'repayment_plan', 'logs',
    'disclaimer_title', 'disclaimer_text'
  ]);

  constructor() {
    const closed = localStorage.getItem('disclaimerClosed');
    this.disclaimerClosed.set(closed === 'true');
  }

  get currentLang() {
    return this.languageService.currentLang;
  }

  changeView(view: View): void {
    this.currentView.set(view);
  }

  closeDisclaimer(): void {
    this.disclaimerClosed.set(true);
    localStorage.setItem('disclaimerClosed', 'true');
  }

  toggleLanguage(): void {
    const newLang: Lang = this.currentLang() === 'en' ? 'zh' : 'en';
    this.languageService.setLang(newLang);
  }
}