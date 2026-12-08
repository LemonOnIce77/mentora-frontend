'use client';

import { FormEvent, KeyboardEvent, useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bot, Calendar, Check, CheckCheck, CheckCircle2, Loader2, Star, UserCheck, Video } from 'lucide-react';
import { ArrowLeft, Clock, MapPin, MessageCircle, Send, ShieldCheck } from '@/components/animated-icons';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SessionRatingModal from '@/components/SessionRatingModal';
import {
  getMentorAvailabilitySlots,
  hasTimeOverlap,
  isActiveBooking,
} from '@/lib/mentor-schedules';

type ChatMessage = {
  id: string;
  senderId: string;
  senderRole?: 'user' | 'bot';
  mode?: 'bot' | 'direct';
  content: string;
  isRead?: boolean;
  readAt?: string | null;
  createdAt: string;
  forwardQuery?: string;
};

type ChatParticipant = {
  id: string;
  name: string;
  photo?: string;
};

type ChatRoom = {
  id: string;
  participantIds: string[];
  participants?: Record<string, ChatParticipant>;
  partnerId: string;
  partnerName: string;
  partnerPhoto?: string;
  messages: ChatMessage[];
};

type BookedSession = {
  id: string;
  mentorId: number | string;
  mentorName: string;
  mentorEmail?: string;
  mentorPhoto?: string;
  menteeId?: number | string;
  menteeName?: string;
  menteeEmail?: string;
  skill: string;
  tanggalSesi: string;
  jamMulai: string;
  jamSelesai: string;
  metode: string;
  lokasi: string;
  topik?: string;
  status: string;
  createdAt: string;
  review?: {
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
};

const STORAGE_KEY = 'mentora_chat_rooms';
const BOOKINGS_KEY = 'mentora_booked_sessions';

const QUICK_FAQ_ITEMS = [
  { id: 'jadwal', label: 'Kapan jadwal kosong mentor ini?', query: 'Kapan jadwal kosong mentor ini?' },
  { id: 'persiapan', label: 'Persiapan sebelum sesi?', query: 'Apa saja yang perlu disiapkan sebelum sesi belajar?' },
  { id: 'biaya', label: 'Apakah berbayar / pakai EduPoints?', query: 'Apakah sesi mentoring ini berbayar atau menggunakan EduPoints?' },
  { id: 'reschedule', label: 'Cara ubah jadwal / reschedule?', query: 'Bagaimana cara mengubah jadwal (reschedule) atau membatalkan sesi?' },
  { id: 'lokasi', label: 'Info link meet / tempat bertemu?', query: 'Bagaimana informasi link meeting atau lokasi bertemu untuk sesi ini?' },
];

export default function ChatPage() {
  const router = useRouter();
  const [partnerId, setPartnerId] = useState('');
  const [partnerName, setPartnerName] = useState('Partner belajar');
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [userPhoto, setUserPhoto] = useState('');
  const [isMentor, setIsMentor] = useState(false);
  const [allRooms, setAllRooms] = useState<ChatRoom[]>([]);
  const [currentRoom, setCurrentRoom] = useState<ChatRoom | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [bookedSessions, setBookedSessions] = useState<BookedSession[]>([]);
  const [completingSessionId, setCompletingSessionId] = useState<string | null>(null);
  const [ratingTargetSession, setRatingTargetSession] = useState<BookedSession | null>(null);
  const [sessionToast, setSessionToast] = useState('');
  // Mode chat: "bot" (FAQ Otomatis) vs "direct" (Tanya Langsung ke Mentor Real-time)
  const [chatMode, setChatMode] = useState<'bot' | 'direct'>('bot');
  const [botTyping, setBotTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pId = params.get('partnerId') || '';
    const pName = params.get('name') || '';
    if (pId) setPartnerId(pId);
    if (pName) setPartnerName(decodeURIComponent(pName));
  }, []);

  const mergeServerMessages = useCallback((room: ChatRoom, serverMsgs: any[]): ChatRoom => {
    if (!Array.isArray(serverMsgs) || serverMsgs.length === 0) return room;
    const map = new Map<string, ChatMessage>();
    room.messages.forEach((m) => map.set(m.id, m));
    serverMsgs.forEach((sm) => {
      const existing = map.get(sm.id);
      if (!existing) {
        map.set(sm.id, {
          id: sm.id,
          senderId: sm.senderId,
          senderRole: sm.senderRole,
          mode: sm.mode,
          content: sm.content,
          isRead: Boolean(sm.isRead),
          readAt: sm.readAt ?? null,
          createdAt: sm.createdAt,
        });
      } else if (Boolean(sm.isRead) !== Boolean(existing.isRead) || (sm.readAt ?? null) !== (existing.readAt ?? null)) {
        map.set(sm.id, {
          ...existing,
          isRead: Boolean(sm.isRead),
          readAt: sm.readAt ?? existing.readAt ?? null,
        });
      }
    });
    const merged = Array.from(map.values()).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
    return { ...room, messages: merged };
  }, []);

  // Resolusi tampilan lawan bicara agar akun Mentor tidak pernah melihat dirinya sendiri sebagai partner
  const resolveRoomForUser = useCallback(
    (
      room: ChatRoom,
      currentId: string,
      currentName: string,
      sessions: BookedSession[],
    ): ChatRoom | null => {
      const ids = Array.isArray(room.participantIds)
        ? room.participantIds.map(String)
        : [];
      if (!ids.includes(currentId)) return null;

      const otherId = ids.find((id) => id !== currentId);
      if (!otherId || otherId === currentId) return null;

      const lowerCurrent = currentName.trim().toLowerCase();
      const participantInfo = room.participants?.[otherId];

      let resolvedName = participantInfo?.name || '';
      let resolvedPhoto = participantInfo?.photo || '';

      if (
        !resolvedName &&
        String(room.partnerId) === otherId &&
        room.partnerName &&
        room.partnerName.trim().toLowerCase() !== lowerCurrent
      ) {
        resolvedName = room.partnerName;
        resolvedPhoto = room.partnerPhoto || '';
      }

      if (!resolvedName) {
        const matchAsMentor = sessions.find((s) => String(s.mentorId) === otherId);
        const matchAsMentee = sessions.find((s) => String(s.menteeId) === otherId);
        if (matchAsMentor && matchAsMentor.mentorName.trim().toLowerCase() !== lowerCurrent) {
          resolvedName = matchAsMentor.mentorName;
          resolvedPhoto = matchAsMentor.mentorPhoto || '';
        } else if (matchAsMentee && (matchAsMentee.menteeName || '').trim().toLowerCase() !== lowerCurrent) {
          resolvedName = matchAsMentee.menteeName || `Mahasiswa #${otherId}`;
        }
      }

      if (!resolvedName) {
        // Cari dari pengirim pesan di dalam room
        const otherMsg = (room.messages || []).find(
          (m) => m.senderId !== 'mentora-bot' && String(m.senderId) === otherId,
        );
        resolvedName = otherMsg ? `Partner Belajar #${otherId}` : `Partner Belajar #${otherId}`;
      }

      const nextParticipants: Record<string, ChatParticipant> = {
        ...(room.participants || {}),
        [currentId]: {
          id: currentId,
          name: currentName,
          photo: room.participants?.[currentId]?.photo || '',
        },
        [otherId]: {
          id: otherId,
          name: resolvedName,
          photo: resolvedPhoto,
        },
      };

      return {
        ...room,
        participantIds: [currentId, otherId],
        participants: nextParticipants,
        partnerId: otherId,
        partnerName: resolvedName,
        partnerPhoto: resolvedPhoto,
      };
    },
    [],
  );

  // Muat data sesi auth dan rooms (TERISOLASI KETAT per akun yang sedang login)
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!res.ok) {
          router.replace('/auth');
          return;
        }
        const data = await res.json();
        if (!data.user) {
          router.replace('/auth');
          return;
        }
        if (String(data.user.role || '').toUpperCase() === 'ADMIN') {
          router.replace('/admin');
          return;
        }

        const currentId = String(data.user.id);
        const currentEmail = String(data.user.email || '').toLowerCase().trim();
        const currentName = data.user.namaLengkap || data.user.namaPanggilan || 'Saya';
        const currentPhoto = data.user.fotoProfil || '';
        const currentIsMentor =
          String(data.user.role || '').toLowerCase() === 'mentor' ||
          data.user.statusMentor === 'APPROVED';
        if (cancelled) return;

        setUserId(currentId);
        setUserName(currentName);
        setUserPhoto(currentPhoto);
        setIsMentor(currentIsMentor);
        if (currentIsMentor) {
          setChatMode('direct');
        }

        // 1. Gabungkan sesi dari server (/api/sessions) dan localStorage, lalu filter ketat hanya milik akun ini
        const localBookingsRaw: BookedSession[] = JSON.parse(
          localStorage.getItem(BOOKINGS_KEY) || '[]'
        );
        let serverBookings: BookedSession[] = [];
        try {
          const sRes = await fetch('/api/sessions', { cache: 'no-store' });
          if (sRes.ok) {
            const sJson = await sRes.json();
            serverBookings = Array.isArray(sJson.sessions) ? sJson.sessions : [];
          }
        } catch {
          // fallback localStorage
        }

        const sessionMap = new Map<string, BookedSession>();
        [...localBookingsRaw, ...serverBookings].forEach((b) => {
          if (b && b.id) sessionMap.set(b.id, b);
        });

        const myBookings = Array.from(sessionMap.values()).filter((b) => {
          const isMentee =
            (b.menteeId !== undefined && String(b.menteeId) === currentId) ||
            Boolean(currentEmail && b.menteeEmail && b.menteeEmail.toLowerCase().trim() === currentEmail);
          const isMentor =
            (b.mentorId !== undefined && String(b.mentorId) === currentId) ||
            Boolean(currentEmail && b.mentorEmail && b.mentorEmail.toLowerCase().trim() === currentEmail);
          return isMentee || isMentor;
        });

        setBookedSessions(myBookings);

        // 2. Muat semua room tersimpan di localStorage + room milik user ini dari server (/api/chat?mine=1)
        let rawStored: ChatRoom[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        try {
          const mineRes = await fetch('/api/chat?mine=1', { cache: 'no-store' });
          if (mineRes.ok) {
            const mineData = await mineRes.json();
            const serverRooms: any[] = Array.isArray(mineData.rooms) ? mineData.rooms : [];
            serverRooms.forEach((sr) => {
              const roomId = sr.roomId;
              const existingIdx = rawStored.findIndex((r) => r.id === roomId);
              if (existingIdx >= 0) {
                rawStored[existingIdx] = mergeServerMessages(
                  {
                    ...rawStored[existingIdx],
                    participants: {
                      ...(rawStored[existingIdx].participants || {}),
                      ...(sr.participants || {}),
                    },
                  },
                  sr.messages || [],
                );
              } else {
                const otherId = (sr.participantIds || []).find((id: string) => String(id) !== currentId) || '';
                if (otherId) {
                  const otherMeta = sr.participants?.[otherId];
                  rawStored = [
                    {
                      id: roomId,
                      participantIds: sr.participantIds || [currentId, otherId],
                      participants: sr.participants || {},
                      partnerId: otherId,
                      partnerName: otherMeta?.name || `Partner #${otherId}`,
                      partnerPhoto: otherMeta?.photo || '',
                      messages: (sr.messages || []).map((sm: any) => ({
                        id: sm.id,
                        senderId: sm.senderId,
                        senderRole: sm.senderRole,
                        mode: sm.mode,
                        content: sm.content,
                        isRead: Boolean(sm.isRead),
                        readAt: sm.readAt ?? null,
                        createdAt: sm.createdAt,
                      })),
                    },
                    ...rawStored,
                  ];
                }
              }
            });
          }
        } catch {
          // fallback localStorage
        }

        // 3. Sinkronkan room otomatis HANYA dari sesi yang melibatkan akun ini (sebagai Mentee atau Mentor)
        myBookings.forEach((b) => {
          const isCurrentUserMentor =
            String(b.mentorId) === currentId ||
            Boolean(currentEmail && b.mentorEmail && b.mentorEmail.toLowerCase().trim() === currentEmail);

          const otherId = isCurrentUserMentor ? String(b.menteeId || '') : String(b.mentorId || '');
          const otherName = isCurrentUserMentor
            ? b.menteeName || 'Mahasiswa Mentee'
            : b.mentorName || 'Mentor';
          const otherPhoto = isCurrentUserMentor ? '' : b.mentorPhoto || '';

          if (!otherId || otherId === currentId) return;

          const roomId = `room-${[currentId, otherId].sort().join('-')}`;
          const exists = rawStored.find((r) => r.id === roomId);
          if (!exists) {
            const newRoom: ChatRoom = {
              id: roomId,
              participantIds: [currentId, otherId],
              participants: {
                [currentId]: { id: currentId, name: currentName, photo: currentPhoto },
                [otherId]: { id: otherId, name: otherName, photo: otherPhoto },
              },
              partnerId: otherId,
              partnerName: otherName,
              partnerPhoto: otherPhoto,
              messages: currentIsMentor
                ? []
                : [
                    {
                      id: `welcome-${b.id}-${otherId}`,
                      senderId: 'mentora-bot',
                      senderRole: 'bot',
                      mode: 'bot',
                      content: `Halo ${currentName}! Saya Asisten Bot Mentora. Sesi belajar materi ${b.skill} bersama ${otherName} telah tercatat untuk ${b.tanggalSesi} pukul ${b.jamMulai}–${b.jamSelesai} WIB.\n\nKamu bisa menanyakan pertanyaan umum lewat Bot Otomatis di bawah, atau beralih ke mode "Chat Langsung ke Mentor (Real-time)" kapan saja!`,
                      createdAt: b.createdAt || new Date().toISOString(),
                    },
                  ],
            };
            rawStored = [newRoom, ...rawStored];
          } else {
            // Pastikan metadata kedua peserta selalu tersimpan lengkap
            exists.participants = {
              ...(exists.participants || {}),
              [currentId]: { id: currentId, name: currentName, photo: currentPhoto },
              [otherId]: { id: otherId, name: otherName, photo: otherPhoto || exists.participants?.[otherId]?.photo || '' },
            };
          }
        });

        // 4. Jika URL meminta partnerId tertentu (dan BUKAN diri sendiri)
        const targetPartnerId = partnerId && partnerId !== currentId ? partnerId : '';
        if (targetPartnerId) {
          const roomId = `room-${[currentId, targetPartnerId].sort().join('-')}`;
          let selected = rawStored.find((item) => item.id === roomId);

          if (!selected) {
            const relatedBooking = myBookings.find(
              (b) => String(b.mentorId) === targetPartnerId || String(b.menteeId) === targetPartnerId,
            );
            const safePartnerName =
              partnerName && partnerName.trim().toLowerCase() !== currentName.trim().toLowerCase()
                ? partnerName
                : relatedBooking
                  ? String(relatedBooking.mentorId) === targetPartnerId
                    ? relatedBooking.mentorName
                    : relatedBooking.menteeName || 'Partner Belajar'
                  : 'Partner Belajar';

            selected = {
              id: roomId,
              participantIds: [currentId, targetPartnerId],
              participants: {
                [currentId]: { id: currentId, name: currentName, photo: currentPhoto },
                [targetPartnerId]: {
                  id: targetPartnerId,
                  name: safePartnerName,
                  photo:
                    relatedBooking && String(relatedBooking.mentorId) === targetPartnerId
                      ? relatedBooking.mentorPhoto || ''
                      : '',
                },
              },
              partnerId: targetPartnerId,
              partnerName: safePartnerName,
              partnerPhoto:
                relatedBooking && String(relatedBooking.mentorId) === targetPartnerId
                  ? relatedBooking.mentorPhoto || ''
                  : '',
              messages: currentIsMentor
                ? []
                : [
                    {
                      id: `bot-intro-${Date.now()}`,
                      senderId: 'mentora-bot',
                      senderRole: 'bot',
                      mode: 'bot',
                      content: `Halo! Saya Asisten Bot Mentora untuk ruang diskusi bersama ${safePartnerName}. Pilih pertanyaan cepat di bawah untuk jawaban instan, atau aktifkan "Chat Langsung ke Mentor" untuk berdiskusi secara real-time.`,
                      createdAt: new Date().toISOString(),
                    },
                  ],
            };
            rawStored = [selected, ...rawStored];
          }

          if (!selected.participantIds.includes(currentId)) {
            setDenied(true);
            return;
          }

          try {
            const srvRes = await fetch(`/api/chat?roomId=${encodeURIComponent(selected.id)}`, {
              cache: 'no-store',
            });
            if (srvRes.ok) {
              const srvData = await srvRes.json();
              selected = mergeServerMessages(
                {
                  ...selected,
                  participants: {
                    ...(selected.participants || {}),
                    ...(srvData.participants || {}),
                  },
                },
                srvData.messages || [],
              );
              rawStored = rawStored.map((r) => (r.id === selected!.id ? selected! : r));
            }
          } catch {
            // fallback localStorage
          }

          localStorage.setItem(STORAGE_KEY, JSON.stringify(rawStored));

          // PENTING: Tampilkan HANYA room milik user ini & sudah di-resolve lawan bicaranya!
          const myVisibleRooms = rawStored
            .map((r) => resolveRoomForUser(r, currentId, currentName, myBookings))
            .filter((r): r is ChatRoom => r !== null);

          const resolvedSelected =
            myVisibleRooms.find((r) => r.id === selected!.id) ||
            resolveRoomForUser(selected, currentId, currentName, myBookings);

          setAllRooms(myVisibleRooms);
          setCurrentRoom(resolvedSelected);
        } else {
          const myVisibleRooms = rawStored
            .map((r) => resolveRoomForUser(r, currentId, currentName, myBookings))
            .filter((r): r is ChatRoom => r !== null);

          if (myVisibleRooms.length > 0) {
            const firstRoom = myVisibleRooms[0];
            try {
              const markRes = await fetch(
                `/api/chat?roomId=${encodeURIComponent(firstRoom.id)}`,
                { cache: 'no-store' },
              );
              if (markRes.ok) {
                const srvData = await markRes.json();
                const updatedFirst = mergeServerMessages(firstRoom, srvData.messages || []);
                rawStored = rawStored.map((r) =>
                  r.id === updatedFirst.id ? updatedFirst : r,
                );
              }
            } catch {
              // ignore network fallback
            }
          }

          localStorage.setItem(STORAGE_KEY, JSON.stringify(rawStored));
          const refreshedVisibleRooms = rawStored
            .map((r) => resolveRoomForUser(r, currentId, currentName, myBookings))
            .filter((r): r is ChatRoom => r !== null);

          setAllRooms(refreshedVisibleRooms);
          if (refreshedVisibleRooms.length > 0) {
            setCurrentRoom(refreshedVisibleRooms[0]);
            setPartnerId(refreshedVisibleRooms[0].partnerId);
            setPartnerName(refreshedVisibleRooms[0].partnerName);
          } else {
            setCurrentRoom(null);
          }
        }
      } catch (error) {
        console.error('Gagal membuka ruang diskusi:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [router, partnerId, partnerName, mergeServerMessages, resolveRoomForUser]);

  // Real-time polling & cross-tab BroadcastChannel sync saat ruang chat terbuka
  useEffect(() => {
    if (!currentRoom || !userId) return;

    const syncFromStorage = () => {
      try {
        const stored: ChatRoom[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const myVisible = stored
          .map((r) => resolveRoomForUser(r, userId, userName, bookedSessions))
          .filter((r): r is ChatRoom => r !== null);
        const fresh = myVisible.find((r) => r.id === currentRoom.id);
        if (fresh && fresh.messages.length !== currentRoom.messages.length) {
          setAllRooms(myVisible);
          setCurrentRoom(fresh);
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener('storage', syncFromStorage);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('mentora_realtime_chat');
      bc.onmessage = (ev) => {
        if (ev.data?.roomId === currentRoom.id) {
          syncFromStorage();
        }
      };
    }

    const pollTimer = window.setInterval(async () => {
      try {
        const [res, sRes] = await Promise.all([
          fetch(`/api/chat?roomId=${encodeURIComponent(currentRoom.id)}`, {
            cache: 'no-store',
          }),
          fetch('/api/sessions', { cache: 'no-store' }).catch(() => null),
        ]);
        if (sRes && sRes.ok) {
          const sJson = await sRes.json().catch(() => null);
          if (Array.isArray(sJson?.sessions)) {
            setBookedSessions(sJson.sessions);
          }
        }
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          setCurrentRoom((prev) => {
            if (!prev || prev.id !== currentRoom.id) return prev;
            const merged = mergeServerMessages(prev, data.messages);
            const readChanged = merged.messages.some(
              (m, idx) => Boolean(m.isRead) !== Boolean(prev.messages[idx]?.isRead),
            );
            if (merged.messages.length === prev.messages.length && !readChanged) return prev;
            const stored: ChatRoom[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            const updated = stored.map((r) => (r.id === merged.id ? merged : r));
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            const myVisible = updated
              .map((r) => resolveRoomForUser(r, userId, userName, bookedSessions))
              .filter((r): r is ChatRoom => r !== null);
            setAllRooms(myVisible);
            return merged;
          });
        }
      } catch {
        // ignore network hiccups
      }
    }, 3000);

    return () => {
      window.removeEventListener('storage', syncFromStorage);
      bc?.close();
      window.clearInterval(pollTimer);
    };
  }, [currentRoom?.id, currentRoom?.messages.length, userId, mergeServerMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentRoom?.messages.length, botTyping]);

  // Cari sesi aktif (PENDING / CONFIRMED / BOOKED) atau sesi COMPLETED terbaru dengan partner yang sedang dibuka
  const activeSession = useMemo(() => {
    if (!currentRoom) return null;
    const forPair = bookedSessions.filter(
      (b) =>
        (String(b.mentorId) === String(currentRoom.partnerId) && String(b.menteeId) === String(userId)) ||
        (String(b.menteeId) === String(currentRoom.partnerId) && String(b.mentorId) === String(userId)),
    );
    const active = forPair.find((b) => isActiveBooking(b.status));
    if (active) return active;
    return forPair.find((b) => String(b.status).toUpperCase() === 'COMPLETED') || null;
  }, [bookedSessions, currentRoom, userId]);

  const handleMarkSessionCompleted = async (session: BookedSession) => {
    if (completingSessionId) return;
    if (
      !window.confirm(
        `Tandai sesi "${session.skill}" bersama ${currentRoom?.partnerName || 'partner'} sebagai selesai? Mentor akan otomatis mendapatkan +5 EduPoints.`
      )
    ) {
      return;
    }
    setCompletingSessionId(session.id);
    setSessionToast('');
    try {
      const res = await fetch('/api/sessions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: session.id, status: 'COMPLETED' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || 'Gagal menyelesaikan sesi belajar.');
        return;
      }
      setBookedSessions((prev) =>
        prev.map((s) => (s.id === session.id ? { ...s, status: 'COMPLETED' } : s)),
      );
      window.dispatchEvent(new Event('profile-updated'));
      setSessionToast(
        isMentor
          ? 'Sesi berhasil ditandai selesai! +5 EduPoints ditambahkan ke akunmu.'
          : 'Sesi telah selesai! Silakan berikan rating untuk mentormu.'
      );
      window.setTimeout(() => setSessionToast(''), 5000);
    } catch {
      alert('Kendala jaringan saat menandai sesi selesai.');
    } finally {
      setCompletingSessionId(null);
    }
  };

  const selectRoom = (room: ChatRoom) => {
    const readNow = new Date().toISOString();
    const markedRoom: ChatRoom = {
      ...room,
      messages: room.messages.map((m) =>
        m.senderId !== userId && m.senderRole !== 'bot' && m.mode !== 'bot' && !m.isRead
          ? { ...m, isRead: true, readAt: readNow }
          : m,
      ),
    };
    setCurrentRoom(markedRoom);
    setAllRooms((prev) => prev.map((r) => (r.id === markedRoom.id ? markedRoom : r)));
    setPartnerId(room.partnerId);
    setPartnerName(room.partnerName);
    window.history.replaceState(
      {},
      '',
      `/chat?partnerId=${room.partnerId}&name=${encodeURIComponent(room.partnerName)}`
    );
    fetch('/api/chat', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: room.id }),
    }).catch(() => {});
  };

  // Generator jawaban otomatis Asisten Bot Mentora berdasarkan FAQ & jadwal mentor real
  const generateBotReply = (query: string): { reply: string; matchedFaq: boolean } => {
    const q = query.toLowerCase();
    const mName = currentRoom?.partnerName || 'Mentor';

    if (q.includes('jadwal') || q.includes('kosong') || q.includes('available') || q.includes('kapan') || q.includes('jam')) {
      const mId = Number(currentRoom?.partnerId || 0);
      const slots = getMentorAvailabilitySlots(mId);
      const openSlots = slots
        .filter(
          (s) =>
            !bookedSessions.some(
              (b) =>
                isActiveBooking(b.status) &&
                String(b.mentorId) === String(mId) &&
                hasTimeOverlap(b.tanggalSesi, b.jamMulai, b.jamSelesai, s.tanggal, s.jamMulai, s.jamSelesai),
            ),
        )
        .slice(0, 4);

      if (openSlots.length > 0) {
        const listText = openSlots
          .map((s) => `• ${s.tanggal} (${s.jamMulai}–${s.jamSelesai} WIB · ${s.metode})`)
          .join('\n');
        return {
          matchedFaq: true,
          reply: `Berikut jadwal kosong terbaru dari ${mName} yang masih tersedia:\n${listText}\n\nKamu bisa langsung memesannya melalui tombol "Pesan Sesi" pada profil mentor agar tidak bentrok.`,
        };
      }
      return {
        matchedFaq: true,
        reply: `Saat ini semua slot bawaan ${mName} sudah terisi. Silakan kirim pesan langsung ke ${mName} menggunakan mode "Chat Langsung ke Mentor" untuk menanyakan waktu alternatif.`,
      };
    }

    if (q.includes('siap') || q.includes('persiapan') || q.includes('bawa') || q.includes('materi')) {
      const skillText = activeSession?.skill || 'materi pilihanmu';
      return {
        matchedFaq: true,
        reply: `Persiapan sebelum sesi ${skillText} bersama ${mName}:\n1. Catat 2–3 pertanyaan atau kendala utama yang ingin dibahas.\n2. Siapkan file proyek, kode, atau desain (Figma/GitHub/dokumen) agar sesi lebih praktik.\n3. Pastikan koneksi internet stabil (jika Daring) atau hadir 5 menit lebih awal (jika Tatap Muka).`,
      };
    }

    if (q.includes('biaya') || q.includes('bayar') || q.includes('gratis') || q.includes('poin') || q.includes('edupoint') || q.includes('sertifikat')) {
      return {
        matchedFaq: true,
        reply: `Mentora adalah platform pertukaran keahlian antarmahasiswa tanpa biaya berlangganan komersial. Mentor mendapatkan EduPoints setelah membimbing sesi belajar yang nantinya bisa ditukarkan menjadi E-Certificate resmi dari Admin Mentora.`,
      };
    }

    if (q.includes('reschedule') || q.includes('ubah jadwal') || q.includes('ganti jadwal') || q.includes('batal')) {
      return {
        matchedFaq: true,
        reply: `Untuk mengubah jadwal (reschedule) atau membatalkan sesi:\n• Buka menu Dashboard → Sesi Belajar.\n• Klik "Batalkan sesi" jika ingin memilih slot baru yang tersedia.\n• Sebaiknya kabari ${mName} minimal 2 jam sebelumnya lewat mode "Chat Langsung ke Mentor".`,
      };
    }

    if (q.includes('link') || q.includes('meet') || q.includes('zoom') || q.includes('lokasi') || q.includes('tempat') || q.includes('dimana')) {
      if (activeSession) {
        return {
          matchedFaq: true,
          reply: `Informasi lokasi/tautan sesi aktifmu bersama ${mName}:\n• Metode: ${activeSession.metode}\n• Platform / Tempat: ${activeSession.lokasi}\n• Jadwal: ${activeSession.tanggalSesi} (${activeSession.jamMulai}–${activeSession.jamSelesai} WIB)\n\nJika butuh tautan rapat spesifik, klik tombol di bawah untuk menanyakan langsung ke ${mName}.`,
        };
      }
      return {
        matchedFaq: true,
        reply: `Saat memesan sesi belajar, kamu dapat memilih platform online (Google Meet, Zoom, Microsoft Teams, Discord) atau lokasi kampus (Open Library, TULT, GKU, Student Center) dari menu dropdown yang tersedia.`,
      };
    }

    if (q.includes('halo') || q.includes('hai') || q.includes('selamat') || q.includes('terima kasih') || q.includes('makasih')) {
      return {
        matchedFaq: true,
        reply: `Halo kembali, ${userName}! Ada yang bisa Asisten Bot Mentora bantu seputar jadwal, persiapan sesi, atau lokasi belajar? Jika ingin menyapa ${mName} secara langsung, klik mode "Chat Langsung ke Mentor (Real-time)" ya!`,
      };
    }

    return {
      matchedFaq: false,
      reply: `Pertanyaanmu cukup spesifik sehingga lebih tepat dijawab langsung oleh ${mName}. Kamu bisa klik tombol "Kirim langsung ke Mentor (Real-time)" di bawah agar pesan ini diteruskan secara real-time!`,
    };
  };

  const appendMessagesToRoom = (newMsgs: ChatMessage[], targetRoom: ChatRoom) => {
    const nextRoom: ChatRoom = {
      ...targetRoom,
      participants: {
        ...(targetRoom.participants || {}),
        [userId]: { id: userId, name: userName, photo: userPhoto },
        [targetRoom.partnerId]: {
          id: targetRoom.partnerId,
          name: targetRoom.partnerName,
          photo: targetRoom.partnerPhoto || '',
        },
      },
      messages: [...targetRoom.messages, ...newMsgs],
    };

    const stored: ChatRoom[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const exists = stored.some((item) => item.id === nextRoom.id);
    const updatedStored = exists
      ? stored.map((item) => (item.id === nextRoom.id ? nextRoom : item))
      : [nextRoom, ...stored];

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedStored));
    const myVisible = updatedStored
      .map((r) => resolveRoomForUser(r, userId, userName, bookedSessions))
      .filter((r): r is ChatRoom => r !== null);
    setAllRooms(myVisible);
    setCurrentRoom(nextRoom);

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('mentora_realtime_chat');
      bc.postMessage({ roomId: nextRoom.id });
      bc.close();
    }

    return nextRoom;
  };

  const persistMessageToServer = (room: ChatRoom, msg: ChatMessage) => {
    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: msg.id,
        roomId: room.id,
        partnerId: room.partnerId,
        partnerName: room.partnerName,
        partnerPhoto: room.partnerPhoto || '',
        content: msg.content,
        senderRole: msg.senderRole || 'user',
        mode: msg.mode || 'direct',
        createdAt: msg.createdAt,
      }),
    }).catch(() => {});
  };

  const sendTextMessage = (rawText: string, overrideMode?: 'bot' | 'direct') => {
    const content = rawText.trim();
    if (!content || !currentRoom || !currentRoom.participantIds.includes(userId)) return;

    const effectiveMode: 'bot' | 'direct' = isMentor ? 'direct' : overrideMode || chatMode;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      senderId: userId,
      senderRole: 'user',
      mode: effectiveMode,
      content,
      createdAt: new Date().toISOString(),
    };

    const updatedRoom = appendMessagesToRoom([userMsg], currentRoom);
    persistMessageToServer(updatedRoom, userMsg);
    setMessage('');

    // Mode Bot FAQ Otomatis hanya untuk Mentee; Mentor selalu chat langsung real-time
    if (!isMentor && effectiveMode === 'bot') {
      setBotTyping(true);
      const { reply, matchedFaq } = generateBotReply(content);
      window.setTimeout(() => {
        const botMsg: ChatMessage = {
          id: `bot-${Date.now()}`,
          senderId: 'mentora-bot',
          senderRole: 'bot',
          mode: 'bot',
          content: reply,
          createdAt: new Date().toISOString(),
          forwardQuery: matchedFaq ? undefined : content,
        };
        setCurrentRoom((latestRoom) => {
          if (!latestRoom || latestRoom.id !== updatedRoom.id) return latestRoom;
          const next = appendMessagesToRoom([botMsg], latestRoom);
          persistMessageToServer(next, botMsg);
          return next;
        });
        setBotTyping(false);
      }, 450);
    }
  };

  const sendMessage = (event?: FormEvent) => {
    event?.preventDefault();
    sendTextMessage(message);
  };

  const handleForwardToMentor = (queryText?: string) => {
    setChatMode('direct');
    if (queryText) {
      sendTextMessage(queryText, 'direct');
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const getVisibleMessages = (msgs: ChatMessage[]) =>
    isMentor
      ? msgs.filter(
          (m) =>
            m.senderRole !== 'bot' &&
            m.senderId !== 'mentora-bot' &&
            m.mode !== 'bot',
        )
      : msgs;

  const visibleRoomMessages = currentRoom
    ? getVisibleMessages(currentRoom.messages)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">
        {/* Top Header Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href={isMentor ? '/matching' : '/dashboard'}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-1.5 text-xs font-bold text-ink shadow-2xs transition hover:border-primary hover:text-primary hover:bg-primary-soft/30 active:scale-[0.98]"
            >
              <ArrowLeft className="h-4 w-4 text-primary" />
              <span>{isMentor ? 'Kembali ke Cari Partner' : 'Kembali ke Dashboard'}</span>
            </Link>
            <span aria-hidden="true" className="h-4 border-l border-line" />
            <span className="text-xs font-semibold text-ink-muted">
              Ruang Diskusi &amp; Sesi Belajar
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-success-tint border border-success-soft px-3 py-1 text-[11px] font-bold text-success flex items-center gap-1.5 shadow-2xs">
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-success" />
              <span>
                {isMentor ? 'Chat Langsung Real-time Aktif' : 'Real-time & Asisten Bot Aktif'}
              </span>
            </span>
          </div>
        </div>

        {/* Main Chat Box Container */}
        <section className="flex-1 overflow-hidden rounded-3xl border border-line bg-surface shadow-soft-card min-h-[640px] flex flex-col md:flex-row">
          {loading ? (
            <div className="flex flex-1 items-center justify-center gap-3 text-ink-muted">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-sm font-semibold">Membuka ruang diskusi...</span>
            </div>
          ) : denied ? (
            <div className="m-auto max-w-lg p-8 text-center">
              <ShieldCheck className="mx-auto h-12 w-12 text-danger" />
              <h1 className="mt-3 text-xl font-bold text-ink">Akses Ditolak</h1>
              <p className="mt-2 text-sm text-ink-muted">
                Percakapan ini bersifat privat antara dua pengguna yang terlibat.
              </p>
            </div>
          ) : (
            <>
              {/* Sidebar Daftar Percakapan (Inbox) */}
              <aside className="w-full md:w-80 border-r border-line flex flex-col bg-canvas">
                <div className="p-4 border-b border-line flex items-center justify-between">
                  <h2 className="font-extrabold text-sm text-ink flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-primary" />
                    <span>Daftar Percakapan</span>
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary-tint text-primary border border-primary-border">
                    {allRooms.length}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-line">
                  {allRooms.length > 0 ? (
                    allRooms.map((r) => {
                      const isSelected = currentRoom?.id === r.id;
                      const roomVisibleMsgs = getVisibleMessages(r.messages);
                      const lastMsg = roomVisibleMsgs[roomVisibleMsgs.length - 1];
                      const unreadCount = isSelected
                        ? 0
                        : roomVisibleMsgs.filter(
                            (m) =>
                              m.senderId !== userId &&
                              m.senderRole !== 'bot' &&
                              m.mode !== 'bot' &&
                              !m.isRead,
                          ).length;
                      return (
                        <button
                          key={r.id}
                          onClick={() => selectRoom(r)}
                          className={`w-full p-4 text-left transition flex items-start gap-3 ${
                            isSelected
                              ? 'bg-primary-tint border-l-4 border-primary shadow-xs'
                              : 'hover:bg-primary-tint/50'
                          }`}
                        >
                          {r.partnerPhoto ? (
                            <img
                              src={r.partnerPhoto}
                              alt={r.partnerName}
                              className="w-11 h-11 rounded-2xl object-cover shrink-0 border border-line shadow-xs"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-2xl bg-primary-soft text-primary font-bold flex items-center justify-center shrink-0">
                              {r.partnerName.charAt(0)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <h3
                                className={`text-xs font-bold truncate ${
                                  isSelected ? 'text-primary' : 'text-ink-secondary'
                                }`}
                              >
                                {r.partnerName}
                              </h3>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {unreadCount > 0 && (
                                  <span className="inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white tabular-nums">
                                    {unreadCount}
                                  </span>
                                )}
                                {lastMsg && (
                                  <time className="text-[10px] text-ink-muted">
                                    {new Date(lastMsg.createdAt).toLocaleTimeString('id-ID', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </time>
                                )}
                              </div>
                            </div>
                            <p className="text-[11px] text-ink-muted truncate mt-0.5 flex items-center gap-1">
                              {lastMsg &&
                                lastMsg.senderId === userId &&
                                lastMsg.mode !== 'bot' &&
                                (lastMsg.isRead ? (
                                  <CheckCheck className="size-3 shrink-0 text-primary" />
                                ) : (
                                  <Check className="size-3 shrink-0 text-ink-muted" />
                                ))}
                              <span className="truncate">
                                {lastMsg ? lastMsg.content : 'Belum ada pesan...'}
                              </span>
                            </p>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="p-8 text-center text-xs text-ink-muted">
                      <p>Belum ada percakapan aktif.</p>
                      <Link
                        href={isMentor ? '/matching' : '/dashboard'}
                        className="inline-block mt-3 px-3 py-1.5 rounded-lg action-primary text-[11px] font-bold shadow-xs transition"
                      >
                        {isMentor ? 'Cari Partner' : 'Cari Mentor'}
                      </Link>
                    </div>
                  )}
                </div>
              </aside>

              {/* Area Chat Room Aktif */}
              <div className="flex-1 flex flex-col min-w-0">
                {currentRoom ? (
                  <>
                    {/* Header Chat */}
                    <header className="p-4 sm:px-6 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-surface">
                      <div className="flex items-center gap-3 min-w-0">
                        {currentRoom.partnerPhoto ? (
                          <img
                            src={currentRoom.partnerPhoto}
                            alt={currentRoom.partnerName}
                            className="w-10 h-10 rounded-2xl object-cover border border-line"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-2xl bg-primary-soft text-primary flex items-center justify-center font-bold">
                            {currentRoom.partnerName.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h1 className="font-extrabold text-ink text-sm truncate flex items-center gap-1.5">
                            <span>{currentRoom.partnerName}</span>
                            {!isMentor && (
                              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
                            )}
                          </h1>
                          <p className="text-[11px] text-ink-muted truncate">
                            {isMentor
                              ? 'Chat Langsung Real-time'
                              : chatMode === 'bot'
                                ? 'Mode Asisten Bot Otomatis (FAQ Cepat)'
                                : 'Mode Chat Langsung ke Mentor (Real-time)'}
                          </p>
                        </div>
                      </div>

                      {!isMentor && (
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/mentors/${currentRoom.partnerId}`}
                            className="px-3 py-1.5 rounded-xl border border-line hover:bg-canvas text-[11px] font-bold text-ink-secondary transition shrink-0"
                          >
                            Lihat Profil Mentor
                          </Link>
                        </div>
                      )}
                    </header>

                    {/* Banner Info Sesi yang Dipesan */}
                    {activeSession && (() => {
                      const statusUpper = String(activeSession.status || '').toUpperCase();
                      const isSessionMentee = String(activeSession.menteeId) === String(userId);
                      const canComplete = statusUpper === 'CONFIRMED' || statusUpper === 'BOOKED';
                      const isCompleted = statusUpper === 'COMPLETED';
                      return (
                        <div className="bg-canvas border-b border-line px-4 sm:px-6 py-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                                <Calendar className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-ink flex flex-wrap items-center gap-1.5">
                                  <span>Sesi Belajar: {activeSession.skill}</span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${
                                      statusUpper === 'PENDING'
                                        ? 'bg-warning-tint text-warning-accent border-warning-soft'
                                        : isCompleted
                                          ? 'bg-primary-soft text-primary border-primary/25'
                                          : 'bg-success-tint text-success border-success-soft'
                                    }`}
                                  >
                                    {statusUpper === 'PENDING'
                                      ? 'Menunggu Persetujuan'
                                      : isCompleted
                                        ? 'Sesi Selesai'
                                        : 'Terkonfirmasi'}
                                  </span>
                                </p>
                                <p className="text-[11px] text-ink-muted flex flex-wrap items-center gap-2 mt-0.5">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-ink-muted" />
                                    {activeSession.tanggalSesi} ({activeSession.jamMulai} -{' '}
                                    {activeSession.jamSelesai} WIB)
                                  </span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    {activeSession.metode === 'Online' ? (
                                      <Video className="w-3 h-3 text-primary" />
                                    ) : (
                                      <MapPin className="w-3 h-3 text-ink-muted" />
                                    )}
                                    {activeSession.metode} · {activeSession.lokasi}
                                  </span>
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {canComplete && (
                                <button
                                  type="button"
                                  disabled={completingSessionId === activeSession.id}
                                  onClick={() => void handleMarkSessionCompleted(activeSession)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-[11px] font-bold text-white shadow-2xs transition hover:bg-primary-accent disabled:opacity-60"
                                >
                                  {completingSessionId === activeSession.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>Sesi Selesai</span>
                                </button>
                              )}

                              {isCompleted && isSessionMentee && !activeSession.review && (
                                <button
                                  type="button"
                                  onClick={() => setRatingTargetSession(activeSession)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-[11px] font-bold text-white shadow-2xs transition hover:bg-primary-accent"
                                >
                                  <Star className="w-3.5 h-3.5 fill-warning-highlight text-warning-highlight" />
                                  <span>Beri Rating Mentor</span>
                                </button>
                              )}

                              {isCompleted && activeSession.review && (
                                <span className="inline-flex items-center gap-1 rounded-xl border border-warning-border/60 bg-warning-tint px-3 py-1.5 text-[11px] font-bold text-warning">
                                  <Star className="w-3.5 h-3.5 fill-warning-highlight text-warning-stroke" />
                                  <span>Dinilai {activeSession.review.rating}/5</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {sessionToast && (
                            <div className="rounded-xl border border-success-soft bg-success-tint px-3 py-2 text-[11px] font-semibold text-success">
                              ✓ {sessionToast}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Chat Messages Stream */}
                    <div className="flex-1 space-y-4 overflow-y-auto bg-canvas p-4 sm:p-6">
                      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-3.5 text-center text-xs leading-relaxed text-ink-muted shadow-soft-card">
                        {isMentor ? (
                          <>
                            Ruang diskusi privat bersama{' '}
                            <strong className="text-ink">{currentRoom.partnerName}</strong>. Pesan yang kamu kirim akan langsung diterima secara real-time.
                          </>
                        ) : (
                          <>
                            Ruang diskusi privat bersama{' '}
                            <strong className="text-ink">{currentRoom.partnerName}</strong>. Gunakan{' '}
                            <strong className="text-primary">Bot FAQ Otomatis</strong> untuk jawaban cepat, atau beralih ke{' '}
                            <strong className="text-success">Chat Langsung ke Mentor</strong> untuk komunikasi real-time.
                          </>
                        )}
                      </div>

                      {visibleRoomMessages.map((item) => {
                        const isMe = item.senderId === userId;
                        const isBot = item.senderRole === 'bot' || item.senderId === 'mentora-bot';
                        return (
                          <div
                            key={item.id}
                            className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-soft-card ${
                                isMe
                                  ? 'rounded-tr-xs border border-primary-border bg-primary-tint text-ink'
                                  : isBot
                                    ? 'rounded-tl-xs border border-primary/25 bg-surface text-ink'
                                    : 'rounded-tl-xs border border-line bg-surface text-ink'
                              }`}
                            >
                              {isBot && (
                                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-primary">
                                  <Bot className="size-3.5" />
                                  <span>Asisten Bot Mentora · Jawaban Otomatis</span>
                                </div>
                              )}
                              {isMe && item.mode === 'direct' && (
                                <div className="mb-1 flex items-center justify-end gap-1 text-[10px] font-bold text-success">
                                  <UserCheck className="size-3" />
                                  <span>
                                    {isMentor
                                      ? 'Terkirim langsung (Real-time)'
                                      : 'Terkirim langsung ke Mentor (Real-time)'}
                                  </span>
                                </div>
                              )}
                              <p className="whitespace-pre-wrap">{item.content}</p>

                              {isBot && !isMentor && (
                                <div className="mt-2.5 pt-2 border-t border-line/70 flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleForwardToMentor(item.forwardQuery)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary hover:text-white transition"
                                  >
                                    <UserCheck className="size-3.5" />
                                    <span>
                                      {item.forwardQuery
                                        ? `Teruskan pertanyaan ini ke ${currentRoom.partnerName} (Real-time)`
                                        : `Tanya langsung ke ${currentRoom.partnerName} (Real-time)`}
                                    </span>
                                  </button>
                                </div>
                              )}

                              <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] font-medium text-ink-muted">
                                <time>
                                  {new Date(item.createdAt).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </time>
                                {isMe && item.mode !== 'bot' && (
                                  <span
                                    className={`inline-flex items-center gap-0.5 font-semibold ${
                                      item.isRead ? 'text-primary' : 'text-ink-muted'
                                    }`}
                                  >
                                    {item.isRead ? (
                                      <>
                                        <CheckCheck className="size-3" />
                                        <span>Dibaca</span>
                                      </>
                                    ) : (
                                      <>
                                        <Check className="size-3" />
                                        <span>Terkirim</span>
                                      </>
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {!isMentor && botTyping && (
                        <div className="flex justify-start">
                          <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-xs border border-primary/20 bg-surface px-4 py-2.5 text-xs text-ink-muted shadow-soft-card">
                            <Bot className="size-4 text-primary animate-bounce" />
                            <span>Asisten Bot sedang menyiapkan jawaban...</span>
                          </div>
                        </div>
                      )}

                      <div ref={messagesEndRef} />
                    </div>

                    {/* Panel Pilihan Mode (Bot FAQ vs Langsung ke Mentor Real-time) + Quick FAQ Chips — khusus Mentee */}
                    {!isMentor && (
                      <div className="border-t border-line bg-canvas/70 px-3 py-2.5 sm:px-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div
                            role="tablist"
                            aria-label="Mode pesan"
                            className="inline-flex rounded-xl border border-line bg-surface p-1 shadow-2xs"
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={chatMode === 'bot'}
                              onClick={() => setChatMode('bot')}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                chatMode === 'bot'
                                  ? 'bg-primary text-white shadow-2xs'
                                  : 'text-ink-secondary hover:text-ink'
                              }`}
                            >
                              <Bot className="size-3.5" />
                              <span>Bantuan Bot (FAQ Otomatis)</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={chatMode === 'direct'}
                              onClick={() => setChatMode('direct')}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                chatMode === 'direct'
                                  ? 'bg-success text-white shadow-2xs'
                                  : 'text-ink-secondary hover:text-ink'
                              }`}
                            >
                              <UserCheck className="size-3.5" />
                              <span>Tanya Langsung ke Mentor (Real-time)</span>
                            </button>
                          </div>

                          <span className="text-[11px] font-medium text-ink-muted">
                            {chatMode === 'bot'
                              ? 'Jawaban otomatis instan untuk pertanyaan umum'
                              : `Terkirim langsung real-time ke ${currentRoom.partnerName}`}
                          </span>
                        </div>

                        {chatMode === 'bot' && (
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            <span className="shrink-0 text-[11px] font-bold text-primary">
                              Sering ditanyakan:
                            </span>
                            {QUICK_FAQ_ITEMS.map((faq) => (
                              <button
                                key={faq.id}
                                type="button"
                                onClick={() => sendTextMessage(faq.query, 'bot')}
                                className="shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-semibold text-ink-secondary transition hover:border-primary hover:bg-primary-tint hover:text-primary"
                              >
                                {faq.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Chat Input Bar */}
                    <form
                      onSubmit={sendMessage}
                      className="flex items-end gap-2.5 border-t border-line p-3 sm:p-4 bg-surface"
                    >
                      <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        rows={1}
                        placeholder={
                          isMentor
                            ? `Tulis pesan langsung ke ${currentRoom.partnerName}... (Enter untuk kirim)`
                            : chatMode === 'bot'
                              ? 'Ketik pertanyaan umum untuk Asisten Bot Mentora... (Enter untuk kirim)'
                              : `Tulis pesan langsung ke ${currentRoom.partnerName} secara real-time... (Enter untuk kirim)`
                        }
                        className="max-h-28 min-h-11 flex-1 resize-y rounded-2xl border border-line px-4 py-2.5 text-xs sm:text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
                      />
                      <button
                        type="submit"
                        disabled={!message.trim()}
                        aria-label="Kirim pesan"
                        className={`h-11 px-4 rounded-2xl disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0 text-xs font-bold text-white transition shadow-xs ${
                          isMentor
                            ? 'action-primary'
                            : chatMode === 'direct'
                              ? 'bg-success hover:bg-success/90'
                              : 'action-primary'
                        }`}
                      >
                        <Send className="h-4 w-4" />
                        <span className="hidden sm:inline">
                          {isMentor ? 'Kirim' : chatMode === 'bot' ? 'Tanya Bot' : 'Kirim Real-time'}
                        </span>
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="m-auto max-w-sm p-8 text-center">
                    <MessageCircle className="mx-auto h-12 w-12 text-ink-muted mb-3" />
                    <h3 className="text-base font-bold text-ink">
                      Pilih Percakapan
                    </h3>
                    <p className="mt-1 text-xs text-ink-muted">
                      {isMentor
                        ? 'Pilih percakapan di sidebar kiri atau temukan partner belajar baru di Cari Partner.'
                        : 'Pilih salah satu pesan di sidebar kiri atau booking sesi belajar baru.'}
                    </p>
                    <Link
                      href={isMentor ? '/matching' : '/dashboard'}
                      className="mt-4 inline-block px-5 py-2.5 rounded-xl action-primary text-xs font-bold transition shadow-xs"
                    >
                      {isMentor ? 'Cari Partner' : 'Jelajahi Mentor'}
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <SessionRatingModal
        isOpen={Boolean(ratingTargetSession)}
        onClose={() => setRatingTargetSession(null)}
        session={
          ratingTargetSession
            ? {
                id: ratingTargetSession.id,
                mentorName: ratingTargetSession.mentorName,
                skill: ratingTargetSession.skill,
                tanggalSesi: ratingTargetSession.tanggalSesi,
              }
            : null
        }
        onSubmitted={(review) => {
          if (!ratingTargetSession) return;
          const targetId = ratingTargetSession.id;
          setBookedSessions((prev) =>
            prev.map((s) => (s.id === targetId ? { ...s, review } : s)),
          );
          setSessionToast(`Terima kasih! Rating ${review.rating}/5 berhasil dikirim untuk mentor.`);
          window.setTimeout(() => setSessionToast(''), 5000);
        }}
      />

      <Footer workspace />
    </div>
  );
}
