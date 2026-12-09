// UI Management and Rendering

// DOM Cache for frequently accessed elements
const DOMCache = {
  _cache: {},

  /**
   * Get element by ID, using cache if available
   * @param {string} id - Element ID
   * @returns {HTMLElement|null} Element or null
   */
  getElementById(id) {
    if (!this._cache[id]) {
      this._cache[id] = document.getElementById(id);
    }
    return this._cache[id];
  },

  /**
   * Get elements by selector, using cache if available
   * @param {string} selector - CSS selector
   * @param {boolean} useCache - Whether to use cache (default: true)
   * @returns {NodeList} Elements
   */
  querySelectorAll(selector, useCache = true) {
    const cacheKey = `query_${selector}`;
    if (useCache && this._cache[cacheKey]) {
      return this._cache[cacheKey];
    }
    const elements = document.querySelectorAll(selector);
    if (useCache) {
      this._cache[cacheKey] = elements;
    }
    return elements;
  },

  /**
   * Clear cache for a specific key or all cache
   * @param {string} key - Optional key to clear, or undefined to clear all
   */
  clear(key) {
    if (key) {
      delete this._cache[key];
    } else {
      this._cache = {};
    }
  },

  /**
   * Initialize cache with frequently accessed elements
   */
  init() {
    this._cache['today-stats'] = document.getElementById('today-stats');
    this._cache['today-tasks'] = document.getElementById('today-tasks');
    this._cache['progress-timeline'] = document.getElementById('progress-timeline');
    this._cache['calendar-grid'] = document.getElementById('calendar-grid');
    this._cache['calendar-month-year'] = document.getElementById('calendar-month-year');
    this._cache['calendar-progression-filter'] = document.getElementById('calendar-progression-filter');
    this._cache['query_.nav-tab'] = document.querySelectorAll('.nav-tab');
  }
};

