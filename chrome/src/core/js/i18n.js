// Internationalization (i18n) System

const translations = {
  en: {
    app: {
      title: 'Monthly Quran',
      subtitle: 'Memorization Tracker'
    },
    setup: {
      title: 'Set up your memorization plan',
      unitType: 'Unit Type',
      dailyAmount: 'Daily Amount',
      totalUnits: 'Total Units',
      totalPages: 'Total Pages',
      totalAyahs: 'Total Ayahs',
      totalVerses: 'Total Ayahs', // terminology: ignore
      totalHizbs: 'Total Hizbs',
      totalRubuAlHizbs: 'Total Quarter Hizbs',
      totalQuarterHizbs: 'Total Quarter Hizbs', // terminology: ignore
      totalJuzs: 'Total Juzs',
      startDate: 'Start Date',
      startPage: 'Start Page Number',
      progressionName: 'Progression Name',
      progressionNamePlaceholder: 'e.g. Juz 1, Surah Al-Baqarah',
      language: 'Language',
      startButton: 'Start Memorization',
      surahPreset: 'Big Surahs Preset (Optional)',
      surahPresetNone: 'None',
      customUnitSize: 'Unit Size (pages)',
      customUnitSizeDescription: 'How many pages per unit?',
      unitSizeCustom: 'Custom',
      unitSizeCustomValueLabel: 'Pages',
      unitSizeCustomPlaceholder: 'e.g. 4',
      unitsPerStep: 'Units per Step',
      unitsPerStepDescription: 'Each task covers this many units',
      totalUnitsDescription: 'Total number of units in this progression',
      step1Title: '1. What do you want to memorize?',
      step2Title: '2. Choose your daily pace',
      presetJuzAmma: 'Juz Amma',
      presetJuzAmmaDesc: 'Pages 582–604 (23p)',
      presetBaqarah: 'Al-Baqarah',
      presetBaqarahDesc: 'Pages 2–49 (48p)',
      presetFullQuran: 'Full Quran',
      presetFullQuranDesc: 'Start from Page 1',
      presetCustom: 'Custom Plan',
      presetCustomDesc: 'Choose unit & range',
      paceHalf: '½ page',
      paceHalfDesc: 'Gentle',
      paceOne: '1 page',
      paceOneDesc: 'Balanced',
      paceTwo: '2 pages',
      paceTwoDesc: 'Intensive',
      advancedOptions: 'Customize plan details',
      summaryDays: '{{days}} days • starts today',
      summaryMeta: 'Automatic 7-station review schedule'
    },
    dashboard: {
      newMemorization: 'New Memorization',
      yesterdayReview: "Yesterday's Review",
      spacedReview: 'Spaced Review',
      today: 'Today',
      noItems: 'No items scheduled',
      markComplete: 'Mark as complete',
      markIncomplete: 'Mark as incomplete',
      calendar: 'Calendar',
      previousDay: 'Previous day',
      nextDay: 'Next day'
    },
    nav: {
      today: 'Today',
      journey: 'Journey',
      progress: 'Progress',
      calendar: 'Calendar',
      settings: 'Settings',
      credits: 'Credits'
    },
    today: {
      title: "Today's Wird",
      stats: '{{total}} tasks today, {{completed}} completed',
      dailyProgress: 'Daily Progress',
      doneCount: '{{completed}} of {{total}} done',
      allDone: 'All done for today!',
      newSection: 'New Today',
      reviewsSection: 'Reviews',
      openMushaf: 'Open Mushaf',
      markDone: 'Mark Done',
      done: 'Done ✓',
      priorityNew: 'New',
      priorityYesterday: 'Yesterday',
      prioritySpaced: 'Review',
      readText: 'Read',
      viewingDate: 'Viewing schedule: {{date}}',
      returnToToday: 'Return to Today'
    },
    reader: {
      selfTest: 'Self-Test',
      selfTestHint: 'Tap blurred words to reveal'
    },
    progress: {
      title: 'Memorization Progress',
      nextReview: 'Next review: {{date}}',
      currentStation: 'Station {{station}}',
      completed: 'Completed',
      addNew: 'Add New',
      deleteItem: 'Delete Item',
      allProgressions: 'All Progressions',
      editProgression: 'Edit Progression',
      saveChanges: 'Save Changes?',
      migrationWarning: 'This will update the progression settings. Existing progress will be migrated where possible.',
      updateSuccess: 'Progression updated successfully.',
      updateError: 'Update failed',
      consistencyMap: 'Consistency Map',
      tasksCompleted: '{{count}} tasks completed',
      noActivity: 'No activity',
      less: 'Less',
      more: 'More'
    },
    settings: {
      title: 'Settings',
      configuration: 'Configuration',
      progress: 'Progress',
      saveChanges: 'Save Changes',
      totalItems: 'Total Items',
      completionRate: 'Completion Rate',
      back: 'Back',
      morningHour: 'Morning Review Hour',
      eveningHour: 'Evening Review Hour',
      reciter: 'Audio Reciter',
      resetApp: 'Reset Application',
      exportData: 'Export Data',
      importData: 'Import Data',
      enableHaptics: 'Device Vibration',
      enableTransitions: 'View Transitions',
      appearanceGroup: 'Appearance',
      readingAudioGroup: 'Reading & Audio',
      remindersGroup: 'Daily Reminders',
      dataGroup: 'Data & Backup',
      aboutGroup: 'About',
      aboutCredits: 'About & Algorithm Credits'
    },
    sync: {
      title: 'Cloud Sync (Code Only)',
      description: 'Sync your progress across phone, web, and browser extensions using a private code. No email or account required.',
      createCode: 'Create Sync Code',
      connectPlaceholder: 'MQ-XXXX-XXXX-XXXX-XXXX',
      connectBtn: 'Connect',
      codeLabel: 'Your Sync Code',
      copyCode: 'Copy',
      copied: 'Sync code copied',
      reveal: 'Show',
      hide: 'Hide',
      saveWarning: 'No email is stored — save this code safely (e.g. Notes or Password Manager) to restore on another device.',
      syncNow: 'Sync Now',
      disconnect: 'Disconnect',
      deleteCloud: 'Delete Cloud Copy',
      statusSyncing: 'Syncing...',
      statusPending: 'Pending sync (will upload when online)',
      statusSynced: 'Last synced:',
      statusConnected: 'Connected',
      invalidCode: 'Invalid sync code format (expected MQ-XXXX-XXXX-XXXX-XXXX).',
      notFound: 'Sync code not found.',
      offlineError: 'You are offline. Try again when connected.',
      genericError: 'Sync failed. Please try again.',
      createdSuccess: 'Sync enabled! Save your code safely.',
      connectedSuccess: 'Connected and synced successfully.',
      syncedSuccess: 'Synced successfully.',
      disconnectedSuccess: 'Device disconnected. Local data was kept.',
      deletedSuccess: 'Cloud backup deleted.',
      confirmDeleteTitle: 'Delete Cloud Backup?',
      confirmDeleteMessage: 'This permanently deletes your cloud vault. Your local data on this device will stay intact, and other devices will stop syncing.'
    },
    calendar: {
      close: 'Close',
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
      filterAll: 'All Progressions',
      months: {
        0: 'January',
        1: 'February',
        2: 'March',
        3: 'April',
        4: 'May',
        5: 'June',
        6: 'July',
        7: 'August',
        8: 'September',
        9: 'October',
        10: 'November',
        11: 'December'
      },
      weekdays: {
        0: 'Sun',
        1: 'Mon',
        2: 'Tue',
        3: 'Wed',
        4: 'Thu',
        5: 'Fri',
        6: 'Sat'
      },
      newTaskCount: '{{count}} new memorization(s)',
      yesterdayTaskCount: '{{count}} yesterday review(s)',
      spacedTaskCount: '{{count}} spaced review(s)',
      legendNew: 'New Memorization',
      legendYesterday: "Yesterday's Review",
      legendSpaced: 'Spaced Review'
    },
    stations: {
      1: 'Station 1 (Morning)',
      2: 'Station 2 (Evening)',
      3: 'Station 3 (24-Hour Review)',
      4: 'Station 4 (First Gap)',
      5: 'Station 5 (Week Gap)',
      6: 'Station 6 (Fortnight Gap)',
      7: 'Station 7 (Monthly Seal)'
    },
    stationDescriptions: {
      1: 'Initial memorization (morning / 1st session)',
      2: 'Same-day consolidation (evening session)',
      3: 'Next-day recall review (+24 hours)',
      4: 'First spaced repetition review (+4 days)',
      5: 'Weekly consolidation review (+11 days)',
      6: 'Fortnightly review (+25 days)',
      7: 'Monthly seal & permanent retention (+55 days)'
    },
    stationShortIntervals: {
      1: '0d AM',
      2: '0d PM',
      3: '+1d',
      4: '+4d',
      5: '+11d',
      6: '+25d',
      7: '+55d'
    },
    units: {
      page: 'Page',
      ayah: 'Ayah',
      verse: 'Ayah', // terminology: ignore
      hizb: 'Hizb',
      rubu_al_hizb: 'Quarter',
      quarter_hizb: 'Quarter', // terminology: ignore
      juz: 'Juz'
    },
    theme: {
      title: 'Theme',
      light: 'Light',
      dark: 'Dark',
      sepia: 'Sepia'
    },
    dialog: {
      close: 'Close'
    },
    common: {
      delete: 'Delete',
      deleteConfirm: 'Delete {{item}}?',
      deleteChoiceMessage: 'What would you like to delete?',
      deleteOne: 'Delete this item only',
      deleteAll: 'Delete all items',
      deleteAllConfirm: 'Are you sure you want to delete ALL items? This cannot be undone.',
      cancel: 'Cancel',
      confirm: 'Confirm',
      save: 'Save',
      edit: 'Edit',
      ok: 'OK',
      success: 'Success',
      error: 'Error',
      exportConfirm: 'Export will download all your data as a JSON file.',
      importConfirm: 'Importing will overwrite all current data. Are you sure?',
      resetConfirm: 'Are you sure you want to reset the application? This will delete all your data and cannot be undone.',
      enable: 'On',
      disable: 'Off'
    },
    backlog: {
      bannerTitle: 'Feeling Overwhelmed?',
      bannerSubtitle: '{{count}} overdue review(s) detected. Reschedule your backlog.',
      bannerButton: 'Reschedule',
      dialogTitle: 'Reschedule Missed Reviews',
      dialogDesc: 'You have {{count}} overdue review(s). They will be spread over your chosen period (max {{capacity}} per day), prioritizing earlier stations.',
      spreadLabel: 'Spread over:',
      spreadOption: '{{days}} days',
      confirmButton: 'Schedule Catch-up',
      catchupBadge: 'Catch-up',
      overdueBadge: 'Overdue',
      progressLabel: '{{remaining}} of {{total}} catch-up tasks remaining'
    },
    aria: {
      toggleLanguage: 'Toggle language',
      toggleTheme: 'Toggle theme',
      settings: 'Settings',
      deleteItem: 'Delete item',
      markComplete: 'Mark as complete',
      markIncomplete: 'Mark as incomplete'
    },
    credits: {
      title: 'Credits',
      name: 'Dr. Wafaa Orabi',
      role: 'Memorization Algorithm Creator',
      algorithmTitle: 'About the Algorithm',
      algorithmDescription: 'This application implements the 7-Station Spaced Repetition Algorithm for Quran memorization, developed by Dr. Wafaa Orabi. The algorithm is based on scientific principles of memory retention, specifically the Forgetting Curve discovered by Hermann Ebbinghaus. Instead of mass repetition (cramming), the system uses spaced repetition at calculated intervals to move content from short-term to long-term memory through 7 review stations over approximately one month.',
      methodologyTitle: 'The Methodology',
      methodologyDescription: 'The algorithm relies on reviewing the Quran through seven stations over approximately one month. Each station represents a calculated timing for repetition to enhance permanent memorization: repeating the text several hours after the initial memorization, then reviews after days and weeks. This transfers information from short-term to long-term memory, utilizing the forgetting curve and effective repetitive learning techniques.',
      audioTitle: 'Quran Audio & Ayah Timings',
      audioDescription: 'Audio recitations and precise ayah timestamps are provided by MP3Quran.net (API v4).',
      contactTitle: 'Rights',
      telegramLink: "To visit Dr. Wafaa Orabi's Telegram channel"
    },
    installPrompt: {
      title: 'Install App',
      message: 'Add this app to your home screen for quick access and a better experience.',
      installButton: 'Install',
      dismissButton: 'Not Now'
    },
    reading: {
      title: 'Quran Text',
      close: 'Close',
      loading: 'Loading...',
      error: 'Error loading text',
      markAsRead: 'Mark as Read',
      playAll: 'Play Page',
      pauseAll: 'Pause',
      nextPage: 'Next Page',
      prevPage: 'Previous Page',
      shortcutsHint: 'Space: Play/Pause | Esc: Close | Arrows: Prev/Next'
    },
    privacy: {
      title: 'Privacy Policy',
      lastUpdated: 'Last updated: December 2025',
      storageTitle: 'Data Storage',
      storageText: 'This application is designed with an "Offline First" philosophy. All your memorization data, settings, and progress are stored exclusively on your device using LocalStorage/IndexedDB technologies.',
      collectionTitle: 'Data Collection',
      collectionText: 'We do not collect, transmit, or store any of your personal data on external servers. No analytics or tracking cookies are used within this application.',
      internetTitle: 'Internet Usage',
      internetText: 'Internet connection is only used for:',
      internetItem1: 'Initial download of Quran metadata/text',
      internetItem2: 'Playing Quran audio recitations',
      internetItem3: 'Updating the application'
    },
    notifications: {
      morningReminder: 'Time for your morning review!',
      eveningReminder: 'Time for your evening review!',
      title: 'Monthly Quran'
    }
  },
  ar: {
    app: {
      title: 'القرآن الشهري',
      subtitle: 'متتبع الحفظ'
    },
    setup: {
      title: 'قم بإعداد خطة الحفظ الخاصة بك',
      unitType: 'نوع الوحدة',
      dailyAmount: 'الكمية اليومية',
      totalUnits: 'إجمالي الوحدات',
      totalPages: 'إجمالي الصفحات',
      totalAyahs: 'إجمالي الآيات',
      totalVerses: 'إجمالي الآيات', // terminology: ignore
      totalHizbs: 'إجمالي الأحزاب',
      totalRubuAlHizbs: 'إجمالي أرباع الأحزاب',
      totalQuarterHizbs: 'إجمالي أرباع الأحزاب', // terminology: ignore
      totalJuzs: 'إجمالي الأجزاء',
      startDate: 'تاريخ البدء',
      startPage: 'رقم الصفحة الأولى',
      progressionName: 'اسم التقدم',
      progressionNamePlaceholder: 'مثال: الجزء الأول، سورة البقرة',
      language: 'اللغة',
      startButton: 'بدء الحفظ',
      surahPreset: 'السور الكبيرة (اختياري)',
      surahPresetNone: 'لا شيء',
      customUnitSize: 'حجم الوحدة (صفحات)',
      customUnitSizeDescription: 'كم صفحة في كل وحدة؟',
      unitSizeCustom: 'آخر',
      unitSizeCustomValueLabel: 'صفحات',
      unitSizeCustomPlaceholder: 'مثال 4',
      unitsPerStep: 'الوحدات لكل خطوة',
      unitsPerStepDescription: 'كل مهمة تغطي هذا العدد من الوحدات',
      totalUnitsDescription: 'إجمالي عدد الوحدات في هذا التقدم',
      step1Title: '١. ماذا تريد أن تحفظ؟',
      step2Title: '٢. اختر وتيرة الحفظ اليومية',
      presetJuzAmma: 'جزء عمّ',
      presetJuzAmmaDesc: 'ص ٥٨٢–٦٠٤ (٢٣ صفحة)',
      presetBaqarah: 'سورة البقرة',
      presetBaqarahDesc: 'ص ٢–٤٩ (٤٨ صفحة)',
      presetFullQuran: 'القرآن كاملًا',
      presetFullQuranDesc: 'ابدأ من الصفحة ١',
      presetCustom: 'خطة مخصصة',
      presetCustomDesc: 'اختر الوحدة والصفحات',
      paceHalf: 'نصف صفحة',
      paceHalfDesc: 'هادئة',
      paceOne: 'صفحة واحدة',
      paceOneDesc: 'متوازنة',
      paceTwo: 'صفحتان',
      paceTwoDesc: 'مكثفة',
      advancedOptions: 'تخصيص تفاصيل الخطة',
      summaryDays: '{{days}} يومًا • يبدأ اليوم',
      summaryMeta: 'جدول مراجعة تلقائي من ٧ محطات'
    },
    dashboard: {
      newMemorization: 'الحفظ الجديد',
      yesterdayReview: 'مراجعة الأمس',
      spacedReview: 'المراجعة المتتابعة',
      today: 'اليوم',
      noItems: 'لا توجد عناصر مجدولة',
      markComplete: 'تمييز كمكتمل',
      markIncomplete: 'إلغاء التمييز',
      calendar: 'التقويم',
      previousDay: 'اليوم السابق',
      nextDay: 'اليوم التالي'
    },
    nav: {
      today: 'اليوم',
      journey: 'مسيرتي',
      progress: 'التقدم',
      calendar: 'التقويم',
      settings: 'الإعدادات',
      credits: 'الخوارزمية'
    },
    today: {
      title: 'وِرد اليوم',
      stats: '{{total}} مهمة اليوم، {{completed}} مكتملة',
      dailyProgress: 'إنجاز اليوم',
      doneCount: '{{completed}} من {{total}} مكتمل',
      allDone: 'أتممت وِرد اليوم!',
      newSection: 'الحفظ الجديد',
      reviewsSection: 'المراجعة',
      openMushaf: 'افتح المصحف',
      markDone: 'تم الحفظ',
      done: 'مكتمل ✓',
      priorityNew: 'جديد',
      priorityYesterday: 'أمس',
      prioritySpaced: 'مراجعة',
      readText: 'قراءة',
      viewingDate: 'عرض جدول: {{date}}',
      returnToToday: 'العودة إلى اليوم'
    },
    reader: {
      selfTest: 'اختبار الحفظ',
      selfTestHint: 'اضغط على الكلمات المخفية لإظهارها'
    },
    progress: {
      title: 'تقدم الحفظ',
      nextReview: 'المراجعة القادمة: {{date}}',
      currentStation: 'المحطة {{station}}',
      completed: 'مكتمل',
      addNew: 'إضافة جديد',
      deleteItem: 'حذف العنصر',
      allProgressions: 'جميع التقدمات',
      editProgression: 'تعديل التقدم',
      saveChanges: 'حفظ التغييرات؟',
      migrationWarning: 'سيؤدي هذا إلى تحديث إعدادات التقدم. سيتم نقل التقدم الحالي حيثما أمكن ذلك.',
      updateSuccess: 'تم تحديث التقدم بنجاح.',
      updateError: 'فشل التحديث',
      consistencyMap: 'خريطة الاستمرارية',
      tasksCompleted: '{{count}} مهام مكتملة',
      noActivity: 'لا يوجد نشاط',
      less: 'أقل',
      more: 'أكثر'
    },
    settings: {
      title: 'الإعدادات',
      configuration: 'التكوين',
      progress: 'التقدم',
      saveChanges: 'حفظ التغييرات',
      totalItems: 'إجمالي العناصر',
      completionRate: 'معدل الإكمال',
      back: 'رجوع',
      morningHour: 'ساعة المراجعة الصباحية',
      eveningHour: 'ساعة المراجعة المسائية',
      reciter: 'القارئ الصوتي',
      resetApp: 'إعادة تعيين التطبيق',
      exportData: 'تصدير البيانات',
      importData: 'استيراد البيانات',
      enableHaptics: 'اهتزاز الجهاز',
      enableTransitions: 'انتقالات العرض',
      appearanceGroup: 'المظهر واللغة',
      readingAudioGroup: 'القراءة والتلاوة',
      remindersGroup: 'التنبيهات اليومية',
      dataGroup: 'البيانات والنسخ الاحتياطي',
      aboutGroup: 'عن التطبيق',
      aboutCredits: 'عن الخوارزمية والحقوق'
    },
    sync: {
      title: 'المزامنة السحابية (برمز فقط)',
      description: 'زامِن تقدمك بين الهاتف والويب وإضافات المتصفح برمز خاص من دون بريد إلكتروني أو حساب.',
      createCode: 'إنشاء رمز مزامنة',
      connectPlaceholder: 'MQ-XXXX-XXXX-XXXX-XXXX',
      connectBtn: 'ربط',
      codeLabel: 'رمز المزامنة الخاص بك',
      copyCode: 'نسخ',
      copied: 'تم نسخ رمز المزامنة',
      reveal: 'إظهار',
      hide: 'إخفاء',
      saveWarning: 'لا يُحفظ أي بريد إلكتروني — احتفظ بهذا الرمز في مكان آمن (الملاحظات أو مدير كلمات المرور) لاستعادة بياناتك على جهاز آخر.',
      syncNow: 'مزامنة الآن',
      disconnect: 'فصل الجهاز',
      deleteCloud: 'حذف النسخة السحابية',
      statusSyncing: 'جارٍ المزامنة...',
      statusPending: 'بانتظار الاتصال لرفع التعديلات',
      statusSynced: 'آخر مزامنة:',
      statusConnected: 'متصل',
      invalidCode: 'صيغة الرمز غير صحيحة (المتوقع MQ-XXXX-XXXX-XXXX-XXXX).',
      notFound: 'رمز المزامنة غير موجود.',
      offlineError: 'أنت غير متصل بالإنترنت. حاول عند عودة الاتصال.',
      genericError: 'تعذّرت المزامنة. يرجى المحاولة مرة أخرى.',
      createdSuccess: 'تم تفعيل المزامنة! احفظ رمزك في مكان آمن.',
      connectedSuccess: 'تم الربط والمزامنة بنجاح.',
      syncedSuccess: 'تمت المزامنة بنجاح.',
      disconnectedSuccess: 'تم فصل الجهاز مع الإبقاء على بياناتك المحلية.',
      deletedSuccess: 'تم حذف النسخة السحابية نهائياً.',
      confirmDeleteTitle: 'حذف النسخة السحابية؟',
      confirmDeleteMessage: 'سيتم حذف النسخة المحفوظة على الخادم نهائياً. ستبقى بياناتك على هذا الجهاز، وستتوقف المزامنة على الأجهزة الأخرى.'
    },
    calendar: {
      close: 'إغلاق',
      previousMonth: 'الشهر السابق',
      nextMonth: 'الشهر التالي',
      filterAll: 'جميع التقدمات',
      months: {
        0: 'يناير',
        1: 'فبراير',
        2: 'مارس',
        3: 'أبريل',
        4: 'مايو',
        5: 'يونيو',
        6: 'يوليو',
        7: 'أغسطس',
        8: 'سبتمبر',
        9: 'أكتوبر',
        10: 'نوفمبر',
        11: 'ديسمبر'
      },
      weekdays: {
        0: 'أحد',
        1: 'إثنين',
        2: 'ثلاثاء',
        3: 'أربعاء',
        4: 'خميس',
        5: 'جمعة',
        6: 'سبت'
      },
      newTaskCount: '{{count}} حفظ جديد',
      yesterdayTaskCount: '{{count}} مراجعة الأمس',
      spacedTaskCount: '{{count}} مراجعة متتابعة',
      legendNew: 'حفظ جديد',
      legendYesterday: 'مراجعة الأمس',
      legendSpaced: 'مراجعة متتابعة'
    },
    stations: {
      1: 'المحطة 1 (الصباح)',
      2: 'المحطة 2 (المساء)',
      3: 'المحطة 3 (مراجعة 24 ساعة)',
      4: 'المحطة 4 (الفجوة الأولى)',
      5: 'المحطة 5 (فجوة الأسبوع)',
      6: 'المحطة 6 (فجوة الأسبوعين)',
      7: 'المحطة 7 (الختم الشهري)'
    },
    stationDescriptions: {
      1: 'حفظ جديد (الجلسة الصباحية / الأولى)',
      2: 'تثبيت مسائي (في نفس اليوم)',
      3: 'استذكار ومراجعة اليوم التالي (بعد 24 ساعة)',
      4: 'مراجعة الفجوة الأولى (بعد 4 أيام)',
      5: 'تثبيت أسبوعي متقدم (بعد 11 يومًا)',
      6: 'تثبيت نصف شهري (بعد 25 يومًا)',
      7: 'الختم والتثبيت الدائم (بعد 55 يومًا)'
    },
    stationShortIntervals: {
      1: 'اليوم 0 (ص)',
      2: 'اليوم 0 (م)',
      3: '+1ي',
      4: '+4أيام',
      5: '+11يوم',
      6: '+25يوم',
      7: '+55يوم'
    },
    units: {
      page: 'صفحة',
      ayah: 'آية',
      verse: 'آية', // terminology: ignore
      hizb: 'حزب',
      rubu_al_hizb: 'ربع',
      quarter_hizb: 'ربع', // terminology: ignore
      juz: 'جزء'
    },
    theme: {
      title: 'المظهر',
      light: 'فاتح',
      dark: 'داكن',
      sepia: 'دافئ'
    },
    dialog: {
      close: 'إغلاق'
    },
    common: {
      delete: 'حذف',
      deleteConfirm: 'حذف {{item}}؟',
      deleteChoiceMessage: 'ماذا تريد حذفه؟',
      deleteOne: 'حذف هذا العنصر فقط',
      deleteAll: 'حذف جميع العناصر',
      deleteAllConfirm: 'هل أنت متأكد من حذف جميع العناصر؟ لا يمكن التراجع عن هذا الإجراء.',
      cancel: 'إلغاء',
      confirm: 'تأكيد',
      save: 'حفظ',
      edit: 'تعديل',
      ok: 'حسناً',
      success: 'تم بنجاح',
      error: 'خطأ',
      exportConfirm: 'سيقوم التصدير بتنزيل جميع بياناتك كملف JSON.',
      importConfirm: 'سيؤدي الاستيراد إلى استبدال جميع البيانات الحالية. هل أنت متأكد؟',
      resetConfirm: 'هل أنت متأكد من إعادة تعيين التطبيق؟ سيؤدي هذا إلى حذف جميع بياناتك ولا يمكن التراجع عنه.',
      enable: 'تفعيل',
      disable: 'إيقاف'
    },
    backlog: {
      bannerTitle: 'تشعر بالإرهاق؟',
      bannerSubtitle: 'تم اكتشاف {{count}} مراجعة متأخرة. أعد جدولة التراكم.',
      bannerButton: 'إعادة الجدولة',
      dialogTitle: 'إعادة جدولة المراجعات الفائتة',
      dialogDesc: 'لديك {{count}} مراجعة متأخرة. سيتم توزيعها على الفترة المختارة (بحد أقصى {{capacity}} يوميًا)، مع إعطاء الأولوية للمحطات الأولى.',
      spreadLabel: 'التوزيع على:',
      spreadOption: '{{days}} أيام',
      confirmButton: 'جدولة المراجعات التعويضية',
      catchupBadge: 'تعويضي',
      overdueBadge: 'متأخر',
      progressLabel: 'متبقي {{remaining}} من {{total}} مهام تعويضية'
    },
    aria: {
      toggleLanguage: 'تبديل اللغة',
      toggleTheme: 'تبديل المظهر',
      settings: 'الإعدادات',
      deleteItem: 'حذف العنصر',
      markComplete: 'تمييز كمكتمل',
      markIncomplete: 'إلغاء التمييز'
    },
    credits: {
      title: 'الخوارزمية',
      name: 'د. وفاء عرابي',
      role: 'مبتكرة خوارزمية الحفظ',
      algorithmTitle: 'الخوارزمية',
      algorithmDescription: 'يُطبق هذا التطبيق خوارزمية المراجعة المتتابعة ذات المحطات السبع لحفظ القرآن الكريم، التي طورتها د. وفاء عرابي. تعتمد الخوارزمية على المبادئ العلمية للاحتفاظ بالذاكرة، وتحديداً منحنى النسيان الذي اكتشفه هيرمان إبنجهاوس. بدلاً من التكرار الجماعي (الحشو)، يستخدم النظام المراجعة المتتابعة على فترات محسوبة لنقل المحتوى من الذاكرة قصيرة المدى إلى الذاكرة طويلة المدى من خلال 7 محطات مراجعة على مدار شهر تقريباً.',
      methodologyTitle: 'المنهجية',
      methodologyDescription: 'تعتمد الخوارزمية على مراجعة القرآن عبر سبع محطات خلال حوالي شهر. كل محطة تمثل توقيتاً مدروساً لتكرار المراجعة بهدف تعزيز الحفظ الدائم: تكرار النص بعد عدة ساعات من الحفظ الأولي، ثم مراجعات بعد أيام وأسابيع. بذلك يتم نقل المعلومات من الذاكرة قصيرة المدى إلى طويلة المدى، عبر الاستفادة من منحنى النسيان وتقنيات التعلم التكراري الفعال.',
      audioTitle: 'التلاوات الصوتية وتوقيت الآيات',
      audioDescription: 'التلاوات الصوتية وتوقيت الآيات الدقيقة مقدمة بواسطة شبكة طريق القرآن (MP3Quran.net - API v4).',
      contactTitle: 'الحقوق',
      telegramLink: 'لزيارة قناة التلجرام للدكتورة وفاء عرابي'
    },
    installPrompt: {
      title: 'تثبيت التطبيق',
      message: 'أضف هذا التطبيق إلى الشاشة الرئيسية للوصول السريع وتجربة أفضل.',
      installButton: 'تثبيت',
      dismissButton: 'ليس الآن'
    },
    reading: {
      title: 'نص القرآن',
      close: 'إغلاق',
      loading: 'جاري التحميل...',
      error: 'خطأ في تحميل النص',
      markAsRead: 'تم القراءة',
      playAll: 'تشغيل الصفحة',
      pauseAll: 'إيقاف مؤقت',
      nextPage: 'الصفحة التالية',
      prevPage: 'الصفحة السابقة',
      shortcutsHint: 'المسافة: تشغيل/إيقاف مؤقت | Esc: إغلاق | الأسهم: السابق/التالي'
    },
    privacy: {
      title: 'سياسة الخصوصية',
      lastUpdated: 'آخر تحديث: ديسمبر 2025',
      storageTitle: 'تخزين البيانات',
      storageText: 'تم تصميم هذا التطبيق بفلسفة "أوفلاين أولاً". يتم تخزين جميع بيانات الحفظ والإعدادات والتقدم حصرياً على جهازك باستخدام تقنيات LocalStorage/IndexedDB.',
      collectionTitle: 'جمع البيانات',
      collectionText: 'نحن لا نجمع أو ننقل أو نخزن أي من بياناتك الشخصية على خوادم خارجية. لا يتم استخدام أي ملفات تعريف ارتباط للتحليل أو التتبع داخل هذا التطبيق.',
      internetTitle: 'استخدام الإنترنت',
      internetText: 'يتم استخدام اتصال الإنترنت فقط من أجل:',
      internetItem1: 'التنزيل الأولي لبيانات القرآن الكريم',
      internetItem2: 'تشغيل التلاوات الصوتية للقرآن',
      internetItem3: 'تحديث التطبيق'
    },
    notifications: {
      morningReminder: 'حان وقت المراجعة الصباحية!',
      eveningReminder: 'حان وقت المراجعة المسائية!',
      title: 'القرآن الشهري'
    }
  }
};

