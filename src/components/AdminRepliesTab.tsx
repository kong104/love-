import React, { useEffect, useState } from 'react';
import { Eye, Gift, Heart, MessageCircleHeart, RefreshCw, Trash2 } from 'lucide-react';
import { User } from 'firebase/auth';
import { GiftResponseRecord } from '../types/gift';
import {
  deleteGiftResponse,
  isFirebaseConfigured,
  listGiftResponses,
} from '../config/firebaseConfig';
import { formatRelativeTimestamp } from '../utils/giftLogic';

interface AdminRepliesTabProps {
  activeGiftId: string;
  trackResponses: boolean;
  firebaseUser: User | null;
  onNotify: (msg: string) => void;
}

export function AdminRepliesTab({
  activeGiftId,
  trackResponses,
  firebaseUser,
  onNotify,
}: AdminRepliesTabProps) {
  const configured = isFirebaseConfigured();
  const [responses, setResponses] = useState<GiftResponseRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadResponses = async () => {
    if (!configured || !firebaseUser || !activeGiftId) {
      setResponses([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const items = await listGiftResponses(activeGiftId);
      setResponses(items);
    } catch {
      setError('Could not load replies for this gift link.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadResponses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGiftId, firebaseUser?.uid, configured]);

  const handleDelete = async (responseId: string) => {
    if (!activeGiftId) return;
    try {
      await deleteGiftResponse(activeGiftId, responseId);
      setResponses((prev) => prev.filter((r) => r.id !== responseId));
      onNotify('Entry removed.');
    } catch {
      setError('Could not delete this entry.');
    }
  };

  const visitsCount = responses.filter((r) => r.type === 'visit').length;
  const yesEntries = responses.filter((r) => r.type === 'yes');
  const noteEntries = responses.filter((r) => r.type === 'note');
  const voucherEntries = responses.filter((r) => r.type === 'voucher');

  if (!trackResponses) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 text-center space-y-2">
        <p className="text-sm font-medium text-[var(--ink-primary)]">Read-only mode is active</p>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed max-w-sm mx-auto">
          Visit logging, YES alerts, and reply notes are turned off for this gift. Enable them in{' '}
          <strong>Basics &amp; Theme</strong> whenever you want to hear back.
        </p>
      </div>
    );
  }

  if (!configured || !firebaseUser || !activeGiftId) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 text-center space-y-2">
        <p className="text-sm font-medium text-[var(--ink-primary)]">No active online gift link yet</p>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed max-w-sm mx-auto">
          Sign in with Google and create a short link in the <strong>Short Links</strong> tab to see
          when she opens her gift, taps YES, or sends a reply note.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
            Activity for ?for={activeGiftId}
          </h3>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Only visible to you when signed in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadResponses()}
          disabled={loading}
          className="min-h-[38px] px-3.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
          {error}
        </p>
      )}

      {/* Clean 4-column summary counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 text-center">
          <Eye className="w-4 h-4 text-[var(--ink-muted)] mx-auto mb-1.5" />
          <p className="font-display text-3xl text-[var(--ink-primary)] tabular-nums">{visitsCount}</p>
          <p className="text-[11px] text-[var(--ink-muted)]">Visits</p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 text-center">
          <Heart className="w-4 h-4 text-[var(--accent)] mx-auto mb-1.5" />
          <p className="font-display text-3xl text-[var(--ink-primary)] tabular-nums">
            {yesEntries.length > 0 ? 'YES' : '—'}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">Answer</p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 text-center">
          <MessageCircleHeart className="w-4 h-4 text-[var(--gold)] mx-auto mb-1.5" />
          <p className="font-display text-3xl text-[var(--ink-primary)] tabular-nums">{noteEntries.length}</p>
          <p className="text-[11px] text-[var(--ink-muted)]">Notes</p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 text-center">
          <Gift className="w-4 h-4 text-[var(--accent)] mx-auto mb-1.5" />
          <p className="font-display text-3xl text-[var(--ink-primary)] tabular-nums">{voucherEntries.length}</p>
          <p className="text-[11px] text-[var(--ink-muted)]">Claimed</p>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-[var(--ink-muted)] py-4">Checking for replies...</p>
      ) : responses.length === 0 ? (
        <p className="text-xs text-[var(--ink-muted)] py-4 text-center">
          No visits or replies recorded yet for this link.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-2xl bg-[var(--bg-surface)] overflow-hidden">
          {responses.map((entry) => (
            <li key={entry.id} className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--accent)]">
                  {entry.type === 'yes'
                    ? 'She tapped YES!'
                    : entry.type === 'voucher'
                      ? 'Date voucher claimed'
                      : entry.type === 'note'
                        ? 'Reply note from her'
                        : 'Opened her gift link'}
                </p>
                {entry.message && (
                  <p className="mt-1.5 font-display italic text-xl text-[var(--ink-primary)] leading-snug">
                    “{entry.message}”
                  </p>
                )}
                <p className="mt-1 text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {formatRelativeTimestamp(entry.createdAtMs)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(entry.id)}
                aria-label="Delete response entry"
                className="min-h-[36px] min-w-[36px] rounded-full text-[var(--ink-muted)] hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
