// Theme Management (Light/Dark/Sepia Modes)

const Theme = {
  currentTheme: 'light',

  // Initialize theme from storage or system preference
  async init() {
    const config = await Storage.getConfig();
    const savedTheme = config?.theme;

    if (savedTheme) {
      await this.setTheme(savedTheme, false); // Don't save on init
    } else {
      // Check system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      await this.setTheme(prefersDark ? 'dark' : 'light', false);
    }

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', async (e) => {
      const config = await Storage.getConfig();
      if (!config?.theme) {
        await this.setTheme(e.matches ? 'dark' : 'light', false);
      }
    });
  },

  // Set theme
  async setTheme(theme, saveToConfig = true) {
    if (theme !== 'light' && theme !== 'dark' && theme !== 'sepia') {
      theme = 'light';
    }

    this.currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);

    // Save to config only if requested
    if (saveToConfig) {
      const config = await Storage.getConfig();
      if (config) {
        config.theme = theme;
        await Storage.saveConfig(config);
      }
    }

    // Update theme toggle icon & segmented controls
    this.updateThemeToggle();

    // Dispatch custom event for active views/modals
    window.dispatchEvent(new CustomEvent('themechanged', { detail: { theme } }));
  },

  // Cycle between themes (light -> dark -> sepia -> light)
  async toggle() {
    let newTheme = 'light';
    if (this.currentTheme === 'light') newTheme = 'dark';
    else if (this.currentTheme === 'dark') newTheme = 'sepia';
    else newTheme = 'light';
    await this.setTheme(newTheme, true);
  },

  // Get current theme
  getTheme() {
    return this.currentTheme;
  },

  // Update theme toggle button icons across all views and sync segmented toggles
  updateThemeToggle() {
    const toggleButtons = document.querySelectorAll(
      '#theme-toggle, #theme-toggle-progress, #theme-toggle-calendar, #theme-toggle-settings, #theme-toggle-credits'
    );

    toggleButtons.forEach((toggleBtn) => {
      const icon = toggleBtn.querySelector('svg');
      if (!icon || typeof SVGUtils === 'undefined') return;

      icon.replaceChildren();
      const newIcon = this.currentTheme === 'dark'
        ? SVGUtils.createSunIcon()
        : SVGUtils.createMoonIcon();

      while (newIcon.firstChild) {
        icon.appendChild(newIcon.firstChild);
      }
    });

    // Sync setup and settings segmented theme toggles
    ['setup-theme-toggle', 'settings-theme-toggle'].forEach((groupId) => {
      const group = document.getElementById(groupId);
      if (!group) return;
      group.querySelectorAll('.toggle-option').forEach((btn) => {
        if (btn.getAttribute('data-value') === this.currentTheme) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    });
  }
};
