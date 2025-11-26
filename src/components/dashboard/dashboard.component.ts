import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DebtService } from '../../services/debt.service';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  debtService = inject(DebtService);
  languageService = inject(LanguageService);

  t = this.languageService.getTranslator([
    'dashboard_title', 'total_debt', 'total_monthly_minimum', 'average_apr',
    'debt_breakdown', 'no_debts_yet', 'go_to_debt_manager'
  ]);

  get debts() {
    return this.debtService.debts();
  }

  get totalDebt() {
    return this.debtService.totalDebt();
  }

  get totalMinPayment() {
    return this.debtService.totalMinPayment();
  }

  get averageApr() {
    return this.debtService.averageApr();
  }
}