const UI = {
  // Current date context (defaults to today)
  // Current date context (defaults to today)
  currentDate: new Date(),
  currentView: 'today-view',
  viewHistory: [],

  // Whether View Transitions are enabled (synced from config)
  _transitionsEnabled: true,

  // Show a specific view
  async showView(viewId) {
    try {
      // Redirect legacy calendar-view to unified Journey view (calendar tab)
      if (viewId === 'calendar-view' && !document.getElementById('calendar-view')) {
        viewId = 'progress-view';
        this._setJourneyTab('calendar');
      }

      // Tab order mirrors the 3-tab bottom-nav; used to compute slide direction
      const TAB_ORDER = ['today-view', 'progress-view', 'settings-view'];
      const fromIndex = TAB_ORDER.indexOf(this.currentView);
      const toIndex   = TAB_ORDER.indexOf(viewId);
      const direction = (fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex)
        ? (toIndex > fromIndex ? 1 : -1)
        : 1;
      document.documentElement.style.setProperty('--transition-direction', direction);

      // Synchronous DOM swap — safe to call inside startViewTransition callback
      const performSwap = () => {
        const views = document.querySelectorAll('.view');
        for (let i = 0; i < views.length; i++) {
          views[i].classList.add('hidden');
          views[i].style.viewTransitionName = '';
        }
        const targetView = document.getElementById(viewId);
        if (targetView) {
          targetView.classList.remove('hidden');
          targetView.style.viewTransitionName = 'tab-content';
          window.scrollTo(0, 0);
        } else {
          Logger.error(`View not found: ${viewId}`);
        }
      };

      // Use the View Transitions API when available and not disabled by user
      if (document.startViewTransition && this._transitionsEnabled !== false && this.currentView !== viewId) {
        // Tag the outgoing view so the API sees it in the "before" snapshot
        const outgoingEl = this.currentView ? document.getElementById(this.currentView) : null;
        if (outgoingEl) outgoingEl.style.viewTransitionName = 'tab-content';
        document.startViewTransition(() => performSwap());
      } else {
        performSwap();
      }

      // Update tab active state
      // Update tab active state
      this.updateTabActiveState(viewId);

      // Update history: if viewId is different from current, push current to history
      if (this.currentView && this.currentView !== viewId) {
        // Prevent duplicates at the top of the stack
        if (this.viewHistory.length === 0 || this.viewHistory[this.viewHistory.length - 1] !== this.currentView) {
          this.viewHistory.push(this.currentView);
        }
        // Limit history size to prevent memory leaks (e.g., 50 items)
        if (this.viewHistory.length > 50) {
          this.viewHistory.shift();
        }
      }
      this.currentView = viewId;

      // Save current view to localStorage (skip setup-view and privacy-view)
      if (viewId !== 'setup-view' && viewId !== 'privacy-view') {
        await Storage.saveCurrentView(viewId);
      }
    } catch (error) {
      if (typeof Logger !== 'undefined') {
        Logger.error('Error in showView:', error);
      } else {
        console.error('Error in showView:', error);
      }
    }
  },

  // Navigate back in history
  async goBack() {
    if (this.viewHistory.length > 0) {
      const previousView = this.viewHistory.pop();
      // Manually switch view without pushing to history (since we just popped it)
      try {
        const views = document.querySelectorAll('.view');
        views.forEach(v => v.classList.add('hidden'));

        const target = document.getElementById(previousView);
        if (target) {
          target.classList.remove('hidden');
          window.scrollTo(0, 0);
          this.updateTabActiveState(previousView);
          this.currentView = previousView;
          await Storage.saveCurrentView(previousView);

          // Re-render if necessary
          if (previousView === 'today-view') {
            const today = new Date();
            this.currentDate = today;
            await this.renderTodayView(today);
            this.updateNavbarLabel();
          } else if (previousView === 'progress-view') {
            await this.renderProgressView();
          } else if (previousView === 'calendar-view') {
            if (window.Calendar) await Calendar.initAsView();
          } else if (previousView === 'settings-view') {
            await this.renderSettingsView();
          }
          return true;
        }
      } catch (e) {
        Logger.error('Error going back', e);
      }
    }
    return false;
  },

  // Initialize Global Keyboard Shortcuts (Web / Desktop)
  initKeyboardShortcuts() {
    if (this._shortcutsInitialized) return;
    this._shortcutsInitialized = true;

    window.addEventListener('keydown', async (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || document.activeElement?.isContentEditable) {
        return;
      }

      const openOverlay = document.querySelector('.dialog-overlay');
      if (e.key === 'Escape') {
        if (openOverlay) {
          const closeBtn = openOverlay.querySelector('.btn-icon, [data-dialog-close], button');
          if (closeBtn) closeBtn.click();
          return;
        }
      }

      if (openOverlay) {
        return;
      }

      const tabMap = {
        '1': 'today-view',
        '2': 'progress-view',
        '3': 'settings-view'
      };

      if (tabMap[e.key]) {
        e.preventDefault();
        const targetView = tabMap[e.key];
        const tabEl = document.querySelector(`.nav-tab[data-view="${targetView}"]`);
        if (tabEl) {
          tabEl.click();
        } else {
          await this.showView(targetView);
        }
        return;
      }

      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        const today = new Date();
        this.currentDate = today;
        await this.showView('today-view');
        await this.renderTodayView(today);
        this.updateNavbarLabel();
      }
    });
  },

  // Initialize tab navigation
  initTabNavigation() {
    this.initKeyboardShortcuts();
    const bottomNav = document.getElementById('bottom-nav');
    if (!bottomNav) return;

    bottomNav.addEventListener('click', async (e) => {
      const tab = e.target.closest('.nav-tab');
      if (!tab) return;

      if (typeof HapticsService !== 'undefined') {
        HapticsService.selection();
      }

      const viewId = tab.getAttribute('data-view');
      if (viewId) {
        await this.showView(viewId);

        // Render the view if needed
        if (viewId === 'today-view') {
          const today = new Date();
          this.currentDate = today;
          await this.renderTodayView(today);
        } else if (viewId === 'progress-view') {
          await this.renderProgressView();
        } else if (viewId === 'calendar-view') {
          if (window.Calendar) {
            await Calendar.initAsView();
          }
        } else if (viewId === 'settings-view') {
          await this.renderSettingsView();
        }

        // Update navbar label when switching views
        if (viewId === 'today-view') {
          this.updateNavbarLabel();
        }
      }
    });
  },

  // Update tab active state
  updateTabActiveState(viewId) {
    const tabs = document.querySelectorAll('.nav-tab');
    for (let i = 0; i < tabs.length; i++) {
      const tab = tabs[i];
      const tabViewId = tab.getAttribute('data-view');
      if (tabViewId === viewId) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    }
  },

  // Render setup view
  async renderSetupView() {
    const config = await Storage.getConfig();

    // Ensure theme is initialized
    if (!Theme.getTheme()) {
      Theme.init();
    }

    const currentTheme = Theme.getTheme();
    const currentLang = i18n.getLanguage();

    // Load surah presets
    await this.loadSurahPresets();

    // Initialize unit type toggle
    const unitTypeToggle = DOMCache.getElementById('unit-type-toggle');
    if (unitTypeToggle) {
      let selectedValue = config?.unit_type || DEFAULT_CONFIG.UNIT_TYPE;
      if (selectedValue === 'verse') selectedValue = 'ayah'; // terminology: ignore
      if (selectedValue === 'quarter_hizb') selectedValue = 'rubu_al_hizb'; // terminology: ignore
      unitTypeToggle.querySelectorAll('.toggle-option').forEach(btn => {
        if (btn.getAttribute('data-value') === selectedValue) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Initialize language toggle
    const languageToggle = DOMCache.getElementById('setup-language-toggle');
    if (languageToggle) {
      const selectedValue = config?.language || currentLang || DEFAULT_CONFIG.LANGUAGE;
      languageToggle.querySelectorAll('.toggle-option').forEach(btn => {
        if (btn.getAttribute('data-value') === selectedValue) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Initialize theme toggle
    const themeToggle = DOMCache.getElementById('setup-theme-toggle');
    if (themeToggle) {
      const selectedValue = config?.theme || currentTheme || DEFAULT_CONFIG.THEME;
      themeToggle.querySelectorAll('.toggle-option').forEach(btn => {
        if (btn.getAttribute('data-value') === selectedValue) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Pre-fill other form fields
    const totalUnitsInput = DOMCache.getElementById('total-units');
    const startDateInput = DOMCache.getElementById('start-date');
    const progressionNameInput = DOMCache.getElementById('progression-name');
    const startPageInput = DOMCache.getElementById('start-page');
    const startPageGroup = DOMCache.getElementById('start-page-group');
    const customUnitSizeInput = DOMCache.getElementById('custom-unit-size');

    if (config) {
      if (totalUnitsInput) totalUnitsInput.value = config.total_units || DEFAULT_CONFIG.TOTAL_UNITS;
      if (startDateInput) startDateInput.value = config.start_date || '';
      if (progressionNameInput) progressionNameInput.value = config.progression_name || '';
      if (startPageInput) startPageInput.value = config.start_page || 1;
      if (customUnitSizeInput) customUnitSizeInput.value = config.unit_size || 1;
    } else {
      // Set default start date to today (using local date)
      if (startDateInput && !startDateInput.value) {
        startDateInput.value = DateUtils.getLocalDateString(new Date());
      }
      // Set default total units to 30
      if (totalUnitsInput && !totalUnitsInput.value) {
        totalUnitsInput.value = DEFAULT_CONFIG.TOTAL_UNITS;
      }
      if (startPageInput && !startPageInput.value) {
        startPageInput.value = 1;
      }
      if (customUnitSizeInput && !customUnitSizeInput.value) {
        customUnitSizeInput.value = 1;
      }
    }

    // Update unit count label and start page visibility
    this.updateUnitTypeDependentFields();

    // Initialize toggle event listeners
    this.initSetupToggles();

    // Sync unit-size toggle to current input value (preset vs Custom)
    this.syncUnitSizeToggleFromInput();

    // Initialize number input buttons
    this.initNumberInput();

    // Initialize surah preset handler
    this.initSurahPresetHandler();

    // Initialize 2-step guided setup preset & pace cards
    this.initGuidedSetup();
  },

  // Guided 2-step onboarding cards (Preset + Pace) synced to underlying form fields
  initGuidedSetup() {
    const presetGrid = document.getElementById('setup-preset-grid');
    const paceGrid = document.getElementById('setup-pace-grid');
    if (!presetGrid || !paceGrid || presetGrid.dataset.bound === 'true') return;
    presetGrid.dataset.bound = 'true';

    const PRESETS = {
      juz_amma: { startPage: 582, pages: 23, nameEn: 'Juz Amma', nameAr: 'جزء عمّ' },
      baqarah: { startPage: 2, pages: 48, nameEn: 'Surah Al-Baqarah', nameAr: 'سورة البقرة' },
      full_quran: { startPage: 1, pages: 604, nameEn: 'Full Quran', nameAr: 'القرآن كاملًا' },
      custom: null
    };

    let selectedPreset = 'juz_amma';
    let selectedPace = 1;

    const applySelection = () => {
      const preset = PRESETS[selectedPreset];
      const lang = typeof i18n !== 'undefined' ? i18n.getLanguage() : 'en';
      const startPageInput = document.getElementById('start-page');
      const totalUnitsInput = document.getElementById('total-units');
      const customUnitSizeInput = document.getElementById('custom-unit-size');
      const progressionNameInput = document.getElementById('progression-name');
      const startDateInput = document.getElementById('start-date');
      const unitTypeToggle = document.getElementById('unit-type-toggle');
      const summaryTitle = document.getElementById('setup-summary-title');
      const summaryDays = document.getElementById('setup-summary-days');

      if (startDateInput && !startDateInput.value) {
        startDateInput.value = DateUtils.getLocalDateString(new Date());
      }

      if (preset) {
        // Ensure unit type is page
        if (unitTypeToggle) {
          unitTypeToggle.querySelectorAll('.toggle-option').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-value') === 'page');
          });
          this.updateUnitTypeDependentFields();
        }
        const totalUnits = Math.max(1, Math.ceil(preset.pages / selectedPace));
        if (startPageInput) startPageInput.value = preset.startPage;
        if (customUnitSizeInput) customUnitSizeInput.value = selectedPace;
        if (totalUnitsInput) totalUnitsInput.value = totalUnits;
        const name = lang === 'ar' ? preset.nameAr : preset.nameEn;
        if (progressionNameInput) progressionNameInput.value = name;
        this.syncUnitSizeToggleFromInput();

        if (summaryTitle) summaryTitle.textContent = name;
        if (summaryDays) {
          summaryDays.textContent = i18n.t('setup.summaryDays', { days: String(totalUnits) });
        }
      } else {
        const adv = document.getElementById('advanced-setup-details');
        if (adv) adv.open = true;
        const units = parseInt(totalUnitsInput?.value, 10) || 30;
        if (summaryTitle) summaryTitle.textContent = progressionNameInput?.value || i18n.t('setup.presetCustom');
        if (summaryDays) summaryDays.textContent = i18n.t('setup.summaryDays', { days: String(units) });
      }
    };

    presetGrid.querySelectorAll('.preset-card').forEach(card => {
      card.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        presetGrid.querySelectorAll('.preset-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedPreset = card.dataset.preset || 'juz_amma';
        applySelection();
      });
    });

    paceGrid.querySelectorAll('.preset-card').forEach(card => {
      card.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        paceGrid.querySelectorAll('.preset-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedPace = parseFloat(card.dataset.pace) || 1;
        applySelection();
      });
    });

    applySelection();
  },

  // Initialize number input increment/decrement buttons
  initNumberInput() {
    const decreaseBtn = DOMCache.getElementById('total-units-decrease');
    const increaseBtn = DOMCache.getElementById('total-units-increase');
    const input = DOMCache.getElementById('total-units');

    if (decreaseBtn && input) {
      decreaseBtn.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.light();
        const currentValue = parseInt(input.value) || DEFAULT_CONFIG.TOTAL_UNITS;
        const newValue = Math.max(1, currentValue - 1);
        input.value = newValue;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }

    if (increaseBtn && input) {
      increaseBtn.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.light();
        const currentValue = parseInt(input.value) || DEFAULT_CONFIG.TOTAL_UNITS;
        const newValue = currentValue + 1;
        input.value = newValue;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
  },

  // Load surah presets into dropdown
  async loadSurahPresets() {
    const presetSelect = DOMCache.getElementById('surah-preset');
    if (!presetSelect) {
      Logger.warn('Surah preset select element not found');
      return;
    }

    // Clear existing options except "None"
    while (presetSelect.children.length > 1) {
      presetSelect.removeChild(presetSelect.lastChild);
    }

    try {
      const bigSurahs = await QuranAPI.getBigSurahs();
      const currentLang = i18n.getLanguage();

      if (!bigSurahs || bigSurahs.length === 0) {
        Logger.warn('No big surahs found. This might be due to API response format or network issues.');
        // Optionally show a message to user
        return;
      }

      bigSurahs.forEach(surah => {
        if (!surah || !surah.number) {
          Logger.warn('Invalid surah object:', surah);
          return;
        }

        const option = document.createElement('option');
        option.value = surah.number;
        const pageCount = QuranAPI.getSurahPageCount(surah);
        const surahName = QuranAPI.getSurahName(surah, currentLang);
        option.textContent = `${surah.number}. ${surahName} (${pageCount} ${i18n.t('units.page')})`;
        option.dataset.surahData = JSON.stringify(surah);
        presetSelect.appendChild(option);
      });

      Logger.info(`Loaded ${bigSurahs.length} big surahs into dropdown`);
    } catch (error) {
      Logger.error('Error loading surah presets:', error);
    }
  },

  // Update unit type dependent fields (label and start page visibility)
  updateUnitTypeDependentFields() {
    const unitTypeToggle = DOMCache.getElementById('unit-type-toggle');
    const totalUnitsLabel = DOMCache.getElementById('total-units-label');
    const startPageGroup = DOMCache.getElementById('start-page-group');
    const customUnitSizeGroup = DOMCache.getElementById('custom-unit-size-group');
    const totalUnitsHint = DOMCache.getElementById('total-units-hint');

    if (!unitTypeToggle || !totalUnitsLabel) return;

    const selectedUnitType = unitTypeToggle.querySelector('.toggle-option.active')?.getAttribute('data-value') || DEFAULT_CONFIG.UNIT_TYPE;

    // Update label and limits
    let labelKey = 'setup.totalUnits';
    let maxUnits = 604;

    if (selectedUnitType === 'page') {
      labelKey = 'setup.totalPages';
      maxUnits = 604;
    } else if (selectedUnitType === 'ayah' || selectedUnitType === 'verse') { // terminology: ignore
      labelKey = 'setup.totalAyahs';
      maxUnits = 6349;
    } else if (selectedUnitType === 'rubu_al_hizb' || selectedUnitType === 'quarter_hizb') { // terminology: ignore
      labelKey = 'setup.totalRubuAlHizbs';
      maxUnits = 240;
    } else if (selectedUnitType === 'hizb') {
      labelKey = 'setup.totalHizbs';
      maxUnits = 60;
    } else if (selectedUnitType === 'juz') {
      labelKey = 'setup.totalJuzs';
      maxUnits = 30;
    }

    totalUnitsLabel.setAttribute('data-i18n', labelKey);
    totalUnitsLabel.textContent = i18n.t(labelKey);

    // Update hint text
    if (totalUnitsHint) {
      totalUnitsHint.setAttribute('data-i18n', 'setup.totalUnitsDescription');
      totalUnitsHint.textContent = i18n.t('setup.totalUnitsDescription');
    }

    const totalUnitsInput = DOMCache.getElementById('total-units');
    if (totalUnitsInput) {
      totalUnitsInput.max = maxUnits;
      if (parseInt(totalUnitsInput.value) > maxUnits) {
        totalUnitsInput.value = maxUnits;
      }
    }

    // Show/hide start page field and custom unit size field
    if (startPageGroup) {
      if (selectedUnitType === 'page') {
        startPageGroup.style.display = 'block';
      } else {
        startPageGroup.style.display = 'none';
      }
    }
    if (customUnitSizeGroup) {
      if (selectedUnitType === 'page') {
        customUnitSizeGroup.style.display = 'block';
      } else {
        customUnitSizeGroup.style.display = 'none';
      }
    }
  },

  // Initialize surah preset handler
  initSurahPresetHandler() {
    const presetSelect = DOMCache.getElementById('surah-preset');
    if (!presetSelect) return;

    presetSelect.addEventListener('change', async (e) => {
      const selectedValue = e.target.value;
      if (!selectedValue) return;

      if (typeof HapticsService !== 'undefined') HapticsService.selection();

      const option = e.target.querySelector(`option[value="${selectedValue}"]`);
      if (!option || !option.dataset.surahData) return;

      try {
        const surah = JSON.parse(option.dataset.surahData);
        const startPage = QuranAPI.getSurahStartPage(surah);
        const pageCount = QuranAPI.getSurahPageCount(surah);
        const currentLang = i18n.getLanguage();
        const surahName = QuranAPI.getSurahName(surah, currentLang);

        // Set unit type to page
        const unitTypeToggle = DOMCache.getElementById('unit-type-toggle');
        if (unitTypeToggle) {
          unitTypeToggle.querySelectorAll('.toggle-option').forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-value') === 'page') {
              btn.classList.add('active');
            }
          });
        }

        // Update fields
        const totalUnitsInput = DOMCache.getElementById('total-units');
        const startPageInput = DOMCache.getElementById('start-page');
        const progressionNameInput = DOMCache.getElementById('progression-name');

        if (totalUnitsInput) totalUnitsInput.value = pageCount;
        if (startPageInput) startPageInput.value = startPage;
        if (progressionNameInput) progressionNameInput.value = surahName;

        // Update dependent fields
        this.updateUnitTypeDependentFields();
      } catch (error) {
        Logger.error('Error handling surah preset:', error);
      }
    });
  },

  // Initialize setup toggle event listeners
  initSetupToggles() {
    // Unit type toggle
    const unitTypeToggle = DOMCache.getElementById('unit-type-toggle');
    if (unitTypeToggle) {
      unitTypeToggle.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', () => {
          if (typeof HapticsService !== 'undefined') HapticsService.selection();
          const value = btn.getAttribute('data-value');
          unitTypeToggle.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          // Update dependent fields
          this.updateUnitTypeDependentFields();
        });
      });
    }

    // Language toggle - instant change
    const languageToggle = DOMCache.getElementById('setup-language-toggle');
    if (languageToggle) {
      languageToggle.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', () => {
          if (typeof HapticsService !== 'undefined') HapticsService.selection();
          const value = btn.getAttribute('data-value');
          languageToggle.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          // Instant language change
          i18n.init(value);
          i18n.translatePage();
          this.updateLanguageToggles();
        });
      });
    }

    // Theme toggle - instant change
    const themeToggle = DOMCache.getElementById('setup-theme-toggle');
    if (themeToggle) {
      themeToggle.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', () => {
          if (typeof HapticsService !== 'undefined') HapticsService.selection();
          const value = btn.getAttribute('data-value');
          themeToggle.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          // Instant theme change
          Theme.setTheme(value);
        });
      });
    }

    // Unit size toggle (presets 0.5, 1, 1.5, 2, 2.5, 3, 3.5 + Custom)
    const unitSizeToggle = DOMCache.getElementById('unit-size-toggle');
    const customUnitSizeInput = DOMCache.getElementById('custom-unit-size');
    const customUnitSizeInputWrap = DOMCache.getElementById('custom-unit-size-input-wrap');
    if (unitSizeToggle && customUnitSizeInput) {
      unitSizeToggle.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', () => {
          if (typeof HapticsService !== 'undefined') HapticsService.selection();
          const value = btn.getAttribute('data-value');
          unitSizeToggle.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          if (value === 'custom') {
            if (customUnitSizeInputWrap) customUnitSizeInputWrap.style.display = 'block';
            customUnitSizeInput.focus();
          } else {
            if (customUnitSizeInputWrap) customUnitSizeInputWrap.style.display = 'none';
            customUnitSizeInput.value = value;
          }
        });
      });
      if (customUnitSizeInput.addEventListener) {
        customUnitSizeInput.addEventListener('change', () => {
          this.syncUnitSizeToggleFromInput();
        });
      }
    }
  },

  // Sync unit-size toggle UI from the hidden input value (preset active vs Custom + input visible)
  syncUnitSizeToggleFromInput() {
    const unitSizeToggle = DOMCache.getElementById('unit-size-toggle');
    const customUnitSizeInput = DOMCache.getElementById('custom-unit-size');
    const customUnitSizeInputWrap = DOMCache.getElementById('custom-unit-size-input-wrap');
    if (!unitSizeToggle || !customUnitSizeInput) return;
    const value = parseFloat(customUnitSizeInput.value) || 1;
    const presets = ['0.5', '1', '1.5', '2', '2.5', '3', '3.5'];
    const valueStr = value.toString();
    const isPreset = presets.includes(valueStr);
    unitSizeToggle.querySelectorAll('.toggle-option').forEach(btn => {
      btn.classList.remove('active');
      const dataVal = btn.getAttribute('data-value');
      if (dataVal === 'custom') {
        if (isPreset) return;
        btn.classList.add('active');
      } else if (parseFloat(dataVal) === value || (dataVal === valueStr)) {
        btn.classList.add('active');
      }
    });
    if (customUnitSizeInputWrap) {
      customUnitSizeInputWrap.style.display = isPreset ? 'none' : 'block';
    }
  },

  // Generate stable ID for an item based on unit type, number, and date
  generateItemId(unitType, itemNumber, dateMemorized) {
    // Use stable, deterministic ID that doesn't change between language switches
    return `item-${unitType}-${itemNumber}-${dateMemorized}`;
  },

  // Find existing item by stable ID or legacy pattern
  findExistingItem(allItems, unitType, itemNumber, itemDateStr, stableId) {
    return allItems.find(
      item => item.id === stableId ||
        (item.date_memorized === itemDateStr &&
          item.status === ITEM_STATUS.ACTIVE &&
          // Check if it matches the pattern (for legacy items without stable IDs)
          (item.id.startsWith(`item-${unitType}-${itemNumber}-`) ||
            item.id.includes(`-${itemNumber}-${itemDateStr}`)))
    );
  },

  // Create or update an item, returning the item
  async createOrUpdateItem(unitType, itemNumber, itemDateStr, config, allItems) {
    const stableId = this.generateItemId(unitType, itemNumber, itemDateStr);
    // Calculate actual unit number with start page offset for pages
    // If unit_size is set, calculate fractional page numbers (e.g., unit_size=0.5 means half pages)
    let actualUnitNumber = itemNumber;
    if (unitType === 'page' && config) {
      const startPage = config.start_page || 1;
      const unitSize = config.unit_size || 1;
      // Calculate: start_page + (itemNumber - 1) * unit_size
      // Example: start_page=1, unit_size=0.5, itemNumber=1 -> 1 + 0*0.5 = 1
      //          start_page=1, unit_size=0.5, itemNumber=2 -> 1 + 1*0.5 = 1.5
      //          start_page=1, unit_size=1.5, itemNumber=2 -> 1 + 1*1.5 = 2.5
      actualUnitNumber = startPage + (itemNumber - 1) * unitSize;
    }
    const contentRef = Algorithm.formatContentReference(unitType, actualUnitNumber, config);
    const existingItem = this.findExistingItem(allItems, unitType, itemNumber, itemDateStr, stableId);

    if (!existingItem) {
      // Create and save new item with stable ID
      const newItem = {
        id: stableId,
        content_reference: contentRef,
        date_memorized: itemDateStr,
        status: ITEM_STATUS.ACTIVE,
        progression_name: config.progression_name || DEFAULT_CONFIG.PROGRESSION_NAME,
        reviews_completed: [],
        reviews_missed: []
      };
      await Storage.saveItem(newItem);
      return newItem;
    } else {
      // Update existing item: ensure it has stable ID and current language content_reference
      if (existingItem.id !== stableId) {
        existingItem.id = stableId;
      }
      if (existingItem.content_reference !== contentRef) {
        existingItem.content_reference = contentRef;
      }
      // Update progression_name if it's missing
      if (!existingItem.progression_name && config.progression_name) {
        existingItem.progression_name = config.progression_name;
      }
      await Storage.saveItem(existingItem);
      return existingItem;
    }
  },

  // Clean up duplicate items based on stable ID pattern
  async cleanupDuplicateItems(config) {
    if (!config) return;

    const allItems = await Storage.getAllItems();
    const unitType = config.unit_type || 'page';
    const startDate = new Date(config.start_date);
    const totalUnits = config.total_units || 30;
    const seen = new Map(); // Map of stableId -> item
    const itemsToKeep = [];

    // First, process all items and group by stable ID
    allItems.forEach(item => {
      if (item.status !== 'active') {
        itemsToKeep.push(item);
        return;
      }

      // Try to determine the item's stable ID
      let stableId = null;

      // If item already has stable ID format, use it
      if (item.id && item.id.startsWith(`item-${unitType}-`)) {
        const idParts = item.id.split('-');
        if (idParts.length >= 6) {
          // Format: item-{unitType}-{number}-{YYYY}-{MM}-{DD}
          stableId = item.id;
        }
      }

      // If no stable ID, try to infer from date_memorized
      if (!stableId && item.date_memorized) {
        // Calculate which item number this should be based on date
        const itemDate = DateUtils.normalizeDate(item.date_memorized);
        const normalizedStartDate = DateUtils.normalizeDate(startDate);
        const daysDiff = DateUtils.daysDifference(itemDate, normalizedStartDate);
        if (daysDiff >= 0 && daysDiff < totalUnits) {
          const itemNumber = daysDiff + 1;
          stableId = this.generateItemId(unitType, itemNumber, item.date_memorized);
        }
      }

      if (stableId) {
        if (seen.has(stableId)) {
          // Duplicate found - merge reviews and keep the one with stable ID
          const existingItem = seen.get(stableId);
          const mergedReviewsCompleted = [...new Set([
            ...(existingItem.reviews_completed || []),
            ...(item.reviews_completed || [])
          ])];
          const mergedReviewsMissed = [...new Set([
            ...(existingItem.reviews_missed || []),
            ...(item.reviews_missed || [])
          ])];

          existingItem.reviews_completed = mergedReviewsCompleted;
          existingItem.reviews_missed = mergedReviewsMissed;
          // Keep the content_reference from the most recent item (current language)
          existingItem.content_reference = item.content_reference;
        } else {
          // First occurrence - ensure it has stable ID and add to seen
          item.id = stableId;
          seen.set(stableId, item);
          itemsToKeep.push(item);
        }
      } else {
        // Can't determine stable ID, keep as-is
        itemsToKeep.push(item);
      }
    });

    // Save cleaned up items
    if (itemsToKeep.length !== allItems.length) {
      await StorageAdapter.set('quran_memorization_items', JSON.stringify(itemsToKeep));
    }
  },

  // Update navbar label based on current date
  updateNavbarLabel(date = null) {
    const navLabel = document.querySelector('#nav-today .nav-label'); // Use querySelector for complex selector
    if (!navLabel) return;

    const targetDate = date || this.currentDate || new Date();
    const today = DateUtils.normalizeDate(new Date());
    const target = DateUtils.normalizeDate(targetDate);
    const isToday = DateUtils.isSameLocalDay(targetDate, today);

    if (isToday) {
      // Reset to "Today" translation
      navLabel.setAttribute('data-i18n', 'nav.today');
      navLabel.textContent = i18n.t('nav.today');
    } else {
      // Show day name - use data attribute to mark it as a day name so translatePage doesn't overwrite it
      const dayOfWeek = targetDate.getDay();
      const dayName = i18n.t(`calendar.weekdays.${dayOfWeek}`);
      navLabel.removeAttribute('data-i18n'); // Remove data-i18n so it doesn't get overwritten by translatePage
      navLabel.setAttribute('data-day-name', 'true'); // Mark as day name
      navLabel.textContent = dayName;
    }
  },

  // Render today view (unified task list)
  async renderTodayView(targetDate = null) {
    const config = await Storage.getConfig();
    if (!config) {
      await this.showView('setup-view');
      return;
    }

    // If no target date specified, use today
    // This ensures that when the today tab is clicked or page is reloaded,
    // it always shows today's tasks
    const today = new Date();
    const date = targetDate !== null && targetDate !== undefined ? targetDate : today;
    this.currentDate = date;
    const dateStr = DateUtils.getLocalDateString(date);

    // Update navbar label to show day name if not today
    this.updateNavbarLabel(date);

    // Determine if this is a selected date (not real-time today)
    const normalizedToday = DateUtils.normalizeDate(new Date());
    const target = DateUtils.normalizeDate(date);
    const isSelectedDate = targetDate !== null || target.getTime() !== normalizedToday.getTime();

    // Clean up any duplicate items before processing
    await this.cleanupDuplicateItems(config);

    // Get all items
    let allItems = await Storage.getAllItems();

    // Save new items first (before generating schedule to avoid duplicates)
    const startDate = DateUtils.normalizeDate(config.start_date);
    const daysSinceStart = DateUtils.daysDifference(date, startDate);

    // Create items for all days up to and including target date (1 unit per day)
    // This ensures all units that should exist are created, so their reviews can be scheduled
    const totalUnits = config.total_units || DEFAULT_CONFIG.TOTAL_UNITS;
    const unitType = config.unit_type || DEFAULT_CONFIG.UNIT_TYPE;

    // Create items for all days from start_date up to target date (or totalUnits, whichever is smaller)
    const daysToCreate = Math.min(daysSinceStart + 1, totalUnits);
    for (let day = 0; day < daysToCreate; day++) {
      const itemDate = new Date(startDate);
      itemDate.setDate(itemDate.getDate() + day);
      const itemDateStr = DateUtils.getLocalDateString(itemDate);
      const itemNumber = day + 1;

      const item = await this.createOrUpdateItem(unitType, itemNumber, itemDateStr, config, allItems);
      // Add to allItems if it's a new item (not already in array)
      if (!allItems.find(i => i.id === item.id)) {
        allItems.push(item);
      }
    }

    // Generate schedule with storage check function
    // Pass isSelectedDate to indicate if we're viewing a manually selected date
    const schedule = Algorithm.getDailySchedule(
      dateStr,
      allItems,
      config,
      async (id, station, date) => await Storage.isReviewCompleted(id, station, date),
      isSelectedDate
    );

    // Combine all tasks with priorities
    const allTasks = [];

    // New memorization - Priority 1
    schedule.new_memorization.forEach(item => {
      allTasks.push({
        item,
        priority: (window.PRIORITY ? window.PRIORITY.NEW : 1),
        station: item.dueStation || (window.STATIONS ? window.STATIONS.STATION_1 : 1)
      });
    });

    // Yesterday's review - Priority 2
    schedule.yesterday_review.forEach(item => {
      allTasks.push({
        item,
        priority: (window.PRIORITY ? window.PRIORITY.YESTERDAY : 2),
        station: item.dueStation || (window.STATIONS ? window.STATIONS.STATION_3 : 3)
      });
    });

    // Spaced review - Priority 3
    schedule.spaced_review.forEach(item => {
      allTasks.push({
        item,
        priority: (window.PRIORITY ? window.PRIORITY.SPACED : 3),
        station: item.dueStation || null
      });
    });

    // Deduplicate tasks: same item.id + station combination should only appear once
    // Use Map with composite key to track unique tasks
    const uniqueTasksMap = new Map();
    allTasks.forEach(task => {
      const station = task.station || (window.STATIONS ? window.STATIONS.STATION_1 : 1);
      const taskKey = `${task.item.id}-${station}-${dateStr}`;

      // If we haven't seen this task before, or if this one has lower priority number (higher priority), keep it
      const existing = uniqueTasksMap.get(taskKey);
      if (!existing || task.priority < existing.priority) {
        uniqueTasksMap.set(taskKey, task);
      }
    });

    // Inject backlog tasks for real today (check actual date, not how function was called)
    const isRealToday = target.getTime() === normalizedToday.getTime();
    let backlogQueue = null;
    let cachedOverdueItems = null;
    if (isRealToday) {
      backlogQueue = await Storage.getBacklogQueue();
      // Always detect overdue items (needed for banner and for showing new ones)
      cachedOverdueItems = Backlog.detectOverdueReviews(allItems, dateStr);

      if (backlogQueue) {
        // Active queue exists — inject scheduled catch-up tasks for today
        const catchupTasks = Backlog.getTasksForDate(backlogQueue, dateStr, allItems);
        for (const catchupTask of catchupTasks) {
          const taskKey = `${catchupTask.item.id}-${catchupTask.station}-${dateStr}`;
          if (!uniqueTasksMap.has(taskKey)) {
            uniqueTasksMap.set(taskKey, {
              item: { ...catchupTask.item, dueStation: catchupTask.station },
              priority: PRIORITY.CATCHUP,
              station: catchupTask.station,
              isCatchup: true,
              originalDueDate: catchupTask.originalDueDate
            });
          }
        }

        // Also inject overdue items NOT already covered by the queue
        // Only count pending items with today or future dates (stale/completed items shouldn't block)
        const queuedKeys = new Set(
          backlogQueue.items
            .filter(e => e.status === 'pending' && e.rescheduled_date >= dateStr)
            .map(e => `${e.item_id}-${e.station}`)
        );
        for (const entry of cachedOverdueItems) {
          if (queuedKeys.has(`${entry.item_id}-${entry.station}`)) continue;
          const item = allItems.find(i => i.id === entry.item_id);
          if (!item) continue;
          const taskKey = `${item.id}-${entry.station}-${dateStr}`;
          if (!uniqueTasksMap.has(taskKey)) {
            uniqueTasksMap.set(taskKey, {
              item: { ...item, dueStation: entry.station },
              priority: PRIORITY.CATCHUP,
              station: entry.station,
              isOverdue: true,
              daysOverdue: entry.days_overdue,
              originalDueDate: entry.original_due_date
            });
          }
        }
      } else {
        // No queue — show all overdue tasks directly in today's list
        for (const entry of cachedOverdueItems) {
          const item = allItems.find(i => i.id === entry.item_id);
          if (!item) continue;
          const taskKey = `${item.id}-${entry.station}-${dateStr}`;
          if (!uniqueTasksMap.has(taskKey)) {
            uniqueTasksMap.set(taskKey, {
              item: { ...item, dueStation: entry.station },
              priority: PRIORITY.CATCHUP,
              station: entry.station,
              isOverdue: true,
              daysOverdue: entry.days_overdue,
              originalDueDate: entry.original_due_date
            });
          }
        }
      }
    }

    // Convert back to array
    const uniqueTasks = Array.from(uniqueTasksMap.values());

    // Mark tasks as completed or not
    for (const task of uniqueTasks) {
      const station = task.station || (window.STATIONS ? window.STATIONS.STATION_1 : 1);
      // Overdue and catch-up tasks use original due date as the review key
      const reviewDate = (task.isOverdue || task.isCatchup) && task.originalDueDate ? task.originalDueDate : dateStr;
      task.isCompleted = await Storage.isReviewCompleted(task.item.id, station, reviewDate);
    }

    // Sort: unchecked first (by priority, then content), then checked (by priority, then content)
    uniqueTasks.sort((a, b) => {
      // First, separate completed and uncompleted
      if (a.isCompleted !== b.isCompleted) {
        return a.isCompleted ? 1 : -1; // Uncompleted first (false comes before true)
      }
      // Within same completion status, sort by priority
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      // Then by content reference
      return a.item.content_reference.localeCompare(b.item.content_reference);
    });

    // Update header plan subtitle & render inline 7-day week strip
    const subtitleEl = document.getElementById('today-plan-subtitle');
    if (subtitleEl) {
      subtitleEl.textContent = config.progression_name || '';
    }
    this._renderWeekStrip(target, normalizedToday, allItems);

    // Render date context banner if browsing past or future date
    this._renderDateContextBanner(target, isRealToday);

    // Render quick stats
    const statsContainer = DOMCache.getElementById('today-stats');
    if (statsContainer) {
      const total = uniqueTasks.length;
      // Count completed in single loop instead of filter
      let completed = 0;
      for (const task of uniqueTasks) {
        if (task.isCompleted) completed++;
      }

      const stats = UIComponents.createQuickStats(total, completed);
      // Use DocumentFragment for batch DOM updates
      const fragment = document.createDocumentFragment();
      fragment.appendChild(stats);
      statsContainer.replaceChildren(); // Safe clear
      statsContainer.appendChild(fragment);
    }

    // Render backlog banner or progress bar (only for real today)
    if (isRealToday) {
      await this._renderBacklogUI(dateStr, backlogQueue, cachedOverdueItems);
    } else {
      const existingBacklog = document.getElementById('backlog-banner');
      if (existingBacklog) existingBacklog.remove();
    }

    // Render grouped task list (New Today + Reviews)
    const tasksContainer = DOMCache.getElementById('today-tasks');
    if (tasksContainer) {
      tasksContainer.replaceChildren();
      const fragment = document.createDocumentFragment();

      if (uniqueTasks.length === 0) {
        const empty = UIComponents.createEmptyState(i18n.t('dashboard.noItems'));
        fragment.appendChild(empty);
      } else {
        const PRIORITY_NEW = (window.PRIORITY && window.PRIORITY.NEW) || 1;
        const newTasks = uniqueTasks.filter(t => t.priority === PRIORITY_NEW && !t.isOverdue && !t.isCatchup);
        const reviewTasks = uniqueTasks.filter(t => !(t.priority === PRIORITY_NEW && !t.isOverdue && !t.isCatchup));

        if (newTasks.length > 0) {
          const newHdr = document.createElement('div');
          newHdr.className = 'wird-section-header';
          const newLabel = document.createElement('span');
          newLabel.textContent = i18n.t('today.newSection');
          const newCount = document.createElement('span');
          newCount.textContent = String(newTasks.length);
          newHdr.appendChild(newLabel);
          newHdr.appendChild(newCount);
          fragment.appendChild(newHdr);

          newTasks.forEach(({ item, priority, station, isCompleted, isCatchup, isOverdue, originalDueDate }) => {
            fragment.appendChild(UIComponents.createTaskCard(item, station, priority, isCompleted, config.unit_type, config.unit_size, config, isCatchup || false, isOverdue || false, originalDueDate || null));
          });
        }

        if (reviewTasks.length > 0) {
          const revHdr = document.createElement('div');
          revHdr.className = 'wird-section-header';
          const revLabel = document.createElement('span');
          revLabel.textContent = i18n.t('today.reviewsSection');
          const revCount = document.createElement('span');
          revCount.textContent = String(reviewTasks.length);
          revHdr.appendChild(revLabel);
          revHdr.appendChild(revCount);
          fragment.appendChild(revHdr);

          reviewTasks.forEach(({ item, priority, station, isCompleted, isCatchup, isOverdue, originalDueDate }) => {
            fragment.appendChild(UIComponents.createTaskCard(item, station, priority, isCompleted, config.unit_type, config.unit_size, config, isCatchup || false, isOverdue || false, originalDueDate || null));
          });
        }
      }

      tasksContainer.appendChild(fragment);
    }
  },

  // Render inline 7-day week strip on Today view
  _renderWeekStrip(selectedDate, normalizedToday, allItems) {
    const strip = document.getElementById('week-strip');
    if (!strip) return;

    // Collect dates that have at least one completed review
    const completedDates = new Set();
    if (Array.isArray(allItems)) {
      allItems.forEach(item => {
        if (Array.isArray(item.reviews_completed)) {
          item.reviews_completed.forEach(key => {
            const idx = key.indexOf('-');
            if (idx > 0) completedDates.add(key.slice(idx + 1));
          });
        }
      });
    }

    const lang = typeof i18n !== 'undefined' ? i18n.getLanguage() : 'en';
    const dayLettersEn = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const dayLettersAr = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];
    const dayLabels = lang === 'ar' ? dayLettersAr : dayLettersEn;

    const selectedStr = DateUtils.getLocalDateString(selectedDate);
    const todayStr = DateUtils.getLocalDateString(normalizedToday);

    // Center the 7-day window: 4 days before today through 2 days ahead (or centered on selected if outside)
    const diffFromToday = DateUtils.daysDifference(selectedDate, normalizedToday);
    const anchorDate = (diffFromToday < -4 || diffFromToday > 2) ? selectedDate : normalizedToday;
    const startOffset = (diffFromToday < -4 || diffFromToday > 2) ? -3 : -4;

    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 7; i++) {
      const d = new Date(anchorDate);
      d.setDate(d.getDate() + startOffset + i);
      const dStr = DateUtils.getLocalDateString(d);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'week-day-btn';
      if (dStr === selectedStr) btn.classList.add('active');
      if (dStr === todayStr) btn.classList.add('is-today');

      const nameSpan = document.createElement('span');
      nameSpan.className = 'week-day-name';
      nameSpan.textContent = dayLabels[d.getDay()];

      const numSpan = document.createElement('span');
      numSpan.className = 'week-day-num';
      numSpan.textContent = String(d.getDate());

      const dot = document.createElement('span');
      dot.className = 'week-day-dot';
      if (completedDates.has(dStr)) {
        dot.classList.add('has-activity');
      }

      btn.appendChild(nameSpan);
      btn.appendChild(numSpan);
      btn.appendChild(dot);

      btn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        this.currentDate = new Date(d);
        await this.renderTodayView(new Date(d));
      });

      fragment.appendChild(btn);
    }

    strip.replaceChildren();
    strip.appendChild(fragment);
  },

  // Switch between Progress and Calendar tabs inside unified Journey view
  _setJourneyTab(tabName) {
    const progressPanel = document.getElementById('journey-progress-panel');
    const calendarPanel = document.getElementById('journey-calendar-panel');
    const seg = document.getElementById('journey-segmented');
    if (!progressPanel || !calendarPanel) return;

    const isCal = tabName === 'calendar';
    progressPanel.classList.toggle('hidden', isCal);
    calendarPanel.classList.toggle('hidden', !isCal);
    if (seg) {
      seg.querySelectorAll('.journey-seg-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.journeyTab === tabName);
      });
    }
    if (isCal && window.Calendar && typeof Calendar.initAsView === 'function') {
      Calendar.initAsView();
    }
  },

  // Create all planned items upfront
  async createAllPlannedItems(config) {
    if (!config || !config.start_date) return;

    // Clean up duplicates first
    await this.cleanupDuplicateItems(config);

    const startDate = DateUtils.normalizeDate(config.start_date);
    const totalUnits = config.total_units || DEFAULT_CONFIG.TOTAL_UNITS;
    const unitType = config.unit_type || DEFAULT_CONFIG.UNIT_TYPE;
    const allItems = await Storage.getAllItems();

    // Create items for all planned units
    for (let day = 0; day < totalUnits; day++) {
      const itemDate = new Date(startDate);
      itemDate.setDate(itemDate.getDate() + day);
      const itemDateStr = DateUtils.getLocalDateString(itemDate);
      const itemNumber = day + 1;

      await this.createOrUpdateItem(unitType, itemNumber, itemDateStr, config, allItems);
    }
  },

  // --- Date Context Banner ---

  _renderDateContextBanner(targetDate, isRealToday) {
    const existingBanner = document.getElementById('date-context-banner');
    if (existingBanner) existingBanner.remove();

    if (isRealToday) return;

    const statsContainer = DOMCache.getElementById('today-stats');
    if (!statsContainer || !statsContainer.parentNode) return;

    const currentLang = typeof i18n !== 'undefined' ? (i18n.currentLanguage || 'en') : 'en';
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const formattedDate = targetDate.toLocaleDateString(currentLang === 'ar' ? 'ar-EG' : 'en-US', options);

    const banner = document.createElement('div');
    banner.id = 'date-context-banner';
    banner.className = 'date-context-banner';

    const info = document.createElement('div');
    info.className = 'date-context-info';

    if (typeof SVGUtils !== 'undefined' && SVGUtils.createCalendarIcon) {
      info.appendChild(SVGUtils.createCalendarIcon());
    }

    const textSpan = document.createElement('span');
    textSpan.textContent = typeof i18n !== 'undefined' ? i18n.t('today.viewingDate', { date: formattedDate }) : `Viewing schedule: ${formattedDate}`;
    info.appendChild(textSpan);

    banner.appendChild(info);

    const returnBtn = document.createElement('button');
    returnBtn.type = 'button';
    returnBtn.className = 'btn btn-sm btn-primary date-context-return-btn';
    returnBtn.textContent = typeof i18n !== 'undefined' ? i18n.t('today.returnToToday') : 'Return to Today';
    returnBtn.addEventListener('click', async () => {
      const today = new Date();
      this.currentDate = today;
      this.updateNavbarLabel(today);
      await this.renderTodayView(today);
    });

    banner.appendChild(returnBtn);

    statsContainer.parentNode.insertBefore(banner, statsContainer);
  },

  // --- Backlog UI Methods ---

  async _renderBacklogUI(todayStr, queue, overdueItems) {
    // Remove any existing backlog UI
    const existingBanner = document.getElementById('backlog-banner');
    if (existingBanner) existingBanner.remove();

    // Active queue exists — show progress bar
    if (queue) {
      const prunedQueue = Backlog.pruneQueue(queue, todayStr);
      if (prunedQueue.items.length > 0) {
        await Storage.saveBacklogQueue(prunedQueue);
        this._renderBacklogProgressBar(prunedQueue);
        return;
      } else {
        await Storage.clearBacklogQueue();
      }
    }

    // No queue — show reschedule banner only if items are overdue beyond threshold
    if (!overdueItems || overdueItems.length === 0) return;
    const thresholdItems = overdueItems.filter(e => e.days_overdue >= BACKLOG_OVERDUE_THRESHOLD_DAYS);
    if (thresholdItems.length === 0) return;

    const banner = this._createBacklogBanner(overdueItems.length, () => {
      this._showBacklogDialog(overdueItems, todayStr);
    });

    const statsContainer = DOMCache.getElementById('today-stats');
    const tasksContainer = DOMCache.getElementById('today-tasks');
    if (statsContainer && tasksContainer) {
      statsContainer.parentNode.insertBefore(banner, tasksContainer);
    }
  },

  _createBacklogBanner(overdueCount, onClickReschedule) {
    const banner = document.createElement('div');
    banner.id = 'backlog-banner';
    banner.className = 'backlog-banner';

    const textDiv = document.createElement('div');

    const title = document.createElement('div');
    title.className = 'backlog-banner-title';
    title.textContent = i18n.t('backlog.bannerTitle');

    const subtitle = document.createElement('div');
    subtitle.className = 'backlog-banner-subtitle';
    subtitle.textContent = i18n.t('backlog.bannerSubtitle', { count: overdueCount });

    textDiv.appendChild(title);
    textDiv.appendChild(subtitle);
    banner.appendChild(textDiv);

    const btn = document.createElement('button');
    btn.className = 'btn btn-sm btn-primary';
    btn.textContent = i18n.t('backlog.bannerButton');
    btn.addEventListener('click', onClickReschedule);
    banner.appendChild(btn);

    return banner;
  },

  _renderBacklogProgressBar(queue) {
    const stats = Backlog.getQueueStats(queue);
    const percent = stats.total > 0
      ? Math.round(((stats.total - stats.remaining) / stats.total) * 100)
      : 100;

    const bar = document.createElement('div');
    bar.id = 'backlog-banner';
    bar.className = 'backlog-progress-banner';

    const label = document.createElement('div');
    label.className = 'backlog-progress-label';
    label.textContent = i18n.t('backlog.progressLabel', {
      remaining: stats.remaining,
      total: stats.total
    });

    const track = document.createElement('div');
    track.className = 'backlog-progress-track';
    const fill = document.createElement('div');
    fill.className = 'backlog-progress-fill';
    fill.style.width = `${percent}%`;
    track.appendChild(fill);

    bar.appendChild(label);
    bar.appendChild(track);

    const statsContainer = DOMCache.getElementById('today-stats');
    const tasksContainer = DOMCache.getElementById('today-tasks');
    if (statsContainer && tasksContainer) {
      statsContainer.parentNode.insertBefore(bar, tasksContainer);
    }
  },

  _showBacklogDialog(overdueItems, todayStr) {
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(0, 0, 0, 0.5); backdrop-filter: blur(4px); z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 1rem;';

    const dialog = document.createElement('div');
    dialog.className = 'dialog';
    dialog.style.cssText = 'background-color: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius); padding: 1.5rem; max-width: 28rem; width: 100%; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);';

    // Title
    const title = document.createElement('h3');
    title.style.cssText = 'font-size: 1.25rem; font-weight: 600; margin: 0 0 0.5rem 0; color: var(--fg);';
    title.textContent = i18n.t('backlog.dialogTitle');
    dialog.appendChild(title);

    // Description
    const desc = document.createElement('p');
    desc.style.cssText = 'font-size: 0.875rem; color: var(--muted-fg); margin: 0 0 1.5rem 0; line-height: 1.6;';
    desc.textContent = i18n.t('backlog.dialogDesc', {
      count: overdueItems.length,
      capacity: BACKLOG_DAILY_CAPACITY
    });
    dialog.appendChild(desc);

    // Spread options label
    const optionsLabel = document.createElement('div');
    optionsLabel.style.cssText = 'font-size: 0.875rem; font-weight: 500; margin-bottom: 0.75rem; color: var(--fg);';
    optionsLabel.textContent = i18n.t('backlog.spreadLabel');
    dialog.appendChild(optionsLabel);

    // Toggle options
    let selectedSpread = BACKLOG_SPREAD_OPTIONS[1]; // default 5 days
    const toggleGroup = document.createElement('div');
    toggleGroup.className = 'toggle-options';
    toggleGroup.style.cssText = 'margin-bottom: 1.5rem;';

    BACKLOG_SPREAD_OPTIONS.forEach(days => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `toggle-option ${days === selectedSpread ? 'active' : ''}`;
      btn.setAttribute('data-value', days);
      btn.textContent = i18n.t('backlog.spreadOption', { days });
      btn.addEventListener('click', () => {
        toggleGroup.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSpread = days;
      });
      toggleGroup.appendChild(btn);
    });
    dialog.appendChild(toggleGroup);

    // Buttons
    const buttons = document.createElement('div');
    buttons.style.cssText = 'display: flex; flex-direction: column; gap: 0.75rem;';

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'btn btn-primary btn-full';
    confirmBtn.textContent = i18n.t('backlog.confirmButton');
    confirmBtn.addEventListener('click', async () => {
      overlay.remove();
      const queue = Backlog.buildQueue(overdueItems, todayStr, selectedSpread);
      await Storage.saveBacklogQueue(queue);
      Algorithm.clearScheduleCache();
      await this.renderTodayView(this.currentDate);
    });
    buttons.appendChild(confirmBtn);

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-ghost btn-full';
    cancelBtn.textContent = i18n.t('common.cancel');
    cancelBtn.addEventListener('click', () => overlay.remove());
    buttons.appendChild(cancelBtn);

    dialog.appendChild(buttons);
    overlay.appendChild(dialog);
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    confirmBtn.focus();
  },

  // Render progress view (timeline)
  async renderProgressView() {
    const config = await Storage.getConfig();
    if (!config) {
      await this.showView('setup-view');
      return;
    }

    // Ensure all planned items exist
    await this.createAllPlannedItems(config);

    let allItems = await Storage.getActiveItems();
    const timelineContainer = DOMCache.getElementById('progress-timeline');
    if (!timelineContainer) return;

    // --- Consistency Map (Activity Heatmap) ---
    let heatmapContainer = document.getElementById('consistency-map-container');
    if (!heatmapContainer) {
      heatmapContainer = document.createElement('div');
      heatmapContainer.id = 'consistency-map-container';
      timelineContainer.parentNode.insertBefore(heatmapContainer, timelineContainer);
    }
    heatmapContainer.replaceChildren();
    heatmapContainer.appendChild(UIComponents.createConsistencyMap(allItems));

    // --- Progression Filter Logic ---
    // 1. Get unique progression names
    const progressionNames = [...new Set(allItems.map(i => i.progression_name || 'Default'))].sort();

    // Only show filter if we have specific filter UI container (or inject it)
    // For now, we'll assume we can inject a filter bar at the top of timelineContainer if needed
    // But ideally, index.html should have a slot. We will prepend it to timelineContainer.

    // Check if filter bar exists or create it
    let filterBar = document.getElementById('progression-filter-bar');
    if (!filterBar) {
      filterBar = document.createElement('div');
      filterBar.id = 'progression-filter-bar';
      filterBar.style.cssText = 'padding: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; border-bottom: 1px solid var(--border-color); margin-bottom: 1rem;';
      // Insert before timeline content
      timelineContainer.parentNode.insertBefore(filterBar, timelineContainer);
    }

    filterBar.replaceChildren();

    // Select Dropdown
    const select = document.createElement('select');
    select.className = 'input';
    select.style.flex = '1';

    const allOption = document.createElement('option');
    allOption.value = 'ALL';
    allOption.textContent = i18n.t('progress.allProgressions');
    select.appendChild(allOption);

    progressionNames.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    });

    // Check if we have a saved filter preference
    const savedFilter = localStorage.getItem('progression_filter') || 'ALL';
    select.value = savedFilter;

    select.addEventListener('change', async (e) => {
      localStorage.setItem('progression_filter', e.target.value);
      await this.renderProgressView(); // re-render
    });

    filterBar.appendChild(select);

    // Filter items
    if (savedFilter !== 'ALL') {
      allItems = allItems.filter(i => (i.progression_name || 'Default') === savedFilter);

      // Add Edit Button only when a specific progression is selected
      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-outline btn-sm';
      // Edit Icon
      if (window.SVGUtils) {
        editBtn.appendChild(SVGUtils.createEditIcon());
      } else {
        editBtn.textContent = '✎';
      }
      editBtn.setAttribute('aria-label', i18n.t('common.edit'));

      editBtn.addEventListener('click', () => {
        // Infer configuration from the first item of this progression
        // We know they should share unit type, start date, etc. somewhat.
        // But simplified: we use the MAIN config if it matches, otherwise we might guess?
        // Current architecture: SINGLE main config but MULTIPLE items.
        // If we have mixed progressions, 'config' object might not handle them all.
        // NOTE: The app currently seems to support ONE active 'config' but multiple items in 'Storage'.
        // If we edit a 'progression' that is NOT the active main config, we might overwrite main config?
        // Assumption: Users want to edit the active parameters that generated these items.
        // We will pass the global config if it matches names, or try to reconstruct.

        // Reconstruct from items if needed, but for now use global config as base
        // and override with progression-specifics if we can find them.
        const progressionItems = allItems;
        let firstItem = progressionItems[0];

        // Try to find if this progression matches current global config
        let targetConfig = { ...config };
        if (config.progression_name !== savedFilter) {
          // We are editing a "legacy" or "other" progression
          // We need to guess its parameters.
          // This is tricky. Let's assume Unit Type from content ref check?
          // Actually, `createOrUpdateItem` uses config.unit_type.
          // If we don't store unit_type on item, we can't easily know.
          // BUT, we can make the user choose.
          targetConfig.progression_name = savedFilter;
          // Guess start date from oldest item
          const oldest = progressionItems.reduce((a, b) => a.date_memorized < b.date_memorized ? a : b);
          targetConfig.start_date = oldest.date_memorized;
          targetConfig.total_units = progressionItems.length; // Approximate
        }

        Dialog.showEditProgressionModal(targetConfig, (newData) => {
          // CONFIRMATION ALERT with MIGRATION logic
          Dialog.showShadcnAlert(
            i18n.t('progress.saveChanges'),
            i18n.t('progress.migrationWarning'),
            () => {
              this.migrateProgression(savedFilter, newData);
            },
            () => { } // Cancel does nothing
          );
        });
      });
      filterBar.appendChild(editBtn);
    }

    // Use DocumentFragment for batch DOM updates
    const fragment = document.createDocumentFragment();

    if (allItems.length === 0) {
      const empty = UIComponents.createEmptyState(i18n.t('dashboard.noItems'));
      fragment.appendChild(empty);
    } else {
      // Sort items by memorization date (oldest first)
      const sortedItems = [...allItems].sort((a, b) => {
        const dateA = new Date(a.date_memorized);
        const dateB = new Date(b.date_memorized);
        return dateA - dateB; // Oldest first
      });

      sortedItems.forEach(item => {
        const timelineItem = UIComponents.createProgressTimelineItem(item, config);
        fragment.appendChild(timelineItem);
      });
    }

    timelineContainer.replaceChildren();
    timelineContainer.appendChild(fragment);
  },

  // Legacy method for backward compatibility
  renderDailySchedule(targetDate = null) {
    this.renderTodayView(targetDate);
  },

  // Render a schedule section
  async renderScheduleSection(containerId, items, defaultStation) {
    const container = DOMCache.getElementById(containerId);
    if (!container) return;

    // Use DocumentFragment for batch DOM updates
    const fragment = document.createDocumentFragment();

    if (items.length === 0) {
      const empty = UIComponents.createEmptyState(i18n.t('dashboard.noItems'));
      fragment.appendChild(empty);
    } else {
      // Calculate isCompleted for each legacy schedule item
      const date = this.currentDate || new Date();
      const dateStr = DateUtils.getLocalDateString(date);

      for (const item of items) {
        const station = item.dueStation || defaultStation;
        const isCompleted = await Storage.isReviewCompleted(item.id, station, dateStr);
        const scheduleItem = UIComponents.createScheduleItem(item, station, isCompleted);
        fragment.appendChild(scheduleItem);
      }
    }

    container.replaceChildren();
    container.appendChild(fragment);
  },

  // Render settings view
  async renderSettingsView() {
    const config = await Storage.getConfig();
    if (!config) {
      await this.showView('setup-view');
      return;
    }

    // Initialize language toggle
    const languageToggle = DOMCache.getElementById('settings-language-toggle');
    if (languageToggle) {
      const selectedValue = config.language || DEFAULT_CONFIG.LANGUAGE;
      languageToggle.querySelectorAll('.toggle-option').forEach(btn => {
        if (btn.getAttribute('data-value') === selectedValue) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Initialize theme toggle
    const themeToggle = DOMCache.getElementById('settings-theme-toggle');
    if (themeToggle) {
      const selectedValue = config.theme || DEFAULT_CONFIG.THEME;
      themeToggle.querySelectorAll('.toggle-option').forEach(btn => {
        if (btn.getAttribute('data-value') === selectedValue) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Set time inputs
    const morningHourInput = DOMCache.getElementById('settings-morning-hour');
    const eveningHourInput = DOMCache.getElementById('settings-evening-hour');

    if (morningHourInput) {
      const morningHour = config.morning_hour !== undefined ? config.morning_hour : DEFAULT_CONFIG.MORNING_HOUR;
      morningHourInput.value = `${String(morningHour).padStart(2, '0')}:00`;
    }

    if (eveningHourInput) {
      const eveningHour = config.evening_hour !== undefined ? config.evening_hour : DEFAULT_CONFIG.EVENING_HOUR;
      eveningHourInput.value = `${String(eveningHour).padStart(2, '0')}:00`;
    }

    const hapticsToggle = DOMCache.getElementById('settings-haptics-toggle');
    if (hapticsToggle) {
      const isEnabledValue = config.enable_haptics !== false ? 'true' : 'false';
      hapticsToggle.querySelectorAll('.toggle-option').forEach(btn => {
        if (btn.getAttribute('data-value') === isEnabledValue) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Set audio reciter select
    const reciterSelect = DOMCache.getElementById('settings-reciter');
    if (reciterSelect && typeof RECITERS !== 'undefined') {
      reciterSelect.replaceChildren();
      const currentReciter = config.reciter || (typeof DEFAULT_CONFIG !== 'undefined' ? DEFAULT_CONFIG.RECITER : 'mahmoud-husary/r1');
      const isArabic = (typeof i18n !== 'undefined' && i18n.currentLanguage === 'ar');
      RECITERS.forEach(reciter => {
        const code = reciter.code || reciter.id;
        const nameAr = reciter.name_ar || reciter.nameAr || code;
        const nameEn = reciter.name_en || reciter.name || code;
        const option = document.createElement('option');
        option.value = code;
        option.textContent = isArabic ? `${nameAr} (${nameEn})` : `${nameEn} (${nameAr})`;
        if (code === currentReciter) {
          option.selected = true;
        }
        reciterSelect.appendChild(option);
      });
    }

    // Transitions toggle
    const transitionsToggle = DOMCache.getElementById('settings-transitions-toggle');
    if (transitionsToggle) {
      const isEnabledValue = this._transitionsEnabled !== false ? 'true' : 'false';
      transitionsToggle.querySelectorAll('.toggle-option').forEach(btn => {
        if (btn.getAttribute('data-value') === isEnabledValue) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
      // Hide the row on browsers that don't support the View Transitions API
      if (!document.startViewTransition) {
        const row = transitionsToggle.closest('.setup-toggle-group');
        if (row) row.style.display = 'none';
      }
    }

    // Initialize toggle event listeners
    this.initSettingsToggles();

    // Render Cloud Sync section
    await this.renderCloudSyncSection();
  },

  _syncCodeRevealed: false,

  async renderCloudSyncSection() {
    if (typeof CloudSync === 'undefined') return;
    const disconnectedBox = document.getElementById('sync-disconnected-box');
    const connectedBox = document.getElementById('sync-connected-box');
    const codeDisplay = document.getElementById('sync-code-display');
    const revealBtn = document.getElementById('sync-reveal-btn');
    const statusText = document.getElementById('sync-status-text');
    const createBtn = document.getElementById('sync-create-btn');
    const connectBtn = document.getElementById('sync-connect-btn');
    const syncNowBtn = document.getElementById('sync-now-btn');

    if (!disconnectedBox || !connectedBox) return;

    const state = await CloudSync.getState();

    if (createBtn) createBtn.disabled = state.syncing;
    if (connectBtn) connectBtn.disabled = state.syncing;
    if (syncNowBtn) syncNowBtn.disabled = state.syncing;

    if (!state.connected) {
      disconnectedBox.classList.remove('hidden');
      connectedBox.classList.add('hidden');
      this._syncCodeRevealed = false;
      return;
    }

    disconnectedBox.classList.add('hidden');
    connectedBox.classList.remove('hidden');

    if (codeDisplay) {
      codeDisplay.textContent = this._syncCodeRevealed ? state.syncKey : state.maskedKey;
    }
    if (revealBtn) {
      revealBtn.textContent = i18n.t(this._syncCodeRevealed ? 'sync.hide' : 'sync.reveal');
    }

    if (statusText) {
      statusText.classList.remove('is-error');
      if (state.syncing) {
        statusText.textContent = i18n.t('sync.statusSyncing');
      } else if (state.error) {
        statusText.classList.add('is-error');
        const errMap = {
          invalid_sync_key: 'sync.invalidCode',
          vault_not_found: 'sync.notFound',
          offline: 'sync.offlineError'
        };
        statusText.textContent = i18n.t(errMap[state.error] || 'sync.genericError');
      } else if (state.dirty) {
        statusText.textContent = i18n.t('sync.statusPending');
      } else if (state.lastSyncedAt) {
        const locale = i18n.currentLanguage === 'ar' ? 'ar' : 'en';
        const formatted = new Date(state.lastSyncedAt).toLocaleString(locale, {
          dateStyle: 'short',
          timeStyle: 'short'
        });
        statusText.textContent = `${i18n.t('sync.statusSynced')} ${formatted}`;
      } else {
        statusText.textContent = i18n.t('sync.statusConnected');
      }
    }
  },

  initCloudSyncListeners() {
    if (typeof CloudSync === 'undefined' || this._cloudSyncBound) return;
    this._cloudSyncBound = true;

    const createBtn = document.getElementById('sync-create-btn');
    const connectBtn = document.getElementById('sync-connect-btn');
    const codeInput = document.getElementById('sync-code-input');
    const revealBtn = document.getElementById('sync-reveal-btn');
    const copyBtn = document.getElementById('sync-copy-btn');
    const syncNowBtn = document.getElementById('sync-now-btn');
    const disconnectBtn = document.getElementById('sync-disconnect-btn');
    const deleteBtn = document.getElementById('sync-delete-btn');

    document.addEventListener('mq:sync-changed', () => {
      this.renderCloudSyncSection();
    });

    if (createBtn) {
      createBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        const res = await CloudSync.createVault();
        if (res.ok) {
          this._syncCodeRevealed = true;
          await this.renderCloudSyncSection();
          this.showToast(i18n.t('sync.createdSuccess'), 'success');
        } else {
          this.showToast(
            i18n.t(res.error === 'offline' ? 'sync.offlineError' : 'sync.genericError'),
            'error'
          );
        }
      });
    }

    if (connectBtn && codeInput) {
      connectBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        const raw = codeInput.value.trim();
        const normalized = CloudSync.normalizeCode(raw);
        if (!normalized) {
          this.showToast(i18n.t('sync.invalidCode'), 'error');
          return;
        }
        const res = await CloudSync.connect(normalized, { mode: 'merge' });
        if (res.ok) {
          codeInput.value = '';
          this._syncCodeRevealed = false;
          await this.renderCloudSyncSection();
          this.showToast(i18n.t('sync.connectedSuccess'), 'success');
        } else {
          const errMap = {
            invalid_sync_key: 'sync.invalidCode',
            vault_not_found: 'sync.notFound',
            offline: 'sync.offlineError'
          };
          this.showToast(i18n.t(errMap[res.error] || 'sync.genericError'), 'error');
        }
      });
    }

    if (revealBtn) {
      revealBtn.addEventListener('click', async () => {
        this._syncCodeRevealed = !this._syncCodeRevealed;
        await this.renderCloudSyncSection();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const state = await CloudSync.getState();
        if (!state.syncKey) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(state.syncKey);
          } else {
            const ta = document.createElement('textarea');
            ta.value = state.syncKey;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
          this.showToast(i18n.t('sync.copied'), 'success');
        } catch (e) {
          this.showToast(state.syncKey, 'info');
        }
      });
    }

    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        const res = await CloudSync.syncNow({ force: true });
        if (res.ok) {
          this.showToast(i18n.t('sync.syncedSuccess'), 'success');
        } else if (res.reason === 'offline' || res.error === 'offline') {
          this.showToast(i18n.t('sync.offlineError'), 'error');
        } else if (res.error) {
          const errMap = {
            vault_not_found: 'sync.notFound',
            offline: 'sync.offlineError'
          };
          this.showToast(i18n.t(errMap[res.error] || 'sync.genericError'), 'error');
        }
      });
    }

    if (disconnectBtn) {
      disconnectBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        await CloudSync.disconnect();
        this.showToast(i18n.t('sync.disconnectedSuccess'), 'info');
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.warning();
        const confirmed = window.confirm(
          `${i18n.t('sync.confirmDeleteTitle')}\n\n${i18n.t('sync.confirmDeleteMessage')}`
        );
        if (!confirmed) return;
        const res = await CloudSync.deleteCloudVault();
        if (res.ok) {
          this.showToast(i18n.t('sync.deletedSuccess'), 'success');
        } else {
          this.showToast(i18n.t('sync.genericError'), 'error');
        }
      });
    }
  },

  // Initialize settings toggle event listeners
  initSettingsToggles() {
    // Language toggle
    const languageToggle = DOMCache.getElementById('settings-language-toggle');
    if (languageToggle) {
      languageToggle.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', async () => {
          const value = btn.getAttribute('data-value');
          languageToggle.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const config = await Storage.getConfig();
          if (config) {
            config.language = value;
            await Storage.saveConfig(config);
            i18n.init(value);
            i18n.translatePage();
            this.updateLanguageToggles();
            await this.renderSettingsView();
          }
        });
      });
    }

    // Theme toggle
    const themeToggle = DOMCache.getElementById('settings-theme-toggle');
    if (themeToggle) {
      themeToggle.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', async () => {
          const value = btn.getAttribute('data-value');
          themeToggle.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const config = await Storage.getConfig();
          if (config) {
            config.theme = value;
            await Storage.saveConfig(config);
            await Theme.setTheme(value);
          }
        });
      });
    }

    // Haptics toggle
    const hapticsToggleInput = DOMCache.getElementById('settings-haptics-toggle');
    if (hapticsToggleInput) {
      hapticsToggleInput.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', async () => {
          const value = btn.getAttribute('data-value') === 'true';
          hapticsToggleInput.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const config = await Storage.getConfig();
          if (config) {
            config.enable_haptics = value;
            await Storage.saveConfig(config);
            if (typeof HapticsService !== 'undefined') {
              HapticsService.updateConfig(value);
              HapticsService.selection(); // Provide immediate small feedback when interacting
            }
          }
        });
      });
    }

    // Transitions toggle
    const transitionsToggleInput = DOMCache.getElementById('settings-transitions-toggle');
    if (transitionsToggleInput) {
      transitionsToggleInput.querySelectorAll('.toggle-option').forEach(btn => {
        btn.addEventListener('click', async () => {
          const value = btn.getAttribute('data-value') === 'true';
          transitionsToggleInput.querySelectorAll('.toggle-option').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          this._transitionsEnabled = value;
          const config = await Storage.getConfig();
          if (config) {
            config.enable_transitions = value;
            await Storage.saveConfig(config);
          }
        });
      });
    }

  },

  // Initialize UI event listeners
  initEventListeners() {
    // Journey segmented switch (Progress | Calendar)
    const journeySeg = document.getElementById('journey-segmented');
    if (journeySeg) {
      journeySeg.addEventListener('click', (e) => {
        const btn = e.target.closest('.journey-seg-btn');
        if (!btn) return;
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        this._setJourneyTab(btn.dataset.journeyTab || 'progress');
      });
    }

    // Settings -> About & Credits navigation
    const creditsBtn = document.getElementById('settings-credits-btn');
    if (creditsBtn) {
      creditsBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        await this.showView('credits-view');
      });
    }

    const creditsBackBtn = document.getElementById('credits-back-btn');
    if (creditsBackBtn) {
      creditsBackBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        await this.showView('settings-view');
      });
    }

    // Setup form submission
    const setupForm = DOMCache.getElementById('setup-form');
    if (setupForm) {
      setupForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (typeof HapticsService !== 'undefined') HapticsService.success();

        // Get values from toggles
        const unitTypeToggle = DOMCache.getElementById('unit-type-toggle');
        const languageToggle = DOMCache.getElementById('setup-language-toggle');
        const themeToggle = DOMCache.getElementById('setup-theme-toggle');

        const unitType = unitTypeToggle?.querySelector('.toggle-option.active')?.getAttribute('data-value') || DEFAULT_CONFIG.UNIT_TYPE;
        const language = languageToggle?.querySelector('.toggle-option.active')?.getAttribute('data-value') || DEFAULT_CONFIG.LANGUAGE;
        const theme = themeToggle?.querySelector('.toggle-option.active')?.getAttribute('data-value') || DEFAULT_CONFIG.THEME;

        const startPageInput = document.getElementById('start-page');
        const startPage = (unitType === 'page' && startPageInput)
          ? parseInt(startPageInput.value) || 1
          : 1;

        const customUnitSizeInput = document.getElementById('custom-unit-size');
        const unitSize = (unitType === 'page' && customUnitSizeInput)
          ? parseFloat(customUnitSizeInput.value) || 1
          : null;

        const config = {
          unit_type: unitType,
          total_units: parseInt(document.getElementById('total-units').value) || 30,
          start_date: document.getElementById('start-date').value,
          progression_name: document.getElementById('progression-name').value || '',
          language: language,
          theme: theme,
          morning_hour: DEFAULT_CONFIG.MORNING_HOUR,
          evening_hour: DEFAULT_CONFIG.EVENING_HOUR,
          start_page: startPage,
          unit_size: unitSize
        };

        await Storage.saveConfig(config);

        // Create all items upfront so they appear in progress view
        await this.createAllPlannedItems(config);

        await Theme.setTheme(theme);
        i18n.init(language);
        i18n.translatePage();
        this.initTabNavigation();
        await this.showView('today-view');

        // Set current date to start_date so tasks for that day are shown
        // This ensures tasks are created for the selected day regardless of current time
        const startDate = new Date(config.start_date);
        this.currentDate = startDate;
        await this.renderTodayView(startDate);
      });
    }

    // Settings time inputs - save on change
    const morningHourInput = DOMCache.getElementById('settings-morning-hour');
    const eveningHourInput = DOMCache.getElementById('settings-evening-hour');

    if (morningHourInput) {
      morningHourInput.addEventListener('change', async () => {
        const config = await Storage.getConfig();
        if (config) {
          const morningTime = morningHourInput.value;
          config.morning_hour = parseInt(morningTime.split(':')[0]);
          await Storage.saveConfig(config);

          if (typeof Notifications !== 'undefined' && Notifications.schedule) {
            Notifications.schedule({
              id: 'morning',
              title: (typeof i18n !== 'undefined' && i18n.t('notifications.title')) || 'Monthly Quran',
              body: (typeof i18n !== 'undefined' && i18n.t('notifications.morningReminder')) || 'Time for your morning review!',
              schedule: { hour: config.morning_hour, minute: 0 }
            });
          }
        }
      });
    }

    if (eveningHourInput) {
      eveningHourInput.addEventListener('change', async () => {
        const config = await Storage.getConfig();
        if (config) {
          const eveningTime = eveningHourInput.value;
          config.evening_hour = parseInt(eveningTime.split(':')[0]);
          await Storage.saveConfig(config);

          if (typeof Notifications !== 'undefined' && Notifications.schedule) {
            Notifications.schedule({
              id: 'evening',
              title: (typeof i18n !== 'undefined' && i18n.t('notifications.title')) || 'Monthly Quran',
              body: (typeof i18n !== 'undefined' && i18n.t('notifications.eveningReminder')) || 'Time for your evening review!',
              schedule: { hour: config.evening_hour, minute: 0 }
            });
          }
        }
      });
    }

    // Audio Reciter select - save on change
    const reciterSelect = DOMCache.getElementById('settings-reciter');
    if (reciterSelect) {
      reciterSelect.addEventListener('change', async () => {
        const config = await Storage.getConfig();
        if (config) {
          config.reciter = reciterSelect.value;
          await Storage.saveConfig(config);
          if (typeof HapticsService !== 'undefined') HapticsService.selection();
        }
      });
    }

    // Privacy Policy button
    const privacyBtn = DOMCache.getElementById('settings-privacy-btn');
    if (privacyBtn) {
      privacyBtn.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        this.showView('privacy-view');
      });
    }

    // Privacy Policy back button
    const privacyBackBtn = DOMCache.getElementById('privacy-back-btn');
    if (privacyBackBtn) {
      privacyBackBtn.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        this.showView('settings-view');
      });
    }

    // Export button
    this.initCloudSyncListeners();
    const exportBtn = DOMCache.getElementById('settings-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        const data = await Storage.exportData();
        if (!data) return;

        const fileName = `quran-memorization-backup-${DateUtils.getLocalDateString(new Date())}.json`;

        // Check if running in a Capacitor environment
        if (window.Capacitor && window.Capacitor.isNativePlatform()) {
          try {
            const { Filesystem } = Capacitor.Plugins;
            const { Share } = Capacitor.Plugins;

            if (!Filesystem || !Share) {
              throw new Error('Capacitor plugins not available. Ensure they are installed and synced.');
            }

            // Save the data to a temporary file
            const result = await Filesystem.writeFile({
              path: fileName,
              data: data,
              directory: 'CACHE', // Use CACHE directory for sharing
              encoding: 'utf8'
            });

            // Share the file
            await Share.share({
              title: i18n.t('settings.exportData'),
              text: 'Monthly Quran Backup',
              url: result.uri,
              dialogTitle: i18n.t('settings.exportData')
            });

          } catch (error) {
            Logger.error('Native export failed:', error);
            // Fallback to standard download if plugin fails or is missing
            this.handleBrowserDownload(data, fileName);
          }
        } else {
          // Standard browser download for PWA/Web
          this.handleBrowserDownload(data, fileName);
        }
      });
    }

    // Import button
    const importBtn = DOMCache.getElementById('settings-import-btn');
    if (importBtn) {
      importBtn.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = async (event) => {
              Dialog.showImportConfirm(async () => {
                const success = await Storage.importData(event.target.result);
                if (success) {
                  const config = await Storage.getConfig();
                  if (config) {
                    await Theme.setTheme(config.theme || 'light');
                    i18n.init(config.language || 'en');
                    i18n.translatePage();
                    this.updateLanguageToggles();
                    await this.showView('today-view');
                    await this.renderTodayView();
                  }
                }
              });
            };
            reader.readAsText(file);
          }
        });
        input.click();
      });
    }

    // Reset button
    const resetBtn = DOMCache.getElementById('settings-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.warning();
        Dialog.showResetConfirm(async () => {
          await Storage.clearAll();
          await Theme.init();
          i18n.init(DEFAULT_CONFIG.LANGUAGE);
          i18n.translatePage();
          await this.showView('setup-view');
          await this.renderSetupView();
        });
      });
    }

    // Progress add button
    const progressAddBtn = DOMCache.getElementById('progress-add-btn');
    if (progressAddBtn) {
      progressAddBtn.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.selection();
        Dialog.showAddMemorizationModal(async (data) => {
          const { unitType, totalUnits, startDate, progressionName, startPage } = data;
          const config = await Storage.getConfig();

          if (config) {
            // Update config with new values (following the same logic as startup wizard)
            // This allows adding new memorization plans with different parameters
            config.unit_type = unitType;
            config.total_units = totalUnits;
            config.start_date = startDate;
            config.progression_name = progressionName;
            config.start_page = startPage || 1;
            await Storage.saveConfig(config);

            // Create all items upfront so they appear in progress view
            await this.createAllPlannedItems(config);

            await this.renderProgressView();
            await this.renderTodayView();
            if (window.Calendar) {
              Calendar.render();
            }
          }
        });
      });
    }

    // Theme toggles (all views) - use querySelectorAll for complex selector
    const themeToggles = document.querySelectorAll('#theme-toggle, #theme-toggle-progress, #theme-toggle-calendar, #theme-toggle-settings, #theme-toggle-credits');
    themeToggles.forEach(toggle => {
      toggle.addEventListener('click', () => {
        if (typeof HapticsService !== 'undefined') HapticsService.light();
        Theme.toggle();
      });
    });

    // Language toggles (all views) - use querySelectorAll for complex selector
    const languageToggles = document.querySelectorAll('#language-toggle, #language-toggle-progress, #language-toggle-calendar, #language-toggle-settings, #language-toggle-credits');
    languageToggles.forEach(toggle => {
      toggle.addEventListener('click', async () => {
        if (typeof HapticsService !== 'undefined') HapticsService.light();
        const config = await Storage.getConfig();
        if (config) {
          const currentLang = i18n.getLanguage();
          const newLang = currentLang === LANGUAGES.ENGLISH ? LANGUAGES.ARABIC : LANGUAGES.ENGLISH;
          config.language = newLang;
          await Storage.saveConfig(config);
          i18n.init(newLang);
          this.updateLanguageToggles();
          i18n.translatePage();
          // Re-render current view to update all text
          const activeView = document.querySelector('.view:not(.hidden)');
          if (activeView) {
            const viewId = activeView.id;
            if (viewId === 'today-view') {
              await this.renderTodayView();
            } else if (viewId === 'progress-view') {
              await this.renderProgressView();
            } else if (viewId === 'settings-view') {
              await this.renderSettingsView();
            } else if (viewId === 'credits-view') {
              // Credits view doesn't need special rendering, just translate
            } else if (viewId === 'calendar-view' && window.Calendar) {
              Calendar.setupNavigationButtons();
              Calendar.render();
            }
          }
          // Update navbar label after language change
          this.updateNavbarLabel();
        }
      });
    });
    this.updateLanguageToggles();

    // Calendar navigation is handled by Calendar.setupNavigationButtons()
    // which respects RTL/LTR language direction
  },

  // Update language toggle button text (all views)
  updateLanguageToggles() {
    // Use querySelectorAll for complex selector
    const languageToggles = document.querySelectorAll('#language-toggle, #language-toggle-progress, #language-toggle-calendar, #language-toggle-settings, #language-toggle-credits');
    const currentLang = i18n.getLanguage();
    languageToggles.forEach(toggle => {
      const langText = toggle.querySelector('.lang-text');
      if (langText) {
        langText.textContent = currentLang === LANGUAGES.ENGLISH ? 'AR' : 'EN';
      }
    });
  },

  // Legacy method for backward compatibility
  updateLanguageToggle: function () {
    this.updateLanguageToggles();
  },

  // Migrate Progression
  migrateProgression: async function (oldName, newData) {
    try {
      var allItems = await Storage.getAllItems();
      var oldItems = allItems.filter(function (i) { return (i.progression_name || 'Default') === oldName; }).sort(function (a, b) { return new Date(a.date_memorized) - new Date(b.date_memorized); });

      var startDate = DateUtils.normalizeDate(newData.start_date);
      var newItems = [];

      for (var i = 0; i < newData.total_units; i++) {
        var itemDate = new Date(startDate);
        itemDate.setDate(itemDate.getDate() + i);
        var itemDateStr = DateUtils.getLocalDateString(itemDate);
        var itemNumber = i + 1;

        var stableId = this.generateItemId(newData.unit_type, itemNumber, itemDateStr);

        var actualUnitNumber = itemNumber;
        if (newData.unit_type === 'page' && newData) {
          var startPage = newData.start_page || 1;
          var unitSize = newData.unit_size || 1;
          actualUnitNumber = startPage + (itemNumber - 1) * unitSize;
        }
        var contentRef = Algorithm.formatContentReference(newData.unit_type, actualUnitNumber, newData);

        var newItem = {
          id: stableId,
          content_reference: contentRef,
          date_memorized: itemDateStr,
          status: ITEM_STATUS.ACTIVE,
          progression_name: newData.progression_name,
          reviews_completed: [],
          reviews_missed: []
        };

        if (i < oldItems.length) {
          var oldItem = oldItems[i];
          newItem.reviews_completed = (oldItem.reviews_completed || []).slice();
          newItem.reviews_missed = (oldItem.reviews_missed || []).slice();
        }

        newItems.push(newItem);
      }

      for (var j = 0; j < oldItems.length; j++) {
        await Storage.deleteItem(oldItems[j].id);
      }
      for (var k = 0; k < newItems.length; k++) {
        await Storage.saveItem(newItems[k]);
      }

      var currentConfig = await Storage.getConfig();
      if (currentConfig && (currentConfig.progression_name || 'Default') === oldName) {
        var mergedConfig = {};
        for (var key in currentConfig) { mergedConfig[key] = currentConfig[key]; }
        for (var key in newData) { mergedConfig[key] = newData[key]; }
        await Storage.saveConfig(mergedConfig);
      }

      localStorage.setItem('progression_filter', newData.progression_name);
      await this.renderProgressView();
      Dialog.showShadcnAlert(i18n.t('common.success'), i18n.t('progress.updateSuccess'), null, null, i18n.t('common.ok'), '', 'default');

    } catch (e) {
      Logger.error('Migration failed', e);
      Dialog.showShadcnAlert(i18n.t('common.error'), i18n.t('progress.updateError') + ': ' + e.message, null, null, i18n.t('common.ok'), '', 'destructive');
    }
  },

  // Helper for standard browser download
  handleBrowserDownload(data, fileName) {
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};
