import { BOOKING_STATUS_FROM_API, BOOKING_STATUS_TO_API, URGENCY_FROM_API, URGENCY_TO_API } from '../enumMaps';

describe('enumMaps', () => {
  it('status do agendamento vai e volta sem perder valor', () => {
    for (const [api, app] of Object.entries(BOOKING_STATUS_FROM_API)) {
      expect(BOOKING_STATUS_TO_API[app]).toBe(api);
    }
    expect(BOOKING_STATUS_TO_API.em_andamento).toBe('IN_PROGRESS');
  });

  it('urgência vai e volta sem perder valor', () => {
    for (const [api, app] of Object.entries(URGENCY_FROM_API)) {
      expect(URGENCY_TO_API[app]).toBe(api);
    }
    expect(URGENCY_TO_API.emergencia).toBe('EMERGENCY');
  });
});
