import type {
    DebtDetail,
    DebtInput,
    DebtList,
    DebtPaymentInput,
    DebtPaymentKind,
    InstallmentInput,
    PaymentPreview,
    RenegotiateInput,
} from './debt.types';

export interface IDebtRepository {
    list(includeClosed?: boolean): Promise<DebtList>;
    get(id: string): Promise<DebtDetail>;
    create(input: DebtInput): Promise<DebtDetail>;
    update(id: string, input: Partial<DebtInput>): Promise<DebtDetail>;
    remove(id: string): Promise<void>;
    replaceInstallments(id: string, installments: InstallmentInput[]): Promise<DebtDetail>;
    preview(
        id: string,
        params: { kind: DebtPaymentKind; amount?: number; interest?: number },
    ): Promise<PaymentPreview>;
    pay(id: string, input: DebtPaymentInput): Promise<DebtDetail>;
    reverse(id: string, paymentId: string): Promise<DebtDetail>;
    renegotiate(id: string, input: RenegotiateInput): Promise<DebtDetail>;
}