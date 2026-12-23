import { describe, expect, it } from 'vitest';
import { noticeFor } from './notices.ts';

describe('noticeFor (T-205)', () => {
  it('says saved unless the screen asks for something else', () => {
    expect(noticeFor(undefined, { id: '1' })).toBe('saved');
    expect(noticeFor(undefined, undefined)).toBe('saved');
    expect(noticeFor({ notice: 'sent' }, {})).toBe('sent');
    expect(noticeFor({ notice: false }, {})).toBeNull();
  });

  it('says so when a manager must approve first, and nothing when it waits offline', () => {
    expect(noticeFor(undefined, { approvalRequestId: 'a' })).toBe('approval');
    expect(noticeFor(undefined, { queued: true })).toBeNull();
    expect(noticeFor(undefined, null)).toBeNull();
  });
});
