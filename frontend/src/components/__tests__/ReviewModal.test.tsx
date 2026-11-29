import React, { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ReviewModal } from '../ReviewModal';
import { ReviewServiceProvider } from '../../services/ReviewService';
import { useBookingService } from '../../services/BookingService';
import { reviewApi } from '../../services/api/reviewApi';
import { ApiError } from '../../services/api/apiClient';

jest.mock('../../services/BookingService', () => ({ useBookingService: jest.fn() }));
jest.mock('../../services/api/reviewApi', () => ({ reviewApi: { create: jest.fn() } }));
const create = reviewApi.create as jest.Mock;
const refreshBookings = jest.fn();
(useBookingService as jest.Mock).mockReturnValue({ refreshBookings });

const Wrapper = ({ children }: { children: ReactNode }) => <ReviewServiceProvider>{children}</ReviewServiceProvider>;

beforeEach(() => jest.clearAllMocks());

describe('ReviewModal', () => {
  it('sem nota não envia e pede para escolher', async () => {
    await render(<ReviewModal bookingId="b1" onClose={jest.fn()} />, { wrapper: Wrapper });

    await fireEvent.press(screen.getByText('Enviar avaliação'));

    expect(screen.getByText('Escolha uma nota de 1 a 5.')).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
  });

  it('envia nota e comentário, atualiza as listas e fecha', async () => {
    create.mockResolvedValue({ id: 'r1' });
    const onClose = jest.fn();
    const onDone = jest.fn();
    await render(<ReviewModal bookingId="b1" onClose={onClose} onDone={onDone} />, { wrapper: Wrapper });

    await fireEvent.press(screen.getByLabelText('4 estrelas'));
    expect(screen.getByText('Muito bom')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Comentário'), 'Pontual e caprichoso');
    await fireEvent.press(screen.getByText('Enviar avaliação'));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(create).toHaveBeenCalledWith('b1', 4, 'Pontual e caprichoso');
    expect(refreshBookings).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('mostra o erro da API em português', async () => {
    create.mockRejectedValue(new ApiError(409, 'Este agendamento já foi avaliado.'));
    await render(<ReviewModal bookingId="b1" onClose={jest.fn()} />, { wrapper: Wrapper });

    await fireEvent.press(screen.getByLabelText('5 estrelas'));
    await fireEvent.press(screen.getByText('Enviar avaliação'));

    await waitFor(() => expect(screen.getByText('Este agendamento já foi avaliado.')).toBeTruthy());
    expect(refreshBookings).not.toHaveBeenCalled();
  });
});
