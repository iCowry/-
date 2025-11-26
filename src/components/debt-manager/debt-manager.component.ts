import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { DebtService } from '../../services/debt.service';
import { AiService } from '../../services/ai.service';
import { Debt } from '../../models';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-debt-manager',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './debt-manager.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DebtManagerComponent {
  private fb = inject(FormBuilder);
  debtService = inject(DebtService);
  aiService = inject(AiService);
  languageService = inject(LanguageService);

  showForm = signal(false);
  editingDebt = signal<Debt | null>(null);
  assessmentStatus = signal<{[key: string]: 'idle' | 'loading' | 'done'}>({});

  t = this.languageService.getTranslator([
    'debt_manager_title', 'add_new_debt', 'edit_debt', 'add_a_new_debt',
    'creditor', 'debt_type', 'credit_card', 'personal_loan', 'mortgage', 'other',
    'total_amount', 'remaining_amount', 'apr', 'min_monthly_payment', 'due_day',
    'cancel', 'save_debt', 'remaining', 'min_payment', 'risk', 'actions',
    'not_assessed', 'assessing', 'assess_risk_title', 'edit_debt_title',
    'delete_debt_title', 'delete_debt_confirm', 'list_empty_title',
    'list_empty_subtitle', 'ai_service_not_configured'
  ]);

  debtForm = this.fb.group({
    creditor: ['', Validators.required],
    totalAmount: [0, [Validators.required, Validators.min(0)]],
    remainingAmount: [0, [Validators.required, Validators.min(0)]],
    apr: [0, [Validators.required, Validators.min(0)]],
    minPayment: [0, [Validators.required, Validators.min(0)]],
    dueDate: [1, [Validators.required, Validators.min(1), Validators.max(31)]],
    type: ['Credit Card' as Debt['type'], Validators.required],
  });
  
  debts = this.debtService.debts;

  toggleForm(debt: Debt | null = null): void {
    this.editingDebt.set(debt);
    this.showForm.set(!this.showForm());
    if (debt) {
      this.debtForm.patchValue(debt);
    } else {
      this.debtForm.reset({type: 'Credit Card', dueDate: 1});
    }
  }

  saveDebt(): void {
    if (this.debtForm.invalid) return;

    const formValue = this.debtForm.value;
    const debtData = {
      creditor: formValue.creditor!,
      totalAmount: formValue.totalAmount!,
      remainingAmount: formValue.remainingAmount!,
      apr: formValue.apr!,
      minPayment: formValue.minPayment!,
      dueDate: formValue.dueDate!,
      type: formValue.type!,
    };
    
    if (this.editingDebt()) {
        const updatedDebt = { ...this.editingDebt()!, ...debtData };
        this.debtService.updateDebt(updatedDebt);
    } else {
        this.debtService.addDebt(debtData);
    }
    
    this.toggleForm(null);
  }

  deleteDebt(id: string): void {
    if(confirm(this.t.delete_debt_confirm())) {
        this.debtService.deleteDebt(id);
    }
  }
  
  async assessRisk(debt: Debt): Promise<void> {
    if (!this.aiService.isConfigured()) {
      alert(this.t.ai_service_not_configured());
      return;
    }
    this.assessmentStatus.update(s => ({...s, [debt.id]: 'loading'}));
    try {
      const { risk, analysis } = await this.aiService.assessLitigationRisk(debt);
      this.debtService.updateDebtRisk(debt.id, risk, analysis);
    } catch (e) {
      console.error('Failed to assess risk', e);
    } finally {
      this.assessmentStatus.update(s => ({...s, [debt.id]: 'done'}));
    }
  }

  getRiskColor(risk: 'Low' | 'Medium' | 'High' | undefined): string {
    switch (risk) {
      case 'Low': return 'bg-green-100 text-green-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'High': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }
}
