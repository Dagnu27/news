import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  ListTodo,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Square,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANG_LIST, type LangCode } from '@/lib/i18n';
import { stopAllAudio, toggleReadAloud } from '@/lib/audio';
import { ReadableText, SpeakerButton, useAudioState } from '@/components/SpeakerButton';
import {
  DEFAULT_DURESS_SEQUENCE,
  DEFAULT_SEARCH_SECRET,
  DEFAULT_TAP_SEQUENCE,
  sha256Hex,
  useAppState,
} from '@/state/appState';
import type { DisguiseSkin, DisguiseUnlockContext } from './types';

type CalendarCategory = 'work' | 'personal' | 'errands';
type PresetEventKey =
  | 'morning-standup'
  | 'clinic-appointment'
  | 'grocery-errand'
  | 'family-call'
  | 'budget-review'
  | 'utility-payment';
type PresetTaskKey =
  | 'pay-water'
  | 'call-sister'
  | 'pick-supplies'
  | 'review-notes';

interface CalendarEvent {
  id: string;
  dateKey: string;
  time: string;
  category: CalendarCategory;
  presetKey?: PresetEventKey;
  customTitle?: string;
  customNote?: string;
}

interface TaskItem {
  id: string;
  presetKey?: PresetTaskKey;
  label?: string;
  done: boolean;
}

const CATEGORIES: Array<{
  id: CalendarCategory;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  dotClass: string;
}> = [
  { id: 'work', Icon: Briefcase, dotClass: 'bg-teal' },
  { id: 'personal', Icon: User, dotClass: 'bg-plum' },
  { id: 'errands', Icon: ShoppingBag, dotClass: 'bg-orange' },
];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, delta: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta);
}

function buildInitialEvents(today: Date): CalendarEvent[] {
  return [
    {
      id: 'ev-1',
      dateKey: toDateKey(today),
      time: '09:30',
      category: 'work',
      presetKey: 'morning-standup',
    },
    {
      id: 'ev-2',
      dateKey: toDateKey(today),
      time: '16:30',
      category: 'errands',
      presetKey: 'grocery-errand',
    },
    {
      id: 'ev-3',
      dateKey: toDateKey(addDays(today, 1)),
      time: '14:00',
      category: 'personal',
      presetKey: 'clinic-appointment',
    },
    {
      id: 'ev-4',
      dateKey: toDateKey(addDays(today, 2)),
      time: '18:30',
      category: 'personal',
      presetKey: 'family-call',
    },
    {
      id: 'ev-5',
      dateKey: toDateKey(addDays(today, 4)),
      time: '10:00',
      category: 'work',
      presetKey: 'budget-review',
    },
    {
      id: 'ev-6',
      dateKey: toDateKey(addDays(today, -1)),
      time: '11:00',
      category: 'errands',
      presetKey: 'utility-payment',
    },
  ];
}

