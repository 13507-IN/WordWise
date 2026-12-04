"use client";

import {
  Bell,
  Check,
  Flame,
  HeartHandshake,
  Search,
  Send,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type {
  ChallengeSummary,
  CheerItem,
  NotificationItem,
  PeerProfileCard,
} from "@/lib/community";

export type CommunityHubData = {
  self: {
    userId: string;
    name: string;
    examCode: string;
    examName: string;
    levelCode: string;
    levelName: string;
  };
  peers: PeerProfileCard[];
  circle: {
    accepted: PeerProfileCard[];
    incomingRequests: PeerProfileCard[];
    outgoingRequests: PeerProfileCard[];
    challenges: ChallengeSummary[];
    cheers: CheerItem[];
    notifications: NotificationItem[];
    unreadNotifications: number;
  };
};

type HubTab = "discover" | "circle" | "challenges";
type PeerFilter = "recommended" | "same-level" | "same-exam" | "all";

const CHEER_PRESETS = [
  { badge: "streak" as const, text: "Keep your study streak alive today!" },
  { badge: "encourage" as const, text: "You’ve got this — one focused session at a time." },
  { badge: "congrats" as const, text: "Awesome consistency this week!" },
];

export function CommunityHub({ initial }: { initial: CommunityHubData }) {
  const router = useRouter();
  const [tab, setTab] = useState<HubTab>(
    initial.circle.incomingRequests.length > 0 ? "circle" : "discover",
  );
  const [filter, setFilter] = useState<PeerFilter>("recommended");
  const [search, setSearch] = useState("");
  const [peers, setPeers] = useState<PeerProfileCard[]>(initial.peers);
  const [loadingPeers, setLoadingPeers] = useState(false);

  const [noteOpenId, setNoteOpenId] = useState<string | null>(null);
  const [connectNote, setConnectNote] = useState("");
  const [cheerOpenId, setCheerOpenId] = useState<string | null>(null);
  const [cheerText, setCheerText] = useState(CHEER_PRESETS[0].text);

  const [challengeTargetId, setChallengeTargetId] = useState(
    initial.circle.accepted[0]?.userId ?? initial.peers[0]?.userId ?? "",
  );
  const [challengeTitle, setChallengeTitle] = useState(
    `${initial.self.levelName} 7-day sprint`,
  );
  const [challengeTargetPts, setChallengeTargetPts] = useState(200);
  const [challengeDays, setChallengeDays] = useState(7);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visiblePeers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return peers.filter((p) => {
      if (filter === "same-level" && p.levelCode !== initial.self.levelCode) return false;
      if (filter === "same-exam" && p.examCode !== initial.self.examCode) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.levelName.toLowerCase().includes(q) ||
        p.language.toLowerCase().includes(q) ||
        (p.bio ?? "").toLowerCase().includes(q)
      );
    });
  }, [peers, filter, search, initial.self.examCode, initial.self.levelCode]);

  async function reloadAll(nextFilter = filter) {
    setLoadingPeers(true);
    try {
      const res = await fetch(`/api/community/peers?filter=${nextFilter}`, { cache: "no-store" });
      if (res.ok) {
        const body = await res.json();
        setPeers(body.peers ?? []);
      }
      router.refresh();
    } finally {
      setLoadingPeers(false);
    }
  }

  async function sendConnection(addresseeId: string, name: string) {
    setBusyKey(`connect:${addresseeId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/community/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresseeId, note: connectNote.trim() || undefined }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not send request.");
      setNoteOpenId(null);
      setConnectNote("");
      setNotice(
        payload.status === "ACCEPTED"
          ? `You and ${name} are now study partners!`
          : `Connection request sent to ${name}.`,
      );
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send request.");
    } finally {
      setBusyKey(null);
    }
  }

  async function respondConnection(connectionId: string, action: "accept" | "decline", name: string) {
    setBusyKey(`conn:${connectionId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/community/connections/${connectionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not update connection.");
      setNotice(
        action === "accept"
          ? `${name} joined your study circle!`
          : `Declined request from ${name}.`,
      );
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update connection.");
    } finally {
      setBusyKey(null);
    }
  }

  async function removeConnection(connectionId: string, name: string) {
    setBusyKey(`del:${connectionId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/community/connections/${connectionId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not remove connection.");
      setNotice(`Removed ${name} from your circle.`);
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove connection.");
    } finally {
      setBusyKey(null);
    }
  }

  async function sendCheer(toUserId: string, name: string, message = cheerText, badge: "encourage" | "streak" | "congrats" = "encourage") {
    setBusyKey(`cheer:${toUserId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/community/cheers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId, message, badge }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not send cheer.");
      setCheerOpenId(null);
      setNotice(`Sent encouragement to ${name}!`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send cheer.");
    } finally {
      setBusyKey(null);
    }
  }

  async function createChallenge(opponentId: string) {
    if (!opponentId) return;
    setBusyKey(`challenge:${opponentId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/community/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opponentId,
          title: challengeTitle.trim() || `${initial.self.levelName} 7-day sprint`,
          targetPoints: challengeTargetPts,
          durationDays: challengeDays,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not create challenge.");
      setNotice("Study sprint challenge sent! Track progress in Challenges & activity.");
      setTab("challenges");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create challenge.");
    } finally {
      setBusyKey(null);
    }
  }

  async function respondChallenge(challengeId: string, action: "accept" | "decline") {
    setBusyKey(`ch:${challengeId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/community/challenges/${challengeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not respond to challenge.");
      setNotice(action === "accept" ? "Sprint accepted! Every practice point counts now." : "Challenge declined.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not respond to challenge.");
    } finally {
      setBusyKey(null);
    }
  }

  async function markNotificationsRead() {
    await fetch("/api/community/notifications/read", { method: "POST" });
    router.refresh();
  }

  const pendingChallengesCount = initial.circle.challenges.filter(
    (c) => c.status === "PENDING" && !c.isChallenger,
  ).length;
  const activeChallengesCount = initial.circle.challenges.filter((c) => c.status === "ACTIVE").length;

  return (
    <div className="student-page">
      <div className="app-title-row">
        <div>
          <p className="eyebrow">
            {initial.self.examName} · {initial.self.levelCode}
          </p>
          <h1>Study partners &amp; challenges</h1>
          <p className="page-intro">
            Connect with learners preparing for the same exam, encourage each other daily, and race in 7-day study sprints.
          </p>
        </div>
        <div className="community-header-actions">
          <Link className="button button-secondary app-primary-button" href="/leaderboard">
            <Trophy size={16} aria-hidden="true" />
            <span>Leaderboard</span>
          </Link>
        </div>
      </div>

      <div className="community-toolbar">
        <div className="practice-mode-pills" role="tablist" aria-label="Community sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "discover"}
            className={`practice-mode-pill${tab === "discover" ? " active" : ""}`}
            onClick={() => setTab("discover")}
          >
            <Users size={14} aria-hidden="true" />
            <span>Find partners ({visiblePeers.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "circle"}
            className={`practice-mode-pill${tab === "circle" ? " active" : ""}`}
            onClick={() => setTab("circle")}
          >
            <UserCheck size={14} aria-hidden="true" />
            <span>
              My circle ({initial.circle.accepted.length})
              {initial.circle.incomingRequests.length > 0
                ? ` · ${initial.circle.incomingRequests.length} new`
                : ""}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "challenges"}
            className={`practice-mode-pill${tab === "challenges" ? " active" : ""}`}
            onClick={() => setTab("challenges")}
          >
            <Swords size={14} aria-hidden="true" />
            <span>
              Challenges &amp; cheers
              {pendingChallengesCount + activeChallengesCount > 0
                ? ` (${pendingChallengesCount + activeChallengesCount})`
                : ""}
            </span>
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

      {tab === "discover" && (
        <div className="content-stack">
          <div className="peer-filter-bar">
            <div className="practice-filter-row" role="group" aria-label="Match filter">
              {(
                [
                  { id: "recommended", label: "Best goal match" },
                  { id: "same-level", label: `Same level (${initial.self.levelCode})` },
                  { id: "same-exam", label: `Same exam (${initial.self.examCode})` },
                  { id: "all", label: "All learners" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`practice-filter${filter === item.id ? " active" : ""}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="peer-search-box">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, level, or study motto..."
              />
            </label>
          </div>

          {loadingPeers ? (
            <p className="small-copy">Refreshing peer matches…</p>
          ) : visiblePeers.length === 0 ? (
            <section className="panel">
              <p className="empty-state">
                No learners matched those filters yet. Try switching to “All learners” or adjusting your search.
              </p>
            </section>
          ) : (
            <div className="peer-grid">
              {visiblePeers.map((peer) => (
                <article className="panel peer-card" key={peer.userId}>
                  <div className="peer-card-head">
                    <div className="peer-identity">
                      <span className="peer-avatar" aria-hidden="true">
                        {peer.initials}
                      </span>
                      <div>
                        <h3>{peer.name}</h3>
                        <p className="small-copy">
                          {peer.levelName}
                          {peer.daysUntilExam !== null ? ` · Exam in ${peer.daysUntilExam}d` : ""}
                        </p>
                      </div>
                    </div>
                    {peer.matchScore > 0 && (
                      <span className="match-pill num">{peer.matchScore}% match</span>
                    )}
                  </div>

                  {peer.matchReasons.length > 0 && (
                    <div className="peer-reason-row">
                      {peer.matchReasons.slice(0, 3).map((reason) => (
                        <span className="reason-chip" key={reason}>
                          {reason}
                        </span>
                      ))}
                    </div>
                  )}

                  {peer.bio && <p className="peer-bio">{peer.bio}</p>}

                  <div className="peer-stats-row">
                    <span>
                      <Sparkles size={13} aria-hidden="true" />{" "}
                      <strong className="num">{peer.weeklyPoints}</strong> pts/wk
                    </span>
                    <span>
                      <Flame size={13} aria-hidden="true" />{" "}
                      <strong className="num">{peer.streakDays}d</strong> streak
                    </span>
                    <span>
                      Accuracy:{" "}
                      <strong className="num">
                        {peer.accuracy === null ? "—" : `${peer.accuracy}%`}
                      </strong>
                    </span>
                  </div>

                  {noteOpenId === peer.userId ? (
                    <div className="inline-note-composer">
                      <input
                        type="text"
                        maxLength={180}
                        value={connectNote}
                        onChange={(e) => setConnectNote(e.target.value)}
                        placeholder={`Say hi to ${peer.name} (optional)...`}
                      />
                      <div className="inline-note-actions">
                        <button
                          type="button"
                          className="mini-action-btn mini-action-primary"
                          disabled={busyKey === `connect:${peer.userId}`}
                          onClick={() => sendConnection(peer.userId, peer.name)}
                        >
                          <Send size={13} aria-hidden="true" />
                          <span>Send request</span>
                        </button>
                        <button
                          type="button"
                          className="mini-action-btn"
                          onClick={() => {
                            setNoteOpenId(null);
                            setConnectNote("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="peer-card-actions">
                      {peer.connectionState === "CONNECTED" ? (
                        <>
                          <span className="connected-pill">
                            <Check size={13} aria-hidden="true" />
                            <span>Connected</span>
                          </span>
                          <button
                            type="button"
                            className="mini-action-btn"
                            onClick={() => {
                              setChallengeTargetId(peer.userId);
                              setTab("challenges");
                            }}
                          >
                            <Swords size={13} aria-hidden="true" />
                            <span>Challenge</span>
                          </button>
                        </>
                      ) : peer.connectionState === "PENDING_OUT" ? (
                        <span className="pending-pill">Request sent</span>
                      ) : peer.connectionState === "PENDING_IN" && peer.connectionId ? (
                        <button
                          type="button"
                          className="mini-action-btn mini-action-primary"
                          disabled={busyKey === `conn:${peer.connectionId}`}
                          onClick={() => respondConnection(peer.connectionId!, "accept", peer.name)}
                        >
                          <Check size={13} aria-hidden="true" />
                          <span>Accept request</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="mini-action-btn mini-action-primary"
                            onClick={() => {
                              setNoteOpenId(peer.userId);
                              setConnectNote("");
                            }}
                          >
                            <UserPlus size={13} aria-hidden="true" />
                            <span>Connect</span>
                          </button>
                          <button
                            type="button"
                            className="mini-action-btn"
                            disabled={busyKey === `cheer:${peer.userId}`}
                            onClick={() =>
                              sendCheer(
                                peer.userId,
                                peer.name,
                                CHEER_PRESETS[0].text,
                                CHEER_PRESETS[0].badge,
                              )
                            }
                          >
                            <HeartHandshake size={13} aria-hidden="true" />
                            <span>Cheer</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "circle" && (
        <div className="content-stack">
          {initial.circle.incomingRequests.length > 0 && (
            <section className="panel" aria-labelledby="incoming-req-title">
              <div className="panel-head">
                <h2 id="incoming-req-title">
                  Incoming requests ({initial.circle.incomingRequests.length})
                </h2>
              </div>
              <ul className="plain-list circle-list">
                {initial.circle.incomingRequests.map((req) => (
                  <li className="circle-row" key={req.userId}>
                    <div className="peer-identity">
                      <span className="peer-avatar peer-avatar-sm" aria-hidden="true">
                        {req.initials}
                      </span>
                      <div>
                        <strong>{req.name}</strong>
                        <p className="small-copy">
                          {req.levelName}
                          {req.connectionNote ? ` · “${req.connectionNote}”` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="inline-note-actions">
                      <button
                        type="button"
                        className="mini-action-btn mini-action-primary"
                        disabled={busyKey === `conn:${req.connectionId}`}
                        onClick={() => respondConnection(req.connectionId!, "accept", req.name)}
                      >
                        <Check size={13} aria-hidden="true" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        className="mini-action-btn"
                        disabled={busyKey === `conn:${req.connectionId}`}
                        onClick={() => respondConnection(req.connectionId!, "decline", req.name)}
                      >
                        <X size={13} aria-hidden="true" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="panel" aria-labelledby="partners-title">
            <div className="panel-head">
              <div>
                <h2 id="partners-title">
                  Your study partners ({initial.circle.accepted.length})
                </h2>
                <p className="form-hint">
                  Send daily encouragement or challenge a partner to a 7-day study sprint.
                </p>
              </div>
              <button
                type="button"
                className="mini-action-btn"
                onClick={() => setTab("discover")}
              >
                <UserPlus size={13} aria-hidden="true" />
                <span>Find more peers</span>
              </button>
            </div>

            {initial.circle.accepted.length === 0 ? (
              <p className="empty-state">
                You haven’t connected with any study partners yet. Browse{" "}
                <button
                  type="button"
                  className="text-link inline-text-btn"
                  onClick={() => setTab("discover")}
                >
                  Find partners
                </button>{" "}
                to connect with peers targeting {initial.self.levelName}.
              </p>
            ) : (
              <div className="peer-grid">
                {initial.circle.accepted.map((partner) => (
                  <article className="panel peer-card" key={partner.userId}>
                    <div className="peer-card-head">
                      <div className="peer-identity">
                        <span className="peer-avatar" aria-hidden="true">
                          {partner.initials}
                        </span>
                        <div>
                          <h3>{partner.name}</h3>
                          <p className="small-copy">
                            {partner.levelName}
                            {partner.daysUntilExam !== null ? ` · Exam in ${partner.daysUntilExam}d` : ""}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-ghost-btn"
                        aria-label={`Remove ${partner.name}`}
                        disabled={busyKey === `del:${partner.connectionId}`}
                        onClick={() => removeConnection(partner.connectionId!, partner.name)}
                      >
                        <UserMinus size={15} aria-hidden="true" />
                      </button>
                    </div>

                    {partner.bio && <p className="peer-bio">{partner.bio}</p>}

                    <div className="peer-stats-row">
                      <span>
                        <Sparkles size={13} aria-hidden="true" />{" "}
                        <strong className="num">{partner.weeklyPoints}</strong> pts/wk
                      </span>
                      <span>
                        <Flame size={13} aria-hidden="true" />{" "}
                        <strong className="num">{partner.streakDays}d</strong> streak
                      </span>
                      <span>
                        Accuracy:{" "}
                        <strong className="num">
                          {partner.accuracy === null ? "—" : `${partner.accuracy}%`}
                        </strong>
                      </span>
                    </div>

                    {cheerOpenId === partner.userId ? (
                      <div className="inline-note-composer">
                        <div className="cheer-preset-row">
                          {CHEER_PRESETS.map((preset) => (
                            <button
                              key={preset.badge}
                              type="button"
                              className="reason-chip reason-chip-btn"
                              onClick={() => setCheerText(preset.text)}
                            >
                              {preset.text}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          maxLength={160}
                          value={cheerText}
                          onChange={(e) => setCheerText(e.target.value)}
                          placeholder="Write an encouraging message..."
                        />
                        <div className="inline-note-actions">
                          <button
                            type="button"
                            className="mini-action-btn mini-action-primary"
                            disabled={busyKey === `cheer:${partner.userId}`}
                            onClick={() => sendCheer(partner.userId, partner.name)}
                          >
                            <Send size={13} aria-hidden="true" />
                            <span>Send cheer</span>
                          </button>
                          <button
                            type="button"
                            className="mini-action-btn"
                            onClick={() => setCheerOpenId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="peer-card-actions">
                        <button
                          type="button"
                          className="mini-action-btn mini-action-primary"
                          onClick={() => {
                            setCheerOpenId(partner.userId);
                            setCheerText(CHEER_PRESETS[0].text);
                          }}
                        >
                          <HeartHandshake size={13} aria-hidden="true" />
                          <span>Send cheer</span>
                        </button>
                        <button
                          type="button"
                          className="mini-action-btn"
                          onClick={() => {
                            setChallengeTargetId(partner.userId);
                            setTab("challenges");
                          }}
                        >
                          <Swords size={13} aria-hidden="true" />
                          <span>Challenge</span>
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {initial.circle.outgoingRequests.length > 0 && (
            <section className="panel" aria-labelledby="outgoing-req-title">
              <div className="panel-head">
                <h2 id="outgoing-req-title">
                  Sent requests ({initial.circle.outgoingRequests.length})
                </h2>
              </div>
              <ul className="plain-list circle-list">
                {initial.circle.outgoingRequests.map((req) => (
                  <li className="circle-row" key={req.userId}>
                    <div className="peer-identity">
                      <span className="peer-avatar peer-avatar-sm" aria-hidden="true">
                        {req.initials}
                      </span>
                      <div>
                        <strong>{req.name}</strong>
                        <p className="small-copy">{req.levelName} · Awaiting reply</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mini-action-btn"
                      disabled={busyKey === `del:${req.connectionId}`}
                      onClick={() => removeConnection(req.connectionId!, req.name)}
                    >
                      Withdraw
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {tab === "challenges" && (
        <div className="app-grid">
          <div className="app-column">
            <section className="panel" aria-labelledby="new-sprint-title">
              <div className="panel-head">
                <div>
                  <h2 id="new-sprint-title">Start a 1v1 study sprint</h2>
                  <p className="form-hint">
                    Challenge a peer to a friendly multi-day points race. Scores update automatically as you study.
                  </p>
                </div>
              </div>
              <div className="challenge-builder">
                <label className="field">
                  <span>Opponent</span>
                  <select
                    value={challengeTargetId}
                    onChange={(e) => setChallengeTargetId(e.target.value)}
                  >
                    {initial.circle.accepted.length > 0 && (
                      <optgroup label="Study circle">
                        {initial.circle.accepted.map((p) => (
                          <option key={p.userId} value={p.userId}>
                            {p.name} ({p.levelName})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Goal-matched learners">
                      {initial.peers
                        .filter((p) => p.connectionState !== "CONNECTED")
                        .slice(0, 12)
                        .map((p) => (
                          <option key={p.userId} value={p.userId}>
                            {p.name} ({p.levelName})
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </label>

                <label className="field">
                  <span>Sprint title</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={challengeTitle}
                    onChange={(e) => setChallengeTitle(e.target.value)}
                  />
                </label>

                <div className="challenge-builder-row">
                  <label className="field">
                    <span>Target points</span>
                    <select
                      value={challengeTargetPts}
                      onChange={(e) => setChallengeTargetPts(Number(e.target.value))}
                    >
                      <option value={100}>100 pts (light)</option>
                      <option value={200}>200 pts (standard)</option>
                      <option value={350}>350 pts (intense)</option>
                      <option value={500}>500 pts (marathon)</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Duration</span>
                    <select
                      value={challengeDays}
                      onChange={(e) => setChallengeDays(Number(e.target.value))}
                    >
                      <option value={3}>3 days</option>
                      <option value={7}>7 days</option>
                      <option value={14}>14 days</option>
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  className="button app-primary-button"
                  disabled={!challengeTargetId || busyKey === `challenge:${challengeTargetId}`}
                  onClick={() => createChallenge(challengeTargetId)}
                >
                  <Swords size={15} aria-hidden="true" />
                  <span>Send sprint challenge</span>
                </button>
              </div>
            </section>

            <section className="panel" aria-labelledby="active-sprints-title">
              <div className="panel-head">
                <h2 id="active-sprints-title">Active &amp; recent sprints</h2>
              </div>

              {initial.circle.challenges.length === 0 ? (
                <p className="empty-state">
                  No challenges yet. Start a 7-day sprint above to race a study partner!
                </p>
              ) : (
                <div className="challenge-list">
                  {initial.circle.challenges.map((ch) => {
                    const myPct = Math.min(100, Math.round((ch.myPoints / ch.targetPoints) * 100));
                    const oppPct = Math.min(
                      100,
                      Math.round((ch.opponentPoints / ch.targetPoints) * 100),
                    );
                    const winnerText =
                      ch.status === "COMPLETED"
                        ? ch.myPoints > ch.opponentPoints
                          ? "You won!"
                          : ch.myPoints < ch.opponentPoints
                            ? `${ch.opponent.name} won`
                            : "Draw"
                        : null;

                    return (
                      <article className="challenge-card" key={ch.id}>
                        <div className="challenge-card-head">
                          <div>
                            <strong>{ch.title}</strong>
                            <p className="small-copy">
                              vs {ch.opponent.name} ({ch.opponent.levelName}) · {ch.targetPoints} pts goal
                              {ch.daysLeft !== null ? ` · ${ch.daysLeft}d left` : ""}
                            </p>
                          </div>
                          <span className={`challenge-status challenge-status-${ch.status.toLowerCase()}`}>
                            {winnerText ?? ch.status.toLowerCase()}
                          </span>
                        </div>

                        {ch.status === "PENDING" ? (
                          ch.isChallenger ? (
                            <p className="small-copy">Waiting for {ch.opponent.name} to accept.</p>
                          ) : (
                            <div className="inline-note-actions">
                              <button
                                type="button"
                                className="mini-action-btn mini-action-primary"
                                disabled={busyKey === `ch:${ch.id}`}
                                onClick={() => respondChallenge(ch.id, "accept")}
                              >
                                <Check size={13} aria-hidden="true" />
                                <span>Accept {ch.durationDays}-day sprint</span>
                              </button>
                              <button
                                type="button"
                                className="mini-action-btn"
                                disabled={busyKey === `ch:${ch.id}`}
                                onClick={() => respondChallenge(ch.id, "decline")}
                              >
                                Decline
                              </button>
                            </div>
                          )
                        ) : (
                          <div className="challenge-bars">
                            <div className="challenge-bar-row">
                              <span>
                                <strong>You</strong> <span className="num">{ch.myPoints} pts</span>
                              </span>
                              <div className="progress-track">
                                <div className="progress-fill" style={{ width: `${myPct}%` }} />
                              </div>
                            </div>
                            <div className="challenge-bar-row">
                              <span>
                                <strong>{ch.opponent.name}</strong>{" "}
                                <span className="num">{ch.opponentPoints} pts</span>
                              </span>
                              <div className="progress-track">
                                <div
                                  className="progress-fill progress-fill-peer"
                                  style={{ width: `${oppPct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <aside className="app-rail">
            <section className="panel" aria-labelledby="notifications-title">
              <div className="panel-head">
                <h2 id="notifications-title">
                  <Bell size={16} aria-hidden="true" /> Alerts
                </h2>
                {initial.circle.unreadNotifications > 0 && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={markNotificationsRead}
                  >
                    Mark read
                  </button>
                )}
              </div>
              {initial.circle.notifications.length === 0 ? (
                <p className="empty-state">No community alerts yet.</p>
              ) : (
                <ul className="plain-list activity-feed">
                  {initial.circle.notifications.slice(0, 8).map((n) => (
                    <li key={n.id} className={n.read ? undefined : "is-unread"}>
                      <strong>{n.title}</strong>
                      <span className="small-copy">{n.body}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel" aria-labelledby="cheers-feed-title">
              <div className="panel-head">
                <h2 id="cheers-feed-title">Recent cheers</h2>
              </div>
              {initial.circle.cheers.length === 0 ? (
                <p className="empty-state">
                  Cheers sent to or from your study partners will appear here.
                </p>
              ) : (
                <ul className="plain-list activity-feed">
                  {initial.circle.cheers.slice(0, 8).map((c) => (
                    <li key={c.id}>
                      <strong>
                        {c.isIncoming ? `${c.fromName} cheered you` : `You cheered ${c.toName}`}
                      </strong>
                      <span className="small-copy">“{c.message}”</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
