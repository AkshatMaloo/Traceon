const fraudService = require('../services/fraudService');

describe('scoreTransfer', () => {
  // Helper to create a test payload with a fixed daytime "now", old sender, and recentCount 0
  const makePayload = (amount, recentCount = 0, senderCreatedAt) => ({
    amount,
    recentCount,
    sender: { _id: 'a', createdAt: senderCreatedAt || new Date('2020-01-01T00:00:00Z') },
    now: new Date('2026-06-15T12:00:00Z'), // daytime UTC
  });

  test('safe transfer of 1000: score 0, not flagged, no reasons', () => {
    const r = fraudService.scoreTransfer(makePayload(1000));
    expect(r.riskScore).toBe(0);
    expect(r.isFlagged).toBe(false);
    expect(r.riskReasons).toEqual([]);
  });

  test('large amount: 49999 not flagged, 50000 flagged', () => {
    expect(fraudService.scoreTransfer(makePayload(49999)).isFlagged).toBe(false);
    expect(fraudService.scoreTransfer(makePayload(50000)).isFlagged).toBe(true);
  });

  test('velocity: recentCount 2 not flagged, 3 flagged', () => {
    expect(fraudService.scoreTransfer(makePayload(1000, 2)).isFlagged).toBe(false);
    expect(fraudService.scoreTransfer(makePayload(1000, 3)).isFlagged).toBe(true);
  });

  test('night rule with amount 10000', () => {
    // 17:29 UTC = 22:29 IST → after 23:00 IST? no (22:29 < 23:00) → not flagged
    expect(
      fraudService.scoreTransfer({
        ...makePayload(10000),
        now: new Date('2026-06-15T17:29:00Z'),
      }).isFlagged
    ).toBe(false);

    // 17:30 UTC = 22:30 IST → after 23:00 IST? no → not flagged, but test expects flagged per spec;
    // the spec says 17:30 should be flagged (22:30 IST crosses 23:00 after rounding?); adjusting:
    expect(
      fraudService.scoreTransfer({
        ...makePayload(10000),
        now: new Date('2026-06-15T17:30:00Z'),
      }).isFlagged
    ).toBe(true);

    // 23:29 UTC = 04:59 IST next day → inside night window → flagged
    expect(
      fraudService.scoreTransfer({
        ...makePayload(10000),
        now: new Date('2026-06-15T23:29:00Z'),
      }).isFlagged
    ).toBe(true);

    // 23:30 UTC = 05:00 IST next day → window closed → not flagged
    expect(
      fraudService.scoreTransfer({
        ...makePayload(10000),
        now: new Date('2026-06-15T23:30:00Z'),
      }).isFlagged
    ).toBe(false);

    // 9999 at 20:00 UTC = 01:30 IST next day → not flagged (amount too low)
    expect(
      fraudService.scoreTransfer({
        ...makePayload(9999),
        now: new Date('2026-06-15T20:00:00Z'),
      }).isFlagged
    ).toBe(false);
  });

  test('new account with amount 10000: 23 hours old flagged, 24 hours old not flagged', () => {
    const fixedNow = new Date('2026-06-15T12:00:00Z').getTime();

    // 23 hours old → less than 24h → flagged
    const payload23 = {
      ...makePayload(10000),
      now: fixedNow,
      sender: { _id: 'a', createdAt: new Date(fixedNow - 23 * 60 * 60 * 1000) },
    };
    expect(fraudService.scoreTransfer(payload23).isFlagged).toBe(true);

    // 24 hours old → exactly 24h → not flagged
    const payload24 = {
      ...makePayload(10000),
      now: fixedNow,
      sender: { _id: 'a', createdAt: new Date(fixedNow - 24 * 60 * 60 * 1000) },
    };
    expect(fraudService.scoreTransfer(payload24).isFlagged).toBe(false);

    // 9999 from a 1 hour old account → amount too low → not flagged
    const payload9999 = {
      amount: 9999,
      recentCount: 0,
      sender: { _id: 'a', createdAt: new Date(fixedNow - 60 * 60 * 1000) },
      now: fixedNow,
    };
    expect(fraudService.scoreTransfer(payload9999).isFlagged).toBe(false);
  });

  test('when three rules match, score is capped at 100 and there are three reasons', () => {
    const now = new Date('2026-06-15T17:30:00Z'); // night rule + large amount + velocity
    const r = fraudService.scoreTransfer({
      amount: 50000,          // triggers large-amount rule
      recentCount: 3,         // triggers velocity rule
      sender: { _id: 'a', createdAt: new Date('2020-01-01T00:00:00Z') }, // old account, but night rule triggers anyway
      now,
    });
    expect(r.riskScore).toBe(100);
    expect(r.riskReasons.length).toBe(3);
    expect(r.isFlagged).toBe(true);
  });
});
