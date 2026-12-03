export interface TranslationSchema {
  app: {
    brand: string;
    calendarTitle: string;
    calendarTagline: string;
  };
  common: {
    back: string;
    backToHome: string;
    next: string;
    continue: string;
    skip: string;
    skipAll: string;
    clear: string;
    save: string;
    cancel: string;
    add: string;
    remove: string;
    done: string;
    close: string;
    listen: string;
    readAloud: string;
    pause: string;
    resume: string;
    stop: string;
    readingNow: string;
    mute: string;
    unmute: string;
    mutedBadge: string;
    stepOf: string;
    today: string;
    selected: string;
    free: string;
    demoData: string;
    simulated: string;
    audioMutedNotice: string;
    audioComingSoon: string;
    audioTranscriptPrefix: string;
  };
  hope: {
    notAlone: string;
    safetyFirst: string;
    yourChoice: string;
  };
  calendar: {
    navCalendar: string;
    navAgenda: string;
    navTasks: string;
    viewMonth: string;
    viewWeek: string;
    prevPeriod: string;
    nextPeriod: string;
    searchPlaceholder: string;
    searchAria: string;
    categories: {
      all: string;
      work: string;
      personal: string;
      errands: string;
    };
    dayScheduleTitle: string;
    noEventsPlanned: string;
    addEventTitle: string;
    eventTitlePlaceholder: string;
    eventTimeLabel: string;
    eventCategoryLabel: string;
    eventNotesPlaceholder: string;
    saveEventBtn: string;
    upcomingTitle: string;
    noMatchingEvents: string;
    tasksTitle: string;
    tasksSubtitle: string;
    taskPlaceholder: string;
    clearCompleted: string;
    demoHintPrefix: string;
    demoHintBody: string;
    demoHintOr: string;
    weekdaysShort: [string, string, string, string, string, string, string];
    months: [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    presetEvents: Record<
      | 'morning-standup'
      | 'clinic-appointment'
      | 'grocery-errand'
      | 'family-call'
      | 'budget-review'
      | 'utility-payment',
      {
        title: string;
        note: string;
      }
    >;
    presetTasks: Record<
      'pay-water' | 'call-sister' | 'pick-supplies' | 'review-notes',
      string
    >;
  };
  home: {
    title: string;
    subtitle: string;
    t1: string;
    t2: string;
    t3: string;
    t4: string;
    t5: string;
    t6: string;
    quickExit: string;
    listen: string;
    mute: string;
    unmute: string;
    audioFirstOn: string;
    audioFirstOff: string;
    audioFirstArmed: string;
    mainChoicesLabel: string;
  };
  bottom: {
    listen: string;
    lang: string;
    textSize: string;
    contrast: string;
    mute: string;
    more: string;
    sizePrefix: string;
    chooseLanguageTitle: string;
  };
  shell: {
    headphonesPrompt: string;
    headphonesOk: string;
    moreTitle: string;
    menuStatus: string;
    menuSafetyPlan: string;
    menuPrivacy: string;
    menuLegalStatus: string;
    menuSettings: string;
    menuRoadmap: string;
    menuPartner: string;
    menuDemo: string;
  };
  safetyCards: {
    c1Title: string;
    c1Body: string;
    c2Title: string;
    c2Body: string;
    c3Title: string;
    c3Body: string;
  };
  onboarding: {
    chooseLangTitle: string;
    chooseLangPrompt: string;
    trustedTitle: string;
    trustedBody: string;
    trustedPlaceholder: string;
    finishBtn: string;
  };
  emergency: {
    title: string;
    voicePrompt: string;
    honestNotice: string;
    callLabel: string;
    quickStepsTitle: string;
    step1: string;
    step2: string;
    step3: string;
    nearestBtn: string;
    contacts: {
      helpline: { label: string; availability: string };
      police: { label: string; availability: string };
      ewla: { label: string; availability: string };
    };
  };
  report: {
    repeatQuestion: string;
    q1Title: string;
    q1Hint: string;
    q1Voice: string;
    under18: string;
    q2Title: string;
    q2Voice: string;
    whenOptions: {
      today: string;
      week: string;
      longer: string;
    };
    q3Title: string;
    q3Voice: string;
    dangerAlert: string;
    call7711: string;
    continueReport: string;
    safeOptions: {
      yes: string;
      unsure: string;
      no: string;
    };
    q4Title: string;
    q4Voice: string;
    q5Title: string;
    q5Voice: string;
    q6Title: string;
    q6Voice: string;
    contactOptions: {
      check_back: string;
      call: string;
      sms: string;
    };
    pinTitle: string;
    pinVoice: string;
    pinLabel: string;
    submitBtn: string;
    savingBtn: string;
    savedTitle: string;
    savedVoice: string;
    caseCodeLabel: string;
    referralsCount: string;
    notStoredNotice: string;
    checkStatusBtn: string;
    incidents: {
      physical: string;
      sexual: string;
      emotional: string;
      economic: string;
      online: string;
      other: string;
    };
    helpToggles: {
      medical: string;
      psychosocial: string;
      legal: string;
      shelter: string;
      money: string;
      info: string;
    };
  };
  regions: {
    all: string;
    'Addis Ababa': string;
    Oromia: string;
    Amhara: string;
    Tigray: string;
    Sidama: string;
    'Dire Dawa': string;
  };
  status: {
    title: string;
    casePlaceholder: string;
    caseAria: string;
    pinLabel: string;
    checkBtn: string;
    notFoundError: string;
    withdrawnMsg: string;
    statusLabel: string;
    consentLedger: string;
    revoked: string;
    active: string;
    withdrawBtn: string;
    states: {
      Received: string;
      Connected: string;
      Closed: string;
    };
  };
  nearMe: {
    title: string;
    subtitle: string;
    voicePrompt: string;
    freeFirstBadge: string;
    allServices: string;
    freeOnlyLabel: string;
    callBtn: string;
    mapsBtn: string;
    languagesLabel: string;
    accessibleLabel: string;
    standardAccess: string;
    emptyState: string;
    serviceFilters: {
      medical: string;
      counsel: string;
      legal: string;
      shelter: string;
      child_protection: string;
    };
  };
  privacy: {
    title: string;
    voicePrompt: string;
    body: string;
    cannotHideTitle: string;
    items: [string, string, string, string];
  };
  legal: {
    title: string;
    banner: string;
    residencyLabel: string;
    residencyBody: string;
    guidanceLabel: string;
    guidanceBody: string;
    enatLabel: string;
    enatConfirmed: string;
    enatProposed: string;
  };
  settings: {
    title: string;
    languageLabel: string;
    audioFirstLabel: string;
    highContrastLabel: string;
    textSizeLabel: string;
    sizes: {
      s: string;
      m: string;
      l: string;
      xl: string;
    };
    deleteAllBtn: string;
  };
  numpad: {
    defaultLabel: string;
    clear: string;
    backspace: string;
  };
  roadmap: {
    badge: string;
    slidesTitle: string;
    lawyerTitle: string;
    lawyerSummary: string;
    moneyTitle: string;
    moneySummary: string;
    checkinTitle: string;
    checkinSummary: string;
    safetyPlanTitle: string;
    safetyPlanSummary: string;
    slides: string[];
  };
  partner: {
    backToApp: string;
    title: string;
    subtitle: string;
    passwordPlaceholder: string;
    wrongPassword: string;
    signIn: string;
    demoSignIn: string;
    inboxTitle: string;
    signOut: string;
    packetLabel: string;
    markLabel: string;
    outboxTitle: string;
    noMissedCheckins: string;
    enatProposed: string;
    enatConfirmed: string;
  };
}
