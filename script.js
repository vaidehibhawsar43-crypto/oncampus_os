/* ==========================================================================
   CampusOS — Application Logic (Vanilla JS + LocalStorage)
   Frontend-only interactive demonstration
   ========================================================================== */

(function () {
  'use strict';

  // ------------------------------------------------------------------------
  // 1. CONSTANTS & DEMO AUTH UTILITIES
  // ------------------------------------------------------------------------
  const THEME_KEY = 'campusos_theme';
  const USERS_KEY = 'campusos_demo_users_v1';
  const SESSION_KEY = 'campusos_demo_session_v1';
  const DATA_PREFIX = 'campusos_workspace_v1_';

  const DEMO_EMAIL = 'demo@campusos.com';
  const DEMO_PASS_FOR_FILL = 'Campus@123'; // Used only for the one-click "Try Demo Account" button

  // Lightweight non-reversible demo hash so passwords are never stored in plain text
  function demoHash(value) {
    let hash = 2166136261;
    const str = 'campusos_demo_salt::' + String(value);
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    return 'dh_' + (hash >>> 0).toString(16);
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix = 'id') {
    return prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function formatDateISO(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return formatDateISO(d);
  }

  function formatFriendlyDate(isoStr) {
    if (!isoStr) return 'No date';
    const parts = isoStr.split('-');
    if (parts.length !== 3) return isoStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // ------------------------------------------------------------------------
  // 2. SEED DEMO WORKSPACE DATA
  // ------------------------------------------------------------------------
  function createDefaultWorkspace(profileOverrides = {}) {
    const today = new Date();
    const thisMonth = today.getMonth();
    const thisYear = today.getFullYear();
    const pad2 = (n) => String(n).padStart(2, '0');
    const monthDate = (day) => `${thisYear}-${pad2(thisMonth + 1)}-${pad2(Math.min(28, Math.max(1, day)))}`;

    return {
      profile: {
        name: profileOverrides.name || 'Alex Rivera',
        email: profileOverrides.email || DEMO_EMAIL,
        college: profileOverrides.college || 'Northbridge Institute of Technology (Demo)',
        course: profileOverrides.course || 'B.Tech Computer Science',
        semester: profileOverrides.semester || 'Semester 5',
        avatarColor: '#7667E8'
      },
      preferences: {
        deadlineAlerts: true,
        attendanceAlerts: true,
        eventUpdates: true,
        focusChime: true,
        dailyFocusGoal: 4
      },
      subjects: [
        { id: 'sub_cs301', code: 'CS301', name: 'Data Structures & Algorithms', credits: 4, faculty: 'Dr. Meera Nair', room: 'LH-204', totalClasses: 32, presentClasses: 29, color: '#7667E8' },
        { id: 'sub_cs302', code: 'CS302', name: 'Operating Systems', credits: 4, faculty: 'Prof. Vikram Rao', room: 'CS-108', totalClasses: 28, presentClasses: 20, color: '#EF4444' },
        { id: 'sub_cs303', code: 'CS303', name: 'Database Management Systems', credits: 3, faculty: 'Dr. Elena Rostova', room: 'LH-112', totalClasses: 26, presentClasses: 23, color: '#22C55E' },
        { id: 'sub_cs304', code: 'CS304', name: 'Computer Networks', credits: 3, faculty: 'Prof. David Chen', room: 'Lab-3B', totalClasses: 24, presentClasses: 17, color: '#F59E0B' },
        { id: 'sub_ma201', code: 'MA201', name: 'Linear Algebra & Calculus', credits: 4, faculty: 'Dr. Sarah Jenkins', room: 'MB-301', totalClasses: 30, presentClasses: 27, color: '#3B82F6' }
      ],
      folders: ['All Lectures', 'Exam Prep', 'Lab Notes', 'Project Ideas'],
      notes: [
        {
          id: 'note_1',
          title: 'Graph Algorithms & Dijkstra Shortest Path',
          subjectId: 'sub_cs301',
          folder: 'All Lectures',
          favorite: true,
          updatedAt: Date.now() - 3600 * 1000 * 2,
          content: '<h2>Core Intuition</h2><p>Dijkstra uses a <mark>min-priority queue</mark> to greedily relax outgoing edges from the nearest unvisited vertex.</p><blockquote>Remember: Dijkstra requires non-negative edge weights. Use Bellman-Ford if negative weights exist.</blockquote><div class="checklist-line"><input type="checkbox" checked><span>Implement adjacency list with Min-Heap</span></div><div class="checklist-line"><input type="checkbox"><span>Practice 3 LeetCode shortest-path problems</span></div>'
        },
        {
          id: 'note_2',
          title: 'CPU Scheduling & Deadlock Avoidance',
          subjectId: 'sub_cs302',
          folder: 'Exam Prep',
          favorite: true,
          updatedAt: Date.now() - 3600 * 1000 * 16,
          content: '<h2>Scheduling Metrics</h2><ul><li><strong>Turnaround Time</strong> = Completion - Arrival</li><li><strong>Waiting Time</strong> = Turnaround - Burst</li></ul><p>Review Banker\'s Algorithm safety sequence before Friday quiz.</p>'
        },
        {
          id: 'note_3',
          title: 'DBMS Normalization (1NF to BCNF)',
          subjectId: 'sub_cs303',
          folder: 'All Lectures',
          favorite: false,
          updatedAt: Date.now() - 86400 * 1000 * 2,
          content: '<h2>Quick Rules</h2><ol><li>1NF: Atomic columns only.</li><li>2NF: Eliminate partial dependencies.</li><li>3NF: Eliminate transitive dependencies.</li></ol>'
        },
        {
          id: 'note_4',
          title: 'TCP 3-Way Handshake Lab Observations',
          subjectId: 'sub_cs304',
          folder: 'Lab Notes',
          favorite: false,
          updatedAt: Date.now() - 86400 * 1000 * 4,
          content: '<p>Captured SYN, SYN-ACK, and ACK packets on loopback interface in Wireshark.</p><div class="checklist-line"><input type="checkbox"><span>Export PCAP screenshots for lab record</span></div>'
        }
      ],
      tasks: [
        { id: 'task_1', title: 'Submit CS301 Graph Lab Assignment', subjectId: 'sub_cs301', priority: 'High', dueDate: addDaysISO(1), status: 'todo' },
        { id: 'task_2', title: 'Draft ER Diagram for Library DB Project', subjectId: 'sub_cs303', priority: 'Medium', dueDate: addDaysISO(3), status: 'in_progress' },
        { id: 'task_3', title: 'Solve OS Process Synchronization Worksheet', subjectId: 'sub_cs302', priority: 'High', dueDate: addDaysISO(-1), status: 'todo' },
        { id: 'task_4', title: 'Prepare CN Socket Programming Viva Notes', subjectId: 'sub_cs304', priority: 'Low', dueDate: addDaysISO(5), status: 'in_progress' },
        { id: 'task_5', title: 'Review Eigenvalues Problem Set 4', subjectId: 'sub_ma201', priority: 'Medium', dueDate: addDaysISO(-2), status: 'completed' },
        { id: 'task_6', title: 'Upload Weekly Git Commit Summary', subjectId: 'sub_cs301', priority: 'Low', dueDate: addDaysISO(0), status: 'completed' }
      ],
      timetable: [
        { id: 'tt_1', day: 'Monday', time: '09:00 - 10:00', subjectId: 'sub_cs301', room: 'LH-204', faculty: 'Dr. Meera Nair' },
        { id: 'tt_2', day: 'Monday', time: '10:15 - 11:15', subjectId: 'sub_cs302', room: 'CS-108', faculty: 'Prof. Vikram Rao' },
        { id: 'tt_3', day: 'Monday', time: '13:30 - 15:00', subjectId: 'sub_cs304', room: 'Lab-3B', faculty: 'Prof. David Chen' },
        { id: 'tt_4', day: 'Tuesday', time: '09:00 - 10:00', subjectId: 'sub_ma201', room: 'MB-301', faculty: 'Dr. Sarah Jenkins' },
        { id: 'tt_5', day: 'Tuesday', time: '11:30 - 12:30', subjectId: 'sub_cs303', room: 'LH-112', faculty: 'Dr. Elena Rostova' },
        { id: 'tt_6', day: 'Wednesday', time: '10:15 - 11:15', subjectId: 'sub_cs301', room: 'LH-204', faculty: 'Dr. Meera Nair' },
        { id: 'tt_7', day: 'Wednesday', time: '14:00 - 16:00', subjectId: 'sub_cs303', room: 'DB-Lab', faculty: 'Dr. Elena Rostova' },
        { id: 'tt_8', day: 'Thursday', time: '09:00 - 10:00', subjectId: 'sub_cs302', room: 'CS-108', faculty: 'Prof. Vikram Rao' },
        { id: 'tt_9', day: 'Thursday', time: '11:30 - 12:30', subjectId: 'sub_ma201', room: 'MB-301', faculty: 'Dr. Sarah Jenkins' },
        { id: 'tt_10', day: 'Friday', time: '10:15 - 11:15', subjectId: 'sub_cs304', room: 'LH-110', faculty: 'Prof. David Chen' },
        { id: 'tt_11', day: 'Friday', time: '13:30 - 15:30', subjectId: 'sub_cs301', room: 'Algo-Lab', faculty: 'Dr. Meera Nair' },
        { id: 'tt_12', day: 'Saturday', time: '09:30 - 11:00', subjectId: 'sub_ma201', room: 'MB-301', faculty: 'Dr. Sarah Jenkins' }
      ],
      calendarEvents: [
        { id: 'cal_1', title: 'CS302 Mid-Sem Quiz', date: monthDate(today.getDate() + 2), type: 'Exam', notes: 'Modules 1 & 2 (Scheduling & Threads)' },
        { id: 'cal_2', title: 'CampusOS Demo Hack Night', date: monthDate(today.getDate() + 4), type: 'Event', notes: 'Innovation Hub · Room 201 (Sample Event)' },
        { id: 'cal_3', title: 'MA201 Linear Algebra Midterm', date: monthDate(today.getDate() + 7), type: 'Exam', notes: 'Bring scientific calculator' }
      ],
      resources: [
        { id: 'res_1', title: 'DSA Quick Revision Sheet', category: 'Notes', subject: 'CS301', format: 'Markdown', size: '2 KB', filePath: 'assets/resources/DSA_Revision_Sheet.md', description: 'Time complexities, graph traversals, and core interview patterns.' },
        { id: 'res_2', title: 'OS Process Scheduling Notes', category: 'Notes', subject: 'CS302', format: 'Markdown', size: '2 KB', filePath: 'assets/resources/OS_Process_Scheduling_Notes.md', description: 'FCFS, SJF, Round Robin, and CPU scheduling metrics summary.' },
        { id: 'res_3', title: 'CS301 Previous Year Question Paper', category: 'Previous Year Papers', subject: 'CS301', format: 'Text', size: '2 KB', filePath: 'assets/resources/Previous_Year_Paper_CS301.txt', description: 'Sample 100-mark semester question paper covering trees, graphs, and DP.' },
        { id: 'res_4', title: 'DBMS & SQL Cheatsheet', category: 'Reference Materials', subject: 'CS303', format: 'Markdown', size: '2 KB', filePath: 'assets/resources/DBMS_SQL_Cheatsheet.md', description: 'Normalization checklist, ACID properties, and essential SQL clauses.' },
        { id: 'res_5', title: 'Digital Logic & Systems Lab Manual', category: 'Lab Manuals', subject: 'EC204', format: 'Text', size: '2 KB', filePath: 'assets/resources/Systems_Lab_Manual_Sample.txt', description: 'Experiment 01 procedure, equations, and truth tables.' },
        { id: 'res_6', title: 'Calculus & Linear Algebra Formulas', category: 'Assignments', subject: 'MA201', format: 'Text', size: '2 KB', filePath: 'assets/resources/Calculus_Formula_Sheet.txt', description: 'Derivatives, integration by parts, and eigenvalue identities.' },
        { id: 'res_7', title: 'Computer Networks OSI Reference Guide', category: 'E-books', subject: 'CS304', format: 'Markdown', size: '2 KB', filePath: 'assets/resources/CN_OSI_Model_Reference.md', description: '7-layer OSI breakdown and TCP 3-way handshake walkthrough.' }
      ],
      events: [
        {
          id: 'ev_1',
          title: 'HackCampus 2026: 24-Hour Buildathon',
          category: 'Hackathons',
          date: formatFriendlyDate(addDaysISO(6)),
          venue: 'Central Innovation Auditorium',
          organizer: 'ACM Student Chapter (Demo)',
          image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
          description: 'Sample event: Form teams of 2–4 to prototype campus productivity, sustainability, or AI tools over 24 hours with alumni mentors.'
        },
        {
          id: 'ev_2',
          title: 'Systems & Rust Hands-On Workshop',
          category: 'Technical Workshops',
          date: formatFriendlyDate(addDaysISO(3)),
          venue: 'CS Seminar Hall B',
          organizer: 'Open Source Guild (Demo)',
          image: 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?auto=format&fit=crop&w=900&q=80',
          description: 'Sample workshop: Learn ownership, lifetimes, and building a tiny HTTP parser in 90 minutes.'
        },
        {
          id: 'ev_3',
          title: 'Autumn Beats & Cultural Night',
          category: 'Cultural Festivals',
          date: formatFriendlyDate(addDaysISO(11)),
          venue: 'University Amphitheatre',
          organizer: 'Student Arts Council (Demo)',
          image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=900&q=80',
          description: 'Sample cultural fest: Live student bands, indie film showcase, and campus photography exhibition.'
        },
        {
          id: 'ev_4',
          title: 'CodeSprint Weekly Rating Contest',
          category: 'Coding Competitions',
          date: formatFriendlyDate(addDaysISO(2)),
          venue: 'Programming Lab 1 & Online',
          organizer: 'Competitive Coding Club (Demo)',
          image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=80',
          description: 'Sample competition: 5 algorithmic problems in 2 hours focusing on graphs, greedy, and dynamic programming.'
        }
      ],
      clubs: [
        { id: 'club_1', name: 'Open Source & Web Guild', category: 'Clubs', members: '180+ (Demo)', schedule: 'Wednesdays · 5:00 PM', description: 'Weekly code reviews, student SaaS demos, and hackathon prep.' },
        { id: 'club_2', name: 'Robotics & Embedded Lab', category: 'Clubs', members: '95+ (Demo)', schedule: 'Fridays · 4:30 PM', description: 'Autonomous rovers, PCB design sprints, and IoT campus sensors.' },
        { id: 'club_3', name: 'Design & Product Collective', category: 'Clubs', members: '130+ (Demo)', schedule: 'Thursdays · 5:30 PM', description: 'UI/UX critiques, typography jams, and portfolio workshops.' }
      ],
      registeredEvents: ['ev_2'],
      joinedClubs: ['club_1'],
      weeklyStudyMinutes: [85, 110, 65, 130, 95, 50, 40], // Mon..Sun illustrative starter minutes
      focusHistory: [
        { id: 'foc_1', label: 'CS301 Graph Algorithms', durationMin: 25, completedAt: 'Yesterday · 8:40 PM' },
        { id: 'foc_2', label: 'OS Scheduling Numericals', durationMin: 25, completedAt: 'Yesterday · 9:15 PM' }
      ],
      notifications: [
        { id: 'n_1', text: 'CS302 Operating Systems is at 71% — below the 75% target.', time: 'Just now', unread: true },
        { id: 'n_2', text: 'CS304 Computer Networks is at 71% — attend next 4 classes.', time: '1h ago', unread: true },
        { id: 'n_3', text: 'CS301 Graph Lab Assignment is due tomorrow.', time: '3h ago', unread: false }
      ]
    };
  }

  // ------------------------------------------------------------------------
  // 3. STATE & STORAGE HELPERS
  // ------------------------------------------------------------------------
  const appState = {
    currentUserEmail: null,
    data: null,
    currentPage: 'dashboard',
    selectedNoteId: null,
    noteFolderFilter: 'All',
    noteSearch: '',
    taskFilterStatus: 'all',
    taskFilterPriority: 'all',
    taskSearch: '',
    resourceCategory: 'All',
    resourceSearch: '',
    eventCategory: 'All',
    calMonth: new Date().getMonth(),
    calYear: new Date().getFullYear(),
    focus: {
      mode: 'focus', // focus | short | long
      secondsLeft: 25 * 60,
      totalSeconds: 25 * 60,
      running: false,
      intervalId: null,
      sessionLabel: 'Deep Study Session'
    }
  };

  function ensureDemoUserExists() {
    let users = [];
    try {
      users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    } catch {
      users = [];
    }
    if (!users.some((u) => u.email === DEMO_EMAIL)) {
      users.push({
        name: 'Alex Rivera',
        email: DEMO_EMAIL,
        passwordHash: demoHash(DEMO_PASS_FOR_FILL)
      });
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
    return users;
  }

  function loadWorkspaceData(email, userName) {
    const key = DATA_PREFIX + email.toLowerCase();
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {
      // Fall back to fresh workspace
    }
    const fresh = createDefaultWorkspace({ name: userName, email });
    localStorage.setItem(key, JSON.stringify(fresh));
    return fresh;
  }

  function saveState() {
    if (!appState.currentUserEmail || !appState.data) return;
    const key = DATA_PREFIX + appState.currentUserEmail.toLowerCase();
    localStorage.setItem(key, JSON.stringify(appState.data));
  }

  // ------------------------------------------------------------------------
  // 4. THEME, TOASTS & MODAL SYSTEM
  // ------------------------------------------------------------------------
  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    localStorage.setItem(THEME_KEY, resolved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(`Switched to ${next} mode`, 'success');
    if (appState.currentPage === 'settings') renderSettingsPage();
  }

  function showToast(message, type = 'default') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3000);
  }

  function openModal(title, bodyHTML, onMount) {
    const backdrop = document.getElementById('modal-backdrop');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHTML;
    backdrop.classList.remove('hidden');
    refreshIcons();
    if (typeof onMount === 'function') onMount(bodyEl);
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  // ------------------------------------------------------------------------
  // 5. VIEW ROUTER (LANDING / AUTH / APP)
  // ------------------------------------------------------------------------
  function showRootView(viewName) {
    const landing = document.getElementById('landing-view');
    const auth = document.getElementById('auth-view');
    const app = document.getElementById('app-view');

    landing.classList.add('hidden');
    auth.classList.add('hidden');
    app.classList.add('hidden');

    if (viewName === 'landing') landing.classList.remove('hidden');
    if (viewName === 'auth') auth.classList.remove('hidden');
    if (viewName === 'app') app.classList.remove('hidden');

    window.scrollTo({ top: 0, behavior: 'instant' });
    refreshIcons();
  }

  function openAuthMode(mode = 'login') {
    showRootView('auth');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    document.getElementById('login-error').classList.add('hidden');
    document.getElementById('signup-error').classList.add('hidden');
    if (mode === 'signup') {
      loginForm.classList.add('hidden');
      signupForm.classList.remove('hidden');
    } else {
      signupForm.classList.add('hidden');
      loginForm.classList.remove('hidden');
    }
  }

  function enterDashboard(email, name, remember = true) {
    appState.currentUserEmail = email;
    appState.data = loadWorkspaceData(email, name);
    if (!appState.selectedNoteId && appState.data.notes.length) {
      appState.selectedNoteId = appState.data.notes[0].id;
    }
    if (remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ email, name: appState.data.profile.name }));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email, name: appState.data.profile.name }));
    }
    showRootView('app');
    updateChromeUser();
    navigateAppPage('dashboard');
  }

  function logoutUser() {
    pauseFocusTimer();
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    appState.currentUserEmail = null;
    appState.data = null;
    showRootView('landing');
    showToast('Logged out of CampusOS');
  }

  // ------------------------------------------------------------------------
  // 6. LANDING PAGE INTERACTIVE SHOWCASE & REVEAL OBSERVER
  // ------------------------------------------------------------------------
  function renderShowcase(tabKey) {
    const stage = document.getElementById('showcase-stage');
    if (!stage) return;
    document.querySelectorAll('.showcase-tab').forEach((btn) => {
      const isMatch = btn.dataset.showcase === tabKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });

    const previews = {
      notes: `
        <div class="cards-grid-2">
          <div class="card">
            <div class="card-head"><span class="card-title"><i data-lucide="folder"></i> CS301 · All Lectures</span><span class="badge badge-purple">Auto-Saved</span></div>
            <h4 style="margin-bottom:0.5rem;">Graph Algorithms &amp; Dijkstra</h4>
            <p class="muted-text small-text">Dijkstra uses a min-priority queue to greedily relax outgoing edges from the nearest unvisited vertex.</p>
            <div style="margin-top:0.85rem;display:flex;gap:0.45rem;flex-wrap:wrap;">
              <span class="badge badge-neutral">H2 Headings</span>
              <span class="badge badge-neutral">Checklists</span>
              <span class="badge badge-neutral">Highlights</span>
            </div>
          </div>
          <div class="card">
            <div class="card-head"><span class="card-title"><i data-lucide="star"></i> Pinned Checklist</span></div>
            <div class="checklist-line"><input type="checkbox" checked disabled><span>Implement adjacency list with Min-Heap</span></div>
            <div class="checklist-line"><input type="checkbox" checked disabled><span>Review Bellman-Ford negative edges</span></div>
            <div class="checklist-line"><input type="checkbox" disabled><span>Complete Lab 05 submission</span></div>
          </div>
        </div>`,
      tasks: `
        <div class="cards-grid-3">
          <div class="card"><div class="card-head"><strong>To Do</strong><span class="badge badge-amber">2</span></div><div class="list-row"><div><div class="list-row-title">CS301 Graph Lab</div><div class="list-row-sub">High · Tomorrow</div></div></div></div>
          <div class="card"><div class="card-head"><strong>In Progress</strong><span class="badge badge-purple">2</span></div><div class="list-row"><div><div class="list-row-title">Library ER Diagram</div><div class="list-row-sub">Medium · 3 days</div></div></div></div>
          <div class="card"><div class="card-head"><strong>Completed</strong><span class="badge badge-green">2</span></div><div class="list-row"><div><div class="list-row-title">Linear Algebra Set 4</div><div class="list-row-sub">Done ✓</div></div></div></div>
        </div>`,
      attendance: `
        <div class="cards-grid-2">
          <div class="card">
            <div class="card-head"><strong>CS301 · Data Structures</strong><span class="badge badge-green">91% Safe</span></div>
            <div class="progress-track"><div class="progress-fill green" style="width:91%"></div></div>
            <p class="muted-text small-text" style="margin-top:0.6rem;">29 / 32 classes attended · Safe margin: 6 classes</p>
          </div>
          <div class="card att-card below-threshold">
            <div class="card-head"><strong>CS302 · Operating Systems</strong><span class="badge badge-red">71% Warning</span></div>
            <div class="progress-track"><div class="progress-fill red" style="width:71%"></div></div>
            <p class="muted-text small-text" style="margin-top:0.6rem;">20 / 28 classes · Attend next 4 classes to reach 75%</p>
          </div>
        </div>`,
      focus: `
        <div class="cards-grid-2" style="align-items:center;">
          <div style="text-align:center;padding:1rem;">
            <div style="font-size:2.8rem;font-weight:800;font-family:'Plus Jakarta Sans',sans-serif;color:var(--accent);">25:00</div>
            <p class="muted-text">Pomodoro Deep Focus · Distraction-Free Mode</p>
          </div>
          <div class="card">
            <div class="card-head"><strong>Daily Study Goal</strong><span class="badge badge-purple">2 / 4 Sessions</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:50%"></div></div>
            <p class="muted-text small-text" style="margin-top:0.65rem;">Automatically logs focus minutes to your weekly dashboard chart.</p>
          </div>
        </div>`
    };
    stage.innerHTML = previews[tabKey] || previews.notes;
    refreshIcons();
  }

  function initRevealObserver() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in-view'));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => obs.observe(el));
  }

  // ------------------------------------------------------------------------
  // 7. APP SHELL: CHROME, GREETING, NOTIFICATIONS, GLOBAL SEARCH
  // ------------------------------------------------------------------------
  function updateChromeUser() {
    const p = appState.data.profile;
    const initials = p.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'ST';

    const hour = new Date().getHours();
    const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const firstName = p.name.split(' ')[0] || 'Student';

    document.getElementById('topbar-greeting-text').textContent = `${part}, ${firstName}!`;
    document.getElementById('topbar-date-text').textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    document.getElementById('sidebar-user-name').textContent = p.name;
    document.getElementById('sidebar-user-course').textContent = `${p.course} · ${p.semester}`;

    ['sidebar-avatar', 'topbar-avatar'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = initials;
        el.style.backgroundColor = p.avatarColor || '#7667E8';
        el.style.color = '#FFFFFF';
      }
    });

    renderNotifications();
  }

  function renderNotifications() {
    const list = document.getElementById('notif-list');
    const dot = document.getElementById('notif-dot');
    const notifs = appState.data.notifications || [];
    const unreadCount = notifs.filter((n) => n.unread).length;
    dot.classList.toggle('hidden', unreadCount === 0);

    if (!notifs.length) {
      list.innerHTML = `<p class="muted-text small-text" style="padding:0.75rem;">You're all caught up.</p>`;
      return;
    }
    list.innerHTML = notifs
      .map(
        (n) => `
      <div class="notif-item ${n.unread ? 'unread' : ''}">
        <div>${escapeHTML(n.text)}</div>
        <div class="muted-text" style="font-size:0.72rem;margin-top:0.2rem;">${escapeHTML(n.time)}</div>
      </div>`
      )
      .join('');
  }

  function runGlobalSearch(query) {
    const box = document.getElementById('global-search-results');
    const q = query.trim().toLowerCase();
    if (!q) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }

    const matches = [];
    appState.data.notes.forEach((n) => {
      if (n.title.toLowerCase().includes(q)) {
        matches.push({ kind: 'Note', label: n.title, page: 'notes', id: n.id });
      }
    });
    appState.data.tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        matches.push({ kind: 'Task', label: t.title, page: 'tasks' });
      }
    });
    appState.data.subjects.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) {
        matches.push({ kind: 'Subject', label: `${s.code} · ${s.name}`, page: 'subjects' });
      }
    });
    appState.data.resources.forEach((r) => {
      if (r.title.toLowerCase().includes(q)) {
        matches.push({ kind: 'Resource', label: r.title, page: 'resources' });
      }
    });

    if (!matches.length) {
      box.innerHTML = `<div class="muted-text small-text" style="padding:0.65rem;">No matches found for "${escapeHTML(query)}".</div>`;
    } else {
      box.innerHTML = matches
        .slice(0, 8)
        .map(
          (m) => `
        <button type="button" class="search-result-item" data-jump-page="${m.page}" data-jump-id="${m.id || ''}">
          <span>${escapeHTML(m.label)}</span>
          <span class="badge badge-purple">${m.kind}</span>
        </button>`
        )
        .join('');
    }
    box.classList.remove('hidden');
  }

  function navigateAppPage(pageId) {
    appState.currentPage = pageId;
    document.querySelectorAll('.app-page').forEach((sec) => {
      sec.classList.toggle('hidden', sec.id !== `page-${pageId}`);
    });
    document.querySelectorAll('.sidebar-item[data-nav]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === pageId);
    });

    // Close mobile sidebar if open
    document.getElementById('app-sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');

    renderCurrentPage();
  }

  function renderCurrentPage() {
    const map = {
      dashboard: renderDashboardPage,
      workspace: renderWorkspacePage,
      notes: renderNotesPage,
      subjects: renderSubjectsPage,
      tasks: renderTasksPage,
      timetable: renderTimetablePage,
      calendar: renderCalendarPage,
      attendance: renderAttendancePage,
      resources: renderResourcesPage,
      events: renderEventsPage,
      focus: renderFocusPage,
      settings: renderSettingsPage
    };
    const fn = map[appState.currentPage] || renderDashboardPage;
    fn();
    refreshIcons();
  }

  // ------------------------------------------------------------------------
  // 8. SHARED HELPERS FOR SUBJECTS & ATTENDANCE MATH
  // ------------------------------------------------------------------------
  function getSubject(subjectId) {
    return appState.data.subjects.find((s) => s.id === subjectId) || null;
  }

  function calcOverallAttendance() {
    let total = 0;
    let present = 0;
    appState.data.subjects.forEach((s) => {
      total += Number(s.totalClasses) || 0;
      present += Number(s.presentClasses) || 0;
    });
    const pct = total > 0 ? Math.round((present / total) * 100) : 100;
    return { total, present, pct };
  }

  function classesNeededFor75(present, total) {
    if (total === 0) return 0;
    if (present / total >= 0.75) return 0;
    // (present + x) / (total + x) >= 0.75 => x >= 3*total - 4*present
    return Math.max(0, Math.ceil(3 * total - 4 * present));
  }

  function classesSafeToMiss(present, total) {
    if (total === 0 || present / total < 0.75) return 0;
    // present / (total + y) >= 0.75 => y <= (4*present - 3*total)/3
    return Math.max(0, Math.floor((4 * present - 3 * total) / 3));
  }

  // ------------------------------------------------------------------------
  // 9. PAGE 1: MAIN STUDENT DASHBOARD (Widgets A–G)
  // ------------------------------------------------------------------------
  function renderDashboardPage() {
    const container = document.getElementById('page-dashboard');
    const data = appState.data;
    const firstName = data.profile.name.split(' ')[0] || 'Student';
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

    // Widget B metrics
    const att = calcOverallAttendance();
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (att.pct / 100) * circumference;

    // Widget C metrics
    const todayISO = formatDateISO(new Date());
    const pendingTasks = data.tasks.filter((t) => t.status !== 'completed');
    const completedTasks = data.tasks.filter((t) => t.status === 'completed');
    const overdueTasks = pendingTasks.filter((t) => t.dueDate && t.dueDate < todayISO);
    const totalTasks = data.tasks.length || 1;
    const taskPct = Math.round((completedTasks.length / totalTasks) * 100);

    // Widget D: Today's Timetable
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = dayNames[new Date().getDay()];
    const activeDay = todayName === 'Sunday' ? 'Monday' : todayName;
    const todaySlots = data.timetable.filter((s) => s.day === activeDay).sort((a, b) => a.time.localeCompare(b.time));

    // Widget E: Upcoming Deadlines
    const upcoming = [...pendingTasks].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')).slice(0, 4);

    // Widget F: Study Progress
    const mins = data.weeklyStudyMinutes || [0, 0, 0, 0, 0, 0, 0];
    const totalStudyHours = (mins.reduce((a, b) => a + b, 0) / 60).toFixed(1);
    const maxMin = Math.max(...mins, 60);
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const todayDayIdx = (new Date().getDay() + 6) % 7;

    container.innerHTML = `
      <div class="dashboard-grid">
        <!-- A. Welcome Card -->
        <div class="card welcome-widget span-12">
          <div>
            <h2>${greeting}, ${escapeHTML(firstName)}!</h2>
            <p class="muted-text">Let's make today productive. Here is your semester snapshot (demo workspace).</p>
            <div class="welcome-meta">
              <span class="badge badge-purple">${escapeHTML(data.profile.course)}</span>
              <span class="badge badge-green">${escapeHTML(data.profile.semester)}</span>
              <span class="badge badge-neutral">${pendingTasks.length} pending tasks</span>
            </div>
          </div>
          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" data-dash-action="focus"><i data-lucide="timer"></i> Start Focus Session</button>
            <button type="button" class="btn btn-secondary" data-dash-action="new-note"><i data-lucide="file-plus"></i> New Note</button>
          </div>
        </div>

        <!-- B. Attendance Card -->
        <div class="card card-hover span-4">
          <div class="card-head">
            <span class="card-title"><i data-lucide="pie-chart"></i> Attendance</span>
            <button type="button" class="text-link small-text" data-nav-jump="attendance">Manage</button>
          </div>
          <div class="attendance-widget-body">
            <div class="ring-wrap">
              <svg class="ring-svg" viewBox="0 0 112 112">
                <circle class="ring-bg" cx="56" cy="56" r="${radius}"></circle>
                <circle class="ring-fg" cx="56" cy="56" r="${radius}"
                  style="stroke-dasharray:${circumference};stroke-dashoffset:${dashOffset};stroke:${att.pct < 75 ? '#EF4444' : 'var(--accent)'};"></circle>
              </svg>
              <div class="ring-label">
                <strong>${att.pct}%</strong>
                <span>Overall</span>
              </div>
            </div>
            <div class="att-stats-mini">
              <div><strong>${att.present}</strong> <span class="muted-text">Present classes</span></div>
              <div><strong>${att.total}</strong> <span class="muted-text">Total classes</span></div>
              <div style="margin-top:0.25rem;">
                <span class="badge ${att.pct >= 75 ? 'badge-green' : 'badge-red'}">
                  ${att.pct >= 75 ? 'Above 75% target' : 'Below 75% warning'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- C. Tasks Overview -->
        <div class="card card-hover span-4">
          <div class="card-head">
            <span class="card-title"><i data-lucide="check-square"></i> Tasks Overview</span>
            <button type="button" class="text-link small-text" data-nav-jump="tasks">Open Board</button>
          </div>
          <div class="task-mini-metrics">
            <div class="mini-metric"><strong>${pendingTasks.length}</strong><span>Pending</span></div>
            <div class="mini-metric"><strong>${completedTasks.length}</strong><span>Completed</span></div>
            <div class="mini-metric"><strong style="color:var(--text-red);">${overdueTasks.length}</strong><span>Overdue</span></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.35rem;">
            <span class="muted-text">Completion Progress</span>
            <strong>${taskPct}%</strong>
          </div>
          <div class="progress-track"><div class="progress-fill green" style="width:${taskPct}%"></div></div>
        </div>

        <!-- G. Quick Access -->
        <div class="card card-hover span-4">
          <div class="card-head">
            <span class="card-title"><i data-lucide="zap"></i> Quick Access</span>
          </div>
          <div class="quick-access-grid">
            <button type="button" class="quick-tile" data-dash-action="new-note"><i data-lucide="file-plus"></i><span>Create Note</span></button>
            <button type="button" class="quick-tile" data-dash-action="new-task"><i data-lucide="plus-circle"></i><span>Add Task</span></button>
            <button type="button" class="quick-tile" data-nav-jump="timetable"><i data-lucide="clock"></i><span>Check Timetable</span></button>
            <button type="button" class="quick-tile" data-nav-jump="resources"><i data-lucide="library"></i><span>Open Resources</span></button>
          </div>
        </div>

        <!-- D. Today's Timetable -->
        <div class="card card-hover span-6">
          <div class="card-head">
            <span class="card-title"><i data-lucide="calendar-clock"></i> ${todayName === 'Sunday' ? "Monday's Timetable Preview" : "Today's Timetable"} (${activeDay})</span>
            <button type="button" class="text-link small-text" data-nav-jump="timetable">Full Week</button>
          </div>
          <div class="list-stack">
            ${
              todaySlots.length
                ? todaySlots
                    .map((slot) => {
                      const sub = getSubject(slot.subjectId);
                      return `
                  <div class="list-row">
                    <div class="list-row-main">
                      <div class="list-row-title">${escapeHTML(sub ? `${sub.code} · ${sub.name}` : 'Lecture')}</div>
                      <div class="list-row-sub">${escapeHTML(slot.room)} · ${escapeHTML(slot.faculty)}</div>
                    </div>
                    <span class="badge badge-purple">${escapeHTML(slot.time)}</span>
                  </div>`;
                    })
                    .join('')
                : `<div class="empty-state"><p>No classes scheduled for ${activeDay}.</p></div>`
            }
          </div>
        </div>

        <!-- E. Upcoming Deadlines -->
        <div class="card card-hover span-6">
          <div class="card-head">
            <span class="card-title"><i data-lucide="flag"></i> Upcoming Deadlines</span>
            <button type="button" class="text-link small-text" data-nav-jump="tasks">View All</button>
          </div>
          <div class="list-stack">
            ${
              upcoming.length
                ? upcoming
                    .map((t) => {
                      const sub = getSubject(t.subjectId);
                      const priBadge = t.priority === 'High' ? 'badge-red' : t.priority === 'Medium' ? 'badge-amber' : 'badge-neutral';
                      return `
                  <div class="list-row">
                    <div class="list-row-main">
                      <div class="list-row-title">${escapeHTML(t.title)}</div>
                      <div class="list-row-sub">${escapeHTML(sub ? sub.code : 'General')} · Due ${formatFriendlyDate(t.dueDate)}</div>
                    </div>
                    <span class="badge ${priBadge}">${escapeHTML(t.priority)}</span>
                  </div>`;
                    })
                    .join('')
                : `<div class="empty-state"><p>All caught up! No pending deadlines.</p></div>`
            }
          </div>
        </div>

        <!-- F. Study Progress -->
        <div class="card card-hover span-12">
          <div class="card-head">
            <span class="card-title"><i data-lucide="bar-chart-3"></i> Weekly Study Progress (Demo Tracker)</span>
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <span class="badge badge-purple">${totalStudyHours} hrs this week</span>
              <span class="badge badge-green">${Math.round((mins[todayDayIdx] || 0))} mins today</span>
            </div>
          </div>
          <div class="study-bars">
            ${mins
              .map((m, idx) => {
                const h = Math.max(12, Math.round((m / maxMin) * 100));
                return `
                <div class="study-bar-col" title="${dayLabels[idx]}: ${m} mins">
                  <span style="font-size:0.72rem;color:var(--text-secondary);">${m}m</span>
                  <div class="study-bar-fill ${idx === todayDayIdx ? 'active' : ''}" style="height:${h}%"></div>
                  <span class="study-bar-day">${dayLabels[idx]}</span>
                </div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-nav-jump]').forEach((btn) => {
      btn.addEventListener('click', () => navigateAppPage(btn.dataset.navJump));
    });
    container.querySelectorAll('[data-dash-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.dashAction;
        if (act === 'focus') navigateAppPage('focus');
        if (act === 'new-note') {
          createNewNote();
          navigateAppPage('notes');
        }
        if (act === 'new-task') openTaskModal();
      });
    });
  }

  // ------------------------------------------------------------------------
  // 10. PAGE 2: MY WORKSPACE (Notion-Style Hub)
  // ------------------------------------------------------------------------
  function renderWorkspacePage() {
    const container = document.getElementById('page-workspace');
    const data = appState.data;
    const favorites = data.notes.filter((n) => n.favorite);
    const recentNotes = [...data.notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>My Workspace</h1>
          <p>Your personal academic command center — pinned pages, folders, and active courses.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="ws-new-note"><i data-lucide="file-plus"></i> New Page</button>
          <button type="button" class="btn btn-secondary" id="ws-new-task"><i data-lucide="plus"></i> New Task</button>
        </div>
      </div>

      <div class="cards-grid-2" style="margin-bottom:1.25rem;">
        <div class="card">
          <div class="card-head">
            <span class="card-title"><i data-lucide="star"></i> Favorite Notes</span>
            <button type="button" class="text-link small-text" data-ws-nav="notes">All Notes</button>
          </div>
          <div class="list-stack">
            ${
              favorites.length
                ? favorites
                    .map((n) => {
                      const sub = getSubject(n.subjectId);
                      return `
                  <button type="button" class="list-row" style="text-align:left;cursor:pointer;" data-open-note="${n.id}">
                    <div class="list-row-main">
                      <div class="list-row-title">${escapeHTML(n.title)}</div>
                      <div class="list-row-sub">${escapeHTML(n.folder)} · ${escapeHTML(sub ? sub.code : 'General')}</div>
                    </div>
                    <i data-lucide="chevron-right" style="width:16px;color:var(--text-secondary);"></i>
                  </button>`;
                    })
                    .join('')
                : `<p class="muted-text small-text">Star any note in My Notes to pin it here.</p>`
            }
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <span class="card-title"><i data-lucide="clock-3"></i> Recently Edited</span>
            <span class="badge badge-purple">${data.notes.length} Pages</span>
          </div>
          <div class="list-stack">
            ${recentNotes
              .map(
                (n) => `
              <button type="button" class="list-row" style="text-align:left;cursor:pointer;" data-open-note="${n.id}">
                <div class="list-row-main">
                  <div class="list-row-title">${escapeHTML(n.title)}</div>
                  <div class="list-row-sub">Updated ${new Date(n.updatedAt).toLocaleDateString()}</div>
                </div>
                <span class="badge badge-neutral">${escapeHTML(n.folder)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <span class="card-title"><i data-lucide="folder-kanban"></i> Subject Workspaces</span>
          <button type="button" class="text-link small-text" data-ws-nav="subjects">Manage Subjects</button>
        </div>
        <div class="cards-grid-3">
          ${data.subjects
            .map((s) => {
              const noteCount = data.notes.filter((n) => n.subjectId === s.id).length;
              const taskCount = data.tasks.filter((t) => t.subjectId === s.id && t.status !== 'completed').length;
              return `
              <div class="card card-hover" style="background:var(--bg-elevated);">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.45rem;">
                  <span class="badge badge-purple">${escapeHTML(s.code)}</span>
                  <span class="small-text muted-text">${s.credits} Credits</span>
                </div>
                <h4 style="margin-bottom:0.35rem;">${escapeHTML(s.name)}</h4>
                <p class="small-text muted-text">${escapeHTML(s.faculty)}</p>
                <div style="display:flex;gap:0.6rem;margin-top:0.85rem;font-size:0.8rem;">
                  <span class="badge badge-neutral">${noteCount} Notes</span>
                  <span class="badge badge-neutral">${taskCount} Open Tasks</span>
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('ws-new-note').addEventListener('click', () => {
      createNewNote();
      navigateAppPage('notes');
    });
    document.getElementById('ws-new-task').addEventListener('click', () => openTaskModal());
    container.querySelectorAll('[data-ws-nav]').forEach((el) => {
      el.addEventListener('click', () => navigateAppPage(el.dataset.wsNav));
    });
    container.querySelectorAll('[data-open-note]').forEach((el) => {
      el.addEventListener('click', () => {
        appState.selectedNoteId = el.dataset.openNote;
        navigateAppPage('notes');
      });
    });
  }

  // ------------------------------------------------------------------------
  // 11. PAGE 3: MY NOTES (Notion-Inspired Workspace)
  // ------------------------------------------------------------------------
  function createNewNote(folderOverride) {
    const newNote = {
      id: uid('note'),
      title: 'Untitled Lecture Note',
      subjectId: appState.data.subjects[0]?.id || '',
      folder: folderOverride && folderOverride !== 'All' && folderOverride !== 'Favorites' ? folderOverride : appState.data.folders[0] || 'All Lectures',
      favorite: false,
      updatedAt: Date.now(),
      content: '<p>Start typing your lecture notes here, or use the toolbar above for headings, checklists, and highlights...</p>'
    };
    appState.data.notes.unshift(newNote);
    appState.selectedNoteId = newNote.id;
    saveState();
    showToast('Created new note', 'success');
  }

  function renderNotesPage() {
    const container = document.getElementById('page-notes');
    const data = appState.data;
    const folders = ['All', 'Favorites', ...data.folders];
    const q = appState.noteSearch.trim().toLowerCase();

    const filteredNotes = data.notes.filter((n) => {
      const matchesFolder =
        appState.noteFolderFilter === 'All'
          ? true
          : appState.noteFolderFilter === 'Favorites'
          ? n.favorite
          : n.folder === appState.noteFolderFilter;
      const matchesSearch = !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
      return matchesFolder && matchesSearch;
    });

    if (!filteredNotes.some((n) => n.id === appState.selectedNoteId) && filteredNotes.length) {
      appState.selectedNoteId = filteredNotes[0].id;
    }
    const activeNote = data.notes.find((n) => n.id === appState.selectedNoteId) || null;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>My Notes</h1>
          <p>Rich Notion-inspired document workspace with folders, checklists, and automatic LocalStorage saving.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="add-folder-btn"><i data-lucide="folder-plus"></i> New Folder</button>
          <button type="button" class="btn btn-primary" id="new-note-btn"><i data-lucide="file-plus"></i> New Note</button>
        </div>
      </div>

      <div class="notes-shell">
        <!-- Left Notes Explorer -->
        <aside class="notes-sidebar">
          <input type="search" id="notes-search-input" value="${escapeHTML(appState.noteSearch)}" placeholder="Search notes..." aria-label="Search notes" />
          <div class="folder-pills">
            ${folders
              .map(
                (f) => `<button type="button" class="filter-pill ${appState.noteFolderFilter === f ? 'active' : ''}" data-folder="${escapeHTML(f)}">${escapeHTML(f)}</button>`
              )
              .join('')}
          </div>
          <div class="notes-list">
            ${
              filteredNotes.length
                ? filteredNotes
                    .map((n) => {
                      const sub = getSubject(n.subjectId);
                      return `
                  <button type="button" class="note-list-item ${activeNote && n.id === activeNote.id ? 'active' : ''}" data-note-id="${n.id}">
                    <div class="note-item-head">
                      <span class="note-item-title">${escapeHTML(n.title || 'Untitled')}</span>
                      ${n.favorite ? '<i data-lucide="star" style="width:14px;height:14px;color:#F59E0B;fill:#F59E0B;"></i>' : ''}
                    </div>
                    <div class="note-item-meta">${escapeHTML(sub ? sub.code : 'General')} · ${escapeHTML(n.folder)}</div>
                  </button>`;
                    })
                    .join('')
                : `<div class="empty-state" style="padding:1.5rem 0.75rem;"><p class="small-text">No notes match this filter.</p></div>`
            }
          </div>
        </aside>

        <!-- Right Rich Editor -->
        <div class="notes-editor-card">
          ${
            activeNote
              ? `
            <div class="editor-topbar">
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
                <select id="note-subject-select" aria-label="Note subject" style="width:auto;">
                  <option value="">General</option>
                  ${data.subjects
                    .map((s) => `<option value="${s.id}" ${activeNote.subjectId === s.id ? 'selected' : ''}>${escapeHTML(s.code)} · ${escapeHTML(s.name)}</option>`)
                    .join('')}
                </select>
                <select id="note-folder-select" aria-label="Note folder" style="width:auto;">
                  ${data.folders
                    .map((f) => `<option value="${escapeHTML(f)}" ${activeNote.folder === f ? 'selected' : ''}>${escapeHTML(f)}</option>`)
                    .join('')}
                </select>
              </div>
              <div style="display:flex;gap:0.45rem;">
                <button type="button" class="btn btn-secondary btn-sm" id="note-fav-btn">
                  <i data-lucide="star" style="${activeNote.favorite ? 'color:#F59E0B;fill:#F59E0B;' : ''}"></i>
                  <span>${activeNote.favorite ? 'Favorited' : 'Favorite'}</span>
                </button>
                <button type="button" class="btn btn-danger-soft btn-sm" id="note-delete-btn">
                  <i data-lucide="trash-2"></i>
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <div class="editor-toolbar" role="toolbar" aria-label="Note formatting tools">
              <button type="button" class="tool-btn" data-cmd="formatBlock" data-val="H1">H1</button>
              <button type="button" class="tool-btn" data-cmd="formatBlock" data-val="H2">H2</button>
              <button type="button" class="tool-btn" data-cmd="formatBlock" data-val="P">Text</button>
              <button type="button" class="tool-btn" data-cmd="bold"><i data-lucide="bold"></i></button>
              <button type="button" class="tool-btn" data-cmd="italic"><i data-lucide="italic"></i></button>
              <button type="button" class="tool-btn" data-cmd="insertUnorderedList"><i data-lucide="list"></i></button>
              <button type="button" class="tool-btn" data-cmd="insertOrderedList"><i data-lucide="list-ordered"></i></button>
              <button type="button" class="tool-btn" id="insert-checklist-btn"><i data-lucide="check-square"></i> Checklist</button>
              <button type="button" class="tool-btn" id="highlight-text-btn"><i data-lucide="highlighter"></i> Highlight</button>
              <button type="button" class="tool-btn" data-cmd="formatBlock" data-val="BLOCKQUOTE"><i data-lucide="quote"></i> Callout</button>
            </div>

            <div class="editor-body">
              <input type="text" id="note-title-input" class="note-title-input" value="${escapeHTML(activeNote.title)}" placeholder="Note title..." />
              <div id="note-rich-area" class="note-rich-area" contenteditable="true" aria-label="Note content editor">${activeNote.content}</div>
            </div>

            <div class="editor-footer">
              <span id="note-save-status">Saved automatically to LocalStorage</span>
              <span id="note-word-count">0 words</span>
            </div>`
              : `<div class="empty-state" style="margin:auto;"><i data-lucide="file-text"></i><h3>No note selected</h3><p>Create a new note to start writing.</p></div>`
          }
        </div>
      </div>
    `;

    // Wire events
    document.getElementById('new-note-btn').addEventListener('click', () => {
      createNewNote(appState.noteFolderFilter);
      renderNotesPage();
      refreshIcons();
    });

    document.getElementById('add-folder-btn').addEventListener('click', () => {
      openModal(
        'Create Note Folder',
        `<form id="folder-modal-form">
          <div class="form-group"><label for="new-folder-name">Folder Name</label><input type="text" id="new-folder-name" placeholder="e.g., Semester Finals" required /></div>
          <button type="submit" class="btn btn-primary btn-full">Create Folder</button>
        </form>`,
        (body) => {
          body.querySelector('#folder-modal-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = body.querySelector('#new-folder-name').value.trim();
            if (!name) return;
            if (!appState.data.folders.includes(name)) {
              appState.data.folders.push(name);
              saveState();
            }
            appState.noteFolderFilter = name;
            closeModal();
            renderNotesPage();
            refreshIcons();
            showToast(`Folder "${name}" ready`, 'success');
          });
        }
      );
    });

    document.getElementById('notes-search-input').addEventListener('input', (e) => {
      appState.noteSearch = e.target.value;
      renderNotesPage();
      refreshIcons();
      const inp = document.getElementById('notes-search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    container.querySelectorAll('[data-folder]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.noteFolderFilter = btn.dataset.folder;
        renderNotesPage();
        refreshIcons();
      });
    });

    container.querySelectorAll('[data-note-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.selectedNoteId = btn.dataset.noteId;
        renderNotesPage();
        refreshIcons();
      });
    });

    if (!activeNote) return;

    const titleInp = document.getElementById('note-title-input');
    const richArea = document.getElementById('note-rich-area');
    const wordEl = document.getElementById('note-word-count');
    const statusEl = document.getElementById('note-save-status');

    function updateWordCount() {
      const txt = (richArea.innerText || '').trim();
      const words = txt ? txt.split(/\s+/).length : 0;
      wordEl.textContent = `${words} word${words === 1 ? '' : 's'}`;
    }
    updateWordCount();

    function persistNoteEdit() {
      activeNote.title = titleInp.value || 'Untitled';
      activeNote.content = richArea.innerHTML;
      activeNote.updatedAt = Date.now();
      saveState();
      statusEl.textContent = `Saved at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      updateWordCount();
      const activeListTitle = container.querySelector(`.note-list-item[data-note-id="${activeNote.id}"] .note-item-title`);
      if (activeListTitle) activeListTitle.textContent = activeNote.title;
    }

    titleInp.addEventListener('input', persistNoteEdit);
    richArea.addEventListener('input', persistNoteEdit);
    richArea.addEventListener('change', (e) => {
      if (e.target.type === 'checkbox') {
        if (e.target.checked) e.target.setAttribute('checked', '');
        else e.target.removeAttribute('checked');
        persistNoteEdit();
      }
    });

    document.getElementById('note-subject-select').addEventListener('change', (e) => {
      activeNote.subjectId = e.target.value;
      saveState();
      renderNotesPage();
      refreshIcons();
    });

    document.getElementById('note-folder-select').addEventListener('change', (e) => {
      activeNote.folder = e.target.value;
      saveState();
      renderNotesPage();
      refreshIcons();
    });

    document.getElementById('note-fav-btn').addEventListener('click', () => {
      activeNote.favorite = !activeNote.favorite;
      saveState();
      renderNotesPage();
      refreshIcons();
      showToast(activeNote.favorite ? 'Added to favorites' : 'Removed from favorites');
    });

    document.getElementById('note-delete-btn').addEventListener('click', () => {
      appState.data.notes = appState.data.notes.filter((n) => n.id !== activeNote.id);
      appState.selectedNoteId = appState.data.notes[0]?.id || null;
      saveState();
      renderNotesPage();
      refreshIcons();
      showToast('Note deleted');
    });

    container.querySelectorAll('.tool-btn[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        richArea.focus();
        document.execCommand(btn.dataset.cmd, false, btn.dataset.val || null);
        persistNoteEdit();
      });
    });

    document.getElementById('insert-checklist-btn').addEventListener('click', () => {
      richArea.focus();
      const line = document.createElement('div');
      line.className = 'checklist-line';
      line.innerHTML = `<input type="checkbox"><span>New checklist item</span>`;
      richArea.appendChild(line);
      persistNoteEdit();
    });

    document.getElementById('highlight-text-btn').addEventListener('click', () => {
      richArea.focus();
      const sel = window.getSelection();
      if (sel && sel.rangeCount && !sel.isCollapsed) {
        const mark = document.createElement('mark');
        mark.textContent = sel.toString();
        const range = sel.getRangeAt(0);
        range.deleteContents();
        range.insertNode(mark);
      } else {
        document.execCommand('hiliteColor', false, '#FEF08A');
      }
      persistNoteEdit();
    });
  }

  // ------------------------------------------------------------------------
  // 12. PAGE 4: SUBJECTS
  // ------------------------------------------------------------------------
  function renderSubjectsPage() {
    const container = document.getElementById('page-subjects');
    const subs = appState.data.subjects;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Subjects</h1>
          <p>Manage your semester courses, faculty details, and linked academic metrics.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-subject-btn"><i data-lucide="plus"></i> Add Subject</button>
        </div>
      </div>

      <div class="cards-grid-3">
        ${subs
          .map((s) => {
            const pct = s.totalClasses > 0 ? Math.round((s.presentClasses / s.totalClasses) * 100) : 100;
            const noteCount = appState.data.notes.filter((n) => n.subjectId === s.id).length;
            const taskCount = appState.data.tasks.filter((t) => t.subjectId === s.id && t.status !== 'completed').length;
            return `
            <article class="card card-hover">
              <div class="card-head">
                <span class="badge badge-purple">${escapeHTML(s.code)}</span>
                <span class="badge ${pct >= 75 ? 'badge-green' : 'badge-red'}">${pct}% Attendance</span>
              </div>
              <h3 style="margin-bottom:0.35rem;">${escapeHTML(s.name)}</h3>
              <p class="small-text muted-text">${escapeHTML(s.faculty)} · ${escapeHTML(s.room)}</p>
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin:1rem 0;">
                <span class="badge badge-neutral">${s.credits} Credits</span>
                <span class="badge badge-neutral">${noteCount} Notes</span>
                <span class="badge badge-neutral">${taskCount} Open Tasks</span>
              </div>
              <div style="display:flex;justify-content:flex-end;gap:0.45rem;border-top:1px solid var(--border);padding-top:0.75rem;">
                <button type="button" class="btn btn-ghost btn-sm" data-edit-sub="${s.id}"><i data-lucide="pencil"></i> Edit</button>
                <button type="button" class="btn btn-danger-soft btn-sm" data-del-sub="${s.id}"><i data-lucide="trash-2"></i></button>
              </div>
            </article>`;
          })
          .join('')}
      </div>
    `;

    document.getElementById('add-subject-btn').addEventListener('click', () => openSubjectModal());
    container.querySelectorAll('[data-edit-sub]').forEach((b) => b.addEventListener('click', () => openSubjectModal(b.dataset.editSub)));
    container.querySelectorAll('[data-del-sub]').forEach((b) =>
      b.addEventListener('click', () => {
        appState.data.subjects = appState.data.subjects.filter((s) => s.id !== b.dataset.delSub);
        saveState();
        renderSubjectsPage();
        refreshIcons();
        showToast('Subject removed');
      })
    );
  }

  function openSubjectModal(subId = null) {
    const existing = subId ? getSubject(subId) : null;
    openModal(
      existing ? 'Edit Subject' : 'Add New Subject',
      `<form id="sub-modal-form">
        <div class="form-row-2">
          <div class="form-group"><label for="sub-code">Course Code</label><input type="text" id="sub-code" value="${escapeHTML(existing?.code || '')}" placeholder="CS305" required /></div>
          <div class="form-group"><label for="sub-credits">Credits</label><input type="number" id="sub-credits" min="1" max="8" value="${existing?.credits || 3}" required /></div>
        </div>
        <div class="form-group"><label for="sub-name">Subject Name</label><input type="text" id="sub-name" value="${escapeHTML(existing?.name || '')}" placeholder="Machine Learning" required /></div>
        <div class="form-row-2">
          <div class="form-group"><label for="sub-faculty">Faculty Name</label><input type="text" id="sub-faculty" value="${escapeHTML(existing?.faculty || '')}" placeholder="Dr. Maya Lin" required /></div>
          <div class="form-group"><label for="sub-room">Room / Lab</label><input type="text" id="sub-room" value="${escapeHTML(existing?.room || '')}" placeholder="LH-202" required /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">${existing ? 'Save Changes' : 'Add Subject'}</button>
      </form>`,
      (body) => {
        body.querySelector('#sub-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const code = body.querySelector('#sub-code').value.trim().toUpperCase();
          const name = body.querySelector('#sub-name').value.trim();
          const faculty = body.querySelector('#sub-faculty').value.trim();
          const room = body.querySelector('#sub-room').value.trim();
          const credits = Number(body.querySelector('#sub-credits').value) || 3;
          if (!code || !name) return;

          if (existing) {
            Object.assign(existing, { code, name, faculty, room, credits });
          } else {
            appState.data.subjects.push({
              id: uid('sub'),
              code,
              name,
              credits,
              faculty: faculty || 'Faculty TBA',
              room: room || 'Room TBA',
              totalClasses: 0,
              presentClasses: 0,
              color: '#7667E8'
            });
          }
          saveState();
          closeModal();
          renderCurrentPage();
          showToast(existing ? 'Subject updated' : 'Subject added', 'success');
        });
      }
    );
  }

  // ------------------------------------------------------------------------
  // 13. PAGE 5: TASKS & ASSIGNMENTS (Kanban + Drag & Drop)
  // ------------------------------------------------------------------------
  function renderTasksPage() {
    const container = document.getElementById('page-tasks');
    const q = appState.taskSearch.trim().toLowerCase();

    const filtered = appState.data.tasks.filter((t) => {
      const mStatus = appState.taskFilterStatus === 'all' || t.status === appState.taskFilterStatus;
      const mPri = appState.taskFilterPriority === 'all' || t.priority === appState.taskFilterPriority;
      const mSearch = !q || t.title.toLowerCase().includes(q);
      return mStatus && mPri && mSearch;
    });

    const columns = [
      { key: 'todo', label: 'To Do', badge: 'badge-amber' },
      { key: 'in_progress', label: 'In Progress', badge: 'badge-purple' },
      { key: 'completed', label: 'Completed', badge: 'badge-green' }
    ];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Tasks &amp; Assignments</h1>
          <p>Drag and drop cards across columns or filter by priority and deadline.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-task-btn"><i data-lucide="plus"></i> Add Task</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="search-inline">
          <input type="search" id="task-search-input" value="${escapeHTML(appState.taskSearch)}" placeholder="Search tasks..." aria-label="Search tasks" />
        </div>
        <select id="task-status-filter" style="width:auto;" aria-label="Filter by status">
          <option value="all" ${appState.taskFilterStatus === 'all' ? 'selected' : ''}>All Statuses</option>
          <option value="todo" ${appState.taskFilterStatus === 'todo' ? 'selected' : ''}>To Do</option>
          <option value="in_progress" ${appState.taskFilterStatus === 'in_progress' ? 'selected' : ''}>In Progress</option>
          <option value="completed" ${appState.taskFilterStatus === 'completed' ? 'selected' : ''}>Completed</option>
        </select>
        <select id="task-priority-filter" style="width:auto;" aria-label="Filter by priority">
          <option value="all" ${appState.taskFilterPriority === 'all' ? 'selected' : ''}>All Priorities</option>
          <option value="High" ${appState.taskFilterPriority === 'High' ? 'selected' : ''}>High Priority</option>
          <option value="Medium" ${appState.taskFilterPriority === 'Medium' ? 'selected' : ''}>Medium Priority</option>
          <option value="Low" ${appState.taskFilterPriority === 'Low' ? 'selected' : ''}>Low Priority</option>
        </select>
      </div>

      <div class="kanban-board">
        ${columns
          .map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.key);
            return `
            <div class="kanban-col" data-col-status="${col.key}">
              <div class="kanban-col-head">
                <strong>${col.label}</strong>
                <span class="badge ${col.badge}">${colTasks.length}</span>
              </div>
              <div class="kanban-list">
                ${
                  colTasks.length
                    ? colTasks
                        .map((t) => {
                          const sub = getSubject(t.subjectId);
                          const priCls = t.priority === 'High' ? 'badge-red' : t.priority === 'Medium' ? 'badge-amber' : 'badge-neutral';
                          return `
                      <article class="task-card ${t.status === 'completed' ? 'done' : ''}" draggable="true" data-task-id="${t.id}">
                        <div class="task-card-top">
                          <span class="task-card-title">${escapeHTML(t.title)}</span>
                          <span class="badge ${priCls}">${escapeHTML(t.priority)}</span>
                        </div>
                        <div class="task-card-meta">
                          <span class="badge badge-purple">${escapeHTML(sub ? sub.code : 'General')}</span>
                          <span>Due ${formatFriendlyDate(t.dueDate)}</span>
                        </div>
                        <div class="task-card-actions">
                          <button type="button" class="btn btn-ghost btn-sm" data-toggle-done="${t.id}" title="Toggle complete">
                            <i data-lucide="${t.status === 'completed' ? 'rotate-ccw' : 'check'}"></i>
                          </button>
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-task="${t.id}" title="Edit task"><i data-lucide="pencil"></i></button>
                          <button type="button" class="btn btn-danger-soft btn-sm" data-del-task="${t.id}" title="Delete task"><i data-lucide="trash-2"></i></button>
                        </div>
                      </article>`;
                        })
                        .join('')
                    : `<div class="empty-state" style="padding:1.5rem 0.75rem;"><p class="small-text">No tasks in ${col.label}</p></div>`
                }
              </div>
            </div>`;
          })
          .join('')}
      </div>
    `;

    document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal());
    document.getElementById('task-search-input').addEventListener('input', (e) => {
      appState.taskSearch = e.target.value;
      renderTasksPage();
      refreshIcons();
      const inp = document.getElementById('task-search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });
    document.getElementById('task-status-filter').addEventListener('change', (e) => {
      appState.taskFilterStatus = e.target.value;
      renderTasksPage();
      refreshIcons();
    });
    document.getElementById('task-priority-filter').addEventListener('change', (e) => {
      appState.taskFilterPriority = e.target.value;
      renderTasksPage();
      refreshIcons();
    });

    container.querySelectorAll('[data-toggle-done]').forEach((b) =>
      b.addEventListener('click', () => {
        const t = appState.data.tasks.find((item) => item.id === b.dataset.toggleDone);
        if (!t) return;
        t.status = t.status === 'completed' ? 'todo' : 'completed';
        saveState();
        renderTasksPage();
        refreshIcons();
        showToast(t.status === 'completed' ? 'Task marked complete' : 'Task moved to To Do', 'success');
      })
    );
    container.querySelectorAll('[data-edit-task]').forEach((b) => b.addEventListener('click', () => openTaskModal(b.dataset.editTask)));
    container.querySelectorAll('[data-del-task]').forEach((b) =>
      b.addEventListener('click', () => {
        appState.data.tasks = appState.data.tasks.filter((item) => item.id !== b.dataset.delTask);
        saveState();
        renderTasksPage();
        refreshIcons();
        showToast('Task deleted');
      })
    );

    // Drag-and-drop between Kanban columns
    let draggedId = null;
    container.querySelectorAll('.task-card[draggable="true"]').forEach((card) => {
      card.addEventListener('dragstart', () => {
        draggedId = card.dataset.taskId;
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });

    container.querySelectorAll('.kanban-col').forEach((col) => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (!draggedId) return;
        const task = appState.data.tasks.find((item) => item.id === draggedId);
        if (task && task.status !== col.dataset.colStatus) {
          task.status = col.dataset.colStatus;
          saveState();
          renderTasksPage();
          refreshIcons();
          showToast('Task status updated', 'success');
        }
      });
    });
  }

  function openTaskModal(taskId = null) {
    const existing = taskId ? appState.data.tasks.find((t) => t.id === taskId) : null;
    openModal(
      existing ? 'Edit Task' : 'Add New Task',
      `<form id="task-modal-form">
        <div class="form-group"><label for="task-title">Task Title</label><input type="text" id="task-title" value="${escapeHTML(existing?.title || '')}" placeholder="e.g., Complete Lab 4 Report" required /></div>
        <div class="form-row-2">
          <div class="form-group">
            <label for="task-subject">Subject</label>
            <select id="task-subject">
              <option value="">General</option>
              ${appState.data.subjects
                .map((s) => `<option value="${s.id}" ${existing?.subjectId === s.id ? 'selected' : ''}>${escapeHTML(s.code)} · ${escapeHTML(s.name)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="task-priority">Priority</label>
            <select id="task-priority">
              ${['High', 'Medium', 'Low'].map((p) => `<option value="${p}" ${(existing?.priority || 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label for="task-due">Due Date</label><input type="date" id="task-due" value="${existing?.dueDate || addDaysISO(2)}" required /></div>
          <div class="form-group">
            <label for="task-status">Column Status</label>
            <select id="task-status">
              <option value="todo" ${(existing?.status || 'todo') === 'todo' ? 'selected' : ''}>To Do</option>
              <option value="in_progress" ${existing?.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
              <option value="completed" ${existing?.status === 'completed' ? 'selected' : ''}>Completed</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">${existing ? 'Save Task' : 'Create Task'}</button>
      </form>`,
      (body) => {
        body.querySelector('#task-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#task-title').value.trim();
          if (!title) return;
          const payload = {
            title,
            subjectId: body.querySelector('#task-subject').value,
            priority: body.querySelector('#task-priority').value,
            dueDate: body.querySelector('#task-due').value,
            status: body.querySelector('#task-status').value
          };
          if (existing) Object.assign(existing, payload);
          else appState.data.tasks.unshift({ id: uid('task'), ...payload });
          saveState();
          closeModal();
          renderCurrentPage();
          showToast(existing ? 'Task updated' : 'Task added', 'success');
        });
      }
    );
  }

  // ------------------------------------------------------------------------
  // 14. PAGE 6: WEEKLY TIMETABLE (Monday–Saturday)
  // ------------------------------------------------------------------------
  function renderTimetablePage() {
    const container = document.getElementById('page-timetable');
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Weekly Timetable</h1>
          <p>Monday through Saturday lecture and lab schedule.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-tt-btn"><i data-lucide="plus"></i> Add Class Slot</button>
        </div>
      </div>

      <div class="timetable-grid">
        ${days
          .map((day) => {
            const slots = appState.data.timetable.filter((s) => s.day === day).sort((a, b) => a.time.localeCompare(b.time));
            return `
            <div class="day-column">
              <div class="day-column-head">
                <span>${day}</span>
                <span class="badge badge-neutral">${slots.length}</span>
              </div>
              ${
                slots.length
                  ? slots
                      .map((slot) => {
                        const sub = getSubject(slot.subjectId);
                        return `
                    <div class="tt-slot">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span class="tt-slot-time">${escapeHTML(slot.time)}</span>
                        <button type="button" class="text-link small-text" data-del-tt="${slot.id}" title="Remove slot" style="color:var(--text-secondary);">×</button>
                      </div>
                      <div class="tt-slot-sub">${escapeHTML(sub ? `${sub.code} · ${sub.name}` : 'Lecture')}</div>
                      <div class="tt-slot-meta">${escapeHTML(slot.room)} · ${escapeHTML(slot.faculty)}</div>
                    </div>`;
                      })
                      .join('')
                  : `<p class="muted-text small-text">No classes</p>`
              }
            </div>`;
          })
          .join('')}
      </div>
    `;

    document.getElementById('add-tt-btn').addEventListener('click', () => openTimetableModal());
    container.querySelectorAll('[data-del-tt]').forEach((b) =>
      b.addEventListener('click', () => {
        appState.data.timetable = appState.data.timetable.filter((s) => s.id !== b.dataset.delTt);
        saveState();
        renderTimetablePage();
        refreshIcons();
        showToast('Class slot removed');
      })
    );
  }

  function openTimetableModal() {
    openModal(
      'Add Timetable Class',
      `<form id="tt-modal-form">
        <div class="form-row-2">
          <div class="form-group">
            <label for="tt-day">Day</label>
            <select id="tt-day">
              ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => `<option value="${d}">${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label for="tt-time">Time Slot</label><input type="text" id="tt-time" placeholder="11:30 - 12:30" required /></div>
        </div>
        <div class="form-group">
          <label for="tt-subject">Subject</label>
          <select id="tt-subject">
            ${appState.data.subjects.map((s) => `<option value="${s.id}">${escapeHTML(s.code)} · ${escapeHTML(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label for="tt-room">Room</label><input type="text" id="tt-room" placeholder="LH-204" required /></div>
          <div class="form-group"><label for="tt-faculty">Faculty</label><input type="text" id="tt-faculty" placeholder="Dr. Meera Nair" required /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Save Slot</button>
      </form>`,
      (body) => {
        body.querySelector('#tt-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          appState.data.timetable.push({
            id: uid('tt'),
            day: body.querySelector('#tt-day').value,
            time: body.querySelector('#tt-time').value.trim() || '10:00 - 11:00',
            subjectId: body.querySelector('#tt-subject').value,
            room: body.querySelector('#tt-room').value.trim() || 'TBA',
            faculty: body.querySelector('#tt-faculty').value.trim() || 'Faculty'
          });
          saveState();
          closeModal();
          renderTimetablePage();
          refreshIcons();
          showToast('Class added to timetable', 'success');
        });
      }
    );
  }

  // ------------------------------------------------------------------------
  // 15. PAGE 7: CALENDAR (Monthly Grid + Deadlines + Exams + Events)
  // ------------------------------------------------------------------------
  function renderCalendarPage() {
    const container = document.getElementById('page-calendar');
    const year = appState.calYear;
    const month = appState.calMonth;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthTitle = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const todayISO = formatDateISO(new Date());

    // Merge manual calendar events + pending task deadlines
    const itemsByDate = {};
    const pushItem = (iso, item) => {
      if (!iso) return;
      if (!itemsByDate[iso]) itemsByDate[iso] = [];
      itemsByDate[iso].push(item);
    };

    appState.data.calendarEvents.forEach((ev) => {
      pushItem(ev.date, { id: ev.id, title: ev.title, kind: ev.type, notes: ev.notes, custom: true });
    });
    appState.data.tasks.forEach((t) => {
      if (t.dueDate && t.status !== 'completed') {
        pushItem(t.dueDate, { id: t.id, title: t.title, kind: 'Deadline', notes: `Priority: ${t.priority}`, custom: false });
      }
    });

    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(`<div class="cal-day empty"></div>`);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const list = itemsByDate[iso] || [];
      cells.push(`
        <div class="cal-day ${iso === todayISO ? 'today' : ''}">
          <span class="cal-day-num">${d}</span>
          ${list
            .slice(0, 3)
            .map((it) => {
              const cls = it.kind === 'Exam' ? 'badge-red' : it.kind === 'Deadline' ? 'badge-amber' : 'badge-purple';
              return `<span class="cal-pill ${cls}" title="${escapeHTML(it.title)} — ${escapeHTML(it.notes || '')}">${escapeHTML(it.title)}</span>`;
            })
            .join('')}
        </div>`);
    }

    const sortedEvents = [...appState.data.calendarEvents].sort((a, b) => a.date.localeCompare(b.date));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Academic Calendar</h1>
          <p>Monthly view combining exam dates, college events, and task deadlines.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="cal-prev"><i data-lucide="chevron-left"></i></button>
          <button type="button" class="btn btn-secondary btn-sm" id="cal-today">Today</button>
          <button type="button" class="btn btn-secondary btn-sm" id="cal-next"><i data-lucide="chevron-right"></i></button>
          <button type="button" class="btn btn-primary" id="add-cal-event-btn"><i data-lucide="calendar-plus"></i> Add Event</button>
        </div>
      </div>

      <div class="calendar-shell" style="margin-bottom:1.25rem;">
        <div class="card-head">
          <h3 style="font-size:1.15rem;">${monthTitle}</h3>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
            <span class="badge badge-red">Exams</span>
            <span class="badge badge-amber">Deadlines</span>
            <span class="badge badge-purple">Events</span>
          </div>
        </div>
        <div class="calendar-weekdays">
          <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
        </div>
        <div class="calendar-days">${cells.join('')}</div>
      </div>

      <div class="card">
        <div class="card-head"><span class="card-title"><i data-lucide="list"></i> Scheduled Exams &amp; Events</span></div>
        <div class="list-stack">
          ${
            sortedEvents.length
              ? sortedEvents
                  .map(
                    (ev) => `
              <div class="list-row">
                <div class="list-row-main">
                  <div class="list-row-title">${escapeHTML(ev.title)}</div>
                  <div class="list-row-sub">${formatFriendlyDate(ev.date)} · ${escapeHTML(ev.notes || '')}</div>
                </div>
                <div style="display:flex;align-items:center;gap:0.5rem;">
                  <span class="badge ${ev.type === 'Exam' ? 'badge-red' : 'badge-purple'}">${escapeHTML(ev.type)}</span>
                  <button type="button" class="btn btn-danger-soft btn-sm" data-del-cal="${ev.id}"><i data-lucide="trash-2"></i></button>
                </div>
              </div>`
                  )
                  .join('')
              : `<p class="muted-text small-text">No custom events scheduled yet.</p>`
          }
        </div>
      </div>
    `;

    document.getElementById('cal-prev').addEventListener('click', () => {
      appState.calMonth--;
      if (appState.calMonth < 0) {
        appState.calMonth = 11;
        appState.calYear--;
      }
      renderCalendarPage();
      refreshIcons();
    });
    document.getElementById('cal-next').addEventListener('click', () => {
      appState.calMonth++;
      if (appState.calMonth > 11) {
        appState.calMonth = 0;
        appState.calYear++;
      }
      renderCalendarPage();
      refreshIcons();
    });
    document.getElementById('cal-today').addEventListener('click', () => {
      const now = new Date();
      appState.calMonth = now.getMonth();
      appState.calYear = now.getFullYear();
      renderCalendarPage();
      refreshIcons();
    });
    document.getElementById('add-cal-event-btn').addEventListener('click', () => openCalendarEventModal());
    container.querySelectorAll('[data-del-cal]').forEach((b) =>
      b.addEventListener('click', () => {
        appState.data.calendarEvents = appState.data.calendarEvents.filter((e) => e.id !== b.dataset.delCal);
        saveState();
        renderCalendarPage();
        refreshIcons();
        showToast('Event removed');
      })
    );
  }

  function openCalendarEventModal() {
    openModal(
      'Add Calendar Event',
      `<form id="cal-modal-form">
        <div class="form-group"><label for="cal-title">Event Title</label><input type="text" id="cal-title" placeholder="e.g., DBMS Viva Exam" required /></div>
        <div class="form-row-2">
          <div class="form-group"><label for="cal-date">Date</label><input type="date" id="cal-date" value="${addDaysISO(3)}" required /></div>
          <div class="form-group">
            <label for="cal-type">Type</label>
            <select id="cal-type">
              <option value="Exam">Exam</option>
              <option value="Event">College Event</option>
              <option value="Deadline">Assignment Deadline</option>
            </select>
          </div>
        </div>
        <div class="form-group"><label for="cal-notes">Notes / Venue</label><input type="text" id="cal-notes" placeholder="Room 104 · Bring ID" /></div>
        <button type="submit" class="btn btn-primary btn-full">Add to Calendar</button>
      </form>`,
      (body) => {
        body.querySelector('#cal-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#cal-title').value.trim();
          if (!title) return;
          appState.data.calendarEvents.push({
            id: uid('cal'),
            title,
            date: body.querySelector('#cal-date').value,
            type: body.querySelector('#cal-type').value,
            notes: body.querySelector('#cal-notes').value.trim()
          });
          saveState();
          closeModal();
          renderCurrentPage();
          showToast('Added to calendar', 'success');
        });
      }
    );
  }

  // ------------------------------------------------------------------------
  // 16. PAGE 8: ATTENDANCE MANAGEMENT + CALCULATOR
  // ------------------------------------------------------------------------
  function renderAttendancePage() {
    const container = document.getElementById('page-attendance');
    const subs = appState.data.subjects;
    const overall = calcOverallAttendance();
    const lowSubjects = subs.filter((s) => s.totalClasses > 0 && (s.presentClasses / s.totalClasses) * 100 < 75);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Attendance Tracker</h1>
          <p>Monitor subject-wise percentages, stay above the 75% requirement, and log classes.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="open-att-record-btn"><i data-lucide="plus"></i> Add Attendance Record</button>
        </div>
      </div>

      <div class="demo-banner">
        <div class="demo-banner-left">
          <i data-lucide="info"></i>
          <span>Prefilled attendance counts are sample demo data. Use + Present / + Absent or Add Record to test your own numbers.</span>
        </div>
        <span class="badge badge-purple">Overall: ${overall.pct}% (${overall.present}/${overall.total})</span>
      </div>

      ${
        lowSubjects.length
          ? `<div class="att-warning" style="margin-top:0;margin-bottom:1.25rem;display:flex;align-items:center;gap:0.6rem;">
              <i data-lucide="alert-triangle" style="width:18px;height:18px;"></i>
              <span><strong>Attendance Alert (&lt;75%):</strong> ${lowSubjects.map((s) => escapeHTML(s.code)).join(', ')} currently below 75%.</span>
            </div>`
          : ''
      }

      <div class="cards-grid-3" style="margin-bottom:1.5rem;">
        ${subs
          .map((s) => {
            const total = Number(s.totalClasses) || 0;
            const present = Number(s.presentClasses) || 0;
            const absent = Math.max(0, total - present);
            const pct = total > 0 ? Math.round((present / total) * 100) : 100;
            const below = pct < 75;
            const needed = classesNeededFor75(present, total);
            const safeMiss = classesSafeToMiss(present, total);
            return `
            <article class="card att-card ${below ? 'below-threshold' : ''}">
              <div class="card-head">
                <span class="badge badge-purple">${escapeHTML(s.code)}</span>
                <span class="badge ${below ? 'badge-red' : 'badge-green'}">${pct}%</span>
              </div>
              <h4 style="margin-bottom:0.55rem;">${escapeHTML(s.name)}</h4>
              <div class="progress-track">
                <div class="progress-fill ${below ? 'red' : 'green'}" style="width:${pct}%"></div>
              </div>
              <div class="att-counts">
                <span>Total: <strong>${total}</strong></span>
                <span>Present: <strong>${present}</strong></span>
                <span>Absent: <strong>${absent}</strong></span>
              </div>
              ${
                below
                  ? `<div class="att-warning">Warning: Below 75% — attend next <strong>${needed}</strong> class${needed === 1 ? '' : 'es'} consecutively to recover.</div>`
                  : `<p class="small-text muted-text">Safe zone: you can miss up to <strong>${safeMiss}</strong> class${safeMiss === 1 ? '' : 'es'} and stay ≥ 75%.</p>`
              }
              <div style="display:flex;gap:0.5rem;margin-top:0.9rem;">
                <button type="button" class="btn btn-soft btn-sm" style="flex:1;" data-mark-att="${s.id}" data-kind="present">+ Present</button>
                <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-mark-att="${s.id}" data-kind="absent">+ Absent</button>
              </div>
            </article>`;
          })
          .join('')}
      </div>

      <!-- Attendance Calculator -->
      <div class="card">
        <div class="card-head">
          <span class="card-title"><i data-lucide="calculator"></i> Interactive Attendance Calculator</span>
          <span class="badge badge-neutral">75% Rule Planner</span>
        </div>
        <div class="form-row-2" style="grid-template-columns: repeat(3, 1fr);">
          <div class="form-group">
            <label for="calc-present">Present Classes</label>
            <input type="number" id="calc-present" min="0" value="${subs[1]?.presentClasses ?? 20}" />
          </div>
          <div class="form-group">
            <label for="calc-total">Total Classes</label>
            <input type="number" id="calc-total" min="1" value="${subs[1]?.totalClasses ?? 28}" />
          </div>
          <div class="form-group">
            <label for="calc-target">Target %</label>
            <input type="number" id="calc-target" min="50" max="95" value="75" />
          </div>
        </div>
        <div id="calc-output" class="demo-notice" style="margin-bottom:0;"></div>
      </div>
    `;

    document.getElementById('open-att-record-btn').addEventListener('click', () => openAttendanceRecordModal());

    container.querySelectorAll('[data-mark-att]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = getSubject(btn.dataset.markAtt);
        if (!sub) return;
        sub.totalClasses++;
        if (btn.dataset.kind === 'present') sub.presentClasses++;
        saveState();
        renderAttendancePage();
        refreshIcons();
        showToast(`${sub.code}: marked ${btn.dataset.kind}`, 'success');
      });
    });

    const pInp = document.getElementById('calc-present');
    const tInp = document.getElementById('calc-total');
    const targetInp = document.getElementById('calc-target');
    const outEl = document.getElementById('calc-output');

    function updateCalc() {
      const p = Math.max(0, Number(pInp.value) || 0);
      const t = Math.max(1, Number(tInp.value) || 1);
      const tgt = Math.min(99, Math.max(1, Number(targetInp.value) || 75)) / 100;
      const clampedP = Math.min(p, t);
      const curPct = ((clampedP / t) * 100).toFixed(1);

      if (clampedP / t >= tgt) {
        const canMiss = Math.floor((clampedP - tgt * t) / tgt);
        outEl.innerHTML = `<i data-lucide="check-circle-2"></i><span>Current: <strong>${curPct}%</strong>. You are in the safe zone and can miss up to <strong>${canMiss}</strong> upcoming class${canMiss === 1 ? '' : 'es'} while staying above ${Math.round(tgt * 100)}%.</span>`;
      } else {
        const need = Math.ceil((tgt * t - clampedP) / (1 - tgt));
        outEl.innerHTML = `<i data-lucide="alert-circle"></i><span>Current: <strong>${curPct}%</strong>. You need to attend the next <strong>${need}</strong> consecutive class${need === 1 ? '' : 'es'} to reach ${Math.round(tgt * 100)}%.</span>`;
      }
      refreshIcons();
    }
    [pInp, tInp, targetInp].forEach((el) => el.addEventListener('input', updateCalc));
    updateCalc();
  }

  function openAttendanceRecordModal() {
    openModal(
      'Log Attendance Record',
      `<form id="att-record-form">
        <div class="form-group">
          <label for="att-sub-select">Subject</label>
          <select id="att-sub-select">
            ${appState.data.subjects.map((s) => `<option value="${s.id}">${escapeHTML(s.code)} · ${escapeHTML(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label for="att-add-present">Classes Attended (+)</label><input type="number" id="att-add-present" min="0" value="1" required /></div>
          <div class="form-group"><label for="att-add-total">Total Classes Held (+)</label><input type="number" id="att-add-total" min="1" value="1" required /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Save Record</button>
      </form>`,
      (body) => {
        body.querySelector('#att-record-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const sub = getSubject(body.querySelector('#att-sub-select').value);
          const addTotal = Math.max(1, Number(body.querySelector('#att-add-total').value) || 1);
          const addPres = Math.min(addTotal, Math.max(0, Number(body.querySelector('#att-add-present').value) || 0));
          if (!sub) return;
          sub.totalClasses += addTotal;
          sub.presentClasses += addPres;
          saveState();
          closeModal();
          renderCurrentPage();
          showToast(`Updated attendance for ${sub.code}`, 'success');
        });
      }
    );
  }

  // ------------------------------------------------------------------------
  // 17. PAGE 9: RESOURCES LIBRARY
  // ------------------------------------------------------------------------
  function renderResourcesPage() {
    const container = document.getElementById('page-resources');
    const categories = ['All', 'Notes', 'Previous Year Papers', 'Assignments', 'Lab Manuals', 'E-books', 'Reference Materials'];
    const q = appState.resourceSearch.trim().toLowerCase();

    const filtered = appState.data.resources.filter((r) => {
      const mCat = appState.resourceCategory === 'All' || r.category === appState.resourceCategory;
      const mSearch = !q || r.title.toLowerCase().includes(q) || r.subject.toLowerCase().includes(q);
      return mCat && mSearch;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Resources Library</h1>
          <p>Sample study notes, lab manuals, formula sheets, and previous year question papers.</p>
        </div>
      </div>

      <div class="filter-bar">
        <div class="search-inline">
          <input type="search" id="res-search-input" value="${escapeHTML(appState.resourceSearch)}" placeholder="Search by title or course code..." aria-label="Search resources" />
        </div>
        <div class="folder-pills">
          ${categories
            .map(
              (c) => `<button type="button" class="filter-pill ${appState.resourceCategory === c ? 'active' : ''}" data-res-cat="${escapeHTML(c)}">${escapeHTML(c)}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="cards-grid-3">
        ${
          filtered.length
            ? filtered
                .map(
                  (r) => `
            <article class="card card-hover" style="display:flex;flex-direction:column;gap:0.65rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="badge badge-purple">${escapeHTML(r.category)}</span>
                <span class="badge badge-neutral">${escapeHTML(r.subject)} · ${escapeHTML(r.format)}</span>
              </div>
              <h4>${escapeHTML(r.title)}</h4>
              <p class="small-text muted-text" style="flex:1;">${escapeHTML(r.description)}</p>
              <div style="display:flex;gap:0.5rem;padding-top:0.5rem;border-top:1px solid var(--border);">
                <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-preview-res="${r.id}"><i data-lucide="eye"></i> Preview</button>
                <a class="btn btn-primary btn-sm" style="flex:1;" href="${escapeHTML(r.filePath)}" download><i data-lucide="download"></i> Download (${escapeHTML(r.size)})</a>
              </div>
            </article>`
                )
                .join('')
            : `<div class="empty-state" style="grid-column:1/-1;"><p>No resources match this filter.</p></div>`
        }
      </div>
    `;

    document.getElementById('res-search-input').addEventListener('input', (e) => {
      appState.resourceSearch = e.target.value;
      renderResourcesPage();
      refreshIcons();
      const inp = document.getElementById('res-search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    container.querySelectorAll('[data-res-cat]').forEach((b) =>
      b.addEventListener('click', () => {
        appState.resourceCategory = b.dataset.resCat;
        renderResourcesPage();
        refreshIcons();
      })
    );

    container.querySelectorAll('[data-preview-res]').forEach((b) =>
      b.addEventListener('click', () => {
        const res = appState.data.resources.find((x) => x.id === b.dataset.previewRes);
        if (!res) return;
        openModal(
          res.title,
          `<p class="muted-text small-text" style="margin-bottom:0.85rem;">${escapeHTML(res.category)} · ${escapeHTML(res.subject)} · Sample Demo File</p>
           <div id="res-preview-content" style="background:var(--bg-elevated);border:1px solid var(--border);border-radius:12px;padding:1rem;max-height:320px;overflow:auto;white-space:pre-wrap;font-size:0.85rem;">Loading preview...</div>
           <div style="margin-top:1rem;display:flex;justify-content:flex-end;">
             <a href="${escapeHTML(res.filePath)}" download class="btn btn-primary btn-sm"><i data-lucide="download"></i> Download Sample File</a>
           </div>`,
          (body) => {
            const target = body.querySelector('#res-preview-content');
            const fallbackPreviews = {
              res_1: '# Data Structures & Algorithms — Quick Revision Sheet\n- Array Access: O(1) | Binary Search: O(log n)\n- Merge Sort / Quick Sort (avg): O(n log n)\n- BFS / DFS: O(V + E) | Dijkstra (Min-Heap): O((V + E) log V)\n\nCore Patterns: Two Pointers, Sliding Window, Monotonic Stack, Fast/Slow Pointers, Dynamic Programming.',
              res_2: '# Operating Systems — Process Scheduling Notes\n- Turnaround Time = Completion - Arrival\n- Waiting Time = Turnaround - Burst\nAlgorithms: FCFS, SJF (optimal avg waiting), Round Robin (time quantum q), Priority Scheduling (aging prevents starvation).',
              res_3: 'PREVIOUS YEAR QUESTION PAPER — CS301 DATA STRUCTURES\nSection A: Merge vs Quick Sort, Infix to Postfix, AVL Rotations.\nSection B: Dijkstra trace on 5-node graph, B-Trees.\nSection C: Cycle removal in O(n), 0/1 Knapsack DP.',
              res_4: '# DBMS & SQL Cheatsheet\nNormalization: 1NF (atomic) -> 2NF (no partial dep) -> 3NF (no transitive dep) -> BCNF.\nACID: Atomicity, Consistency, Isolation, Durability.',
              res_5: 'DIGITAL LOGIC & SYSTEMS LAB MANUAL\nExperiment 01: Logic Gates & Half Adder\nSum = A XOR B | Carry = A AND B.',
              res_6: 'CALCULUS & LINEAR ALGEBRA FORMULA SHEET\nDerivatives, Integration by Parts, Eigenvalue Equation (A*v = lambda*v), Trace & Determinant.',
              res_7: '# Computer Networks — OSI 7-Layer Reference\n7. Application 6. Presentation 5. Session 4. Transport 3. Network 2. Data Link 1. Physical.\nTCP 3-Way Handshake: SYN -> SYN-ACK -> ACK.'
            };
            fetch(res.filePath)
              .then((resp) => (resp.ok ? resp.text() : Promise.reject()))
              .then((txt) => {
                target.textContent = txt;
              })
              .catch(() => {
                target.textContent = fallbackPreviews[res.id] || `${res.title}\n\n${res.description}`;
              });
          }
        );
      })
    );
  }

  // ------------------------------------------------------------------------
  // 18. PAGE 10: COLLEGE EVENTS & CLUBS
  // ------------------------------------------------------------------------
  function renderEventsPage() {
    const container = document.getElementById('page-events');
    const tabs = ['All', 'Technical Workshops', 'Hackathons', 'Cultural Festivals', 'Coding Competitions', 'Clubs'];
    const events = appState.data.events.filter((ev) => appState.eventCategory === 'All' || ev.category === appState.eventCategory);
    const showClubs = appState.eventCategory === 'All' || appState.eventCategory === 'Clubs';

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>College Events &amp; Clubs</h1>
          <p>Discover campus workshops, hackathons, festivals, and student organizations.</p>
        </div>
      </div>

      <div class="demo-banner">
        <div class="demo-banner-left">
          <i data-lucide="sparkles"></i>
          <span>Sample campus events and club listings for demonstration. Registrations save locally in your browser.</span>
        </div>
      </div>

      <div class="folder-pills" style="margin-bottom:1.25rem;">
        ${tabs
          .map(
            (t) => `<button type="button" class="filter-pill ${appState.eventCategory === t ? 'active' : ''}" data-ev-cat="${escapeHTML(t)}">${escapeHTML(t)}</button>`
          )
          .join('')}
      </div>

      ${
        events.length
          ? `<div class="cards-grid-2" style="margin-bottom:1.5rem;">
              ${events
                .map((ev) => {
                  const isReg = appState.data.registeredEvents.includes(ev.id);
                  return `
                  <article class="card card-hover event-card">
                    <div class="event-cover photo-fallback">
                      <img src="${escapeHTML(ev.image)}" alt="${escapeHTML(ev.title)}" loading="lazy" />
                    </div>
                    <div class="event-body">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                        <span class="badge badge-purple">${escapeHTML(ev.category)}</span>
                        <span class="small-text muted-text">${escapeHTML(ev.date)}</span>
                      </div>
                      <h3>${escapeHTML(ev.title)}</h3>
                      <p class="small-text muted-text">${escapeHTML(ev.venue)} · ${escapeHTML(ev.organizer)}</p>
                      <p class="small-text">${escapeHTML(ev.description)}</p>
                      <div class="event-foot">
                        <button type="button" class="btn btn-secondary btn-sm" data-ev-info="${ev.id}">Details</button>
                        <button type="button" class="btn ${isReg ? 'btn-soft' : 'btn-primary'} btn-sm" data-ev-reg="${ev.id}">
                          ${isReg ? 'Registered (Demo) ✓' : 'Register (Demo)'}
                        </button>
                      </div>
                    </div>
                  </article>`;
                })
                .join('')}
            </div>`
          : ''
      }

      ${
        showClubs
          ? `<div class="card">
              <div class="card-head"><span class="card-title"><i data-lucide="users"></i> Campus Clubs (Sample Directory)</span></div>
              <div class="cards-grid-3">
                ${appState.data.clubs
                  .map((c) => {
                    const joined = appState.data.joinedClubs.includes(c.id);
                    return `
                    <div class="card" style="background:var(--bg-elevated);display:flex;flex-direction:column;gap:0.55rem;">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong>${escapeHTML(c.name)}</strong>
                        <span class="badge badge-green">${escapeHTML(c.members)}</span>
                      </div>
                      <p class="small-text muted-text">${escapeHTML(c.schedule)}</p>
                      <p class="small-text" style="flex:1;">${escapeHTML(c.description)}</p>
                      <button type="button" class="btn ${joined ? 'btn-soft' : 'btn-secondary'} btn-sm" data-club-join="${c.id}">
                        ${joined ? 'Joined Club ✓' : 'Join Club (Demo)'}
                      </button>
                    </div>`;
                  })
                  .join('')}
              </div>
            </div>`
          : ''
      }
    `;

    container.querySelectorAll('[data-ev-cat]').forEach((b) =>
      b.addEventListener('click', () => {
        appState.eventCategory = b.dataset.evCat;
        renderEventsPage();
        refreshIcons();
      })
    );

    container.querySelectorAll('[data-ev-reg]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.evReg;
        const arr = appState.data.registeredEvents;
        const idx = arr.indexOf(id);
        if (idx >= 0) {
          arr.splice(idx, 1);
          showToast('Cancelled demo registration');
        } else {
          arr.push(id);
          showToast('Registered for demo event!', 'success');
        }
        saveState();
        renderEventsPage();
        refreshIcons();
      })
    );

    container.querySelectorAll('[data-ev-info]').forEach((b) =>
      b.addEventListener('click', () => {
        const ev = appState.data.events.find((e) => e.id === b.dataset.evInfo);
        if (!ev) return;
        openModal(
          ev.title,
          `<span class="badge badge-purple" style="margin-bottom:0.75rem;">${escapeHTML(ev.category)} · Sample Event</span>
           <p style="margin-bottom:0.75rem;"><strong>When:</strong> ${escapeHTML(ev.date)}</p>
           <p style="margin-bottom:0.75rem;"><strong>Where:</strong> ${escapeHTML(ev.venue)}</p>
           <p style="margin-bottom:0.75rem;"><strong>Organizer:</strong> ${escapeHTML(ev.organizer)}</p>
           <p class="muted-text">${escapeHTML(ev.description)}</p>`
        );
      })
    );

    container.querySelectorAll('[data-club-join]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.clubJoin;
        const arr = appState.data.joinedClubs;
        const idx = arr.indexOf(id);
        if (idx >= 0) arr.splice(idx, 1);
        else arr.push(id);
        saveState();
        renderEventsPage();
        refreshIcons();
        showToast(idx >= 0 ? 'Left club' : 'Joined club (demo)!', 'success');
      })
    );
  }

  // ------------------------------------------------------------------------
  // 19. PAGE 11: FOCUS ROOM (Pomodoro Timer)
  // ------------------------------------------------------------------------
  function playFocusChime() {
    if (!appState.data?.preferences?.focusChime) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } catch {
      // Ignore if AudioContext unavailable
    }
  }

  function setFocusMode(mode) {
    pauseFocusTimer();
    const durations = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
    appState.focus.mode = mode;
    appState.focus.totalSeconds = durations[mode] || 25 * 60;
    appState.focus.secondsLeft = appState.focus.totalSeconds;
    if (appState.currentPage === 'focus') renderFocusPage();
    refreshIcons();
  }

  function startFocusTimer() {
    if (appState.focus.running) return;
    appState.focus.running = true;
    appState.focus.intervalId = setInterval(() => {
      if (appState.focus.secondsLeft > 0) {
        appState.focus.secondsLeft--;
        updateFocusDOM();
      } else {
        completeFocusCycle();
      }
    }, 1000);
    updateFocusDOM();
  }

  function pauseFocusTimer() {
    appState.focus.running = false;
    if (appState.focus.intervalId) {
      clearInterval(appState.focus.intervalId);
      appState.focus.intervalId = null;
    }
    if (appState.currentPage === 'focus') updateFocusDOM();
  }

  function resetFocusTimer() {
    setFocusMode(appState.focus.mode);
  }

  function completeFocusCycle() {
    pauseFocusTimer();
    playFocusChime();
    const mins = Math.round(appState.focus.totalSeconds / 60);
    if (appState.focus.mode === 'focus' && appState.data) {
      const dayIdx = (new Date().getDay() + 6) % 7;
      appState.data.weeklyStudyMinutes[dayIdx] = (appState.data.weeklyStudyMinutes[dayIdx] || 0) + mins;
      appState.data.focusHistory.unshift({
        id: uid('foc'),
        label: appState.focus.sessionLabel || 'Focus Session',
        durationMin: mins,
        completedAt: 'Today · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      saveState();
      showToast(`Completed ${mins}-minute focus session!`, 'success');
    } else {
      showToast('Break complete — ready for next focus block!', 'success');
    }
    appState.focus.secondsLeft = appState.focus.totalSeconds;
    if (appState.currentPage === 'focus') {
      renderFocusPage();
      refreshIcons();
    }
  }

  function updateFocusDOM() {
    const disp = document.getElementById('focus-time-display');
    const ring = document.getElementById('focus-ring-circle');
    const toggleBtn = document.getElementById('focus-start-pause');
    if (!disp || !ring) return;

    const m = String(Math.floor(appState.focus.secondsLeft / 60)).padStart(2, '0');
    const s = String(appState.focus.secondsLeft % 60).padStart(2, '0');
    disp.textContent = `${m}:${s}`;

    const r = 98;
    const c = 2 * Math.PI * r;
    const ratio = appState.focus.secondsLeft / (appState.focus.totalSeconds || 1);
    ring.style.strokeDasharray = `${c}`;
    ring.style.strokeDashoffset = `${c * (1 - ratio)}`;

    if (toggleBtn) {
      toggleBtn.innerHTML = appState.focus.running
        ? `<i data-lucide="pause"></i><span>Pause</span>`
        : `<i data-lucide="play"></i><span>Start</span>`;
      refreshIcons();
    }
  }

  function renderFocusPage() {
    const container = document.getElementById('page-focus');
    const f = appState.focus;
    const goal = appState.data.preferences.dailyFocusGoal || 4;
    const todaySessions = appState.data.focusHistory.filter((h) => h.completedAt.startsWith('Today')).length;
    const goalPct = Math.min(100, Math.round((todaySessions / goal) * 100));

    const r = 98;
    const c = 2 * Math.PI * r;
    const ratio = f.secondsLeft / (f.totalSeconds || 1);
    const m = String(Math.floor(f.secondsLeft / 60)).padStart(2, '0');
    const s = String(f.secondsLeft % 60).padStart(2, '0');

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Focus Room</h1>
          <p>Calm, distraction-free Pomodoro timer synced with your weekly study tracker.</p>
        </div>
      </div>

      <div class="focus-layout">
        <div class="card focus-timer-card">
          <div class="focus-mode-tabs">
            <button type="button" class="filter-pill ${f.mode === 'focus' ? 'active' : ''}" data-focus-mode="focus">25m Focus</button>
            <button type="button" class="filter-pill ${f.mode === 'short' ? 'active' : ''}" data-focus-mode="short">5m Short Break</button>
            <button type="button" class="filter-pill ${f.mode === 'long' ? 'active' : ''}" data-focus-mode="long">15m Long Break</button>
          </div>

          <div class="timer-ring-box">
            <svg viewBox="0 0 230 230">
              <circle class="ring-bg" cx="115" cy="115" r="${r}" style="stroke-width:10;"></circle>
              <circle id="focus-ring-circle" class="ring-fg" cx="115" cy="115" r="${r}"
                style="stroke-width:10;stroke-dasharray:${c};stroke-dashoffset:${c * (1 - ratio)};"></circle>
            </svg>
            <div class="timer-ring-center">
              <div id="focus-time-display" class="timer-display">${m}:${s}</div>
              <span class="small-text muted-text">${f.mode === 'focus' ? 'Focus Session' : f.mode === 'short' ? 'Short Break' : 'Long Break'}</span>
            </div>
          </div>

          <div class="form-group" style="width:min(300px,100%);margin-bottom:1.1rem;">
            <input type="text" id="focus-label-input" value="${escapeHTML(f.sessionLabel)}" placeholder="What are you studying?" aria-label="Study session label" />
          </div>

          <div class="timer-controls">
            <button type="button" class="btn btn-primary btn-lg" id="focus-start-pause">
              <i data-lucide="${f.running ? 'pause' : 'play'}"></i>
              <span>${f.running ? 'Pause' : 'Start'}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-lg" id="focus-reset-btn">
              <i data-lucide="rotate-ccw"></i>
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:1.15rem;">
          <div class="card">
            <div class="card-head">
              <span class="card-title"><i data-lucide="target"></i> Daily Focus Goal</span>
              <span class="badge badge-purple">${todaySessions} / ${goal} sessions</span>
            </div>
            <div class="progress-track" style="margin-bottom:0.75rem;"><div class="progress-fill green" style="width:${goalPct}%"></div></div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;">
              <span class="small-text muted-text">Target sessions per day</span>
              <input type="number" id="focus-goal-input" min="1" max="12" value="${goal}" style="width:80px;" />
            </div>
          </div>

          <div class="card" style="flex:1;">
            <div class="card-head">
              <span class="card-title"><i data-lucide="history"></i> Session History</span>
              <span class="badge badge-neutral">${appState.data.focusHistory.length}</span>
            </div>
            <div class="list-stack">
              ${
                appState.data.focusHistory.length
                  ? appState.data.focusHistory
                      .slice(0, 6)
                      .map(
                        (h) => `
                  <div class="list-row">
                    <div class="list-row-main">
                      <div class="list-row-title">${escapeHTML(h.label)}</div>
                      <div class="list-row-sub">${escapeHTML(h.completedAt)}</div>
                    </div>
                    <span class="badge badge-green">${h.durationMin}m</span>
                  </div>`
                      )
                      .join('')
                  : `<p class="muted-text small-text">Complete a Pomodoro session to log it here.</p>`
              }
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-focus-mode]').forEach((b) =>
      b.addEventListener('click', () => setFocusMode(b.dataset.focusMode))
    );
    document.getElementById('focus-start-pause').addEventListener('click', () => {
      if (appState.focus.running) pauseFocusTimer();
      else startFocusTimer();
    });
    document.getElementById('focus-reset-btn').addEventListener('click', resetFocusTimer);
    document.getElementById('focus-label-input').addEventListener('input', (e) => {
      appState.focus.sessionLabel = e.target.value;
    });
    document.getElementById('focus-goal-input').addEventListener('change', (e) => {
      appState.data.preferences.dailyFocusGoal = Math.min(12, Math.max(1, Number(e.target.value) || 4));
      saveState();
      renderFocusPage();
      refreshIcons();
      showToast('Updated daily focus goal', 'success');
    });
  }

  // ------------------------------------------------------------------------
  // 20. PAGE 12: SETTINGS & PROFILE
  // ------------------------------------------------------------------------
  function renderSettingsPage() {
    const container = document.getElementById('page-settings');
    const p = appState.data.profile;
    const prefs = appState.data.preferences;
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const colors = ['#7667E8', '#1E6B3A', '#1D4ED8', '#B45309', '#BE185D'];
    const initials = p.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'ST';

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Settings &amp; Profile</h1>
          <p>Manage your demo student profile, appearance theme, and workspace preferences.</p>
        </div>
      </div>

      <div class="cards-grid-2">
        <form class="card" id="profile-settings-form">
          <div class="card-head"><span class="card-title"><i data-lucide="user"></i> Student Profile</span></div>

          <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1.2rem;">
            <span class="avatar-circle lg" style="background:${p.avatarColor || '#7667E8'};color:#fff;">${initials}</span>
            <div>
              <div style="font-weight:700;margin-bottom:0.35rem;">Avatar Accent Color</div>
              <div style="display:flex;gap:0.45rem;">
                ${colors
                  .map(
                    (c) => `<button type="button" data-avatar-color="${c}" style="width:24px;height:24px;border-radius:50%;border:2px solid ${
                      p.avatarColor === c ? 'var(--text-primary)' : 'transparent'
                    };background:${c};cursor:pointer;" aria-label="Choose avatar color"></button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group"><label for="set-name">Full Name</label><input type="text" id="set-name" value="${escapeHTML(p.name)}" required /></div>
            <div class="form-group"><label for="set-email">College Email</label><input type="email" id="set-email" value="${escapeHTML(p.email)}" disabled /></div>
          </div>
          <div class="form-group"><label for="set-college">College / University</label><input type="text" id="set-college" value="${escapeHTML(p.college)}" required /></div>
          <div class="form-row-2">
            <div class="form-group"><label for="set-course">Course / Major</label><input type="text" id="set-course" value="${escapeHTML(p.course)}" required /></div>
            <div class="form-group"><label for="set-sem">Semester</label><input type="text" id="set-sem" value="${escapeHTML(p.semester)}" required /></div>
          </div>
          <button type="submit" class="btn btn-primary">Save Profile Changes</button>
        </form>

        <div style="display:flex;flex-direction:column;gap:1.15rem;">
          <div class="card">
            <div class="card-head"><span class="card-title"><i data-lucide="palette"></i> Theme Settings</span></div>
            <p class="small-text muted-text" style="margin-bottom:0.85rem;">Choose between clean daylight and calm low-light mode.</p>
            <div style="display:flex;gap:0.65rem;">
              <button type="button" class="btn ${currentTheme === 'light' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="light">
                <i data-lucide="sun"></i> Light Mode
              </button>
              <button type="button" class="btn ${currentTheme === 'dark' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="dark">
                <i data-lucide="moon"></i> Dark Mode
              </button>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><span class="card-title"><i data-lucide="bell"></i> Notification Preferences</span></div>
            <div style="display:flex;flex-direction:column;gap:0.75rem;">
              <label class="checkbox-label"><input type="checkbox" id="pref-deadline" ${prefs.deadlineAlerts ? 'checked' : ''} /><span>Assignment &amp; exam deadline reminders</span></label>
              <label class="checkbox-label"><input type="checkbox" id="pref-att" ${prefs.attendanceAlerts ? 'checked' : ''} /><span>Below 75% attendance warning alerts</span></label>
              <label class="checkbox-label"><input type="checkbox" id="pref-events" ${prefs.eventUpdates ? 'checked' : ''} /><span>College events &amp; club announcements</span></label>
              <label class="checkbox-label"><input type="checkbox" id="pref-chime" ${prefs.focusChime ? 'checked' : ''} /><span>Focus Room timer completion chime</span></label>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><span class="card-title"><i data-lucide="sliders"></i> Session &amp; Demo Data</span></div>
            <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" id="reset-demo-btn"><i data-lucide="rotate-ccw"></i> Reset Demo Data</button>
              <button type="button" class="btn btn-danger-soft" id="settings-logout-btn"><i data-lucide="log-out"></i> Logout</button>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-avatar-color]').forEach((b) =>
      b.addEventListener('click', () => {
        p.avatarColor = b.dataset.avatarColor;
        saveState();
        updateChromeUser();
        renderSettingsPage();
        refreshIcons();
      })
    );

    document.getElementById('profile-settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      p.name = document.getElementById('set-name').value.trim() || p.name;
      p.college = document.getElementById('set-college').value.trim() || p.college;
      p.course = document.getElementById('set-course').value.trim() || p.course;
      p.semester = document.getElementById('set-sem').value.trim() || p.semester;
      saveState();
      updateChromeUser();
      showToast('Profile saved to LocalStorage', 'success');
    });

    container.querySelectorAll('[data-set-theme]').forEach((b) =>
      b.addEventListener('click', () => {
        applyTheme(b.dataset.setTheme);
        renderSettingsPage();
        refreshIcons();
      })
    );

    ['pref-deadline', 'pref-att', 'pref-events', 'pref-chime'].forEach((id) => {
      document.getElementById(id).addEventListener('change', () => {
        prefs.deadlineAlerts = document.getElementById('pref-deadline').checked;
        prefs.attendanceAlerts = document.getElementById('pref-att').checked;
        prefs.eventUpdates = document.getElementById('pref-events').checked;
        prefs.focusChime = document.getElementById('pref-chime').checked;
        saveState();
        showToast('Preferences saved');
      });
    });

    document.getElementById('reset-demo-btn').addEventListener('click', () => {
      appState.data = createDefaultWorkspace({ name: p.name, email: p.email });
      saveState();
      updateChromeUser();
      renderSettingsPage();
      refreshIcons();
      showToast('Demo workspace restored to defaults', 'success');
    });

    document.getElementById('settings-logout-btn').addEventListener('click', logoutUser);
  }

  // ------------------------------------------------------------------------
  // 21. BOOTSTRAP & EVENT WIRING
  // ------------------------------------------------------------------------
  function init() {
    // 1. Restore Theme
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(savedTheme);
    ensureDemoUserExists();

    // 2. Landing Showcase & Scroll Reveal
    renderShowcase('notes');
    initRevealObserver();

    // 3. Global Theme Toggles
    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => btn.addEventListener('click', toggleTheme));

    // 4. Landing Navigation & CTAs
    document.getElementById('landing-menu-btn')?.addEventListener('click', () => {
      const links = document.getElementById('landing-nav-links');
      const open = links.classList.toggle('open');
      document.getElementById('landing-menu-btn').setAttribute('aria-expanded', String(open));
    });
    document.querySelectorAll('#landing-nav-links a').forEach((a) =>
      a.addEventListener('click', () => document.getElementById('landing-nav-links').classList.remove('open'))
    );
    document.querySelectorAll('[data-auth-mode]').forEach((btn) =>
      btn.addEventListener('click', () => openAuthMode(btn.dataset.authMode))
    );
    document.querySelectorAll('[data-action="go-landing"]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        showRootView('landing');
      })
    );
    document.querySelectorAll('.showcase-tab').forEach((btn) =>
      btn.addEventListener('click', () => renderShowcase(btn.dataset.showcase))
    );

    // Quick instant demo launch from landing
    ['hero-demo-btn', 'cta-try-demo'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => {
        enterDashboard(DEMO_EMAIL, 'Alex Rivera', true);
        showToast('Welcome to the CampusOS Demo Workspace!', 'success');
      });
    });

    // Landing Contact Form
    document.getElementById('landing-contact-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contact-name').value.trim();
      const email = document.getElementById('contact-email').value.trim();
      const msg = document.getElementById('contact-message').value.trim();
      if (!name || !email.includes('@') || !msg) {
        showToast('Please enter your name, a valid email, and a message.', 'error');
        return;
      }
      e.target.reset();
      showToast('Demo inquiry received! Thank you for reaching out.', 'success');
    });

    // 5. Auth Forms & Password Visibility
    document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = document.getElementById(btn.dataset.togglePw);
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
      });
    });

    document.getElementById('try-demo-btn').addEventListener('click', () => {
      document.getElementById('login-email').value = DEMO_EMAIL;
      document.getElementById('login-password').value = DEMO_PASS_FOR_FILL;
      document.getElementById('login-error').classList.add('hidden');
      showToast('Demo credentials filled! Click Login to enter.', 'success');
    });

    document.getElementById('forgot-pw-btn').addEventListener('click', () => {
      openModal(
        'Demo Password Help',
        `<p style="margin-bottom:0.85rem;">CampusOS runs a frontend-only demo authentication system in your browser.</p>
         <div class="demo-notice" style="margin-bottom:1rem;"><i data-lucide="key-round"></i><span>Use the built-in demo account: <strong>demo@campusos.com</strong> / <strong>Campus@123</strong>, or create a new local demo account.</span></div>
         <button type="button" class="btn btn-primary btn-full" id="fill-from-forgot">Fill Demo Credentials</button>`,
        (body) => {
          body.querySelector('#fill-from-forgot').addEventListener('click', () => {
            document.getElementById('login-email').value = DEMO_EMAIL;
            document.getElementById('login-password').value = DEMO_PASS_FOR_FILL;
            closeModal();
          });
        }
      );
    });

    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim().toLowerCase();
      const pw = document.getElementById('login-password').value;
      const remember = document.getElementById('login-remember').checked;
      const errEl = document.getElementById('login-error');

      const users = ensureDemoUserExists();
      const matched = users.find((u) => u.email.toLowerCase() === email && u.passwordHash === demoHash(pw));
      if (!matched) {
        errEl.textContent = 'Invalid email or password. Try the "Try Demo Account" button below.';
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');
      enterDashboard(matched.email, matched.name, remember);
      showToast(`Signed in as ${matched.name}`, 'success');
    });

    document.getElementById('signup-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name').value.trim();
      const email = document.getElementById('signup-email').value.trim().toLowerCase();
      const pw = document.getElementById('signup-password').value;
      const confirm = document.getElementById('signup-confirm').value;
      const errEl = document.getElementById('signup-error');

      if (!name || !email.includes('@')) {
        errEl.textContent = 'Please enter your full name and a valid college email.';
        errEl.classList.remove('hidden');
        return;
      }
      if (pw.length < 6) {
        errEl.textContent = 'Password must be at least 6 characters.';
        errEl.classList.remove('hidden');
        return;
      }
      if (pw !== confirm) {
        errEl.textContent = 'Passwords do not match.';
        errEl.classList.remove('hidden');
        return;
      }

      const users = ensureDemoUserExists();
      if (users.some((u) => u.email.toLowerCase() === email)) {
        errEl.textContent = 'An account with this email already exists. Please login instead.';
        errEl.classList.remove('hidden');
        return;
      }

      users.push({ name, email, passwordHash: demoHash(pw) });
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      errEl.classList.add('hidden');
      enterDashboard(email, name, true);
      showToast('Demo student account created!', 'success');
    });

    // 6. App Shell Navigation & Controls
    document.querySelectorAll('[data-nav]').forEach((btn) =>
      btn.addEventListener('click', () => navigateAppPage(btn.dataset.nav))
    );

    document.getElementById('sidebar-collapse-btn')?.addEventListener('click', () => {
      document.getElementById('app-sidebar').classList.toggle('collapsed');
    });

    document.getElementById('mobile-sidebar-btn')?.addEventListener('click', () => {
      document.getElementById('app-sidebar').classList.add('open');
      document.getElementById('sidebar-backdrop').classList.remove('hidden');
    });

    document.getElementById('sidebar-backdrop')?.addEventListener('click', () => {
      document.getElementById('app-sidebar').classList.remove('open');
      document.getElementById('sidebar-backdrop').classList.add('hidden');
    });

    document.getElementById('logout-btn')?.addEventListener('click', logoutUser);

    // Dropdowns (Quick Add & Notifications)
    const quickMenu = document.getElementById('quick-add-menu');
    const notifMenu = document.getElementById('notif-menu');

    document.getElementById('quick-add-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifMenu.classList.add('hidden');
      quickMenu.classList.toggle('hidden');
    });

    document.getElementById('notif-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      quickMenu.classList.add('hidden');
      notifMenu.classList.toggle('hidden');
    });

    document.getElementById('mark-notifs-read')?.addEventListener('click', () => {
      appState.data.notifications.forEach((n) => (n.unread = false));
      saveState();
      renderNotifications();
    });

    document.querySelectorAll('[data-quick-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quickMenu.classList.add('hidden');
        const act = btn.dataset.quickAction;
        if (act === 'note') {
          createNewNote();
          navigateAppPage('notes');
        }
        if (act === 'task') openTaskModal();
        if (act === 'event') openCalendarEventModal();
        if (act === 'attendance') openAttendanceRecordModal();
      });
    });

    // Global Search
    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    searchInput?.addEventListener('input', (e) => runGlobalSearch(e.target.value));
    searchResults?.addEventListener('click', (e) => {
      const item = e.target.closest('[data-jump-page]');
      if (!item) return;
      if (item.dataset.jumpId) appState.selectedNoteId = item.dataset.jumpId;
      searchInput.value = '';
      searchResults.classList.add('hidden');
      navigateAppPage(item.dataset.jumpPage);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.dropdown-wrap')) {
        quickMenu?.classList.add('hidden');
        notifMenu?.classList.add('hidden');
      }
      if (!e.target.closest('#global-search-wrap')) {
        searchResults?.classList.add('hidden');
      }
    });

    // Modal Close
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    // Graceful image fallback so broken network images never show ugly icons
    document.addEventListener(
      'error',
      (e) => {
        if (e.target && e.target.tagName === 'IMG') {
          e.target.style.opacity = '0';
        }
      },
      true
    );

    // 7. Auto-restore Session if Remembered
    const rawSession = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (rawSession) {
      try {
        const s = JSON.parse(rawSession);
        if (s?.email) {
          enterDashboard(s.email, s.name || 'Student', Boolean(localStorage.getItem(SESSION_KEY)));
          return;
        }
      } catch {
        // Ignore corrupted session
      }
    }

    refreshIcons();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
