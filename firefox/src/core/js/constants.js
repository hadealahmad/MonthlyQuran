// Application Constants

/**
 * Default configuration values
 */
const DEFAULT_CONFIG = {
  UNIT_TYPE: 'page',
  TOTAL_UNITS: 30,
  MORNING_HOUR: 6,
  EVENING_HOUR: 20,
  THEME: 'light',
  LANGUAGE: 'ar',
  PROGRESSION_NAME: '',
  ENABLE_HAPTICS: true,
  ENABLE_TRANSITIONS: true,
  RECITER: 'mahmoud-husary/r1'
};

/**
 * Supported Quran reciters from MP3Quran API
 */
const RECITERS = [
  { code: 'mahmoud-husary/r1', name_ar: 'محمود خليل الحصري (مرتل)', name_en: 'Mahmoud Khalil Al-Husary (Murattal)' },
  { code: 'muhammad-minshawi/r1', name_ar: 'محمد صديق المنشاوي (مرتل)', name_en: 'Muhammad Siddiq Al-Minshawi (Murattal)' },
  { code: 'mishary-alafasy/r1', name_ar: 'مشاري راشد العفاسي', name_en: 'Mishari Rashid Al-Afasy' },
  { code: 'abdulbasit-abdulsamad/r2', name_ar: 'عبدالباسط عبدالصمد (مرتل)', name_en: 'Abdulbasit Abdulsamad (Murattal)' },
  { code: 'saad-ghamdi/r1', name_ar: 'سعد الغامدي', name_en: 'Saad Al-Ghamdi' },
  { code: 'ali-hudhaifi/r1', name_ar: 'علي بن عبدالرحمن الحذيفي', name_en: 'Ali Al-Hudhaifi' },
  { code: 'saud-shuraim/r1', name_ar: 'سعود الشريم', name_en: 'Saud Al-Shuraim' },
  { code: 'abubakr-shatri/r1', name_ar: 'شيخ أبو بكر الشاطري', name_en: 'Abu Bakr Al-Shatri' }
];

/**
 * Task priority levels
 */
const PRIORITY = {
  NEW: 1,
  YESTERDAY: 2,
  SPACED: 3,
  CATCHUP: 4
};

/**
 * Time of day constants
 */
const TIME_OF_DAY = {
  MORNING: 'morning',
  EVENING: 'evening',
  ANY: 'any'
};

/**
 * Unit type options
 */
const UNIT_TYPES = {
  PAGE: 'page',
  AYAH: 'ayah',
  HIZB: 'hizb',
  RUBU_AL_HIZB: 'rubu_al_hizb',
  JUZ: 'juz',
  VERSE: 'ayah', // terminology: ignore
  QUARTER_HIZB: 'rubu_al_hizb' // terminology: ignore
};

/**
 * Station numbers (1-7)
 */
const STATIONS = {
  MIN: 1,
  MAX: 7,
  STATION_1: 1,
  STATION_2: 2,
  STATION_3: 3,
  STATION_4: 4,
  STATION_5: 5,
  STATION_6: 6,
  STATION_7: 7
};

/**
 * Review offsets in days from memorization date
 * Station 1: Day 0 AM, Station 2: Day 0 PM, Station 3: Day 1, etc.
 */
const REVIEW_OFFSETS = [0, 0, 1, 4, 11, 25, 55];

/**
 * Expected offsets for spaced reviews (Stations 4-7)
 */
const SPACED_REVIEW_OFFSETS = [4, 11, 25, 55];

/**
 * Spaced review station numbers
 */
const SPACED_REVIEW_STATIONS = [4, 5, 6, 7];

/**
 * Theme options
 */
const THEMES = {
  LIGHT: 'light',
  DARK: 'dark'
};

/**
 * Language options
 */
const LANGUAGES = {
  ENGLISH: 'en',
  ARABIC: 'ar'
};

/**
 * Item status values
 */
const ITEM_STATUS = {
  ACTIVE: 'active',
  ARCHIVED: 'archived'
};

/**
 * View IDs
 */
const VIEWS = {
  SETUP: 'setup-view',
  TODAY: 'today-view',
  PROGRESS: 'progress-view',
  CALENDAR: 'calendar-view',
  SETTINGS: 'settings-view',
  CREDITS: 'credits-view'
};
/**
 * Backlog feature constants
 */
const BACKLOG_SPREAD_OPTIONS = [3, 5, 7];
const BACKLOG_DAILY_CAPACITY = 5;
const BACKLOG_OVERDUE_THRESHOLD_DAYS = 2;
const BACKLOG_STATION_PRIORITY = { 3: 1, 4: 2, 5: 3, 6: 4, 7: 5 };

// Expose to window for use in other modules
window.DEFAULT_CONFIG = DEFAULT_CONFIG;
window.RECITERS = RECITERS;
window.PRIORITY = PRIORITY;
window.TIME_OF_DAY = TIME_OF_DAY;
window.UNIT_TYPES = UNIT_TYPES;
window.STATIONS = STATIONS;
window.REVIEW_OFFSETS = REVIEW_OFFSETS;
window.THEMES = THEMES;
window.LANGUAGES = LANGUAGES;
window.ITEM_STATUS = ITEM_STATUS;
window.VIEWS = VIEWS;
window.BACKLOG_SPREAD_OPTIONS = BACKLOG_SPREAD_OPTIONS;
window.BACKLOG_DAILY_CAPACITY = BACKLOG_DAILY_CAPACITY;
window.BACKLOG_OVERDUE_THRESHOLD_DAYS = BACKLOG_OVERDUE_THRESHOLD_DAYS;
window.BACKLOG_STATION_PRIORITY = BACKLOG_STATION_PRIORITY;
