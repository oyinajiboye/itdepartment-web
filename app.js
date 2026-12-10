/**
 * IT Department Nigeria (itdepartment.ng)
 * Minimalist B2B Interactive Script:
 * 1. Full-Screen Homepage Hero Image Slider (auto-play + dots + prev/next arrows)
 * 2. FAQ Accordion
 * 3. Pilot Request Form feedback
 * 4. Dedicated Quote Calculator Page (calculator.html)
 */

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 0. Mobile Menu Toggle (index.html, ai-automation.html, calculator.html)
  // ---------------------------------------------------------------------------
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Homepage Full-Screen Hero Slider
  // ---------------------------------------------------------------------------
  const bgSlides = document.querySelectorAll('.hero-slide-bg');
  const panelSlides = document.querySelectorAll('.hero-slide-panel');
  const dotBtns = document.querySelectorAll('.slider-dot');
  const prevBtn = document.getElementById('heroPrevBtn');
  const nextBtn = document.getElementById('heroNextBtn');

  if (bgSlides.length > 0 && panelSlides.length > 0) {
    let currentSlide = 0;
    const totalSlides = panelSlides.length;
    let autoPlayTimer = null;

    function goToSlide(index) {
      currentSlide = (index + totalSlides) % totalSlides;

      bgSlides.forEach((bg, idx) => {
        bg.classList.toggle('active', idx === currentSlide);
      });
      panelSlides.forEach((panel, idx) => {
        panel.classList.toggle('active', idx === currentSlide);
      });
      dotBtns.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentSlide);
      });
    }

    function startAutoPlay() {
      stopAutoPlay();
      autoPlayTimer = setInterval(() => {
        goToSlide(currentSlide + 1);
      }, 6000);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    }

    dotBtns.forEach((dot) => {
      dot.addEventListener('click', () => {
        const target = parseInt(dot.getAttribute('data-slide-to'), 10) || 0;
        goToSlide(target);
        startAutoPlay();
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        goToSlide(currentSlide - 1);
        startAutoPlay();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        goToSlide(currentSlide + 1);
        startAutoPlay();
      });
    }

    startAutoPlay();
  }

  // ---------------------------------------------------------------------------
  // 2. FAQ Accordion
  // ---------------------------------------------------------------------------
  const faqItems = document.querySelectorAll('#faqAccordion .faq-item');
  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      faqItems.forEach((other) => other.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });

  // ---------------------------------------------------------------------------
  // 3. Shared Lead Submission -> Google Sheets + CRM Lead Capture
  // ---------------------------------------------------------------------------
  const GOOGLE_SHEET_WEB_APP_URL = '';

  async function submitLeadForm({ form, submitBtn, defaultBtnHtml, statusEl, payload, subjectPrefix, mailBody, successText }) {
    const sheetUrl = form.getAttribute('data-google-sheet-url') || GOOGLE_SHEET_WEB_APP_URL;
    const crmPilotUrl =
      form.getAttribute('data-crm-pilot-url') ||
      'https://itdepartment-crm.vercel.app/api/crm/pilot-leads';

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    const requests = [];
    if (sheetUrl) {
      requests.push(
        fetch(sheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        }).then(() => 'sheet')
      );
    }
    if (crmPilotUrl) {
      requests.push(
        fetch(crmPilotUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).then((res) => {
          if (!res.ok) throw new Error('CRM returned ' + res.status);
          return 'crm';
        })
      );
    }

    const results = await Promise.allSettled(requests);
    const delivered = results.some((r) => r.status === 'fulfilled');

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = defaultBtnHtml;
    }

    if (statusEl) {
      statusEl.style.display = 'block';
      statusEl.textContent = '';
      const strong = document.createElement('strong');
      if (delivered) {
        statusEl.style.borderLeftColor = 'var(--green)';
        strong.textContent = `Thank you, ${payload.full_name}. `;
        statusEl.append(strong, successText);
      } else {
        statusEl.style.borderLeftColor = '#b42318';
        strong.textContent = "Sorry, we couldn't send your request. ";
        const mail = document.createElement('a');
        mail.href =
          'mailto:damola@itdepartment.ng?subject=' +
          encodeURIComponent(subjectPrefix + payload.company_name) +
          '&body=' +
          encodeURIComponent(mailBody);
        mail.textContent = 'damola@itdepartment.ng';
        mail.style.textDecoration = 'underline';
        statusEl.append(
          strong,
          'Please check your internet connection and try again, or email us at ',
          mail,
          '.'
        );
      }
    }

    if (delivered) form.reset();
  }

  const pilotForm = document.getElementById('pilotForm');
  const pilotSuccessMsg = document.getElementById('pilotSuccessMsg');
  const pilotSubmitBtn = document.getElementById('pilotSubmitBtn');

  if (pilotForm) {
    pilotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (document.getElementById('pName')?.value || '').trim();
      const role = (document.getElementById('pRole')?.value || '').trim();
      const company = (document.getElementById('pCompany')?.value || '').trim();
      const contact = (document.getElementById('pContact')?.value || '').trim();
      const pcs = (document.getElementById('pPcs')?.value || '10').trim();

      await submitLeadForm({
        form: pilotForm,
        submitBtn: pilotSubmitBtn,
        defaultBtnHtml: 'Book My Free Trial &rarr;',
        statusEl: pilotSuccessMsg,
        payload: {
          form_type: 'pilot',
          timestamp: new Date().toISOString(),
          full_name: name,
          role,
          company_name: company,
          contact,
          staff_pcs: Number(pcs) || 10,
          source: window.location.href,
        },
        subjectPrefix: 'Free trial request: ',
        mailBody: `Name: ${name}\nRole: ${role}\nCompany: ${company}\nContact: ${contact}\nComputers: ${pcs}`,
        successText: `We've received your free trial request for ${company}. We'll contact you within 2 business hours.`,
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 3b. AI Automation Page: Sample Filter & Workflow Audit Form
  // ---------------------------------------------------------------------------
  const filterBtns = document.querySelectorAll('.auto-filter-btn');
  const sampleCards = document.querySelectorAll('.sample-card');
  if (filterBtns.length > 0 && sampleCards.length > 0) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter') || 'all';
        filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
        sampleCards.forEach((card) => {
          const match = filter === 'all' || card.getAttribute('data-category') === filter;
          card.classList.toggle('hidden', !match);
        });
      });
    });
  }

  const automationForm = document.getElementById('automationForm');
  const automationSuccessMsg = document.getElementById('automationSuccessMsg');
  const automationSubmitBtn = document.getElementById('automationSubmitBtn');

  if (automationForm) {
    automationForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (document.getElementById('aName')?.value || '').trim();
      const role = (document.getElementById('aRole')?.value || '').trim();
      const company = (document.getElementById('aCompany')?.value || '').trim();
      const contact = (document.getElementById('aContact')?.value || '').trim();
      const workflow = (document.getElementById('aWorkflow')?.value || '').trim();
      const notes = (document.getElementById('aNotes')?.value || '').trim();

      const summaryNote = notes ? `${workflow} — ${notes}` : workflow;
      await submitLeadForm({
        form: automationForm,
        submitBtn: automationSubmitBtn,
        defaultBtnHtml: 'Book Free Workflow Audit &rarr;',
        statusEl: automationSuccessMsg,
        payload: {
          form_type: 'ai_automation',
          timestamp: new Date().toISOString(),
          full_name: name,
          role: `${role} [AI Automation: ${summaryNote}]`,
          designation: role,
          workflow,
          notes,
          company_name: company,
          contact,
          staff_pcs: 10,
          source: window.location.href,
        },
        subjectPrefix: 'AI Workflow Audit request: ',
        mailBody: `Name: ${name}\nRole: ${role}\nCompany: ${company}\nContact: ${contact}\nAutomation: ${workflow}\nNotes: ${notes}`,
        successText: `We've received your AI Workflow Audit request for ${company}. We'll reach out within 2 business hours.`,
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 3d. Dedicated Workflow Audit Booking Page (book-audit.html)
  // ---------------------------------------------------------------------------
  const auditBookingForm = document.getElementById('auditBookingForm');
  const auditBookingSuccessMsg = document.getElementById('auditBookingSuccessMsg');
  const auditBookingSubmitBtn = document.getElementById('auditBookingSubmitBtn');
  const bDateInput = document.getElementById('bDate');

  if (bDateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    bDateInput.min = `${yyyy}-${mm}-${dd}`;
  }

  if (auditBookingForm) {
    auditBookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (document.getElementById('bName')?.value || '').trim();
      const company = (document.getElementById('bCompany')?.value || '').trim();
      const designation = (document.getElementById('bDesignation')?.value || '').trim();
      const contact = (document.getElementById('bContact')?.value || '').trim();
      const date = (document.getElementById('bDate')?.value || '').trim();
      const time = (document.getElementById('bTime')?.value || '').trim();

      await submitLeadForm({
        form: auditBookingForm,
        submitBtn: auditBookingSubmitBtn,
        defaultBtnHtml: 'Confirm My Available Date &rarr;',
        statusEl: auditBookingSuccessMsg,
        payload: {
          form_type: 'audit_booking',
          timestamp: new Date().toISOString(),
          full_name: name,
          role: `${designation} [Audit Booking: ${date} — ${time}]`,
          designation: designation,
          available_date: date,
          preferred_time: time,
          company_name: company,
          contact,
          staff_pcs: 10,
          source: window.location.href,
        },
        subjectPrefix: 'AI Workflow Audit booking: ',
        mailBody: `Name: ${name}\nOrganisation: ${company}\nDesignation: ${designation}\nContact: ${contact}\nAvailable Date: ${date}\nPreferred Time: ${time}`,
        successText: `We've received your booking for ${company} (${date}, ${time}). Our team will reach out within 2 business hours to confirm.`,
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 3c. Live Hero Auto-Typing Automation Simulator (#autoLiveDemo)
  // ---------------------------------------------------------------------------
  const autoLiveDemo = document.getElementById('autoLiveDemo');
  if (autoLiveDemo) {
    const demoScenarios = [
      {
        badge: 'WhatsApp',
        sender: 'Supplier Desk • 2:14 PM',
        msg: 'Good afternoon, please find attached our supply invoice for Ikeja warehouse.',
        file: '\uD83D\uDCC4 KanoPackaging_INV-402.pdf',
        transfer: 'WhatsApp \u2192 AI Extracting Invoice \u2192 Email & Excel',
        outTo: 'finance@yourcompany.ng',
        outSubject: 'New Invoice Logged: Kano Packaging Ltd — \u20A61,480,000',
        body:
          'Vendor: Kano Packaging Ltd\n' +
          'Amount: \u20A61,480,000 (VAT: \u20A6111,000)\n' +
          'Due Date: 18 Dec • Logged to Expense Sheet Row #214\n' +
          'Action: Ready for Finance approval.',
        doneText: '\u2713 Sent to Finance Email & Logged in Excel',
      },
      {
        badge: 'Boardroom Mic',
        sender: 'Weekly Operations • Offline Mode',
        msg: '45-minute meeting recorded with Chidi, Amina & Tunde in the boardroom.',
        file: '\uD83C\uDF99 Weekly_Ops_Audio.wav',
        transfer: 'Audio \u2192 AI Writing Minutes \u2192 Emailing Attendees',
        outTo: 'chidi@, amina@, tunde@yourcompany.ng',
        outSubject: 'Minutes: Weekly Operations Review (3 Action Items)',
        body:
          'Summary: Approved Q1 Lekki branch budget & delivery schedule.\n' +
          '• Amina (HR): Share onboarding plan by Thursday.\n' +
          '• Tunde (Ops): Confirm generator maintenance quote by Friday.',
        doneText: '\u2713 Minutes Emailed to All 3 Attendees',
      },
      {
        badge: 'Careers Inbox',
        sender: '48 New CVs • Lagos Island Role',
        msg: 'Application for Senior Accountant — Lagos Island office.',
        file: '\uD83D\uDCC4 Adaobi_Nwosu_CV.pdf',
        transfer: 'Inbox \u2192 AI Screening CV \u2192 HR Shortlist & Draft',
        outTo: 'hr@yourcompany.ng',
        outSubject: 'Top Match (92%): Adaobi Nwosu — Senior Accountant',
        body:
          'Match: 6 yrs Lagos audit exp • ICAN certified • Excel/QuickBooks\n' +
          'Added to Shortlist Sheet (Rank #1 of 48)\n' +
          'Draft interview invite prepared for HR review.',
        doneText: '\u2713 Shortlisted & Interview Draft Ready',
      },
    ];

    const demoTabBtns = autoLiveDemo.querySelectorAll('.demo-tab-btn');
    const elBadge = document.getElementById('demoSourceBadge');
    const elSender = document.getElementById('demoSourceSender');
    const elMsg = document.getElementById('demoSourceMsg');
    const elFile = document.getElementById('demoFileChip');
    const elTransfer = document.getElementById('demoTransferLabel');
    const elTrackFill = document.getElementById('demoTrackFill');
    const elOutTo = document.getElementById('demoOutTo');
    const elOutSubject = document.getElementById('demoOutSubject');
    const elTypedBody = document.getElementById('demoTypedBody');
    const elStatusPill = document.getElementById('demoStatusPill');

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let activeDemoIdx = 0;
    let demoTimers = [];

    function clearDemoTimers() {
      demoTimers.forEach((id) => clearTimeout(id));
      demoTimers = [];
    }

    function runDemoScenario(idx) {
      clearDemoTimers();
      activeDemoIdx = (idx + demoScenarios.length) % demoScenarios.length;
      const sc = demoScenarios[activeDemoIdx];

      demoTabBtns.forEach((btn, i) => {
        btn.classList.toggle('active', i === activeDemoIdx);
      });

      if (elBadge) elBadge.textContent = sc.badge;
      if (elSender) elSender.textContent = sc.sender;
      if (elMsg) elMsg.textContent = sc.msg;
      if (elFile) elFile.textContent = sc.file;
      if (elTransfer) elTransfer.textContent = sc.transfer;
      if (elOutTo) elOutTo.textContent = sc.outTo;
      if (elOutSubject) elOutSubject.textContent = sc.outSubject;

      if (reduceMotion) {
        if (elTrackFill) elTrackFill.style.width = '100%';
        if (elTypedBody) elTypedBody.textContent = sc.body;
        if (elStatusPill) {
          elStatusPill.textContent = sc.doneText;
          elStatusPill.classList.add('done');
        }
        return;
      }

      if (elTrackFill) elTrackFill.style.width = '12%';
      if (elTypedBody) elTypedBody.textContent = '';
      if (elStatusPill) {
        elStatusPill.textContent = 'AI reading & drafting...';
        elStatusPill.classList.remove('done');
      }

      demoTimers.push(
        setTimeout(() => {
          if (elTrackFill) elTrackFill.style.width = '100%';
        }, 120)
      );

      let charPos = 0;
      function typeNext() {
        if (!elTypedBody) return;
        charPos += 2;
        elTypedBody.textContent = sc.body.slice(0, charPos);
        if (charPos < sc.body.length) {
          demoTimers.push(setTimeout(typeNext, 26));
        } else {
          if (elStatusPill) {
            elStatusPill.textContent = sc.doneText;
            elStatusPill.classList.add('done');
          }
          demoTimers.push(
            setTimeout(() => {
              runDemoScenario(activeDemoIdx + 1);
            }, 3800)
          );
        }
      }

      demoTimers.push(setTimeout(typeNext, 420));
    }

    demoTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-demo') || '0', 10);
        runDemoScenario(idx);
      });
    });

    runDemoScenario(0);
  }

  // ---------------------------------------------------------------------------
  // 4. Dedicated Quote Calculator Page (calculator.html)
  // ---------------------------------------------------------------------------
  const pcSlider = document.getElementById('pcSlider');
  if (pcSlider) {
    const pcCountLabel = document.getElementById('pcCountLabel');
    const quickPcBtns = document.querySelectorAll('.quick-pc-btn');
    const chkWeb = document.getElementById('chkWeb');
    const chkOnsite = document.getElementById('chkOnsite');
    const tagWeb = document.getElementById('tagWeb');
    const tagOnsite = document.getElementById('tagOnsite');
    const calcCompanyInput = document.getElementById('calcCompanyInput');
    const propCompanyHeader = document.getElementById('propCompanyHeader');
    const recommendedTierName = document.getElementById('recommendedTierName');
    const monthlyQuoteValue = document.getElementById('monthlyQuoteValue');
    const slaResponseBadge = document.getElementById('slaResponseBadge');
    const printQuoteBtn = document.getElementById('printQuoteBtn');

    function formatNaira(n) {
      return '\u20A6' + Math.round(n).toLocaleString('en-NG');
    }

    function updateCalculator() {
      const pcs = parseInt(pcSlider.value, 10) || 10;
      const includeWeb = chkWeb ? chkWeb.checked : true;
      const includeOnsite = chkOnsite ? chkOnsite.checked : true;

      if (pcCountLabel) pcCountLabel.textContent = pcs + (pcs === 1 ? ' computer' : ' computers');
      quickPcBtns.forEach((btn) => {
        btn.classList.toggle('active', parseInt(btn.getAttribute('data-pcs'), 10) === pcs);
      });

      if (tagWeb) tagWeb.textContent = includeWeb ? 'INCLUDED' : 'NOT INCLUDED';
      if (tagOnsite) tagOnsite.textContent = includeOnsite ? 'INCLUDED' : 'ONLINE HELP ONLY';

      let monthly = 350000;
      let tier = 'YOUR PLAN: SMALL OFFICE (UP TO 10 COMPUTERS)';
      let isCustom = false;

      if (pcs <= 10) {
        monthly = 350000;
        tier = 'YOUR PLAN: SMALL OFFICE (UP TO 10 COMPUTERS)';
      } else if (pcs <= 20) {
        monthly = 600000;
        tier = 'YOUR PLAN: GROWING OFFICE (11–20 COMPUTERS)';
      } else {
        isCustom = true;
        tier = 'YOUR PLAN: LARGE OR MULTI-BRANCH (21+ COMPUTERS)';
      }

      if (!includeWeb) monthly -= 35000;
      if (!includeOnsite) monthly -= 40000;
      monthly = Math.max(280000, monthly);

      if (recommendedTierName) recommendedTierName.textContent = tier;
      if (monthlyQuoteValue) {
        if (isCustom) {
          monthlyQuoteValue.innerHTML =
            "Let's Talk <span style=\"font-size: 1rem; font-weight: 300;\">(custom quote)</span>";
        } else {
          monthlyQuoteValue.innerHTML =
            formatNaira(monthly) + '<span style="font-size: 1rem; font-weight: 300;"> / month</span>';
        }
      }
      if (slaResponseBadge) {
        slaResponseBadge.textContent =
          `Covers ${pcs} ${pcs === 1 ? 'computer' : 'computers'} • Help within 15 minutes • ` +
          (includeOnsite ? 'Office visits • ' : 'Online help only • ') +
          (includeWeb ? 'Website care' : 'No website care');
      }
      if (propCompanyHeader && calcCompanyInput) {
        const comp = calcCompanyInput.value.trim();
        propCompanyHeader.textContent = comp
          ? 'Prepared for: ' + comp
          : 'Prepared for: Management, HR & Operations';
      }
    }

    pcSlider.addEventListener('input', updateCalculator);
    quickPcBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        pcSlider.value = btn.getAttribute('data-pcs') || '20';
        updateCalculator();
      });
    });
    if (chkWeb) chkWeb.addEventListener('change', updateCalculator);
    if (chkOnsite) chkOnsite.addEventListener('change', updateCalculator);
    if (calcCompanyInput) calcCompanyInput.addEventListener('input', updateCalculator);
    if (printQuoteBtn) {
      printQuoteBtn.addEventListener('click', () => window.print());
    }

    updateCalculator();
  }
})();
