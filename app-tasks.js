/**
 * ============================================================================
 * Kayakanatha Trust - Co-Op Bank Andolana
 * File: app-tasks.js (Mega Update v5.0)
 *
 * INCLUDES:
 *   - SECTION TJS.1 : Helper Utilities, Styles & Safe Backend Caller
 *   - SECTION TJS.2 : Universal Search & Select Dropdown (KT.makeSearchableSelect)
 *   - SECTION TJS.3 : Smart "Today's Pending Work" Card on Home (#tab-home)
 *   - SECTION TJS.4 : RD Due, FD Renewal (30 Days) & Commission Modal
 *   - SECTION TJS.5 : Admin Commission % Setup Card (#tab-settings)
 * ============================================================================
 */

(function() {
  'use strict';

  /* ==========================================================================
   * SECTION TJS.1: HELPER UTILITIES, STYLES & SAFE BACKEND CALLER
   * ========================================================================== */

  const TOKEN_KEY = 'kt_session_token';
  const LANG_KEY = 'kt_lang';

  window.KT = window.KT || {};

  let lastTasksData = null;
  let activeModalTab = 'rd';

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function getLang() {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'kn';
    } catch (e) {
      return 'kn';
    }
  }

  function tr(kn, en) {
    return getLang() === 'en' ? en : kn;
  }

  function esc(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function inr(n) {
    const num = Number(n || 0);
    if (isNaN(num)) return '₹0.00';
    return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function callGas(fnName, args, onOk, onErr) {
    try {
      if (!window.google || !google.script || !google.script.run) {
        if (onErr) onErr({ message: 'Server connection unavailable' });
        return;
      }
      const runner = google.script.run
        .withSuccessHandler(function(res) {
          if (onOk) onOk(res);
        })
        .withFailureHandler(function(err) {
          if (onErr) onErr(err);
        });
      if (typeof runner[fnName] !== 'function') {
        if (onErr) onErr({ message: 'API not found: ' + fnName });
        return;
      }
      runner[fnName].apply(runner, args || []);
    } catch (e) {
      if (onErr) onErr(e);
    }
  }

  function gotoTab(tabName) {
    try {
      const btn = document.querySelector('[data-tab="' + tabName + '"], #nav-' + tabName);
      if (btn) {
        btn.click();
        return;
      }
      const panel = document.getElementById('tab-' + tabName);
      if (panel) {
        document.querySelectorAll('.tab-panel, [id^="tab-"]').forEach(function(el) {
          if (/^tab-/.test(el.id)) el.classList.add('hidden');
        });
        panel.classList.remove('hidden');
      }
    } catch (e) {}
  }

  function openWhatsApp(mobile, text) {
    const digits = String(mobile || '').replace(/\D/g, '');
    if (!digits) {
      alert(tr('ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಲಭ್ಯವಿಲ್ಲ.', 'Mobile number not available.'));
      return;
    }
    const phone = digits.length === 10 ? ('91' + digits) : digits;
    const url = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
    window.open(url, '_blank', 'noopener');
  }

  function injectStyles() {
    if (document.getElementById('kt-tasks-style')) return;
    const style = document.createElement('style');
    style.id = 'kt-tasks-style';
    style.textContent = [
      '.kt-tasks-card{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px;margin:12px 0;box-shadow:0 2px 10px rgba(15,23,42,.05);}',
      '.kt-tasks-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;}',
      '.kt-tasks-title{font-size:15px;font-weight:700;color:#0f172a;margin:0;display:flex;align-items:center;gap:6px;}',
      '.kt-badge{display:inline-flex;align-items:center;justify-content:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#fee2e2;color:#b91c1c;}',
      '.kt-badge-ok{background:#dcfce7;color:#15803d;}',
      '.kt-tasks-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;}',
      '.kt-task-tile{border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;background:#f8fafc;cursor:pointer;text-align:left;transition:transform .12s,box-shadow .12s;}',
      '.kt-task-tile:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(15,23,42,.08);}',
      '.kt-task-tile .kt-tt-lbl{font-size:12px;color:#475569;margin-bottom:4px;display:block;}',
      '.kt-task-tile .kt-tt-val{font-size:18px;font-weight:800;color:#0f172a;display:block;}',
      '.kt-task-tile.warn{background:#fff7ed;border-color:#fed7aa;} .kt-task-tile.warn .kt-tt-val{color:#c2410c;}',
      '.kt-task-tile.danger{background:#fef2f2;border-color:#fecaca;} .kt-task-tile.danger .kt-tt-val{color:#b91c1c;}',
      '.kt-task-tile.info{background:#eff6ff;border-color:#bfdbfe;} .kt-task-tile.info .kt-tt-val{color:#1d4ed8;}',
      '.kt-task-tile.ok{background:#f0fdf4;border-color:#bbf7d0;} .kt-task-tile.ok .kt-tt-val{color:#15803d;}',
      '.kt-btn-sm{border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:8px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;}',
      '.kt-btn-sm.primary{background:#2563eb;border-color:#2563eb;color:#fff;}',
      '.kt-btn-sm.wa{background:#16a34a;border-color:#16a34a;color:#fff;}',
      /* Modal */
      '.kt-modal-bg{position:fixed;inset:0;background:rgba(15,23,42,.55);display:none;align-items:center;justify-content:center;z-index:9999;padding:12px;}',
      '.kt-modal-bg.open{display:flex;}',
      '.kt-modal-box{background:#fff;border-radius:16px;width:100%;max-width:720px;max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 45px rgba(15,23,42,.25);}',
      '.kt-modal-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #e5e7eb;}',
      '.kt-modal-tabs{display:flex;gap:6px;padding:8px 16px;background:#f8fafc;border-bottom:1px solid #e5e7eb;flex-wrap:wrap;}',
      '.kt-modal-tab{border:1px solid #cbd5e1;background:#fff;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;}',
      '.kt-modal-tab.active{background:#0f172a;color:#fff;border-color:#0f172a;}',
      '.kt-modal-body{padding:12px 16px;overflow-y:auto;flex:1;}',
      '.kt-alert-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border:1px solid #e5e7eb;border-radius:10px;margin-bottom:8px;flex-wrap:wrap;}',
      '.kt-alert-meta{font-size:12px;color:#475569;margin-top:2px;}',
      /* Searchable Select */
      '.kt-ss-wrap{position:relative;width:100%;margin-top:4px;}',
      '.kt-ss-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#0f172a;font-size:14px;text-align:left;cursor:pointer;}',
      '.kt-ss-drop{position:absolute;left:0;right:0;top:calc(100% + 4px);background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 28px rgba(15,23,42,.15);z-index:999;display:none;overflow:hidden;}',
      '.kt-ss-drop.open{display:block;}',
      '.kt-ss-search{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid #e5e7eb;padding:9px 12px;font-size:14px;outline:none;}',
      '.kt-ss-list{max-height:220px;overflow-y:auto;}',
      '.kt-ss-item{padding:8px 12px;font-size:13px;cursor:pointer;border-bottom:1px solid #f1f5f9;}',
      '.kt-ss-item:hover{background:#eff6ff;color:#1d4ed8;}',
      '.kt-ss-item.selected{background:#e0f2fe;font-weight:700;}',
      '.kt-ss-empty{padding:10px 12px;font-size:12px;color:#64748b;text-align:center;}',
      /* Commission Card */
      '.kt-comm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:10px 0;}',
      '.kt-comm-field label{display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:3px;}',
      '.kt-comm-field input{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ==========================================================================
   * SECTION TJS.2: UNIVERSAL SEARCH & SELECT DROPDOWN
   * ========================================================================== */

  function makeSearchableSelect(selectOrId, placeholder) {
    const sel = typeof selectOrId === 'string' ? document.getElementById(selectOrId) : selectOrId;
    if (!sel || sel.tagName !== 'SELECT') return null;

    // Avoid duplicating wrapper
    if (sel.dataset.ktSearchable === '1' && sel._ktSyncFn) {
      sel._ktSyncFn();
      return sel._ktWrap;
    }

    sel.dataset.ktSearchable = '1';
    sel.style.display = 'none';

    const wrap = document.createElement('div');
    wrap.className = 'kt-ss-wrap';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kt-ss-btn';

    const drop = document.createElement('div');
    drop.className = 'kt-ss-drop';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'kt-ss-search';
    input.placeholder = placeholder || tr('ಹುಡುಕಿ / Search...', 'Search...');

    const list = document.createElement('div');
    list.className = 'kt-ss-list';

    drop.appendChild(input);
    drop.appendChild(list);
    wrap.appendChild(btn);
    wrap.appendChild(drop);

    if (sel.parentNode) {
      sel.parentNode.insertBefore(wrap, sel.nextSibling);
    }

    function updateButtonLabel() {
      const opt = sel.options[sel.selectedIndex];
      const txt = opt ? opt.textContent : (placeholder || tr('ಆಯ್ಕೆ ಮಾಡಿ', 'Select...'));
      btn.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(txt) + '</span><span>▾</span>';
    }

    function renderList(filterText) {
      const q = String(filterText || '').trim().toLowerCase();
      list.innerHTML = '';
      let count = 0;
      for (let i = 0; i < sel.options.length; i++) {
        const opt = sel.options[i];
        const text = String(opt.textContent || '');
        const val = String(opt.value || '');
        if (q && text.toLowerCase().indexOf(q) === -1 && val.toLowerCase().indexOf(q) === -1) continue;
        count++;
        const item = document.createElement('div');
        item.className = 'kt-ss-item' + (i === sel.selectedIndex ? ' selected' : '');
        item.textContent = text;
        item.addEventListener('click', function() {
          sel.selectedIndex = i;
          sel.value = opt.value;
          updateButtonLabel();
          drop.classList.remove('open');
          input.value = '';
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        });
        list.appendChild(item);
      }
      if (count === 0) {
        const empty = document.createElement('div');
        empty.className = 'kt-ss-empty';
        empty.textContent = tr('ಯಾವುದೇ ಫಲಿತಾಂಶ ಕಂಡುಬಂದಿಲ್ಲ', 'No matches found');
        list.appendChild(empty);
      }
    }

    btn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !drop.classList.contains('open');
      document.querySelectorAll('.kt-ss-drop.open').forEach(function(d) { d.classList.remove('open'); });
      if (willOpen) {
        renderList('');
        drop.classList.add('open');
        setTimeout(function() { input.focus(); }, 20);
      }
    });

    input.addEventListener('input', function() {
      renderList(input.value);
    });

    input.addEventListener('click', function(e) {
      e.stopPropagation();
    });

    sel.addEventListener('change', updateButtonLabel);

    sel._ktSyncFn = updateButtonLabel;
    sel._ktWrap = wrap;

    // Watch dynamic option reloads
    if (window.MutationObserver) {
      const obs = new MutationObserver(function() {
        updateButtonLabel();
        if (drop.classList.contains('open')) renderList(input.value);
      });
      obs.observe(sel, { childList: true, subtree: true });
    }

    updateButtonLabel();
    return wrap;
  }

  function enhanceAllLargeSelects(minOptions) {
    const threshold = minOptions || 10;
    const scopeSelectors = '#tab-pigmy select, #tab-loans select, #tab-reports select, #tab-banking select, #tab-cashier select, #tab-members select';
    document.querySelectorAll(scopeSelectors).forEach(function(sel) {
      if (sel.dataset.ktNoSearch === '1') return;
      if (sel.options && sel.options.length >= threshold) {
        makeSearchableSelect(sel);
      }
    });
  }

  window.KT.makeSearchableSelect = makeSearchableSelect;
  window.KT.enhanceAllLargeSelects = enhanceAllLargeSelects;

  document.addEventListener('click', function() {
    document.querySelectorAll('.kt-ss-drop.open').forEach(function(d) { d.classList.remove('open'); });
  });

  /* ==========================================================================
   * SECTION TJS.3: SMART "TODAY'S PENDING WORK" CARD ON HOME (#tab-home)
   * ========================================================================== */

  function ensureHomeTasksCard() {
    const home = document.getElementById('tab-home');
    if (!home) return null;
    let card = document.getElementById('kt-home-pending-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'kt-home-pending-card';
      card.className = 'kt-tasks-card';
      card.innerHTML = '<div class="kt-tasks-head"><h3 class="kt-tasks-title">📋 ' + tr('ಇಂದಿನ ಬಾಕಿ ಕೆಲಸಗಳು', "Today's Pending Work") + '</h3><span class="kt-alert-meta">' + tr('ಲೋಡ್ ಆಗುತ್ತಿದೆ...', 'Loading...') + '</span></div>';
      home.insertBefore(card, home.firstChild);
    }
    return card;
  }

  function renderHomeTasksCard(data) {
    const card = ensureHomeTasksCard();
    if (!card || !data || !data.ok) return;

    const badgeTotal = Number(data.totalPendingBadge || 0);
    const badgeCls = badgeTotal > 0 ? 'kt-badge' : 'kt-badge kt-badge-ok';
    const badgeTxt = badgeTotal > 0 ? (badgeTotal + ' ' + tr('ಬಾಕಿ', 'Pending')) : tr('ಎಲ್ಲಾ ಕ್ಲಿಯರ್ ✓', 'All Clear ✓');

    const tiles = [];

    if (data.isFieldAgent) {
      const lim = data.myLimitStatus || {};
      const pendingCash = Number(lim.pendingCash || lim.cashInHand || lim.pendingAmount || 0);
      tiles.push({
        cls: pendingCash > 0 ? (lim.isBlocked ? 'danger' : 'warn') : 'ok',
        lbl: '💰 ' + tr('ನನ್ನ ಹತ್ತಿರ ಇರುವ ಹಣ (Handover)', 'My Cash in Hand'),
        val: inr(pendingCash),
        action: function() { gotoTab('pigmy'); }
      });
      tiles.push({
        cls: data.rdDueCount > 0 ? 'warn' : 'ok',
        lbl: '📆 ' + tr('RD ಬಾಕಿ ಕಂತುಗಳು', 'RD Pending Dues'),
        val: data.rdDueCount + ' ' + tr('ಖಾತೆ', 'Acc'),
        action: function() { openAlertsModal('rd'); }
      });
      tiles.push({
        cls: data.fdMaturingCount > 0 ? 'danger' : 'ok',
        lbl: '🏦 ' + tr('FD ರಿನ್ಯೂವಲ್ (30 ದಿನ)', 'FD Renewals (30d)'),
        val: data.fdMaturingCount + ' ' + tr('FD ಗಳು', 'FDs'),
        action: function() { openAlertsModal('fd'); }
      });
      tiles.push({
        cls: 'info',
        lbl: '💸 ' + tr('ನನ್ನ ತಿಂಗಳ ಕಮಿಷನ್', 'My Commission'),
        val: tr('ನೋಡಿ →', 'View →'),
        action: function() { openAlertsModal('comm'); }
      });
    } else {
      tiles.push({
        cls: data.pendingHandoverAgentsCount > 0 ? 'warn' : 'ok',
        lbl: '💵 ' + tr('ಏಜೆಂಟ್ ಹಣ ಜಮಾ ಬಾಕಿ', 'Agent Handovers Pending'),
        val: data.pendingHandoverAgentsCount + ' ' + tr('ಏಜೆಂಟ್', 'Agents'),
        action: function() { gotoTab('cashier'); }
      });
      tiles.push({
        cls: data.myApprovalLoansCount > 0 ? 'info' : 'ok',
        lbl: '📄 ' + tr('ಸಾಲ ಅನುಮೋದನೆ ಬಾಕಿ', 'Loans Awaiting Approval'),
        val: data.myApprovalLoansCount + ' ' + tr('ಅರ್ಜಿ', 'Apps'),
        action: function() { gotoTab('loans'); }
      });
      tiles.push({
        cls: data.rdDueCount > 0 ? 'warn' : 'ok',
        lbl: '📆 ' + tr('RD ಬಾಕಿ ಕಂತುಗಳು', 'RD Pending Dues'),
        val: data.rdDueCount + ' ' + tr('ಖಾತೆ', 'Acc'),
        action: function() { openAlertsModal('rd'); }
      });
      tiles.push({
        cls: data.fdMaturingCount > 0 ? 'danger' : 'ok',
        lbl: '🏦 ' + tr('FD ರಿನ್ಯೂವಲ್ (30 ದಿನ)', 'FD Renewals (30d)'),
        val: data.fdMaturingCount + ' ' + tr('FD ಗಳು', 'FDs'),
        action: function() { openAlertsModal('fd'); }
      });
      if (data.poolPendingCount > 0) {
        tiles.push({
          cls: 'warn',
          lbl: '🏛️ ' + tr('ಪಂಚಾಯತ್ ಪೂಲ್ ಬಾಕಿ', 'Panchayath Pool Pending'),
          val: data.poolPendingCount,
          action: function() { gotoTab('banking'); }
        });
      }
      tiles.push({
        cls: data.eodLockedToday ? 'ok' : 'warn',
        lbl: '🔒 ' + tr('ಇಂದಿನ EOD ಲಾಕ್', 'Today EOD Lock'),
        val: data.eodLockedToday ? tr('ಲಾಕ್ ಆಗಿದೆ', 'LOCKED') : tr('ಬಾಕಿ ಇದೆ', 'OPEN'),
        action: function() { gotoTab('settings'); }
      });
    }

    card.innerHTML =
      '<div class="kt-tasks-head">' +
        '<h3 class="kt-tasks-title">📋 ' + tr('ಇಂದಿನ ಬಾಕಿ ಕೆಲಸಗಳು', "Today's Pending Work") + ' <span class="' + badgeCls + '">' + esc(badgeTxt) + '</span></h3>' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" class="kt-btn-sm" id="kt-btn-open-alerts">🔔 ' + tr('RD / FD / ಕಮಿಷನ್', 'RD / FD / Comm') + '</button>' +
          '<button type="button" class="kt-btn-sm primary" id="kt-btn-refresh-tasks">↻</button>' +
        '</div>' +
      '</div>' +
      '<div class="kt-tasks-grid" id="kt-tasks-grid-inner"></div>';

    const grid = document.getElementById('kt-tasks-grid-inner');
    tiles.forEach(function(tile) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kt-task-tile ' + tile.cls;
      btn.innerHTML = '<span class="kt-tt-lbl">' + esc(tile.lbl) + '</span><span class="kt-tt-val">' + esc(tile.val) + '</span>';
      btn.addEventListener('click', tile.action);
      grid.appendChild(btn);
    });

    const openBtn = document.getElementById('kt-btn-open-alerts');
    if (openBtn) openBtn.addEventListener('click', function() { openAlertsModal('rd'); });

    const refBtn = document.getElementById('kt-btn-refresh-tasks');
    if (refBtn) refBtn.addEventListener('click', function() { loadPendingTasksSummary(true); });
  }

  function loadPendingTasksSummary(showToastLike) {
    const token = getToken();
    if (!token) return;
    if (showToastLike) {
      const card = document.getElementById('kt-home-pending-card');
      if (card) card.style.opacity = '0.6';
    }
    callGas('getPendingTasksSummary', [token], function(res) {
      const card = document.getElementById('kt-home-pending-card');
      if (card) card.style.opacity = '1';
      if (res && res.ok) {
        lastTasksData = res;
        renderHomeTasksCard(res);
        if (res.isAdmin || res.isCashierOrMgr) {
          ensureAdminCommissionCard();
        }
      }
    }, function() {
      const card = document.getElementById('kt-home-pending-card');
      if (card) card.style.opacity = '1';
    });
  }

  window.KT.refreshPendingTasks = loadPendingTasksSummary;

  /* ==========================================================================
   * SECTION TJS.4: RD DUE, FD RENEWAL (30 DAYS) & COMMISSION MODAL
   * ========================================================================== */

  function ensureAlertsModal() {
    let bg = document.getElementById('kt-alerts-modal');
    if (bg) return bg;

    bg = document.createElement('div');
    bg.id = 'kt-alerts-modal';
    bg.className = 'kt-modal-bg';
    bg.innerHTML =
      '<div class="kt-modal-box">' +
        '<div class="kt-modal-hd">' +
          '<h3 style="margin:0;font-size:15px;">🔔 ' + tr('RD ಬಾಕಿ • FD ರಿನ್ಯೂವಲ್ • ಕಮಿಷನ್', 'RD Dues • FD Renewals • Commission') + '</h3>' +
          '<button type="button" class="kt-btn-sm" id="kt-alerts-close">✕</button>' +
        '</div>' +
        '<div class="kt-modal-tabs">' +
          '<button type="button" class="kt-modal-tab" data-mtab="rd">📆 ' + tr('RD ಬಾಕಿ', 'RD Pending') + '</button>' +
          '<button type="button" class="kt-modal-tab" data-mtab="fd">🏦 ' + tr('FD ರಿನ್ಯೂವಲ್ (30 ದಿನ)', 'FD Renewals') + '</button>' +
          '<button type="button" class="kt-modal-tab" data-mtab="comm">💸 ' + tr('ಕಮಿಷನ್ ವರದಿ', 'Commission') + '</button>' +
        '</div>' +
        '<div class="kt-modal-body" id="kt-alerts-body"></div>' +
      '</div>';

    document.body.appendChild(bg);

    document.getElementById('kt-alerts-close').addEventListener('click', function() {
      bg.classList.remove('open');
    });
    bg.addEventListener('click', function(e) {
      if (e.target === bg) bg.classList.remove('open');
    });
    bg.querySelectorAll('.kt-modal-tab').forEach(function(btn) {
      btn.addEventListener('click', function() {
        renderAlertsModalTab(btn.dataset.mtab);
      });
    });

    return bg;
  }

  function openAlertsModal(tabKey) {
    const bg = ensureAlertsModal();
    bg.classList.add('open');
    renderAlertsModalTab(tabKey || 'rd');
  }

  function renderAlertsModalTab(tabKey) {
    activeModalTab = tabKey || 'rd';
    const bg = ensureAlertsModal();
    bg.querySelectorAll('.kt-modal-tab').forEach(function(btn) {
      btn.classList.toggle('active', btn.dataset.mtab === activeModalTab);
    });

    const body = document.getElementById('kt-alerts-body');
    const data = lastTasksData || { rdDueList: [], fdMaturingList: [] };

    if (activeModalTab === 'rd') {
      const list = data.rdDueList || [];
      if (!list.length) {
        body.innerHTML = '<p style="text-align:center;color:#15803d;font-weight:600;padding:24px 0;">✓ ' + tr('ಯಾವುದೇ RD ಕಂತು ಬಾಕಿ ಇಲ್ಲ!', 'No pending RD installments!') + '</p>';
        return;
      }
      body.innerHTML = list.map(function(r, idx) {
        return (
          '<div class="kt-alert-row">' +
            '<div>' +
              '<strong>' + esc(r.memberName || r.memberId) + '</strong> <span class="kt-badge">' + r.pendingInstallments + ' ' + tr('ಕಂತು ಬಾಕಿ', 'due') + '</span>' +
              '<div class="kt-alert-meta">RD: ' + esc(r.rdAccountNo) + ' • ' + esc(r.village || '-') + ' • ' + tr('ತಿಂಗಳಿಗೆ', 'Monthly') + ': ' + inr(r.monthlyAmount) + '</div>' +
              '<div class="kt-alert-meta">' + tr('ಪಾವತಿ:', 'Paid:') + ' ' + r.paidInstallments + '/' + r.expectedInstallments + ' • <b>' + tr('ಒಟ್ಟು ಬಾಕಿ:', 'Due:') + ' ' + inr(r.dueAmount) + '</b></div>' +
            '</div>' +
            '<button type="button" class="kt-btn-sm wa" data-wa-rd="' + idx + '">WhatsApp</button>' +
          '</div>'
        );
      }).join('');
      body.querySelectorAll('[data-wa-rd]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          const item = list[Number(btn.dataset.waRd)];
          const msg = tr(
            'ನಮಸ್ತೆ ' + item.memberName + ', ನಿಮ್ಮ RD ಖಾತೆ ' + item.rdAccountNo + ' ಗೆ ' + item.pendingInstallments + ' ಕಂತು (' + inr(item.dueAmount) + ') ಬಾಕಿ ಇದೆ. ದಯವಿಟ್ಟು ಪಾವತಿಸಿ. ಧನ್ಯವಾದಗಳು.',
            'Hello ' + item.memberName + ', your RD account ' + item.rdAccountNo + ' has ' + item.pendingInstallments + ' pending installment(s) (' + inr(item.dueAmount) + '). Please pay at your convenience. Thank you.'
          );
          openWhatsApp(item.mobile, msg);
        });
      });
    } else if (activeModalTab === 'fd') {
      const list = data.fdMaturingList || [];
      if (!list.length) {
        body.innerHTML = '<p style="text-align:center;color:#15803d;font-weight:600;padding:24px 0;">✓ ' + tr('ಮುಂದಿನ 30 ದಿನಗಳಲ್ಲಿ ಯಾವುದೇ FD ಮೆಚ್ಯೂರ್ ಆಗುತ್ತಿಲ್ಲ.', 'No FDs maturing in the next 30 days.') + '</p>';
        return;
      }
      body.innerHTML = list.map(function(f, idx) {
        const dTxt = f.daysLeft < 0
          ? (Math.abs(f.daysLeft) + ' ' + tr('ದಿನ ಮೀರಿದೆ', 'days overdue'))
          : (f.daysLeft === 0 ? tr('ಇಂದೇ ಮೆಚ್ಯೂರ್', 'Today') : (f.daysLeft + ' ' + tr('ದಿನ ಉಳಿದಿದೆ', 'days left')));
        return (
          '<div class="kt-alert-row">' +
            '<div>' +
              '<strong>' + esc(f.memberName || f.memberId) + '</strong> <span class="kt-badge">' + esc(dTxt) + '</span>' +
              '<div class="kt-alert-meta">FD: ' + esc(f.fdAccountNo) + ' • ' + esc(f.village || '-') + ' • ' + tr('ಮೆಚ್ಯೂರಿಟಿ ದಿನಾಂಕ:', 'Maturity:') + ' <b>' + esc(f.maturityDate) + '</b></div>' +
              '<div class="kt-alert-meta">' + tr('ಮೂಲಧನ:', 'Principal:') + ' ' + inr(f.principalAmount) + ' → <b>' + tr('ಮೆಚ್ಯೂರಿಟಿ:', 'Maturity:') + ' ' + inr(f.maturityAmount) + '</b> (' + f.interestRatePct + '%)</div>' +
            '</div>' +
            '<button type="button" class="kt-btn-sm wa" data-wa-fd="' + idx + '">WhatsApp</button>' +
          '</div>'
        );
      }).join('');
      body.querySelectorAll('[data-wa-fd]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          const item = list[Number(btn.dataset.waFd)];
          const msg = tr(
            'ನಮಸ್ತೆ ' + item.memberName + ', ನಿಮ್ಮ FD ಖಾತೆ ' + item.fdAccountNo + ' (' + inr(item.principalAmount) + ') ದಿನಾಂಕ ' + item.maturityDate + ' ರಂದು ಮೆಚ್ಯೂರ್ ಆಗುತ್ತದೆ. ರಿನ್ಯೂವಲ್ ಮಾಡಲು ಸಂಪರ್ಕಿಸಿ.',
            'Hello ' + item.memberName + ', your FD account ' + item.fdAccountNo + ' (' + inr(item.principalAmount) + ') matures on ' + item.maturityDate + '. Please contact us to renew.'
          );
          openWhatsApp(item.mobile, msg);
        });
      });
    } else if (activeModalTab === 'comm') {
      body.innerHTML = '<p style="text-align:center;color:#475569;padding:18px 0;">' + tr('ಕಮಿಷನ್ ವರದಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...', 'Loading commission report...') + '</p>';
      const token = getToken();
      const now = new Date();
      const monthStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      callGas('getAgentCommissionReport', [token, monthStr], function(res) {
        if (!res || !res.ok) {
          body.innerHTML = '<p style="color:#b91c1c;text-align:center;">' + esc((res && res.error) || tr('ಕಮಿಷನ್ ವರದಿ ಲಭ್ಯವಿಲ್ಲ.', 'Commission report unavailable.')) + '</p>';
          return;
        }
        const rows = res.agents || res.report || res.rows || [];
        const total = res.totalCommission || res.grandTotal || 0;
        if (!rows.length) {
          body.innerHTML =
            '<div style="text-align:center;padding:18px 0;">' +
              '<div style="font-size:13px;color:#475569;">' + tr('ಈ ತಿಂಗಳ ಒಟ್ಟು ಕಮಿಷನ್', 'Total Commission') + ' (' + esc(monthStr) + ')</div>' +
              '<div style="font-size:24px;font-weight:800;color:#15803d;margin-top:4px;">' + inr(total) + '</div>' +
            '</div>';
          return;
        }
        body.innerHTML =
          '<div style="margin-bottom:8px;font-size:13px;"><b>' + tr('ತಿಂಗಳು:', 'Month:') + '</b> ' + esc(monthStr) + ' • <b>' + tr('ಒಟ್ಟು:', 'Total:') + '</b> ' + inr(total) + '</div>' +
          rows.map(function(a) {
            return (
              '<div class="kt-alert-row">' +
                '<div>' +
                  '<strong>' + esc(a.agentName || a.fullName || a.staffId) + '</strong>' +
                  '<div class="kt-alert-meta">Pigmy: ' + inr(a.pigmyComm || 0) + ' • SB: ' + inr(a.sbComm || 0) + ' • RD: ' + inr(a.rdComm || 0) + ' • FD: ' + inr(a.fdComm || 0) + '</div>' +
                '</div>' +
                '<strong style="color:#15803d;">' + inr(a.totalCommission || a.total || 0) + '</strong>' +
              '</div>'
            );
          }).join('');
      }, function() {
        body.innerHTML = '<p style="color:#b91c1c;text-align:center;">' + tr('ಸರ್ವರ್ ಸಂಪರ್ಕ ದೋಷ.', 'Server error while loading commission.') + '</p>';
      });
    }
  }

  /* ==========================================================================
   * SECTION TJS.5: ADMIN COMMISSION % SETUP CARD (#tab-settings)
   * ========================================================================== */

  function ensureAdminCommissionCard() {
    const settings = document.getElementById('tab-settings');
    if (!settings) return;
    if (document.getElementById('kt-comm-settings-card')) return;

    const card = document.createElement('div');
    card.id = 'kt-comm-settings-card';
    card.className = 'kt-tasks-card';
    card.innerHTML =
      '<div class="kt-tasks-head">' +
        '<h3 class="kt-tasks-title">💸 ' + tr('ಏಜೆಂಟ್ ಕಮಿಷನ್ % ಸೆಟ್ಟಿಂಗ್ಸ್', 'Agent Commission % Settings') + '</h3>' +
        '<span class="kt-alert-meta" id="kt-comm-status"></span>' +
      '</div>' +
      '<form id="kt-comm-form">' +
        '<div class="kt-comm-grid">' +
          '<div class="kt-comm-field"><label>Pigmy (%)</label><input type="number" step="0.01" min="0" id="kt-c-pigmy" value="0"></div>' +
          '<div class="kt-comm-field"><label>SB (%)</label><input type="number" step="0.01" min="0" id="kt-c-sb" value="0"></div>' +
          '<div class="kt-comm-field"><label>RD (%)</label><input type="number" step="0.01" min="0" id="kt-c-rd" value="0"></div>' +
          '<div class="kt-comm-field"><label>FD (%)</label><input type="number" step="0.01" min="0" id="kt-c-fd" value="0"></div>' +
          '<div class="kt-comm-field"><label>Loan (%)</label><input type="number" step="0.01" min="0" id="kt-c-loan" value="0"></div>' +
          '<div class="kt-comm-field"><label>Panchayath Hub (%)</label><input type="number" step="0.01" min="0" id="kt-c-hub" value="0"></div>' +
        '</div>' +
        '<button type="submit" class="kt-btn-sm primary">💾 ' + tr('ಕಮಿಷನ್ % ಉಳಿಸಿ', 'Save Commission %') + '</button>' +
      '</form>';

    settings.appendChild(card);

    // Load current values
    const token = getToken();
    if (token) {
      callGas('getCommissionSettings', [token], function(res) {
        if (!res || !res.ok) return;
        const cfg = res.settings || res.config || res;
        if (cfg.pigmyPct !== undefined) document.getElementById('kt-c-pigmy').value = cfg.pigmyPct;
        if (cfg.sbPct !== undefined) document.getElementById('kt-c-sb').value = cfg.sbPct;
        if (cfg.rdPct !== undefined) document.getElementById('kt-c-rd').value = cfg.rdPct;
        if (cfg.fdPct !== undefined) document.getElementById('kt-c-fd').value = cfg.fdPct;
        if (cfg.loanPct !== undefined) document.getElementById('kt-c-loan').value = cfg.loanPct;
        if (cfg.hubPct !== undefined) document.getElementById('kt-c-hub').value = cfg.hubPct;
      });
    }

    document.getElementById('kt-comm-form').addEventListener('submit', function(e) {
      e.preventDefault();
      const statusEl = document.getElementById('kt-comm-status');
      statusEl.textContent = tr('ಉಳಿಸುತ್ತಿದೆ...', 'Saving...');
      const payload = {
        pigmyPct: Number(document.getElementById('kt-c-pigmy').value || 0),
        sbPct: Number(document.getElementById('kt-c-sb').value || 0),
        rdPct: Number(document.getElementById('kt-c-rd').value || 0),
        fdPct: Number(document.getElementById('kt-c-fd').value || 0),
        loanPct: Number(document.getElementById('kt-c-loan').value || 0),
        hubPct: Number(document.getElementById('kt-c-hub').value || 0)
      };
      callGas('saveCommissionSettings', [getToken(), payload], function(res) {
        if (res && res.ok) {
          statusEl.textContent = '✓ ' + tr('ಉಳಿಸಲಾಗಿದೆ!', 'Saved!');
          statusEl.style.color = '#15803d';
        } else {
          statusEl.textContent = esc((res && res.error) || tr('ದೋಷ ಸಂಭವಿಸಿದೆ.', 'Error saving.'));
          statusEl.style.color = '#b91c1c';
        }
      }, function() {
        statusEl.textContent = tr('ಸರ್ವರ್ ದೋಷ.', 'Server error.');
        statusEl.style.color = '#b91c1c';
      });
    });
  }

  /* ==========================================================================
   * BOOTSTRAP
   * ========================================================================== */

  function boot() {
    injectStyles();
    setTimeout(function() {
      if (getToken()) {
        loadPendingTasksSummary(false);
      }
      enhanceAllLargeSelects(10);
    }, 1200);

    // Re-check selects when user switches tabs
    document.addEventListener('click', function(e) {
      const target = e.target && e.target.closest ? e.target.closest('[data-tab], .nav-btn, .tab-btn') : null;
      if (target) {
        setTimeout(function() {
          enhanceAllLargeSelects(10);
          if (target.dataset && target.dataset.tab === 'home' && getToken() && !lastTasksData) {
            loadPendingTasksSummary(false);
          }
        }, 500);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
