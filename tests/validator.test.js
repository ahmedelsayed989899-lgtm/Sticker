import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, KIND, avDeltaMs } from '../src/services/sticker-validator.js';

const V = { mime: 'video/avc', durationUs: 4000000 }, A = { mime: 'audio/mp4a-latm', durationUs: 4000000 };
const ok = (o = {}) => ({ width: 512, height: 512, durationMs: 4000, sizeBytes: 90000, tracks: [V, A], ...o });

test('H.264 + AAC 512x512 with audio is a sound-sticker SOURCE', () => { const r = validate(ok()); assert.equal(r.ok, true); assert.equal(r.kind, KIND.SOUND_SOURCE); });
test('no audio track is never labelled as a sound sticker', () => { const r = validate(ok({ tracks: [V] })); assert.equal(r.kind, KIND.SILENT); });
test('wrong size is invalid', () => { const r = validate(ok({ width: 640 })); assert.equal(r.kind, KIND.INVALID); assert.ok(r.errors.includes('not_square_512')); });
test('too long is invalid', () => assert.ok(validate(ok({ durationMs: 9000 })).errors.includes('too_long')));
test('non-AAC audio is invalid', () => assert.ok(validate(ok({ tracks: [V, { mime: 'audio/opus' }] })).errors.includes('audio_not_aac')));
test('no video track is invalid', () => assert.ok(validate(ok({ tracks: [A] })).errors.includes('no_video_track')));
test('A/V mismatch >100 ms warns and is measurable', () => {
  const p = ok({ tracks: [V, { ...A, durationUs: 4300000 }] });
  assert.ok(validate(p).warnings.includes('av_duration_mismatch')); assert.equal(avDeltaMs(p), 300);
});
test('unknown size limit is reported, not invented', () => assert.ok(validate(ok()).warnings.includes('size_limit_unknown')));
