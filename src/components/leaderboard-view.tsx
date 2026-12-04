"use client";

import {
  Award,
  Check,
  Clock3,
  Eye,
  EyeOff,
  Flame,
  Medal,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type {
  LeaderboardEntry,
  LeaderboardScope,
  LeaderboardTimeframe,
} from "@/lib/community";

export type LeaderboardPayload = {
  scope: LeaderboardScope;
  timeframe: LeaderboardTimeframe;
  self: {
    userId: string;
    name: string;
    examCode: string;
    examName: string;
    levelCode: string;
    levelName: string;
    bio: string;
    leaderboardVisible: boolean;
    rank: number | null;
    points: number;
    streakDays: number;
    totalParticipants: number;
    pendingIncomingCount: number;
    connectedCount: number;
  };
  entries: LeaderboardEntry[];
};

const scopeOptions: { value: LeaderboardScope; label: string }[] = [
  { value: "level", label: "Same level" },
  { value: "exam", label: "Same exam" },
  { value: "circle", label: "My circle" },
  { value: "global", label: "All learners" },
];

export function LeaderboardView({ initial }: { initial: LeaderboardPayload }) {
  const [data, setData] = useState<LeaderboardPayload>(initial);
  const [loading, setLoading] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [bioInput, setBioInput] = useState(initial.self.bio);
  const [visible, setVisible] = useState(initial.self.leaderboardVisible);
  const [savingProfile, setSavingProfile] = useState(false);

  async function refreshBoard(nextScope: LeaderboardScope, nextTimeframe: LeaderboardTimeframe) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/community/leaderboard?scope=${nextScope}&timeframe=${nextTimeframe}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Could not load leaderboard.");
      }
      const next: LeaderboardPayload = await res.json();
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load leaderboard.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConnect(targetUserId: string, name: string) {
    setBusyUserId(targetUserId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/community/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresseeId: targetUserId }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not send request.");
      setNotice(
        payload.status === "ACCEPTED"
          ? `You and ${name} are now study partners!`
          : `Connection request sent to ${name}.`,
      );
      await refreshBoard(data.scope, data.timeframe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send request.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleAccept(connectionId: string, name: string) {
    setBusyUserId(connectionId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/community/connections/${connectionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not accept request.");
      setNotice(`${name} added to your study circle.`);
      await refreshBoard(data.scope, data.timeframe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept request.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleChallenge(targetUserId: string, name: string) {
    setBusyUserId(targetUserId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/community/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opponentId: targetUserId,
          title: `${data.self.levelName} 7-day sprint`,
          targetPoints: 200,
          durationDays: 7,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not send challenge.");
      setNotice(`7-day study sprint challenge sent to ${name}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send challenge.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function saveCommunitySettings(nextVisible = visible) {
    setSavingProfile(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/community/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio: bioInput, leaderboardVisible: nextVisible }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not save profile.");
      setVisible(payload.profile.leaderboardVisible);
      setBioInput(payload.profile.bio ?? "");
      setNotice("Community profile updated.");
      await refreshBoard(data.scope, data.timeframe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  const podium = data.entries.slice(0, 3);
  const scopeLabel =
    data.scope === "level"
      ? `${data.self.levelName} peers`
      : data.scope === "exam"
        ? `All ${data.self.examCode} levels`
        : data.scope === "circle"
          ? "Your connected circle"
          : "All active learners";

  return (
    <div className="student-page">
      <div className="app-title-row">
        <div>
          <p className="eyebrow">
            {data.self.examName} · {data.self.levelCode}
          </p>
          <h1>Study leaderboard</h1>
          <p className="page-intro">
            Compete with learners chasing the same goal. Points reward daily consistency, practice accuracy, and mock checkpoints.
          </p>
        </div>
        <div className="community-header-actions">
          <Link className="button button-secondary app-primary-button" href="/community">
            <Users size={16} aria-hidden="true" />
            <span>
              Study partners
              {data.self.pendingIncomingCount > 0 ? ` (${data.self.pendingIncomingCount})` : ""}
            </span>
          </Link>
        </div>
      </div>

      <div className="metric-strip" aria-label="Your competition standing">
        <div className="metric">
          <span className="metric-label">Your rank ({scopeLabel})</span>
          <strong className="metric-value">
            {data.self.rank ? `#${data.self.rank}` : "—"}
          </strong>
          <span className="metric-note">out of {data.self.totalParticipants} learners</span>
        </div>
        <div className="metric">
          <span className="metric-label">
            {data.timeframe === "week" ? "Weekly points" : "All-time points"}
          </span>
          <strong className="metric-value">{data.self.points}</strong>
          <span className="metric-note">earned from real study activity</span>
        </div>
        <div className="metric">
          <span className="metric-label">Active streak</span>
          <strong className="metric-value">{data.self.streakDays}</strong>
          <span className="metric-note">consecutive active days</span>
        </div>
        <div className="metric">
          <span className="metric-label">Study circle</span>
          <strong className="metric-value">{data.self.connectedCount}</strong>
          <span className="metric-note">
            {data.self.pendingIncomingCount > 0
              ? `${data.self.pendingIncomingCount} pending request${data.self.pendingIncomingCount > 1 ? "s" : ""}`
              : "connected partners"}
          </span>
        </div>
      </div>

      <div className="community-toolbar">
        <div className="practice-mode-pills" role="tablist" aria-label="Leaderboard scope">
          {scopeOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={data.scope === opt.value}
              className={`practice-mode-pill${data.scope === opt.value ? " active" : ""}`}
              disabled={loading}
              onClick={() => refreshBoard(opt.value, data.timeframe)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="practice-mode-pills" role="group" aria-label="Timeframe">
          <button
            type="button"
            className={`practice-mode-pill${data.timeframe === "week" ? " active" : ""}`}
            disabled={loading}
            onClick={() => refreshBoard(data.scope, "week")}
          >
            <Clock3 size={14} aria-hidden="true" />
            <span>This week</span>
          </button>
          <button
            type="button"
            className={`practice-mode-pill${data.timeframe === "all" ? " active" : ""}`}
            disabled={loading}
            onClick={() => refreshBoard(data.scope, "all")}
          >
            <Trophy size={14} aria-hidden="true" />
            <span>All time</span>
          </button>
        </div>
      </div>

      {notice && (
        <p className="status-banner status-banner-ok" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="status-banner status-banner-err" role="alert">
          {error}
        </p>
      )}

      {podium.length >= 2 && (
        <section className="podium-grid" aria-label="Top performers">
          {podium.map((entry) => (
            <article
              key={entry.userId}
              className={`podium-card podium-rank-${entry.rank}${entry.isSelf ? " is-self" : ""}`}
            >
              <div className="podium-top">
                <span className="podium-badge">
                  <Medal size={14} aria-hidden="true" />
                  <span>#{entry.rank}</span>
                </span>
                <span className="skill-pill">{entry.levelName}</span>
              </div>
              <div className="podium-person">
                <span className="peer-avatar" aria-hidden="true">
                  {entry.initials}
                </span>
                <div>
                  <h3>
                    {entry.name} {entry.isSelf ? <span className="self-tag">You</span> : null}
                  </h3>
                  <p className="small-copy">
                    {entry.streakDays}d streak
                    {entry.accuracy !== null ? ` · ${entry.accuracy}% accuracy` : ""}
                  </p>
                </div>
              </div>
              <div className="podium-score-row">
                <strong className="num">{entry.points} pts</strong>
                {!entry.isSelf && entry.connectionState === "NONE" && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    disabled={busyUserId === entry.userId}
                    onClick={() => handleConnect(entry.userId, entry.name)}
                  >
                    <UserPlus size={13} aria-hidden="true" />
                    <span>Connect</span>
                  </button>
                )}
                {!entry.isSelf && entry.connectionState === "CONNECTED" && (
                  <span className="connected-pill">
                    <Check size={12} aria-hidden="true" />
                    <span>Partner</span>
                  </span>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      <div className="app-grid">
        <div className="app-column">
          <section className="panel" aria-labelledby="rankings-title">
            <div className="panel-head">
              <div>
                <h2 id="rankings-title">Rankings · {scopeLabel}</h2>
                <p className="form-hint">
                  +10 pts/question (+10 correct) · +25 pts/task · +30 pts/lesson · +50–100 pts/mock
                </p>
              </div>
              {loading && <span className="small-copy">Updating…</span>}
            </div>

            {data.entries.length === 0 ? (
              <p className="empty-state">
                No learners appear in this view yet. Try switching scope or connecting with peers in{" "}
                <Link className="text-link" href="/community">
                  Study partners
                </Link>
                .
              </p>
            ) : (
              <div className="leaderboard-table-wrap">
                <table className="leaderboard-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Learner</th>
                      <th>Streak</th>
                      <th>Accuracy</th>
                      <th className="num-col">Points</th>
                      <th className="action-col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.entries.map((entry) => (
                      <tr key={entry.userId} className={entry.isSelf ? "is-self-row" : undefined}>
                        <td className="num rank-cell">
                          {entry.rank <= 3 ? (
                            <span className={`rank-medal rank-${entry.rank}`}>#{entry.rank}</span>
                          ) : (
                            `#${entry.rank}`
                          )}
                        </td>
                        <td>
                          <div className="leaderboard-person">
                            <span className="peer-avatar peer-avatar-sm" aria-hidden="true">
                              {entry.initials}
                            </span>
                            <div className="leaderboard-person-meta">
                              <strong>
                                {entry.name}{" "}
                                {entry.isSelf ? <span className="self-tag">You</span> : null}
                              </strong>
                              <span className="small-copy">
                                {entry.levelName}
                                {entry.bio ? ` · ${entry.bio}` : ""}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="num">
                          <span className="streak-chip">
                            <Flame size={13} aria-hidden="true" />
                            {entry.streakDays}d
                          </span>
                        </td>
                        <td className="num">
                          {entry.accuracy === null ? "—" : `${entry.accuracy}%`}
                        </td>
                        <td className="num num-col">
                          <strong>{entry.points}</strong>
                        </td>
                        <td className="action-col">
                          {entry.isSelf ? (
                            <Link className="mini-action-btn" href="/practice">
                              <Sparkles size={13} aria-hidden="true" />
                              <span>Earn pts</span>
                            </Link>
                          ) : entry.connectionState === "CONNECTED" ? (
                            <button
                              type="button"
                              className="mini-action-btn"
                              disabled={busyUserId === entry.userId}
                              onClick={() => handleChallenge(entry.userId, entry.name)}
                            >
                              <Swords size={13} aria-hidden="true" />
                              <span>Challenge</span>
                            </button>
                          ) : entry.connectionState === "PENDING_OUT" ? (
                            <span className="pending-pill">Requested</span>
                          ) : entry.connectionState === "PENDING_IN" && entry.connectionId ? (
                            <button
                              type="button"
                              className="mini-action-btn mini-action-primary"
                              disabled={busyUserId === entry.connectionId}
                              onClick={() => handleAccept(entry.connectionId!, entry.name)}
                            >
                              <Check size={13} aria-hidden="true" />
                              <span>Accept</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="mini-action-btn"
                              disabled={busyUserId === entry.userId}
                              onClick={() => handleConnect(entry.userId, entry.name)}
                            >
                              <UserPlus size={13} aria-hidden="true" />
                              <span>Connect</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="app-rail">
          <section className="panel" aria-labelledby="profile-card-title">
            <div className="panel-head">
              <h2 id="profile-card-title">Your study card</h2>
              <Award size={17} aria-hidden="true" />
            </div>
            <p className="form-hint">
              Share your target or routine so learners with the same goal can find and team up with you.
            </p>
            <div className="community-profile-form">
              <label className="field">
                <span>Study motto / goal note</span>
                <textarea
                  rows={3}
                  maxLength={220}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder={`e.g., Preparing for ${data.self.levelName} — 30 min daily grammar & reading.`}
                />
              </label>

              <label className="visibility-toggle">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => {
                    const nextVal = e.target.checked;
                    setVisible(nextVal);
                    saveCommunitySettings(nextVal);
                  }}
                />
                <span>
                  {visible ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
                  <span>{visible ? "Visible on leaderboards & peer search" : "Hidden from public leaderboards"}</span>
                </span>
              </label>

              <button
                type="button"
                className="button app-primary-button"
                disabled={savingProfile}
                onClick={() => saveCommunitySettings(visible)}
              >
                {savingProfile ? "Saving…" : "Save study card"}
              </button>
            </div>
          </section>

          <section className="panel" aria-labelledby="climb-title">
            <div className="panel-head">
              <h2 id="climb-title">Climb the board</h2>
            </div>
            <ul className="plain-list climb-tips">
              <li>
                <span>Answer a practice question</span>
                <strong className="num">+10–20 pts</strong>
              </li>
              <li>
                <span>Complete a daily plan task</span>
                <strong className="num">+25 pts</strong>
              </li>
              <li>
                <span>Finish a content lesson</span>
                <strong className="num">+30 pts</strong>
              </li>
              <li>
                <span>Submit a timed mock exam</span>
                <strong className="num">+50–100 pts</strong>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