function SimpleCalendarView({
  ctx,
  duressMode = false,
}: {
  ctx: DisguiseUnlockContext;
  duressMode?: boolean;
}) {
  const { t } = useTranslation();
  const { language, setLanguage, muted, audioStatusNotice } = useAppState();
  const audioState = useAudioState();

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [tab, setTab] = useState<'calendar' | 'agenda' | 'tasks'>('calendar');
  const [calendarView, setCalendarView] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(today));
  const [events, setEvents] = useState<CalendarEvent[]>(() => buildInitialEvents(today));

  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('10:00');
  const [newEventCat, setNewEventCat] = useState<CalendarCategory>('work');
  const [newEventNote, setNewEventNote] = useState('');

  const [activeCategory, setActiveCategory] = useState<CalendarCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>([
    { id: 't-1', presetKey: 'pay-water', done: false },
    { id: 't-2', presetKey: 'call-sister', done: false },
    { id: 't-3', presetKey: 'pick-supplies', done: false },
    { id: 't-4', presetKey: 'review-notes', done: true },
  ]);
  const [newTask, setNewTask] = useState('');

  // Secret category tap buffer (resets after 20 seconds idle)
  const tapHistoryRef = useRef<CalendarCategory[]>([]);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = t('app.calendarTitle');
    }
  }, [language, t]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleCategoryTap = async (cat: CalendarCategory) => {
    setActiveCategory((prev) => (prev === cat ? 'all' : cat));
    if (duressMode) return;

    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      tapHistoryRef.current = [];
    }, 20_000);

    const nextHistory = [...tapHistoryRef.current, cat].slice(-6);
    tapHistoryRef.current = nextHistory;

    const targetHash =
      ctx.unlockHash || (await sha256Hex(DEFAULT_TAP_SEQUENCE.join(',')));
    const duressTarget =
      ctx.duressHash || (await sha256Hex(DEFAULT_DURESS_SEQUENCE.join(',')));

    for (let len = 3; len <= Math.min(6, nextHistory.length); len++) {
      const candidate = nextHistory.slice(-len).join(',');
      const candHash = await sha256Hex(candidate);
      if (candHash === targetHash) {
        tapHistoryRef.current = [];
        ctx.onUnlock();
        return;
      }
      if (candHash === duressTarget) {
        tapHistoryRef.current = [];
        ctx.onDuress();
        return;
      }
    }
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (!duressMode && val.trim().toLowerCase() === DEFAULT_SEARCH_SECRET) {
      setSearchQuery('');
      ctx.onUnlock();
    }
  };

  const getEventTitle = (ev: CalendarEvent): string =>
    ev.presetKey ? t(`calendar.presetEvents.${ev.presetKey}.title`) : ev.customTitle ?? '';

  const getEventNote = (ev: CalendarEvent): string =>
    ev.presetKey ? t(`calendar.presetEvents.${ev.presetKey}.note`) : ev.customNote ?? '';

  const getTaskLabel = (item: TaskItem): string =>
    item.presetKey ? t(`calendar.presetTasks.${item.presetKey}`) : item.label ?? '';

  const eventMatchesFilters = (ev: CalendarEvent): boolean => {
    if (activeCategory !== 'all' && ev.category !== activeCategory) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      getEventTitle(ev).toLowerCase().includes(q) ||
      getEventNote(ev).toLowerCase().includes(q)
    );
  };

  const filteredEvents = events
    .filter(eventMatchesFilters)
    .sort((a, b) => `${a.dateKey}-${a.time}`.localeCompare(`${b.dateKey}-${b.time}`));

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const ev of events) {
      if (!map[ev.dateKey]) map[ev.dateKey] = [];
      map[ev.dateKey].push(ev);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.time.localeCompare(b.time));
    }
    return map;
  }, [events]);

  const months = t('calendar.months', { returnObjects: true }) as string[];
  const weekdaysShort = t('calendar.weekdaysShort', {
    returnObjects: true,
  }) as string[];

  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [selectedDateKey]);

  const calendarDays = useMemo(() => {
    if (calendarView === 'week') {
      const startOfWeek = addDays(selectedDateObj, -selectedDateObj.getDay());
      return Array.from({ length: 7 }).map((_, i) => addDays(startOfWeek, i));
    }
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = firstOfMonth.getDay();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const startDate = new Date(year, month, 1 - startOffset);
    return Array.from({ length: totalCells }).map((_, i) => addDays(startDate, i));
  }, [calendarView, cursorDate, selectedDateObj]);

  const formatDateDisplay = (dateObj: Date) =>
    `${weekdaysShort[dateObj.getDay()]}, ${months[dateObj.getMonth()]} ${dateObj.getDate()}`;

  const formattedSelectedDate = formatDateDisplay(selectedDateObj);

  const calendarHeading = useMemo(() => {
    if (calendarView === 'week' && calendarDays.length === 7) {
      const first = calendarDays[0];
      const last = calendarDays[6];
      if (first.getMonth() === last.getMonth()) {
        return `${months[first.getMonth()]} ${first.getDate()}–${last.getDate()}, ${first.getFullYear()}`;
      }
      return `${months[first.getMonth()]} ${first.getDate()} – ${months[last.getMonth()]} ${last.getDate()}, ${last.getFullYear()}`;
    }
    return `${months[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;
  }, [calendarView, calendarDays, cursorDate, months]);

  const selectedDayEvents = (eventsByDate[selectedDateKey] ?? []).filter(eventMatchesFilters);
  const todayKey = toDateKey(today);
  const hasActiveFilter = activeCategory !== 'all' || searchQuery.trim().length > 0;

  const navigatePeriod = (dir: -1 | 1) => {
    if (calendarView === 'week') {
      const next = addDays(selectedDateObj, dir * 7);
      setSelectedDateKey(toDateKey(next));
      setCursorDate(new Date(next.getFullYear(), next.getMonth(), 1));
    } else {
      setCursorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + dir, 1));
    }
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newEventTitle.trim();
    if (!title) return;
    setEvents((prev) => [
      ...prev,
      {
        id: `ev-${Date.now()}`,
        dateKey: selectedDateKey,
        time: newEventTime || '09:00',
        category: newEventCat,
        customTitle: title,
        customNote: newEventNote.trim(),
      },
    ]);
    setNewEventTitle('');
    setNewEventNote('');
  };

  const deleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
  };

  const getCategoryMeta = (cat: CalendarCategory) =>
    CATEGORIES.find((c) => c.id === cat) ?? CATEGORIES[0];

  const openTaskCount = tasks.filter((item) => !item.done).length;

  return (
    <div className="min-h-screen bg-kitchen-bg text-kitchen-text">
      {/* Compact 3-Zone Header */}
      <header className="sticky top-0 z-30 border-b border-kitchen-border bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
          {/* Zone 1: Brand Wordmark + Read Aloud */}
          <div className="flex items-center gap-2 shrink-0">
            <CalendarIcon className="h-5 w-5 text-teal shrink-0" aria-hidden="true" />
            <h1 className="text-base font-bold tracking-tight text-kitchen-text whitespace-nowrap">
              {t('app.calendarTitle')}
            </h1>
            <SpeakerButton
              audioKey="calendar_title"
              text={t('app.calendarTitle')}
              compact
              ariaLabel={t('common.readAloud')}
            />
          </div>

          {/* Zone 2: Desktop Nav Links */}
          <nav
            aria-label={t('calendar.navCalendar')}
            className="hidden md:flex items-center gap-6 text-sm font-semibold"
          >
            {(
              [
                ['calendar', t('calendar.navCalendar')],
                ['agenda', t('calendar.navAgenda')],
                ['tasks', `${t('calendar.navTasks')} (${openTaskCount})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-2 transition-colors ${
                  tab === id
                    ? 'border-kitchen-text text-kitchen-text'
                    : 'border-transparent text-kitchen-muted hover:text-kitchen-text'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Language Switcher */}
          <div className="relative shrink-0">
            <button
              type="button"
              data-testid="calendar-lang-btn"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-label={t('bottom.chooseLanguageTitle')}
              className="min-h-[44px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-kitchen-border bg-kitchen-bg px-3 text-xs font-semibold text-kitchen-text hover:bg-white transition-colors"
            >
              <Globe className="h-4 w-4 text-kitchen-muted shrink-0" aria-hidden="true" />
              <span>{LANG_LIST.find((l) => l.code === language)?.nativeLabel}</span>
            </button>
            {langMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-44 rounded-2xl border border-kitchen-border bg-white p-1.5 shadow-lg z-50"
              >
                {LANG_LIST.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    role="menuitem"
                    data-testid={`calendar-lang-${l.code}`}
                    onClick={() => {
                      setLanguage(l.code as LangCode);
                      setLangMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                      language === l.code
                        ? 'bg-kitchen-text text-white'
                        : 'text-kitchen-text hover:bg-kitchen-bg'
                    }`}
                  >
                    <span>{l.nativeLabel}</span>
                    {language === l.code && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Tabs (kept compact for <=15% sticky height) */}
        <nav
          aria-label={t('calendar.navCalendar')}
          className="grid grid-cols-3 border-t border-kitchen-border bg-white text-xs font-semibold md:hidden"
        >
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 whitespace-nowrap px-2 ${
              tab === 'calendar'
                ? 'border-b-2 border-kitchen-text text-kitchen-text'
                : 'text-kitchen-muted'
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('calendar.navCalendar')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('agenda')}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 whitespace-nowrap px-2 ${
              tab === 'agenda'
                ? 'border-b-2 border-kitchen-text text-kitchen-text'
                : 'text-kitchen-muted'
            }`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('calendar.navAgenda')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('tasks')}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 whitespace-nowrap px-2 ${
              tab === 'tasks'
                ? 'border-b-2 border-kitchen-text text-kitchen-text'
                : 'text-kitchen-muted'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('calendar.navTasks')}</span>
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-4 sm:py-5 space-y-4">
        {/* Active Read-Aloud Playback Bar */}
        {audioState.status !== 'idle' && (
          <div
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-2xl border border-teal/35 bg-sunrise/40 px-4 py-2 text-xs shadow-sm"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Volume2
                className={`h-4 w-4 shrink-0 text-teal ${
                  audioState.status === 'playing' ? 'animate-pulse' : ''
                }`}
                aria-hidden="true"
              />
              <span className="font-bold text-teal shrink-0">
                {t('common.readingNow')}:
              </span>
              <span className="truncate font-medium text-kitchen-text">
                {audioState.activeText}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  void toggleReadAloud(
                    audioState.activeId || 'calendar_global',
                    'calendar_global',
                    audioState.activeText,
                    language,
                    muted
                  )
                }
                aria-label={
                  audioState.status === 'playing'
                    ? t('common.pause')
                    : t('common.resume')
                }
                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-kitchen-border bg-white px-2.5 text-[11px] font-bold text-kitchen-text"
              >
                {audioState.status === 'playing' ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('common.pause')}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>{t('common.resume')}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={stopAllAudio}
                aria-label={t('common.stop')}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-kitchen-text px-2.5 text-[11px] font-bold text-white"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{t('common.stop')}</span>
              </button>
            </div>
          </div>
        )}

        {audioStatusNotice && (
          <div aria-live="polite">
            <p className="rounded-xl border border-kitchen-border bg-white px-4 py-2 text-xs font-medium text-kitchen-text shadow-sm">
              {audioStatusNotice}
            </p>
          </div>
        )}

        {/* Demo Mode Only Hint Banner */}
        {ctx.demoMode && !duressMode && (
          <div
            data-testid="demo-calendar-hint"
            className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
          >
            <ReadableText
              audioKey="calendar_demo_hint"
              text={`${t('calendar.demoHintPrefix')} ${t('calendar.demoHintBody')} (${t('calendar.demoHintOr')})`}
              ariaLabel={t('common.readAloud')}
            >
              <span>
                <strong>{t('calendar.demoHintPrefix')}</strong> {t('calendar.demoHintBody')} (
                {t('calendar.demoHintOr')})
              </span>
            </ReadableText>
          </div>
        )}

        {/* Shared Search & Category Filter Bar on Calendar & Agenda */}
        {tab !== 'tasks' && (
          <div className="flex flex-col gap-2.5 rounded-3xl border border-kitchen-border bg-white p-3.5 sm:p-4 shadow-sm sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-kitchen-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={t('calendar.searchAria')}
                data-testid="calendar-search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t('calendar.searchPlaceholder')}
                className="min-h-[48px] w-full rounded-xl border border-kitchen-border bg-kitchen-bg/60 pl-9 pr-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-kitchen-text/20"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:w-auto">
              {CATEGORIES.map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`calendar-cat-${id}`}
                  onClick={() => void handleCategoryTap(id)}
                  className={`min-h-[48px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    activeCategory === id
                      ? 'border-kitchen-text bg-kitchen-text text-white shadow-sm'
                      : 'border-kitchen-border bg-kitchen-bg/70 text-kitchen-text hover:bg-kitchen-bg'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>{t(`calendar.categories.${id}`)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 1: CALENDAR (Month & Week) + DAY SCHEDULE */}
        {tab === 'calendar' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            {/* Left: Interactive Month / Week Grid */}
            <section className="rounded-3xl border border-kitchen-border bg-white p-4 sm:p-5 shadow-sm lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <h2 className="text-lg font-bold tracking-tight text-kitchen-text">
                  {calendarHeading}
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Month | Week Toggle */}
                  <div className="inline-flex rounded-xl bg-kitchen-bg p-1 border border-kitchen-border">
                    <button
                      type="button"
                      data-testid="cal-view-month"
                      onClick={() => setCalendarView('month')}
                      className={`min-h-[36px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                        calendarView === 'month'
                          ? 'bg-white text-kitchen-text shadow-sm'
                          : 'text-kitchen-muted hover:text-kitchen-text'
                      }`}
                    >
                      {t('calendar.viewMonth')}
                    </button>
                    <button
                      type="button"
                      data-testid="cal-view-week"
                      onClick={() => setCalendarView('week')}
                      className={`min-h-[36px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                        calendarView === 'week'
                          ? 'bg-white text-kitchen-text shadow-sm'
                          : 'text-kitchen-muted hover:text-kitchen-text'
                      }`}
                    >
                      {t('calendar.viewWeek')}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={t('calendar.prevPeriod')}
                      onClick={() => navigatePeriod(-1)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-kitchen-border bg-kitchen-bg text-kitchen-text hover:bg-white"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCursorDate(new Date(today.getFullYear(), today.getMonth(), 1));
                        setSelectedDateKey(todayKey);
                      }}
                      className="min-h-[44px] whitespace-nowrap rounded-xl border border-kitchen-border bg-kitchen-bg px-3 text-xs font-semibold text-kitchen-text hover:bg-white"
                    >
                      {t('common.today')}
                    </button>
                    <button
                      type="button"
                      aria-label={t('calendar.nextPeriod')}
                      onClick={() => navigatePeriod(1)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-kitchen-border bg-kitchen-bg text-kitchen-text hover:bg-white"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {calendarView === 'month' ? (
                <>
                  <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-kitchen-muted">
                    {weekdaysShort.map((wd) => (
                      <div key={wd} className="py-1">
                        {wd}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarDays.map((dayDate) => {
                      const key = toDateKey(dayDate);
                      const inMonth = dayDate.getMonth() === cursorDate.getMonth();
                      const isToday = key === todayKey;
                      const isSelected = key === selectedDateKey;
                      const dayEvents = eventsByDate[key] ?? [];
                      const visibleEvents = hasActiveFilter
                        ? dayEvents.filter(eventMatchesFilters)
                        : dayEvents;

                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSelectedDateKey(key)}
                          aria-pressed={isSelected}
                          className={`flex min-h-[58px] sm:min-h-[76px] flex-col items-start justify-between rounded-2xl border p-1.5 sm:p-2 text-left transition-colors ${
                            isSelected
                              ? 'border-kitchen-text bg-kitchen-text text-white shadow-sm'
                              : hasActiveFilter && visibleEvents.length > 0
                              ? 'border-teal bg-teal/10 text-kitchen-text'
                              : isToday
                              ? 'border-teal bg-cream text-kitchen-text'
                              : inMonth
                              ? 'border-kitchen-border bg-kitchen-bg/50 text-kitchen-text hover:bg-kitchen-bg'
                              : 'border-transparent bg-transparent text-kitchen-muted/50 hover:bg-kitchen-bg/40'
                          }`}
                        >
                          <span className="text-xs font-bold tabular-nums">
                            {dayDate.getDate()}
                          </span>
                          {visibleEvents.length > 0 && (
                            <div className="mt-1 flex w-full flex-col gap-0.5 overflow-hidden">
                              <span className="hidden sm:block truncate text-[10px] font-medium opacity-95">
                                {getEventTitle(visibleEvents[0])}
                              </span>
                              <div className="flex items-center gap-1">
                                {visibleEvents.slice(0, 3).map((ev) => {
                                  const meta = getCategoryMeta(ev.category);
                                  return (
                                    <span
                                      key={ev.id}
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        isSelected ? 'bg-white' : meta.dotClass
                                      }`}
                                      aria-hidden="true"
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                /* Week Agenda View */
                <div className="divide-y divide-kitchen-border">
                  {calendarDays.map((dayDate) => {
                    const key = toDateKey(dayDate);
                    const isToday = key === todayKey;
                    const isSelected = key === selectedDateKey;
                    const dayEvents = (eventsByDate[key] ?? []).filter(eventMatchesFilters);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedDateKey(key)}
                        aria-pressed={isSelected}
                        className={`flex w-full items-start justify-between gap-3 rounded-2xl px-3 py-3 text-left transition-colors ${
                          isSelected
                            ? 'bg-kitchen-text text-white'
                            : isToday
                            ? 'bg-cream text-kitchen-text'
                            : 'hover:bg-kitchen-bg/60 text-kitchen-text'
                        }`}
                      >
                        <div className="w-16 shrink-0">
                          <p
                            className={`text-[11px] font-semibold ${
                              isSelected ? 'text-white/80' : 'text-kitchen-muted'
                            }`}
                          >
                            {weekdaysShort[dayDate.getDay()]}
                          </p>
                          <p className="text-base font-bold tabular-nums">
                            {dayDate.getDate()}
                          </p>
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          {dayEvents.length === 0 ? (
                            <p
                              className={`text-xs ${
                                isSelected ? 'text-white/75' : 'text-kitchen-muted'
                              }`}
                            >
                              {t('calendar.noEventsPlanned')}
                            </p>
                          ) : (
                            dayEvents.map((ev) => {
                              const meta = getCategoryMeta(ev.category);
                              return (
                                <div key={ev.id} className="flex items-center gap-2 text-xs">
                                  <span
                                    className={`h-2 w-2 rounded-full shrink-0 ${
                                      isSelected ? 'bg-white' : meta.dotClass
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span
                                    className={`tabular-nums font-semibold shrink-0 ${
                                      isSelected ? 'text-white/85' : 'text-kitchen-muted'
                                    }`}
                                  >
                                    {ev.time}
                                  </span>
                                  <span className="truncate font-bold">
                                    {getEventTitle(ev)}
                                  </span>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right: Selected Day Schedule + Add Event Form */}
            <div className="lg:col-span-5 space-y-4">
              <section className="rounded-3xl border border-kitchen-border bg-white p-4 sm:p-5 shadow-sm space-y-3.5">
                <div className="border-b border-kitchen-border pb-3">
                  <ReadableText
                    audioKey="calendar_day_header"
                    text={`${t('calendar.dayScheduleTitle')}: ${formattedSelectedDate}`}
                    ariaLabel={t('common.readAloud')}
                  >
                    <div>
                      <p className="text-xs font-medium text-kitchen-muted">
                        {t('calendar.dayScheduleTitle')}
                      </p>
                      <h2 className="text-base font-bold text-kitchen-text">
                        {formattedSelectedDate}
                      </h2>
                    </div>
                  </ReadableText>
                </div>

                {selectedDayEvents.length === 0 ? (
                  <ReadableText
                    audioKey="calendar_no_events"
                    text={t('calendar.noEventsPlanned')}
                    ariaLabel={t('common.readAloud')}
                  >
                    <p className="py-3 text-xs text-kitchen-muted">
                      {t('calendar.noEventsPlanned')}
                    </p>
                  </ReadableText>
                ) : (
                  <ul className="divide-y divide-kitchen-border">
                    {selectedDayEvents.map((ev) => {
                      const meta = getCategoryMeta(ev.category);
                      const note = getEventNote(ev);
                      const title = getEventTitle(ev);
                      const evSpeech = `${ev.time}, ${t(`calendar.categories.${ev.category}`)}. ${title}${note ? `. ${note}` : ''}`;
                      return (
                        <li
                          key={ev.id}
                          className="flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                        >
                          <ReadableText
                            id={`cal_day_ev_${ev.id}`}
                            audioKey={`cal_day_ev_${ev.id}`}
                            text={evSpeech}
                            ariaLabel={t('common.readAloud')}
                            align="start"
                            className="flex-1"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-2 text-xs">
                                <span
                                  className={`h-2 w-2 rounded-full shrink-0 ${meta.dotClass}`}
                                  aria-hidden="true"
                                />
                                <span className="font-semibold tabular-nums text-kitchen-muted">
                                  {ev.time}
                                </span>
                                <span className="text-kitchen-muted">
                                  · {t(`calendar.categories.${ev.category}`)}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-kitchen-text">
                                {title}
                              </p>
                              {note && <p className="text-xs text-kitchen-muted">{note}</p>}
                            </div>
                          </ReadableText>
                          <button
                            type="button"
                            aria-label={t('common.remove')}
                            onClick={() => deleteEvent(ev.id)}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-kitchen-muted hover:bg-kitchen-bg hover:text-kitchen-text"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Add Event Form */}
              <section className="rounded-3xl border border-kitchen-border bg-white p-4 sm:p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-kitchen-text">
                  {t('calendar.addEventTitle')} ({formattedSelectedDate})
                </h3>

                <form onSubmit={handleAddEvent} className="space-y-3">
                  <input
                    type="text"
                    value={newEventTitle}
                    onChange={(e) => setNewEventTitle(e.target.value)}
                    placeholder={t('calendar.eventTitlePlaceholder')}
                    aria-label={t('calendar.eventTitlePlaceholder')}
                    className="min-h-[48px] w-full rounded-xl border border-kitchen-border bg-kitchen-bg/50 px-3 text-sm focus:bg-white focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="event-time-input"
                        className="block text-[11px] font-semibold text-kitchen-muted mb-1"
                      >
                        {t('calendar.eventTimeLabel')}
                      </label>
                      <input
                        id="event-time-input"
                        type="time"
                        value={newEventTime}
                        onChange={(e) => setNewEventTime(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-kitchen-border bg-kitchen-bg/50 px-3 text-xs font-semibold text-kitchen-text focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="event-cat-select"
                        className="block text-[11px] font-semibold text-kitchen-muted mb-1"
                      >
                        {t('calendar.eventCategoryLabel')}
                      </label>
                      <select
                        id="event-cat-select"
                        value={newEventCat}
                        onChange={(e) => setNewEventCat(e.target.value as CalendarCategory)}
                        className="min-h-[44px] w-full rounded-xl border border-kitchen-border bg-kitchen-bg/50 px-3 text-xs font-semibold text-kitchen-text focus:bg-white focus:outline-none"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {t(`calendar.categories.${c.id}`)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={newEventNote}
                    onChange={(e) => setNewEventNote(e.target.value)}
                    placeholder={t('calendar.eventNotesPlaceholder')}
                    aria-label={t('calendar.eventNotesPlaceholder')}
                    className="min-h-[44px] w-full rounded-xl border border-kitchen-border bg-kitchen-bg/50 px-3 text-xs focus:bg-white focus:outline-none"
                  />

                  <button
                    type="submit"
                    className="min-h-[48px] flex w-full items-center justify-center gap-1.5 rounded-xl bg-kitchen-text px-4 text-xs font-bold text-white hover:opacity-95 transition-opacity"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{t('calendar.saveEventBtn')}</span>
                  </button>
                </form>
              </section>
            </div>
          </div>
        )}

        {/* VIEW 2: UPCOMING AGENDA */}
        {tab === 'agenda' && (
          <section className="mx-auto max-w-3xl rounded-3xl border border-kitchen-border bg-white p-5 shadow-sm space-y-4">
            <ReadableText
              audioKey="calendar_upcoming_title"
              text={t('calendar.upcomingTitle')}
              ariaLabel={t('common.readAloud')}
            >
              <h2 className="text-base font-bold text-kitchen-text">
                {t('calendar.upcomingTitle')}
              </h2>
            </ReadableText>

            {filteredEvents.length === 0 ? (
              <ReadableText
                audioKey="calendar_no_matching"
                text={t('calendar.noMatchingEvents')}
                ariaLabel={t('common.readAloud')}
              >
                <p className="py-4 text-xs text-kitchen-muted">
                  {t('calendar.noMatchingEvents')}
                </p>
              </ReadableText>
            ) : (
              <ul className="divide-y divide-kitchen-border">
                {filteredEvents.map((ev) => {
                  const meta = getCategoryMeta(ev.category);
                  const [y, m, d] = ev.dateKey.split('-').map(Number);
                  const evDate = new Date(y, m - 1, d);
                  const note = getEventNote(ev);
                  const title = getEventTitle(ev);
                  const dateLabel = formatDateDisplay(evDate);
                  const evSpeech = `${dateLabel}, ${ev.time}, ${t(`calendar.categories.${ev.category}`)}. ${title}${note ? `. ${note}` : ''}`;
                  const evClipId = `cal_agenda_${ev.id}`;
                  const isRowActive =
                    audioState.activeId === evClipId && audioState.status !== 'idle';
                  return (
                    <li
                      key={ev.id}
                      className={`flex items-start justify-between gap-2 py-3 first:pt-0 last:pb-0 rounded-xl transition-all ${
                        isRowActive ? 'bg-sunrise/40 px-2 ring-2 ring-teal/40' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDateKey(ev.dateKey);
                          setCursorDate(new Date(y, m - 1, 1));
                          setTab('calendar');
                        }}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <div className="w-24 shrink-0 text-xs">
                          <p className="font-bold text-kitchen-text">
                            {dateLabel}
                          </p>
                          <p className="tabular-nums text-kitchen-muted">{ev.time}</p>
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${meta.dotClass}`}
                              aria-hidden="true"
                            />
                            <p className="truncate text-sm font-bold text-kitchen-text">
                              {title}
                            </p>
                          </div>
                          <p className="text-xs text-kitchen-muted">
                            {t(`calendar.categories.${ev.category}`)}
                            {note ? ` · ${note}` : ''}
                          </p>
                        </div>
                      </button>
                      <SpeakerButton
                        id={evClipId}
                        audioKey={evClipId}
                        text={evSpeech}
                        compact
                        ariaLabel={t('common.readAloud')}
                      />
                      <button
                        type="button"
                        aria-label={t('common.remove')}
                        onClick={() => deleteEvent(ev.id)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-kitchen-muted hover:bg-kitchen-bg hover:text-kitchen-text"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* VIEW 3: DAILY TASKS */}
        {tab === 'tasks' && (
          <section className="mx-auto max-w-2xl rounded-3xl border border-kitchen-border bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ReadableText
                audioKey="calendar_tasks_header"
                text={`${t('calendar.tasksTitle')}. ${t('calendar.tasksSubtitle')}`}
                ariaLabel={t('common.readAloud')}
                className="flex-1"
              >
                <div className="flex items-center gap-2.5">
                  <ListTodo className="h-5 w-5 text-teal shrink-0" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-bold text-kitchen-text">
                      {t('calendar.tasksTitle')}
                    </h2>
                    <p className="text-xs text-kitchen-muted">
                      {t('calendar.tasksSubtitle')}
                    </p>
                  </div>
                </div>
              </ReadableText>
              {tasks.some((i) => i.done) && (
                <button
                  type="button"
                  onClick={() => setTasks((prev) => prev.filter((item) => !item.done))}
                  className="min-h-[44px] whitespace-nowrap rounded-xl border border-kitchen-border bg-kitchen-bg px-3 text-xs font-semibold text-kitchen-text"
                >
                  {t('calendar.clearCompleted')}
                </button>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTask.trim()) return;
                setTasks((prev) => [
                  { id: `task-${Date.now()}`, label: newTask.trim(), done: false },
                  ...prev,
                ]);
                setNewTask('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder={t('calendar.taskPlaceholder')}
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                className="touch-target flex-1 rounded-xl border border-kitchen-border bg-kitchen-bg/50 px-3 text-sm focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="touch-target whitespace-nowrap rounded-xl bg-kitchen-text px-5 text-xs font-bold text-white"
              >
                {t('common.add')}
              </button>
            </form>

            <ul className="divide-y divide-kitchen-border text-sm">
              {tasks.map((item) => {
                const label = getTaskLabel(item);
                const taskClipId = `cal_task_${item.id}`;
                const isTaskActive =
                  audioState.activeId === taskClipId && audioState.status !== 'idle';
                return (
                  <li
                    key={item.id}
                    className={`flex items-center justify-between gap-2 py-2.5 rounded-xl transition-all ${
                      isTaskActive ? 'bg-sunrise/40 px-2 ring-2 ring-teal/40' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setTasks((prev) =>
                          prev.map((x) =>
                            x.id === item.id ? { ...x, done: !x.done } : x
                          )
                        )
                      }
                      className="flex min-h-[44px] flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          item.done
                            ? 'border-teal bg-teal text-white'
                            : 'border-kitchen-border bg-white'
                        }`}
                      >
                        {item.done && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                      <span className={item.done ? 'line-through text-kitchen-muted' : ''}>
                        {label}
                      </span>
                    </button>
                    <SpeakerButton
                      id={taskClipId}
                      audioKey={taskClipId}
                      text={label}
                      compact
                      ariaLabel={t('common.readAloud')}
                    />
                    <button
                      type="button"
                      aria-label={t('common.remove')}
                      onClick={() =>
                        setTasks((prev) => prev.filter((x) => x.id !== item.id))
                      }
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-kitchen-muted hover:text-kitchen-text"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

export const SimpleCalendarDisguise: DisguiseSkin = {
  id: 'simple-calendar',
  displayName: 'Calendar',
  render: (ctx) => <SimpleCalendarView ctx={ctx} />,
  checkUnlock: async (candidate, expectedHash) =>
    (await sha256Hex(candidate)) === expectedHash,
};

export function DuressCalendarDecoy({ ctx }: { ctx: DisguiseUnlockContext }) {
  return <SimpleCalendarView ctx={ctx} duressMode />;
}
