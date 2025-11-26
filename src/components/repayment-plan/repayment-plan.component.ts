import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DebtService } from '../../services/debt.service';
import { AiService } from '../../services/ai.service';
import { Debt } from '../../models';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-repayment-plan',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './repayment-plan.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepaymentPlanComponent {
  debtService = inject(DebtService);
  aiService = inject(AiService);
  languageService = inject(LanguageService);

  advice = signal<string | null>(null);
  isLoading = signal(false);

  t = this.languageService.getTranslator([
    'repayment_plan_title', 'generating', 'generate_ai_strategy', 'personalized_strategy',
    'add_debts_for_strategy', 'click_generate_strategy', 'ai_will_analyze',
    'ai_service_not_configured_repayment', 'error_generating_advice'
  ]);

  get debts(): Debt[] {
    return this.debtService.debts();
  }

  get hasDebts(): boolean {
    return this.debts.length > 0;
  }

  async generateAdvice(): Promise<void> {
    if (!this.aiService.isConfigured()) {
      this.advice.set(this.t.ai_service_not_configured_repayment());
      return;
    }
    this.isLoading.set(true);
    this.advice.set(null);
    try {
      const result = await this.aiService.getRepaymentAdvice(this.debts);
      this.advice.set(this.formatAdvice(result));
    } catch (e) {
      console.error('Failed to get repayment advice', e);
      this.advice.set(this.t.error_generating_advice());
    } finally {
      this.isLoading.set(false);
    }
  }

  private formatAdvice(text: string): string {
    return text
      .replace(/### (.*)/g, '<h3 class="text-xl font-bold mt-4 mb-2 text-gray-800">$1</h3>')
      .replace(/## (.*)/g, '<h2 class="text-2xl font-bold mt-6 mb-3 text-indigo-700">$1</h2>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\* (.*)/g, '<li class="ml-6 list-disc">$1</li>')
      .replace(/(\r\n|\n|\r)/g, '<br>');
  }
}
