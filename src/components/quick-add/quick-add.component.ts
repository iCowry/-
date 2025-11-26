import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AiService } from '../../services/ai.service';
import { DebtService } from '../../services/debt.service';
import { LanguageService } from '../../services/language.service';
import { Debt } from '../../models';

@Component({
  selector: 'app-quick-add',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './quick-add.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickAddComponent {
  aiService = inject(AiService);
  debtService = inject(DebtService);
  languageService = inject(LanguageService);

  isLoading = signal(false);
  resultMessage = signal('');
  isError = signal(false);

  quickAddControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(10)],
  });

  t = this.languageService.getTranslator([
    'quick_add_title', 'quick_add_placeholder', 'quick_add_button', 'processing',
    'quick_add_success', 'quick_add_error_unclassified', 'quick_add_error_api',
    'quick_add_error_debt_not_found'
  ]);

  async processQuickAdd() {
    if (this.quickAddControl.invalid || !this.aiService.isConfigured()) {
      return;
    }
    this.isLoading.set(true);
    this.resultMessage.set('');
    this.isError.set(false);

    try {
      const existingDebts = this.debtService.debts().map(d => ({id: d.id, creditor: d.creditor}));
      const result = await this.aiService.categorizeAndExtract(this.quickAddControl.value, existingDebts);

      if (result.category === 'unclassified') {
        this.isError.set(true);
        this.resultMessage.set(result.analysis || this.t.quick_add_error_unclassified());
        return;
      }
      
      const data = result.data;
      
      switch (result.category) {
        case 'debt':
          this.debtService.addDebt({
            creditor: data.creditor || 'Unknown',
            totalAmount: data.totalAmount || 0,
            remainingAmount: data.remainingAmount || 0,
            apr: data.apr || 0,
            minPayment: data.minPayment || 0,
            dueDate: data.dueDate || 1,
            type: data.type || 'Other'
          });
          break;
        case 'collection':
          if (!data.debtId) {
             throw new Error(this.t.quick_add_error_debt_not_found());
          }
          const newLog = this.debtService.addCollectionLog(data.debtId, {
            date: data.date || new Date().toISOString(),
            method: data.method || 'Phone',
            summary: data.summary || 'N/A',
            collectorAttitude: data.collectorAttitude || 'N/A',
            myResponse: data.myResponse || 'N/A',
            collectorId: data.collectorId
          });
          // Also trigger compliance analysis
           if (this.aiService.isConfigured()) {
            this.aiService.analyzeCompliance(newLog).then(analysis => {
                this.debtService.updateCollectionLogCompliance(data.debtId!, newLog.id, analysis);
            });
           }
          break;
        case 'negotiation':
          if (!data.debtId) {
            throw new Error(this.t.quick_add_error_debt_not_found());
          }
          this.debtService.addNegotiationLog(data.debtId, {
            date: data.date || new Date().toISOString(),
            myRequest: data.myRequest || 'N/A',
            creditorResponse: data.creditorResponse || 'N/A',
            outcome: data.outcome || 'N/A',
            representative: data.representative
          });
          break;
      }

      this.resultMessage.set(`${this.t.quick_add_success()} ${result.analysis}`);
      this.quickAddControl.reset();
    } catch (e: any) {
      this.isError.set(true);
      this.resultMessage.set(e.message || this.t.quick_add_error_api());
      console.error('Quick add failed:', e);
    } finally {
      this.isLoading.set(false);
    }
  }
}