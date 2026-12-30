import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Users, UserPlus, Check, X, Search, Trash2, Mail, KeyRound, PlusCircle } from 'lucide-react';

export default function FriendsArenaPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('FRIENDS'); // FRIENDS | REQUESTS | SEARCH | INVITES
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [invitations, setInvitations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadSocial = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [f, r, inv] = await Promise.all([
        api.getFriends().catch(() => []),
        api.getFriendRequests().catch(() => ({ incoming: [], outgoing: [] })),
        api.getInvitations().catch(() => []),
      ]);
      setFriends(Array.isArray(f) ? f : []);
      setRequests(r || { incoming: [], outgoing: [] });
      setInvitations(Array.isArray(inv) ? inv : []);
    } catch (_) {}
  }, [isAuthenticated]);

  useEffect(() => {
    loadSocial();
  }, [loadSocial]);

  const showNotice = (msg, isErr = false) => {
    if (isErr) { setError(msg); setFeedback(''); }
    else { setFeedback(msg); setError(''); }
    setTimeout(() => { setFeedback(''); setError(''); }, 3500);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await api.searchUsers(searchQuery.trim());
      setSearchResults(Array.isArray(res) ? res : []);
    } catch (err) {
      showNotice(err.message, true);
    }
  };

  const sendRequest = async (receiverId) => {
    try {
      await api.sendFriendRequest({ receiverId });
      showNotice('Friend request sent!');
      loadSocial();
    } catch (err) {
      showNotice(err.message, true);
    }
  };

  const acceptReq = async (id) => {
    try {
      await api.acceptFriendRequest(id);
      showNotice('Friend request accepted!');
      loadSocial();
    } catch (err) {
      showNotice(err.message, true);
    }
  };

  const rejectReq = async (id) => {
    try {
      await api.rejectFriendRequest(id);
      loadSocial();
    } catch (err) {
      showNotice(err.message, true);
    }
  };

  const removeFriend = async (id) => {
    try {
      await api.removeFriend(id);
      showNotice('Friend removed.');
      loadSocial();
    } catch (err) {
      showNotice(err.message, true);
    }
  };

  const respondInvite = async (inv, accept) => {
    try {
      await api.respondInvitation(inv.id, accept);
      if (accept) navigate(`/room/${inv.roomCode}`);
      else loadSocial();
    } catch (err) {
      showNotice(err.message, true);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header + Room Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-950/70 border border-orange-400/40 text-orange-300 text-[11px] font-bold uppercase tracking-widest mb-2">
            <Users className="w-3.5 h-3.5" />
            <span>Friends Arena · Live Text & Voice</span>
          </div>
          <h1 className="text-3xl font-display font-extrabold text-white">Play With Friends</h1>
          <p className="text-xs sm:text-sm text-slate-300">Create private rooms, invite your squad, and talk live via WebRTC voice chat.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/setup?mode=MULTIPLAYER" className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 text-xs font-extrabold text-slate-950 flex items-center gap-1.5 shadow-lg">
            <PlusCircle className="w-4 h-4" />
            <span>Create Room</span>
          </Link>
          <Link to="/rooms/join" className="neu-btn px-4 py-2.5 rounded-2xl text-xs font-bold text-cyan-300 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4" />
            <span>Join With Code</span>
          </Link>
        </div>
      </div>

      {!isAuthenticated ? (
        <div className="glass-panel-glow rounded-3xl p-8 text-center space-y-4">
          <Users className="w-10 h-10 text-orange-400 mx-auto" />
          <h2 className="text-xl font-display font-bold text-white">Sign In To Manage Friends</h2>
          <p className="text-xs text-slate-300 max-w-md mx-auto">
            Create an account to search players, manage friend requests, send match invites, chat live with voice, and play fair multiplayer matches. Guest accounts are limited to AI Arena.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/login" className="px-5 py-2.5 rounded-xl neu-btn text-xs font-bold text-white">Log In</Link>
            <Link to="/register" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-xs font-extrabold text-slate-950">Sign Up</Link>
          </div>
        </div>
      ) : (
        <>
          {(feedback || error) && (
            <div className={`p-3 rounded-2xl text-xs font-semibold border ${error ? 'bg-red-950/60 border-red-400/50 text-red-200' : 'bg-[#17212B]/80 border-[#00CFEA]/50 text-[#5CE8FA]'}`}>
              {error || feedback}
            </div>
          )}

          {/* Tabs */}
          <div className="glass-panel rounded-2xl p-1.5 flex flex-wrap gap-1.5 text-xs font-bold">
            {[
              { id: 'FRIENDS', label: `Friends (${friends.length})` },
              { id: 'REQUESTS', label: `Requests (${requests.incoming.length})` },
              { id: 'SEARCH', label: 'Find Players' },
              { id: 'INVITES', label: `Invites (${invitations.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 min-w-[100px] py-2 px-3 rounded-xl transition cursor-pointer ${tab === t.id ? 'bg-gradient-to-r from-[#FF7A1A]/25 to-[#00CFEA]/20 text-[#00CFEA] border border-[#00CFEA]/40' : 'text-slate-400 hover:text-white'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'FRIENDS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {friends.length === 0 ? (
                <div className="sm:col-span-2 glass-panel rounded-3xl p-8 text-center text-xs text-slate-400">
                  No friends added yet. Switch to <button type="button" onClick={() => setTab('SEARCH')} className="text-[#00CFEA] font-bold underline">Find Players</button> to add your squad!
                </div>
              ) : (
                friends.map((f) => (
                  <div key={f.id} className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-[#00CFEA]/25 to-[#FF7A1A]/15 border border-[#00CFEA]/40 flex items-center justify-center text-lg shrink-0">
                        {f.avatarUrl || '🏏'}
                        <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-950 ${f.online ? 'bg-[#00CFEA]' : 'bg-slate-500'}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{f.displayName}</div>
                        <div className="text-[11px] text-slate-400">@{f.username} · {f.matchesWon}W ({f.winPercentage}%)</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFriend(f.id)}
                      className="neu-btn p-2 rounded-xl text-slate-400 hover:text-red-400 cursor-pointer"
                      title="Remove friend"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'REQUESTS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="glass-panel rounded-3xl p-5 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#00CFEA]">Incoming Requests</h2>
                {requests.incoming.length === 0 ? (
                  <p className="text-xs text-slate-400">No pending incoming requests.</p>
                ) : (
                  requests.incoming.map((r) => (
                    <div key={r.id} className="p-3 rounded-2xl neu-inset flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white">{r.senderDisplayName}</div>
                        <div className="text-[10px] text-slate-400">@{r.senderUsername}</div>
                      </div>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => acceptReq(r.id)} className="p-2 rounded-xl bg-[#00CFEA]/25 border border-[#00CFEA]/50 text-[#5CE8FA] cursor-pointer" aria-label="Accept">
                          <Check className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => rejectReq(r.id)} className="p-2 rounded-xl bg-red-500/20 border border-red-400/40 text-red-300 cursor-pointer" aria-label="Reject">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="glass-panel rounded-3xl p-5 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Sent Requests</h2>
                {requests.outgoing.length === 0 ? (
                  <p className="text-xs text-slate-400">No pending sent requests.</p>
                ) : (
                  requests.outgoing.map((r) => (
                    <div key={r.id} className="p-3 rounded-2xl neu-inset flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">{r.receiverDisplayName}</div>
                        <div className="text-[10px] text-slate-400">@{r.receiverUsername}</div>
                      </div>
                      <span className="text-[10px] font-bold uppercase text-amber-300">Pending</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'SEARCH' && (
            <div className="glass-panel rounded-3xl p-5 space-y-4">
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by username..."
                  className="arena-input flex-1 px-4 py-2.5 rounded-2xl text-sm"
                />
                <button type="submit" className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer">
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </button>
              </form>

              <div className="space-y-2.5">
                {searchResults.map((u) => (
                  <div key={u.id} className="p-3.5 rounded-2xl neu-inset flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>{u.displayName}</span>
                        {u.online && <span className="w-2 h-2 rounded-full bg-[#00CFEA]" title="Online" />}
                      </div>
                      <div className="text-[11px] text-slate-400">@{u.username} · {u.matchesWon} Wins</div>
                    </div>
                    {u.isFriend ? (
                      <span className="text-[11px] font-bold text-[#00CFEA]">Friends</span>
                    ) : (
                      <button type="button" onClick={() => sendRequest(u.id)} className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-[#00CFEA] flex items-center gap-1.5 cursor-pointer">
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add Friend</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'INVITES' && (
            <div className="glass-panel rounded-3xl p-5 space-y-3">
              {invitations.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  <Mail className="w-6 h-6 mx-auto mb-2 opacity-50" />
                  <p>No pending match invitations.</p>
                </div>
              ) : (
                invitations.map((inv) => (
                  <div key={inv.id} className="p-4 rounded-2xl neu-inset flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white">{inv.senderName} invited you!</div>
                      <div className="text-xs text-slate-300 font-scoreboard">
                        Room: <strong className="text-[#00CFEA]">{inv.roomCode}</strong> · {inv.formatType === 'OVERS' ? `${inv.oversLimit} Overs` : `${inv.wicketsLimit} Wickets`}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => respondInvite(inv, true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-xs font-extrabold text-slate-950 cursor-pointer">
                        Join Match
                      </button>
                      <button type="button" onClick={() => respondInvite(inv, false)} className="neu-btn px-3 py-2 rounded-xl text-xs font-bold text-slate-300 cursor-pointer">
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
