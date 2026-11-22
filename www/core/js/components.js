// shadcn-inspired UI Elements Library
// Note: Named UIComponents to avoid collision with Firefox's deprecated internal objects.

const UIComponents = {
  // Create a button element
  createButton(text, variant = 'default', size = 'default', onClick = null) {
    const button = document.createElement('button');
    button.className = `btn btn-${variant} btn-${size}`;
    button.textContent = text;

    if (onClick) {
      button.addEventListener('click', onClick);
    }

    return button;
  },

  // Parse any Arabic/Latin numeral or fraction from text reference
  parseNumberFromRef(str) {
    if (!str) return null;
    const normalized = String(str)
      .replace(/[٠۰]/g, '0').replace(/[١۱]/g, '1').replace(/[٢۲]/g, '2')
      .replace(/[٣۳]/g, '3').replace(/[٤۴]/g, '4').replace(/[٥۵]/g, '5')
      .replace(/[٦۶]/g, '6').replace(/[٧۷]/g, '7').replace(/[٨۸]/g, '8')
      .replace(/[٩۹]/g, '9');

    const fracMatch = normalized.match(/(\d+)\s*([½¼¾])/);
    if (fracMatch) {
      const whole = parseInt(fracMatch[1], 10);
      const frac = fracMatch[2];
      const fracVal = frac === '½' ? 0.5 : (frac === '¼' ? 0.25 : 0.75);
      return whole + fracVal;
    }
    const match = normalized.match(/(\d+(\.\d+)?)/);
    return match ? parseFloat(match[1]) : null;
  },

  // Resolve the exact starting page, span, and ending page for any task
  resolveTaskPageRange(item, unitType = 'page', unitSize = null, config = null) {
    if (!item) return { startPage: 1, endPage: 1, pageSpan: 1 };
    const effectiveUnitType = (unitType === 'quarter_hizb' ? 'rubu_al_hizb' : (unitType || 'page')); // terminology: ignore
    const parsedRefNumber = this.parseNumberFromRef(item.content_reference);
    const size = unitSize != null ? Math.max(1, parseFloat(unitSize)) : 1;

    let startPage = 1;
    let endPage = 1;

    if (effectiveUnitType === 'page') {
      if (parsedRefNumber !== null && !isNaN(parsedRefNumber) && parsedRefNumber >= 1 && parsedRefNumber <= 604) {
        startPage = Math.floor(parsedRefNumber);
      } else if (item.id) {
        const match = item.id.match(/(?:item-page|new-[\d-]+)-(\d+)/);
        if (match) {
          const itemNumber = parseInt(match[1], 10);
          const configStart = (config && config.start_page != null) ? parseInt(config.start_page, 10) : 1;
          startPage = configStart + (itemNumber - 1) * size;
        }
      }
      startPage = Math.max(1, Math.min(604, Math.floor(startPage)));
      endPage = Math.min(604, Math.floor(startPage + Math.ceil(size) - 1));
    } else if (effectiveUnitType === 'rubu_al_hizb') {
      const rubuAlHizbNumber = parsedRefNumber || 1;
      startPage = Math.min(604, Math.max(1, Math.round((rubuAlHizbNumber - 1) * 2.516) + 1));
      endPage = Math.min(604, Math.max(startPage, Math.round(rubuAlHizbNumber * 2.516)));
    } else if (effectiveUnitType === 'hizb') {
      const hizbNumber = parsedRefNumber || 1;
      startPage = Math.min(604, Math.max(1, Math.round((hizbNumber - 1) * 10.06) + 1));
      endPage = Math.min(604, Math.max(startPage, Math.round(hizbNumber * 10.06)));
    } else if (effectiveUnitType === 'juz') {
      const juzPages = [1, 22, 42, 62, 82, 102, 122, 142, 162, 182, 202, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
      const juzNumber = Math.max(1, Math.min(30, parsedRefNumber || 1));
      startPage = juzPages[juzNumber - 1] || 1;
      endPage = juzPages[juzNumber] ? (juzPages[juzNumber] - 1) : 604;
    } else {
      startPage = (parsedRefNumber && parsedRefNumber >= 1 && parsedRefNumber <= 604) ? Math.floor(parsedRefNumber) : 1;
      endPage = startPage;
    }

    return {
      startPage: Math.max(1, Math.min(604, Math.floor(startPage))),
      endPage: Math.max(startPage, Math.min(604, Math.floor(endPage))),
      pageSpan: Math.max(1, Math.floor(endPage - startPage + 1))
    };
  },

  // Create a task card with priority badge
  createTaskCard(item, stationNumber = null, priority = 1, isCompleted = false, unitType = 'page', unitSize = null, config = null, isCatchup = false, isOverdue = false, originalDueDate = null) {
    const card = document.createElement('div');
    card.className = 'schedule-item';
    card.dataset.itemId = item.id;

    // Use current date from UI context (using local date)
    const currentDate = window.UI && window.UI.currentDate
      ? DateUtils.getLocalDateString(window.UI.currentDate)
      : DateUtils.getLocalDateString(new Date());

    // stationNumber or default to 1 for checking completion
    const station = stationNumber || 1;
    // isCompleted is now passed as an argument to avoid async calls during rendering

    if (isCompleted) {
      card.classList.add('completed');
    }

    const content = document.createElement('div');
    content.className = 'schedule-item-content';

    const info = document.createElement('div');
    info.className = 'schedule-item-info';

    const title = document.createElement('h3');
    title.className = 'schedule-item-title';

    // Dynamic title: show page range when unit_size > 1 (e.g. "Page 1–4½"), else single unit label
    if (item.id && item.id.startsWith('item-')) {
      const parts = item.id.split('-');
      if (parts.length >= 3) {
        const idUnitType = parts[1];
        const itemNumber = parseInt(parts[2], 10);
        if (!isNaN(itemNumber)) {
          const size = unitSize != null ? parseFloat(unitSize) : 1;
          if (idUnitType === 'page' && size > 1 && config && config.start_page != null) {
            const startPage = (config.start_page || 1) + (itemNumber - 1) * size;
            const endPage = startPage + size;
            title.textContent = Algorithm.formatPageRangeLabel(idUnitType, startPage, endPage);
          } else {
            const actualNumber = typeof Algorithm.calculateActualUnitNumber === 'function'
              ? Algorithm.calculateActualUnitNumber(idUnitType, itemNumber, config)
              : itemNumber;
            title.textContent = Algorithm.formatContentReference(idUnitType, actualNumber, config);
          }
        } else {
          title.textContent = item.content_reference;
        }
      } else {
        title.textContent = item.content_reference;
      }
    } else {
      title.textContent = item.content_reference;
    }
    info.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'schedule-item-meta';

    // Priority / type badge
    const badge = document.createElement('span');

    if (isOverdue) {
      badge.className = 'priority-badge priority-overdue';
      badge.textContent = i18n.t('backlog.overdueBadge');
    } else if (isCatchup) {
      badge.className = 'priority-badge priority-catchup';
      badge.textContent = i18n.t('backlog.catchupBadge');
    } else {
      let priorityClass = 'priority-spaced';
      let priorityText = i18n.t('today.prioritySpaced');

      const PRIORITY_NEW = (window.PRIORITY && window.PRIORITY.NEW) || 1;
      const PRIORITY_YESTERDAY = (window.PRIORITY && window.PRIORITY.YESTERDAY) || 2;

      if (priority === PRIORITY_NEW) {
        priorityClass = 'priority-new';
        priorityText = i18n.t('today.priorityNew');
      } else if (priority === PRIORITY_YESTERDAY) {
        priorityClass = 'priority-yesterday';
        priorityText = i18n.t('today.priorityYesterday');
      }

      badge.className = `priority-badge ${priorityClass}`;
      badge.textContent = priorityText;
    }
    meta.appendChild(badge);

    // Station label
    const stationLabel = document.createElement('span');
    stationLabel.className = 'station-label';
    stationLabel.textContent = i18n.t(`stations.${station}`);
    meta.appendChild(stationLabel);

    info.appendChild(meta);
    content.appendChild(info);

    const actions = document.createElement('div');
    actions.className = 'schedule-item-actions';

    // Checkbox
    const checkbox = document.createElement('button');
    checkbox.type = 'button';
    checkbox.className = `checkbox ${isCompleted ? 'checked' : ''}`;
    checkbox.disabled = false;
    checkbox.tabIndex = 0;
    const ariaLabel = isCompleted ? i18n.t('aria.markIncomplete') : i18n.t('aria.markComplete');
    checkbox.setAttribute('aria-label', ariaLabel);

    // Use SVG utils instead of innerHTML
    if (typeof SVGUtils !== 'undefined') {
      const svgIcon = isCompleted ? SVGUtils.createCheckboxChecked() : SVGUtils.createCheckboxUnchecked();
      checkbox.appendChild(svgIcon);
    } else {
      checkbox.textContent = isCompleted ? '✓' : '';
    }

    // Use arrow function to preserve context
    checkbox.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      // Ensure Storage is available and has the method
      if (!Storage || typeof Storage.isReviewCompleted !== 'function') {
        Logger.error('Storage not available or missing method');
        return;
      }

      // Determine current completion status for animation
      const uiDate = window.UI && window.UI.currentDate ? window.UI.currentDate : new Date();
      const currentDateStr = DateUtils.getLocalDateString(uiDate);
      const station = stationNumber || 1;
      // For overdue/catch-up tasks, check completion against the original due date
      const checkDate = (isOverdue || isCatchup) && originalDueDate ? originalDueDate : currentDateStr;
      const currentlyCompleted = await Storage.isReviewCompleted(item.id, station, checkDate);

      // Add appropriate animation class
      if (currentlyCompleted) {
        card.classList.add('unchecking');
      } else {
        card.classList.add('checking');
      }

      // Wait for animation to complete
      setTimeout(async () => {
        // For overdue/catch-up tasks, use the original due date as the review key
        // so detectOverdueReviews properly recognizes it as completed
        const reviewDate = (isOverdue || isCatchup) && originalDueDate ? originalDueDate : currentDateStr;

        if (currentlyCompleted) {
          if (typeof HapticsService !== 'undefined') HapticsService.light();
          await Storage.unmarkReviewComplete(item.id, station, reviewDate);
          if (isCatchup) {
            await Storage.unmarkBacklogItemComplete(item.id, station, currentDateStr);
            Algorithm.clearScheduleCache();
          }
        } else {
          if (typeof HapticsService !== 'undefined') HapticsService.success();
          await Storage.markReviewComplete(item.id, station, reviewDate);
          if (isCatchup) {
            await Storage.markBacklogItemComplete(item.id, station, currentDateStr);
            Algorithm.clearScheduleCache();
          }
        }

        // Re-render the view, preserving the current date context
        if (window.UI && window.UI.renderTodayView) {
          await window.UI.renderTodayView(uiDate);
        }
      }, 300); // 300ms matches CSS transition duration
    });

    // Add checkbox first
    actions.appendChild(checkbox);

    // Read icon button (available for all tasks)
    const pageRange = this.resolveTaskPageRange(item, unitType, unitSize, config);
    if (pageRange && pageRange.startPage >= 1 && pageRange.startPage <= 604) {
      const readIconBtn = document.createElement('button');
      readIconBtn.type = 'button';
      readIconBtn.className = 'btn-icon';
      readIconBtn.setAttribute('aria-label', i18n.t('today.readText'));
      readIconBtn.title = i18n.t('today.readText');
      readIconBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        UIComponents.showReadingModal(item.id, station, currentDate, pageRange.startPage, unitType, pageRange.pageSpan, pageRange.endPage);
      });

      // Add book icon
      if (typeof SVGUtils !== 'undefined') {
        const bookIcon = SVGUtils.createBookIcon();
        bookIcon.style.cssText = 'width: 1.25rem; height: 1.25rem;';
        readIconBtn.appendChild(bookIcon);
      } else {
        readIconBtn.textContent = '📖';
      }

      // Insert before checkbox (so it appears on the left in LTR, right in RTL)
      actions.insertBefore(readIconBtn, checkbox);
    }

    content.appendChild(actions);
    card.appendChild(content);

    return card;
  },

  // Create quick stats component
  createQuickStats(total, completed) {
    const stats = document.createElement('div');
    stats.className = 'quick-stats';

    const content = document.createElement('div');
    content.className = 'quick-stats-content';

    const text = document.createElement('div');
    text.className = 'quick-stats-text';
    const statsText = i18n.t('today.stats', { total, completed });
    // Use textContent instead of innerHTML for safety
    text.textContent = statsText.replace(/\{\{total\}\}/g, total).replace(/\{\{completed\}\}/g, completed);

    content.appendChild(text);
    stats.appendChild(content);

    return stats;
  },

  // Create progress timeline item
  createProgressTimelineItem(item, config = null) {
    const timelineItem = document.createElement('div');
    timelineItem.className = 'timeline-item';
    timelineItem.dataset.itemId = item.id;

    const header = document.createElement('div');
    header.className = 'timeline-item-header';

    const title = document.createElement('h3');
    title.className = 'timeline-item-title';
    title.textContent = item.content_reference;
    header.appendChild(title);

    // Calculate current station and next review date
    const memDate = DateUtils ? DateUtils.normalizeDate(item.date_memorized) : new Date(item.date_memorized);
    const today = DateUtils ? DateUtils.normalizeDate(new Date()) : (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
    const daysPassed = DateUtils ? DateUtils.daysDifference(today, memDate) : Math.floor((today - memDate) / (1000 * 60 * 60 * 24));

    const reviewDates = Algorithm.calculateReviewDates(item.date_memorized);
    let currentStation = 0;
    let nextReviewDate = null;

    // Find current station
    for (let i = reviewDates.length - 1; i >= 0; i--) {
      const reviewDateObj = DateUtils ? DateUtils.normalizeDate(reviewDates[i].date) : (() => { const d = new Date(reviewDates[i].date); d.setHours(0, 0, 0, 0); return d; })();
      const reviewKey = `${reviewDates[i].station}-${reviewDates[i].date}`;
      const isCompleted = item.reviews_completed && item.reviews_completed.includes(reviewKey);

      if (reviewDateObj <= today && isCompleted) {
        currentStation = reviewDates[i].station;
        // Find next review
        if (i < reviewDates.length - 1) {
          nextReviewDate = reviewDates[i + 1];
        }
        break;
      } else if (reviewDateObj <= today && !isCompleted) {
        currentStation = reviewDates[i].station;
        nextReviewDate = reviewDates[i];
        break;
      }
    }

    // If no current station, it's new (station 0)
    if (currentStation === 0 && daysPassed >= 0) {
      currentStation = 1;
      nextReviewDate = reviewDates[0];
    }

    const meta = document.createElement('div');
    meta.className = 'timeline-item-meta';
    if (nextReviewDate) {
      const nextReview = document.createElement('div');
      const nextReviewText = i18n.t('progress.nextReview', { date: new Date(nextReviewDate.date).toLocaleDateString() });
      nextReview.textContent = nextReviewText.replace(/\{\{date\}\}/g, new Date(nextReviewDate.date).toLocaleDateString());
      meta.appendChild(nextReview);
    }
    const currentStationText = document.createElement('div');
    const stationText = i18n.t('progress.currentStation', { station: currentStation });
    currentStationText.textContent = stationText.replace(/\{\{station\}\}/g, currentStation);
    meta.appendChild(currentStationText);

    // Station indicators (clickable to expand step details)
    const stationsContainer = document.createElement('div');
    stationsContainer.className = 'timeline-item-stations';

    const stepDetailContainer = document.createElement('div');
    stepDetailContainer.className = 'timeline-step-detail';
    stepDetailContainer.setAttribute('aria-live', 'polite');

    for (let i = 1; i <= 7; i++) {
      const reviewDate = reviewDates[i - 1];
      const reviewKey = `${reviewDate.station}-${reviewDate.date}`;
      const isCompleted = item.reviews_completed && item.reviews_completed.includes(reviewKey);
      const reviewDateObj = DateUtils ? DateUtils.normalizeDate(reviewDate.date) : (() => { const d = new Date(reviewDate.date); d.setHours(0, 0, 0, 0); return d; })();
      const isPast = reviewDateObj <= today;

      const indicator = this.createStationIndicator(i, isCompleted, i === currentStation, !isPast && i > currentStation);
      indicator.setAttribute('role', 'button');
      indicator.setAttribute('tabindex', '0');
      indicator.setAttribute('aria-label', i18n.t(`stations.${i}`) + (isCompleted ? ' – ' + (i18n.t('progress.completed') || 'Completed') : ''));
      indicator.setAttribute('aria-expanded', 'false');

      const payload = { item, reviewDate, isCompleted, config };
      indicator.addEventListener('click', () => {
        const wasExpanded = indicator.classList.contains('expanded');
        timelineItem.querySelectorAll('.station-indicator').forEach(ind => {
          ind.classList.remove('expanded');
          ind.setAttribute('aria-expanded', 'false');
        });
        stepDetailContainer.replaceChildren();
        stepDetailContainer.classList.remove('is-visible');
        if (!wasExpanded) {
          const detailRow = this.createStepDetailRow(payload.item, payload.reviewDate, payload.isCompleted, payload.config);
          stepDetailContainer.appendChild(detailRow);
          stepDetailContainer.classList.add('is-visible');
          indicator.classList.add('expanded');
          indicator.setAttribute('aria-expanded', 'true');
        }
      });
      indicator.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          indicator.click();
        }
      });

      if (i > 1) {
        const line = document.createElement('div');
        line.className = `station-progress-line ${isCompleted ? 'completed' : ''}`;
        stationsContainer.appendChild(line);
      }

      stationsContainer.appendChild(indicator);
    }

    timelineItem.appendChild(header);
    timelineItem.appendChild(meta);
    timelineItem.appendChild(stationsContainer);
    timelineItem.appendChild(stepDetailContainer);

    return timelineItem;
  },

  // Compact row for expanded station step: date + quick read button (for incomplete, page-type only)
  createStepDetailRow(item, reviewDate, isCompleted, config = null) {
    const row = document.createElement('div');
    row.className = 'step-detail-row';

    const dateStr = new Date(reviewDate.date).toLocaleDateString(undefined, { dateStyle: 'medium' });
    const dateEl = document.createElement('span');
    dateEl.className = 'step-detail-date';
    dateEl.textContent = dateStr;
    row.appendChild(dateEl);

    const actions = document.createElement('div');
    actions.className = 'step-detail-actions';

    if (isCompleted) {
      const doneLabel = document.createElement('span');
      doneLabel.className = 'step-detail-done';
      doneLabel.textContent = i18n.t('progress.completed') || 'Done';
      if (typeof SVGUtils !== 'undefined') {
        const check = SVGUtils.createCheckboxChecked();
        check.style.cssText = 'width: 1rem; height: 1rem;';
        doneLabel.insertBefore(check, doneLabel.firstChild);
      } else {
        doneLabel.textContent = '✓ ' + (i18n.t('progress.completed') || 'Done');
      }
      actions.appendChild(doneLabel);
    } else {
      const unitType = (config && config.unit_type) || 'page';
      const unitSize = (config && config.unit_size != null) ? config.unit_size : null;
      const pageRange = UIComponents.resolveTaskPageRange(item, unitType, unitSize, config);
      if (pageRange && pageRange.startPage >= 1 && pageRange.startPage <= 604) {
        const readBtn = document.createElement('button');
        readBtn.type = 'button';
        readBtn.className = 'btn btn-sm btn-outline step-detail-read';
        readBtn.setAttribute('aria-label', i18n.t('today.readText'));
        readBtn.textContent = i18n.t('today.readText') || 'Read';
        readBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          UIComponents.showReadingModal(item.id, reviewDate.station, reviewDate.date, pageRange.startPage, unitType, pageRange.pageSpan, pageRange.endPage);
        });
        if (typeof SVGUtils !== 'undefined') {
          const bookIcon = SVGUtils.createBookIcon();
          bookIcon.style.cssText = 'width: 1rem; height: 1rem; margin-inline-end: 0.25rem;';
          readBtn.insertBefore(bookIcon, readBtn.firstChild);
        }
        actions.appendChild(readBtn);
      }
    }

    row.appendChild(actions);
    return row;
  },

  // Create station indicator
  createStationIndicator(stationNumber, completed, isCurrent, isUpcoming) {
    const indicator = document.createElement('div');
    indicator.className = 'station-indicator';

    if (completed) {
      indicator.classList.add('completed');
    } else if (isCurrent) {
      indicator.classList.add('current');
    } else if (isUpcoming) {
      indicator.classList.add('upcoming');
    }

    indicator.textContent = stationNumber;
    indicator.setAttribute('title', i18n.t(`stations.${stationNumber}`));

    return indicator;
  },

  // Create a schedule item card (legacy, for backward compatibility)
  createScheduleItem(item, stationNumber = null, isCompleted = false) {
    const card = document.createElement('div');
    card.className = 'schedule-item';
    card.dataset.itemId = item.id;

    // Get current date from the date input (using local date)
    const dateInput = document.getElementById('current-date');
    const currentDate = dateInput ? dateInput.value : DateUtils.getLocalDateString(new Date());

    if (isCompleted) {
      card.classList.add('completed');
    }

    const content = document.createElement('div');
    content.className = 'schedule-item-content';

    const title = document.createElement('h3');
    title.className = 'schedule-item-title';
    title.textContent = item.content_reference;
    content.appendChild(title);

    if (stationNumber) {
      const station = document.createElement('span');
      station.className = 'schedule-item-station';
      station.textContent = i18n.t(`stations.${stationNumber}`);
      content.appendChild(station);
    }

    const actions = document.createElement('div');
    actions.className = 'schedule-item-actions';

    // Checkbox
    const checkbox = document.createElement('button');
    checkbox.type = 'button';
    checkbox.className = `checkbox ${isCompleted ? 'checked' : ''}`;
    const ariaLabel = isCompleted ? i18n.t('aria.markIncomplete') : i18n.t('aria.markComplete');
    checkbox.setAttribute('aria-label', ariaLabel);
    if (typeof SVGUtils !== 'undefined') {
      if (isCompleted) {
        checkbox.appendChild(SVGUtils.createCheckboxChecked());
      } else {
        checkbox.appendChild(SVGUtils.createCheckboxUnchecked());
      }
    } else {
      checkbox.textContent = isCompleted ? '✓' : '';
    }

    checkbox.addEventListener('click', async (e) => {
      // Determine current completion status for animation
      const dateInput = document.getElementById('current-date');
      const currentDateStr = dateInput ? dateInput.value : DateUtils.getLocalDateString(new Date());
      const station = stationNumber || 1;
      const currentlyCompleted = await Storage.isReviewCompleted(item.id, station, currentDateStr);

      // Add appropriate animation class
      if (currentlyCompleted) {
        card.classList.add('unchecking');
      } else {
        card.classList.add('checking');
      }

      // Wait for animation to complete
      setTimeout(async () => {
        if (currentlyCompleted) {
          // Uncheck - remove from completed
          if (typeof HapticsService !== 'undefined') HapticsService.light();
          await Storage.unmarkReviewComplete(item.id, station, currentDateStr);
        } else {
          // Mark as complete
          if (typeof HapticsService !== 'undefined') HapticsService.success();
          await Storage.markReviewComplete(item.id, station, currentDateStr);
        }

        // Re-render the schedule
        if (window.UI && window.UI.renderDailySchedule) {
          const date = dateInput ? new Date(dateInput.value) : new Date();
          await window.UI.renderDailySchedule(date);
        }
      }, 300);
    });

    actions.appendChild(checkbox);
    content.appendChild(actions);
    card.appendChild(content);

    return card;
  },

  // Create an empty state message
  createEmptyState(message) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = message;
    return empty;
  },

  // Create a badge/chip
  createBadge(text, variant = 'default') {
    const badge = document.createElement('span');
    badge.className = `badge badge-${variant}`;
    badge.textContent = text;
    return badge;
  },

  // Get audio URL for an ayah
  getAyahAudioUrl(surah, ayah, reciter = 'Husary_64kbps') {
    const surahStr = String(surah).padStart(3, '0');
    const ayahStr = String(ayah).padStart(3, '0');
    return `https://everyayah.com/data/${reciter}/${surahStr}${ayahStr}.mp3`;
  },

  // Show reading modal with authentic 15-line Madina Mushaf layout, rasm_uthmani typography and MP3Quran audio
  async showReadingModal(itemId, stationNumber, date, unitNumber, unitType = 'page', unitSize = null, targetEndPage = null) {
    // 1. Calculate section bounds
    const sectionStartPage = Math.max(1, Math.min(604, Math.floor(unitNumber || 1)));
    let sectionEndPage = sectionStartPage;
    if (targetEndPage != null) {
      sectionEndPage = Math.max(sectionStartPage, Math.min(604, Math.floor(targetEndPage)));
    } else if (unitSize != null && parseFloat(unitSize) > 1) {
      sectionEndPage = Math.min(604, sectionStartPage + Math.ceil(parseFloat(unitSize)) - 1);
    }

    let currentPageNumber = sectionStartPage;
    let currentFontSize = 16;
    let currentFontFamily = 'Hafs';

    const toArabicDigits = (num) => {
      const hindiDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
      return String(num).replace(/[0-9]/g, (digit) => hindiDigits[+digit]);
    };

    // 2. Fullscreen Immersive Modal Container
    const modal = document.createElement('div');
    modal.className = 'mushaf-fullscreen-modal';
    modal.dataset.modalType = 'reading';

    // 3. Minimal Top Bar
    const topBar = document.createElement('div');
    topBar.className = 'mushaf-topbar';

    // Right section (Close button + Page Reference)
    const topBarRight = document.createElement('div');
    topBarRight.className = 'mushaf-topbar-section';
    topBarRight.style.cssText = 'flex: 1; min-width: 0;';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-icon';
    closeBtn.style.cssText = 'flex-shrink: 0;';
    closeBtn.setAttribute('aria-label', i18n.t('dialog.close') || 'إغلاق');
    closeBtn.title = i18n.t('dialog.close') || 'إغلاق (Esc)';
    if (typeof SVGUtils !== 'undefined') {
      closeBtn.appendChild(SVGUtils.createCloseIcon());
    } else {
      closeBtn.textContent = '✕';
    }
    topBarRight.appendChild(closeBtn);

    // Page Reference & Surah Info
    const topBarCenter = document.createElement('div');
    topBarCenter.className = 'mushaf-topbar-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'mushaf-topbar-title';

    const subTitleEl = document.createElement('div');
    subTitleEl.className = 'mushaf-topbar-sub';
    if (sectionStartPage === sectionEndPage) {
      subTitleEl.textContent = `المقطع المطلوب: ص ${toArabicDigits(sectionStartPage)}`;
    } else {
      subTitleEl.textContent = `المقطع المطلوب: ص ${toArabicDigits(sectionStartPage)}–${toArabicDigits(sectionEndPage)}`;
    }

    topBarCenter.appendChild(titleEl);
    topBarCenter.appendChild(subTitleEl);
    topBarRight.appendChild(topBarCenter);

    // Left section (Audio button, Zoom controls & Theme switcher)
    const topBarLeft = document.createElement('div');
    topBarLeft.className = 'mushaf-topbar-section';
    topBarLeft.style.cssText = 'flex-shrink: 0;';

    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'btn-icon';
    themeBtn.setAttribute('aria-label', (typeof i18n !== 'undefined' ? i18n.t('settings.theme') : 'المظهر'));
    themeBtn.title = (typeof i18n !== 'undefined' ? i18n.t('settings.theme') : 'المظهر');

    const renderThemeIcon = () => {
      const cur = (typeof Theme !== 'undefined') ? Theme.getTheme() : 'light';
      themeBtn.replaceChildren();
      if (typeof SVGUtils !== 'undefined') {
        if (cur === 'dark') {
          themeBtn.appendChild(SVGUtils.createSunIcon());
        } else {
          themeBtn.appendChild(SVGUtils.createMoonIcon());
        }
      } else {
        themeBtn.textContent = cur === 'dark' ? '☀️' : '🌙';
      }
    };
    renderThemeIcon();

    themeBtn.addEventListener('click', async () => {
      if (typeof HapticsService !== 'undefined') HapticsService.selection();
      if (typeof Theme !== 'undefined') {
        await Theme.toggle();
        renderThemeIcon();
      }
    });

    const onThemeChanged = () => {
      renderThemeIcon();
    };
    window.addEventListener('themechanged', onThemeChanged);

    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.type = 'button';
    zoomOutBtn.className = 'btn btn-outline btn-sm';
    zoomOutBtn.style.cssText = 'padding: 0 0.5rem; min-width: 2rem;';
    zoomOutBtn.textContent = 'A-';
    zoomOutBtn.title = 'تصغير الخط';

    const zoomInBtn = document.createElement('button');
    zoomInBtn.type = 'button';
    zoomInBtn.className = 'btn btn-outline btn-sm';
    zoomInBtn.style.cssText = 'padding: 0 0.5rem; min-width: 2rem;';
    zoomInBtn.textContent = 'A+';
    zoomInBtn.title = 'تكبير الخط';

    const playAllBtn = document.createElement('button');
    playAllBtn.type = 'button';
    playAllBtn.className = 'btn btn-primary btn-sm reading-audio-btn';
    playAllBtn.style.cssText = 'padding: 0 0.625rem;';

    topBarLeft.appendChild(themeBtn);
    topBarLeft.appendChild(zoomOutBtn);
    topBarLeft.appendChild(zoomInBtn);
    topBarLeft.appendChild(playAllBtn);

    topBar.appendChild(topBarRight);
    topBar.appendChild(topBarLeft);
    modal.appendChild(topBar);

    // 4. Viewport Area (holding centered Mushaf page & desktop floating chevrons)
    const viewport = document.createElement('div');
    viewport.className = 'mushaf-viewport';

    // In RTL Arabic: Next Page (advance forward) is on the LEFT
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'mushaf-nav-btn next-btn';
    nextBtn.textContent = '‹';
    nextBtn.title = 'الصفحة التالية (السهم الأيسر)';
    nextBtn.setAttribute('aria-label', 'الصفحة التالية');

    // In RTL Arabic: Previous Page (go backward) is on the RIGHT
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'mushaf-nav-btn prev-btn';
    prevBtn.textContent = '›';
    prevBtn.title = 'الصفحة السابقة (السهم الأيمن)';
    prevBtn.setAttribute('aria-label', 'الصفحة السابقة');

    viewport.appendChild(nextBtn);
    viewport.appendChild(prevBtn);

    const pageContainer = document.createElement('div');
    pageContainer.className = 'mushaf-page-wrapper';
    viewport.appendChild(pageContainer);
    modal.appendChild(viewport);

    // 5. Minimal Bottom Bar (with clean Prev/Next buttons so mobile never overlaps Quran text)
    const bottomBar = document.createElement('div');
    bottomBar.className = 'mushaf-bottombar';

    const bottomNavGroup = document.createElement('div');
    bottomNavGroup.className = 'mushaf-bottom-nav-group';

    const bottomPrevBtn = document.createElement('button');
    bottomPrevBtn.type = 'button';
    bottomPrevBtn.className = 'mushaf-bottom-nav-btn';
    bottomPrevBtn.textContent = '› السابقة';
    bottomPrevBtn.setAttribute('aria-label', 'الصفحة السابقة');

    const bottomNextBtn = document.createElement('button');
    bottomNextBtn.type = 'button';
    bottomNextBtn.className = 'mushaf-bottom-nav-btn';
    bottomNextBtn.textContent = 'التالية ‹';
    bottomNextBtn.setAttribute('aria-label', 'الصفحة التالية');

    bottomNavGroup.appendChild(bottomPrevBtn);
    bottomNavGroup.appendChild(bottomNextBtn);
    bottomBar.appendChild(bottomNavGroup);

    const hintText = document.createElement('span');
    hintText.className = 'mushaf-tip-text';
    hintText.textContent = 'انقر على أي آية للاستماع إليها • الأسهم للتنقل';
    bottomBar.appendChild(hintText);

    const isCompleted = await Storage.isReviewCompleted(itemId, stationNumber, date);
    const toggleCompleteBtn = document.createElement('button');
    toggleCompleteBtn.type = 'button';
    toggleCompleteBtn.className = `btn btn-sm ${isCompleted ? 'btn-success' : 'btn-outline-success'}`;
    toggleCompleteBtn.textContent = isCompleted ? 'تمت المراجعة ✓' : 'تحديد كمكتمل';
    toggleCompleteBtn.addEventListener('click', async () => {
      const completed = await Storage.isReviewCompleted(itemId, stationNumber, date);
      if (completed) {
        if (typeof HapticsService !== 'undefined') HapticsService.light();
        await Storage.unmarkReviewComplete(itemId, stationNumber, date);
      } else {
        if (typeof HapticsService !== 'undefined') HapticsService.success();
        await Storage.markReviewComplete(itemId, stationNumber, date);
      }
      toggleCompleteBtn.className = `btn btn-sm ${!completed ? 'btn-success' : 'btn-outline-success'}`;
      toggleCompleteBtn.textContent = !completed ? 'تمت المراجعة ✓' : 'تحديد كمكتمل';
      if (window.UI?.renderTodayView) {
        const uiDate = window.UI.currentDate || new Date();
        await window.UI.renderTodayView(uiDate);
      }
    });
    bottomBar.appendChild(toggleCompleteBtn);
    modal.appendChild(bottomBar);

    document.body.appendChild(modal);

    // 6. Audio Player & Playlist State
    const audioPlayer = new Audio();
    let currentAyahPlaylistIndex = -1;
    let playlist = [];
    let isAutoSectionPlay = false;

    const updatePlayAllBtn = (isPlaying) => {
      playAllBtn.replaceChildren();
      if (isPlaying) {
        playAllBtn.className = 'btn btn-outline btn-sm reading-audio-btn';
        if (typeof SVGUtils !== 'undefined' && SVGUtils.createPauseIcon) {
          playAllBtn.appendChild(SVGUtils.createPauseIcon());
        }
        const label = document.createElement('span');
        label.textContent = ' إيقاف';
        playAllBtn.appendChild(label);
      } else {
        playAllBtn.className = 'btn btn-primary btn-sm reading-audio-btn';
        if (typeof SVGUtils !== 'undefined' && SVGUtils.createPlayIcon) {
          playAllBtn.appendChild(SVGUtils.createPlayIcon());
        }
        const label = document.createElement('span');
        label.textContent = ' استماع';
        playAllBtn.appendChild(label);
      }
    };
    updatePlayAllBtn(false);

    const clearAyahHighlights = (surahNumber, ayahNumber) => {
      const fragments = pageContainer.querySelectorAll(`.quran-part[data-surah-number="${surahNumber}"][data-ayah-number="${ayahNumber}"]`);
      fragments.forEach(el => el.classList.remove('playing-ayah'));
      const words = pageContainer.querySelectorAll(`.quran-word[data-surah-number="${surahNumber}"][data-ayah-number="${ayahNumber}"]`);
      words.forEach(el => el.classList.remove('reading-word-active'));
    };

    const highlightAyahElements = (surahNumber, ayahNumber) => {
      const fragments = pageContainer.querySelectorAll(`.quran-part[data-surah-number="${surahNumber}"][data-ayah-number="${ayahNumber}"]`);
      fragments.forEach(el => el.classList.add('playing-ayah'));
    };

    const stopAudio = () => {
      audioPlayer.pause();
      if (currentAyahPlaylistIndex >= 0 && playlist[currentAyahPlaylistIndex]) {
        clearAyahHighlights(playlist[currentAyahPlaylistIndex].surahNumber, playlist[currentAyahPlaylistIndex].ayahNumber);
      }
      currentAyahPlaylistIndex = -1;
      isAutoSectionPlay = false;
      updatePlayAllBtn(false);
    };

    const playAyahByIndex = async (index) => {
      if (index < 0 || index >= playlist.length) {
        return;
      }

      if (currentAyahPlaylistIndex >= 0 && playlist[currentAyahPlaylistIndex] && currentAyahPlaylistIndex !== index) {
        clearAyahHighlights(playlist[currentAyahPlaylistIndex].surahNumber, playlist[currentAyahPlaylistIndex].ayahNumber);
      }

      currentAyahPlaylistIndex = index;
      const currentItem = playlist[index];
      highlightAyahElements(currentItem.surahNumber, currentItem.ayahNumber);

      const sameSource = (audioPlayer.src === currentItem.audioUrl);
      if (!sameSource) {
        audioPlayer.src = currentItem.audioUrl;
      }

      try {
        if (!sameSource || Math.abs(audioPlayer.currentTime - currentItem.startSec) > 0.4) {
          audioPlayer.currentTime = currentItem.startSec;
        }
        await audioPlayer.play();
        isAutoSectionPlay = true;
        updatePlayAllBtn(true);
      } catch (err) {
        console.error('Audio playback failed:', err);
        clearAyahHighlights(currentItem.surahNumber, currentItem.ayahNumber);
        currentAyahPlaylistIndex = -1;
        updatePlayAllBtn(false);
      }
    };

    // Real-time word-level tracking as audio progresses
    audioPlayer.addEventListener('timeupdate', () => {
      if (currentAyahPlaylistIndex >= 0 && playlist[currentAyahPlaylistIndex]) {
        const item = playlist[currentAyahPlaylistIndex];
        const currentTime = audioPlayer.currentTime;

        // Check if current ayah ended
        if (item.endSec && currentTime >= item.endSec - 0.05) {
          if (currentAyahPlaylistIndex + 1 < playlist.length) {
            clearAyahHighlights(item.surahNumber, item.ayahNumber);
            playAyahByIndex(currentAyahPlaylistIndex + 1);
          } else {
            // Reached the end of the current page's playlist!
            clearAyahHighlights(item.surahNumber, item.ayahNumber);
            if (isAutoSectionPlay && currentPageNumber < sectionEndPage) {
              // Auto-advance to the next page of the assigned section!
              currentPageNumber++;
              loadAndRenderPage(currentPageNumber).then(() => {
                playAyahByIndex(0);
              });
            } else {
              stopAudio();
              if (typeof Dialog !== 'undefined' && Dialog.showToast) {
                Dialog.showToast('أتممت تلاوة المقطع المطلوب بنجاح! تقبل الله طاعتكم 🌿', 'success');
              }
            }
          }
          return;
        }

        // Real-time word highlighting inside the playing ayah
        const words = pageContainer.querySelectorAll(`.quran-word[data-surah-number="${item.surahNumber}"][data-ayah-number="${item.ayahNumber}"]`);
        if (words.length > 0 && item.endSec > item.startSec) {
          const duration = item.endSec - item.startSec;
          const elapsed = Math.max(0, currentTime - item.startSec);
          const progress = Math.min(0.999, elapsed / duration);
          const activeWordIndex = Math.min(words.length - 1, Math.floor(progress * words.length));

          words.forEach((wEl, idx) => {
            if (idx === activeWordIndex) {
              wEl.classList.add('reading-word-active');
            } else {
              wEl.classList.remove('reading-word-active');
            }
          });
        }
      }
    });

    audioPlayer.addEventListener('ended', () => {
      if (currentAyahPlaylistIndex >= 0) {
        if (currentAyahPlaylistIndex + 1 < playlist.length) {
          playAyahByIndex(currentAyahPlaylistIndex + 1);
        } else if (isAutoSectionPlay && currentPageNumber < sectionEndPage) {
          currentPageNumber++;
          loadAndRenderPage(currentPageNumber).then(() => {
            playAyahByIndex(0);
          });
        } else {
          stopAudio();
        }
      }
    });

    audioPlayer.addEventListener('error', (err) => {
      console.error('Audio playback error:', err);
      stopAudio();
    });

    // Double-click text to play specific ayah
    const playAyahByCoordinates = (surahNumber, ayahNumber) => {
      const idx = playlist.findIndex(p => p.surahNumber === surahNumber && p.ayahNumber === ayahNumber);
      if (idx !== -1) {
        playAyahByIndex(idx);
      }
    };

    // Zoom buttons
    zoomOutBtn.addEventListener('click', async () => {
      if (currentFontSize > 14) {
        currentFontSize -= 2;
        await loadAndRenderPage(currentPageNumber);
      }
    });

    zoomInBtn.addEventListener('click', async () => {
      if (currentFontSize < 24) {
        currentFontSize += 2;
        await loadAndRenderPage(currentPageNumber);
      }
    });

    // Play/Pause button
    playAllBtn.addEventListener('click', async () => {
      if (playlist.length === 0) return;
      if (!audioPlayer.paused && currentAyahPlaylistIndex >= 0) {
        audioPlayer.pause();
        updatePlayAllBtn(false);
      } else if (audioPlayer.paused && currentAyahPlaylistIndex >= 0 && playlist[currentAyahPlaylistIndex]) {
        try {
          await audioPlayer.play();
          isAutoSectionPlay = true;
          highlightAyahElements(playlist[currentAyahPlaylistIndex].surahNumber, playlist[currentAyahPlaylistIndex].ayahNumber);
          updatePlayAllBtn(true);
        } catch (_) {
          playAyahByIndex(0);
        }
      } else {
        playAyahByIndex(0);
      }
    });

    // Page flipping navigation
    const updateNavChevrons = () => {
      const isFirst = currentPageNumber <= 1;
      const isLast = currentPageNumber >= 604;
      prevBtn.disabled = isFirst;
      nextBtn.disabled = isLast;
      bottomPrevBtn.disabled = isFirst;
      bottomNextBtn.disabled = isLast;
    };

    const goNextPage = async () => {
      if (currentPageNumber < 604) {
        currentPageNumber++;
        await loadAndRenderPage(currentPageNumber);
      }
    };

    const goPrevPage = async () => {
      if (currentPageNumber > 1) {
        currentPageNumber--;
        await loadAndRenderPage(currentPageNumber);
      }
    };

    nextBtn.addEventListener('click', goNextPage);
    prevBtn.addEventListener('click', goPrevPage);
    bottomNextBtn.addEventListener('click', goNextPage);
    bottomPrevBtn.addEventListener('click', goPrevPage);

    // Close modal function
    const closeModal = () => {
      window.removeEventListener('keydown', handleKeydown);
      window.removeEventListener('themechanged', onThemeChanged);
      viewport.removeEventListener('touchstart', handleTouchStart);
      viewport.removeEventListener('touchend', handleTouchEnd);
      stopAudio();
      modal.remove();
    };

    closeBtn.addEventListener('click', closeModal);

    // Keyboard navigation
    const handleKeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (playAllBtn) playAllBtn.click();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageDown') {
        // In RTL Arabic Mushaf: ArrowLeft advances forward
        e.preventDefault();
        goNextPage();
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        // In RTL Arabic Mushaf: ArrowRight goes back
        e.preventDefault();
        goPrevPage();
      }
    };
    window.addEventListener('keydown', handleKeydown);

    // Touch swipe navigation for mobile
    let touchStartX = 0;
    const handleTouchStart = (e) => {
      if (e.touches && e.touches[0]) {
        touchStartX = e.touches[0].clientX;
      }
    };
    const handleTouchEnd = (e) => {
      if (e.changedTouches && e.changedTouches[0]) {
        const touchEndX = e.changedTouches[0].clientX;
        const diffX = touchEndX - touchStartX;
        if (diffX < -50) {
          // Swiped left -> next page
          goNextPage();
        } else if (diffX > 50) {
          // Swiped right -> prev page
          goPrevPage();
        }
      }
    };
    viewport.addEventListener('touchstart', handleTouchStart, { passive: true });
    viewport.addEventListener('touchend', handleTouchEnd, { passive: true });

    // Main page render function
    const loadAndRenderPage = async (pageNumber) => {
      stopAudio();
      updateNavChevrons();

      pageContainer.innerHTML = `
        <div style="padding: 3rem; text-align: center; color: var(--muted-fg); font-size: 1.1rem;">
          <span style="display: inline-block; animation: spin 1s linear infinite;">⏳</span>
          <p style="margin-top: 0.5rem;">جاري تحميل صفحة ${toArabicDigits(pageNumber)}...</p>
        </div>
      `;

      try {
        if (typeof MadinaLayout !== 'undefined') {
          await MadinaLayout.setFontConfig(currentFontFamily, currentFontSize);
          const pageData = await MadinaLayout.renderPageData(pageNumber);

          // Update Top Bar titles
          titleEl.textContent = `صفحة ${toArabicDigits(pageNumber)} • ${pageData.surahName} • الجزء ${toArabicDigits(pageData.juzNumber)}`;

          // Build page DOM with word tokens and double-click to play
          const pageDom = MadinaLayout.createPageDom(pageData, {
            onAyahClick: (surahNumber, ayahNumber) => {
              playAyahByCoordinates(surahNumber, ayahNumber);
            },
            onAyahDblClick: (surahNumber, ayahNumber) => {
              playAyahByCoordinates(surahNumber, ayahNumber);
            },
            onAyahHover: (surahNumber, ayahNumber) => {
              const fragments = pageDom.querySelectorAll(`.quran-part[data-surah-number="${surahNumber}"][data-ayah-number="${ayahNumber}"]`);
              fragments.forEach(el => el.classList.add('is-hovered'));
            },
            onAyahUnhover: () => {
              const fragments = pageDom.querySelectorAll('.quran-part.is-hovered');
              fragments.forEach(el => el.classList.remove('is-hovered'));
            }
          });

          // Immediately mount page DOM for instantaneous zero-latency display
          pageContainer.replaceChildren(pageDom);

          if (typeof requestAnimationFrame !== 'undefined') {
            requestAnimationFrame(() => {
              MadinaLayout.measureAndJustifyLines(pageDom, pageData);
            });
          } else {
            MadinaLayout.measureAndJustifyLines(pageDom, pageData);
          }

          // Build audio playlist for this page in background without blocking rendering
          (async () => {
            try {
              const pageAyahs = [];
              const seen = new Set();
              pageData.lines.forEach(line => {
                (line.fragments || []).forEach(frag => {
                  if (frag.ayahNumber > 0) {
                    const key = `${frag.surahNumber}:${frag.ayahNumber}`;
                    if (!seen.has(key)) {
                      seen.add(key);
                      pageAyahs.push({ surahNumber: frag.surahNumber, ayahNumber: frag.ayahNumber });
                    }
                  }
                });
              });

              const config = (typeof Storage !== 'undefined' && Storage.getConfig)
                ? await Storage.getConfig()
                : null;
              let reciterCode = config?.reciter || config?.audio_reciter || (typeof DEFAULT_CONFIG !== 'undefined' ? DEFAULT_CONFIG.RECITER : 'mahmoud-husary/r1');
              if (reciterCode === 'ar.alafasy') {
                reciterCode = 'mishary-alafasy/r1';
              }

              const uniqueSurahs = [...new Set(pageAyahs.map(a => a.surahNumber))];
              const timingsMap = new Map();
              await Promise.all(uniqueSurahs.map(async (surahNumber) => {
                try {
                  const timings = await QuranAPI.fetchAyahTimings(reciterCode, surahNumber);
                  if (timings && Array.isArray(timings)) {
                    const byAyah = {};
                    timings.forEach(item => {
                      if (Array.isArray(item) && item.length >= 3) {
                        byAyah[item[0]] = [item[1], item[2]];
                      }
                    });
                    timingsMap.set(surahNumber, byAyah);
                  }
                } catch (_) {}
              }));

              playlist = pageAyahs.map(ayahObj => {
                const surahTimings = timingsMap.get(ayahObj.surahNumber);
                let startSec = 0;
                let endSec = 0;
                if (surahTimings && surahTimings[ayahObj.ayahNumber]) {
                  const [startMs, endMs] = surahTimings[ayahObj.ayahNumber];
                  startSec = startMs / 1000;
                  endSec = endMs / 1000;
                }
                return {
                  surahNumber: ayahObj.surahNumber,
                  ayahNumber: ayahObj.ayahNumber,
                  audioUrl: QuranAPI.getSurahAudioUrl(reciterCode, ayahObj.surahNumber),
                  startSec: startSec,
                  endSec: endSec
                };
              });
            } catch (playlistErr) {
              console.warn('Audio playlist construction failed:', playlistErr);
            }
          })();

          return;
        }
      } catch (err) {
        console.warn('MadinaLayout render error, attempting fallback:', err);
      }

      // Fallback if MadinaLayout offline database is unreachable
      try {
        const textData = await QuranAPI.fetchPageText(pageNumber);
        if (textData && textData.data && textData.data.ayahs) {
          pageContainer.replaceChildren();
          const pageWrap = document.createElement('div');
          pageWrap.style.cssText = 'font-family: "Amiri_Quran", serif; font-size: 1.25rem; line-height: 2.2; text-align: justify; color: var(--mushaf-text-color); padding: 1.5rem;';
          textData.data.ayahs.forEach(ayah => {
            const span = document.createElement('span');
            span.className = 'quran-part';
            span.textContent = ayah.text + ' ';
            pageWrap.appendChild(span);
          });
          pageContainer.appendChild(pageWrap);
        } else {
          pageContainer.textContent = (typeof i18n !== 'undefined' && i18n.t('reading.error')) || 'تعذر تحميل الصفحة. يرجى التحقق من الاتصال بالإنترنت.';
        }
      } catch (e) {
        pageContainer.textContent = (typeof i18n !== 'undefined' && i18n.t('reading.error')) || 'تعذر تحميل الصفحة. يرجى التحقق من الاتصال بالإنترنت.';
      }
    };

    // Load initial starting page of the assigned section
    await loadAndRenderPage(currentPageNumber);
  },

    // Create a 365-day activity heatmap (Consistency Map)
  createConsistencyMap(items) {
    const container = document.createElement('div');
    container.className = 'consistency-map';

    // --- Aggregate daily counts from reviews_completed ---
    
    const dailyCounts = {};
    (items || []).forEach(item => {
      (item.reviews_completed || []).forEach(entry => {
        // Format: "station-YYYY-MM-DD"
        const datePart = entry.substring(entry.indexOf('-') + 1);
        dailyCounts[datePart] = (dailyCounts[datePart] || 0) + 1;
      });
    });

    // --- Header ---
    const header = document.createElement('div');
    header.className = 'consistency-map-header';
    const title = document.createElement('span');
    title.className = 'consistency-map-title';
    title.textContent = i18n.t('progress.consistencyMap');
    header.appendChild(title);
    container.appendChild(header);

    // --- Build grid dates ---
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayDay = today.getDay(); // 0=Sun

    // End on today, start 52 weeks + remaining days back to Sunday
    const totalDays = 52 * 7 + todayDay + 1; // fill last partial week
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - totalDays + 1);

    // Total weeks (columns)
    const totalWeeks = Math.ceil(totalDays / 7);

    // --- Scrollable wrapper ---
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'consistency-map-scroll';

    const grid = document.createElement('div');
    grid.className = 'consistency-map-grid';
    grid.style.gridTemplateColumns = `auto repeat(${totalWeeks}, 12px)`;
    grid.style.gridTemplateRows = `auto repeat(7, 12px)`;

    // --- Month labels (row 1) ---
    // Empty cell for day-label column
    const cornerCell = document.createElement('div');
    grid.appendChild(cornerCell);

    const monthNames = i18n.currentLanguage === 'ar'
      ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const dayLabels = i18n.currentLanguage === 'ar'
      ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Determine which month label goes in which column
    const monthPositions = new Map();
    for (let week = 0; week < totalWeeks; week++) {
      const weekStart = new Date(startDate);
      weekStart.setDate(weekStart.getDate() + week * 7);
      const month = weekStart.getMonth();
      if (!monthPositions.has(month + '-' + weekStart.getFullYear())) {
        monthPositions.set(month + '-' + weekStart.getFullYear(), { col: week, month });
      }
    }

    for (let week = 0; week < totalWeeks; week++) {
      const monthLabel = document.createElement('div');
      monthLabel.className = 'consistency-map-month-label';
      for (const [key, val] of monthPositions) {
        if (val.col === week) {
          monthLabel.textContent = monthNames[val.month];
          break;
        }
      }
      grid.appendChild(monthLabel);
    }

    // --- Tooltip element ---
    const tooltip = document.createElement('div');
    tooltip.className = 'consistency-map-tooltip';
    container.appendChild(tooltip);

    const showTooltip = (cell, date, count) => {
      const dateStr = date.toLocaleDateString(i18n.currentLanguage === 'ar' ? 'ar-SA' : 'en-US', {
        day: 'numeric', month: 'short', year: 'numeric'
      });
      const countText = count > 0
        ? i18n.t('progress.tasksCompleted', { count })
        : i18n.t('progress.noActivity');
      tooltip.textContent = `${dateStr}: ${countText}`;
      tooltip.classList.add('visible');

      const rect = cell.getBoundingClientRect();
      tooltip.style.left = `${rect.left + rect.width / 2 - tooltip.offsetWidth / 2}px`;
      tooltip.style.top = `${rect.top - tooltip.offsetHeight - 6}px`;
    };

    const hideTooltip = () => {
      tooltip.classList.remove('visible');
    };

    // Dismiss tooltip when tapping anywhere else on mobile
    document.addEventListener('touchstart', (e) => {
      if (!e.target.classList.contains('consistency-map-cell')) {
        hideTooltip();
      }
    });

    // --- Day cells (rows 1-7 for each week column) ---
    for (let day = 0; day < 7; day++) {
      // Day label column
      const dayLabel = document.createElement('div');
      dayLabel.className = 'consistency-map-day-label';
      // Show labels for Mon (1), Wed (3), Fri (5)
      if (day === 1 || day === 3 || day === 5) {
        dayLabel.textContent = dayLabels[day];
      }
      grid.appendChild(dayLabel);

      for (let week = 0; week < totalWeeks; week++) {
        const cellDate = new Date(startDate);
        cellDate.setDate(cellDate.getDate() + week * 7 + day);

        const cell = document.createElement('div');
        cell.className = 'consistency-map-cell';

        // Don't render future dates
        if (cellDate > today) {
          cell.style.visibility = 'hidden';
          grid.appendChild(cell);
          continue;
        }

        const dateKey = DateUtils.getLocalDateString(cellDate);
        const count = dailyCounts[dateKey] || 0;

        if (count >= 6) cell.classList.add('level-3');
        else if (count >= 3) cell.classList.add('level-2');
        else if (count >= 1) cell.classList.add('level-1');

        cell.dataset.date = dateKey;
        cell.dataset.count = count;

        // Tooltip events
        const capturedDate = new Date(cellDate);
        const capturedCount = count;
        cell.addEventListener('mouseenter', () => showTooltip(cell, capturedDate, capturedCount));
        cell.addEventListener('mouseleave', hideTooltip);
        cell.addEventListener('click', () => {
          showTooltip(cell, capturedDate, capturedCount);
        });

        grid.appendChild(cell);
      }
    }

    scrollWrapper.appendChild(grid);
    container.appendChild(scrollWrapper);

    // --- Legend ---
    const legend = document.createElement('div');
    legend.className = 'consistency-map-legend';

    const lessLabel = document.createElement('span');
    lessLabel.textContent = i18n.t('progress.less');
    legend.appendChild(lessLabel);

    for (let level = 0; level <= 3; level++) {
      const swatch = document.createElement('div');
      swatch.className = `consistency-map-legend-cell level-${level}`;
      legend.appendChild(swatch);
    }

    const moreLabel = document.createElement('span');
    moreLabel.textContent = i18n.t('progress.more');
    legend.appendChild(moreLabel);

    container.appendChild(legend);

    return container;
  }
};

// Expose UIComponents to window for use in other modules
window.UIComponents = UIComponents;
