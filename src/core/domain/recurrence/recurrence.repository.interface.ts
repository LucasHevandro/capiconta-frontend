import type {
    PayRecurrenceInput,
    Recurrence,
    RecurrenceInput,
    RecurrenceMonth,
} from './recurrence.types';

export interface IRecurrenceRepository {
    listMonth(month: string): Promise<RecurrenceMonth>;
    create(input: RecurrenceInput): Promise<Recurrence>;
    update(id: string, input: Partial<RecurrenceInput>): Promise<Recurrence>;
    remove(id: string): Promise<void>;
    pay(id: string, input: PayRecurrenceInput): Promise<Recurrence>;
    unpay(id: string, month: string): Promise<Recurrence>;
}