import { apiClient } from '../http/api-client';
import type { IRecurrenceRepository } from '@/core/domain/recurrence/recurrence.repository.interface';
import type {
    PayRecurrenceInput,
    Recurrence,
    RecurrenceInput,
    RecurrenceMonth,
} from '@/core/domain/recurrence/recurrence.types';

export class HttpRecurrenceRepository implements IRecurrenceRepository {
    async listMonth(month: string) {
        const { data } = await apiClient.get<RecurrenceMonth>('/recurrences', { params: { month } });
        return data;
    }

    async create(input: RecurrenceInput) {
        const { data } = await apiClient.post<Recurrence>('/recurrences', input);
        return data;
    }

    async update(id: string, input: Partial<RecurrenceInput>) {
        const { data } = await apiClient.patch<Recurrence>(`/recurrences/${id}`, input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/recurrences/${id}`);
    }

    async pay(id: string, input: PayRecurrenceInput) {
        const { data } = await apiClient.post<Recurrence>(`/recurrences/${id}/pay`, input);
        return data;
    }

    async unpay(id: string, month: string) {
        const { data } = await apiClient.delete<Recurrence>(`/recurrences/${id}/pay`, {
            params: { month },
        });
        return data;
    }
}