const i18n = {
  currentLanguage: DEFAULT_CONFIG.LANGUAGE,

  // Initialize i18n with language from config
  init(language) {
    this.currentLanguage = language || DEFAULT_CONFIG.LANGUAGE;
    this.updateDocumentDirection();
  },

  // Get translation for a key
  t(key, params = {}) {
    const keys = key.split('.');
    let value = translations[this.currentLanguage];

    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        return key; // Return key if translation not found
      }
    }

    if (typeof value === 'string') {
      // Simple parameter replacement
      return value.replace(/\{\{(\w+)\}\}/g, (match, paramKey) => {
        return params[paramKey] || match;
      });
    }

    return value || key;
  },

  // Set language
  setLanguage(language) {
    if (translations[language]) {
      this.currentLanguage = language;
      this.updateDocumentDirection();
      return true;
    }
    return false;
  },

  // Get current language
  getLanguage() {
    return this.currentLanguage;
  },

  // Update document direction based on language
  updateDocumentDirection() {
    const html = document.documentElement;
    if (this.currentLanguage === 'ar') {
      html.setAttribute('dir', 'rtl');
      html.setAttribute('lang', 'ar');
    } else {
      html.setAttribute('dir', 'ltr');
      html.setAttribute('lang', 'en');
    }
  },

  // Translate all elements with data-i18n attribute
  translatePage() {
    // Translate text content
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(element => {
      const key = element.getAttribute('data-i18n');
      const translation = this.t(key);

      if (element.tagName === 'INPUT' && element.type === 'submit') {
        element.value = translation;
      } else if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
        element.placeholder = translation;
      } else {
        element.textContent = translation;
      }
    });

    // Translate aria-labels
    const ariaElements = document.querySelectorAll('[data-i18n-aria]');
    ariaElements.forEach(element => {
      const key = element.getAttribute('data-i18n-aria');
      const translation = this.t(key);
      element.setAttribute('aria-label', translation);
    });

    // Re-update navbar label if it's showing a day name (not "Today")
    if (window.UI && window.UI.updateNavbarLabel) {
      const navLabel = document.querySelector('#nav-today .nav-label');
      if (navLabel && navLabel.getAttribute('data-day-name') === 'true') {
        window.UI.updateNavbarLabel();
      }
    }
  }
};

window.i18n = i18n;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = i18n;
}
