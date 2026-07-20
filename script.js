// ==================== STATE MANAGEMENT ====================
let state = {
    sessions: JSON.parse(localStorage.getItem('edu_sessions')) || [],
    exams: JSON.parse(localStorage.getItem('edu_exams')) || []
};

function saveState() {
    localStorage.setItem('edu_sessions', JSON.stringify(state.sessions));
    localStorage.setItem('edu_exams', JSON.stringify(state.exams));
    renderAll();
}

let confirmCallback = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initActionListeners();
    renderAll();

    // Check reminders periodically without instantly opening dialog popups on load
    setInterval(checkUpcomingSessionReminders, 20000);
});

// ==================== NAVIGATION HANDLING ====================
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.tab-content');
    const pageTitle = document.getElementById('page-title');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetTab = item.getAttribute('data-tab');

            navItems.forEach(i => i.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            item.classList.add('active');
            document.getElementById(`tab-${targetTab}`).classList.add('active');
            
            // Updates Top Title Bar Text
            pageTitle.textContent = item.textContent.replace(/[^\w\s&]/g, '').trim();
        });
    });
}

// ==================== MODALS SYSTEMS ====================
function openModal(id) {
    document.getElementById(id).removeAttribute('hidden');
}

function closeModal(id) {
    document.getElementById(id).setAttribute('hidden', '');
}

function askConfirm(message, onConfirm) {
    const modal = document.getElementById('confirm-modal-overlay');
    document.getElementById('confirm-modal-message').textContent = message;
    confirmCallback = onConfirm;
    modal.removeAttribute('hidden');
}

function initActionListeners() {
    // Session Modals Trigger
    document.getElementById('btn-add-session').addEventListener('click', () => {
        document.getElementById('form-session').reset();
        document.getElementById('session-edit-id').value = '';
        document.getElementById('session-modal-title').textContent = 'Schedule Study Session';
        openModal('session-modal-overlay');
    });
    document.getElementById('btn-close-session-modal').addEventListener('click', () => closeModal('session-modal-overlay'));

    // Exam Modals Trigger
    document.getElementById('btn-add-exam').addEventListener('click', () => {
        document.getElementById('form-exam').reset();
        document.getElementById('exam-edit-id').value = '';
        document.getElementById('exam-modal-title').textContent = 'Add Exam';
        openModal('exam-modal-overlay');
    });
    document.getElementById('btn-close-exam-modal').addEventListener('click', () => closeModal('exam-modal-overlay'));

    // Global Confirm Click Catchers
    document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
        confirmCallback = null;
        closeModal('confirm-modal-overlay');
    });
    document.getElementById('btn-confirm-proceed').addEventListener('click', () => {
        if (confirmCallback) confirmCallback();
        confirmCallback = null;
        closeModal('confirm-modal-overlay');
    });

    // Form Submissions
    document.getElementById('form-session').addEventListener('submit', handleSessionSubmit);
    document.getElementById('form-exam').addEventListener('submit', handleExamSubmit);
}

// ==================== DATA MUTATIONS ====================
function handleSessionSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('session-edit-id').value;
    const subject = document.getElementById('session-subject').value.trim();
    const dateTime = document.getElementById('session-date').value;
    const duration = parseInt(document.getElementById('session-duration').value, 10);

    if (id) {
        const session = state.sessions.find(s => s.id === id);
        if (session) {
            session.subject = subject;
            session.dateTime = dateTime;
            session.duration = duration;
        }
    } else {
        state.sessions.push({
            id: 'sess_' + Date.now(),
            subject, dateTime, duration, status: 'pending'
        });
    }
    saveState();
    closeModal('session-modal-overlay');
}

function handleExamSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('exam-edit-id').value;
    const subject = document.getElementById('exam-subject').value.trim();
    const title = document.getElementById('exam-title').value.trim();
    const dateTime = document.getElementById('exam-date').value;
    const targetGrade = parseInt(document.getElementById('exam-grade').value, 10);

    if (id) {
        const exam = state.exams.find(ex => ex.id === id);
        if (exam) {
            exam.subject = subject;
            exam.title = title;
            exam.dateTime = dateTime;
            exam.targetGrade = targetGrade;
        }
    } else {
        state.exams.push({
            id: 'exam_' + Date.now(),
            subject, title, dateTime, targetGrade, status: 'pending'
        });
    }
    saveState();
    closeModal('exam-modal-overlay');
}

function toggleSessionStatus(id) {
    const session = state.sessions.find(s => s.id === id);
    if (session) {
        session.status = session.status === 'completed' ? 'pending' : 'completed';
        saveState();
    }
}

function editSession(id) {
    const session = state.sessions.find(s => s.id === id);
    if (!session) return;
    document.getElementById('session-edit-id').value = session.id;
    document.getElementById('session-subject').value = session.subject;
    document.getElementById('session-date').value = session.dateTime;
    document.getElementById('session-duration').value = session.duration;
    document.getElementById('session-modal-title').textContent = 'Edit Study Session';
    openModal('session-modal-overlay');
}

function deleteSession(id) {
    askConfirm("Are you sure you want to delete this study session?", () => {
        state.sessions = state.sessions.filter(s => s.id !== id);
        saveState();
    });
}

function editExam(id) {
    const exam = state.exams.find(e => e.id === id);
    if (!exam) return;
    document.getElementById('exam-edit-id').value = exam.id;
    document.getElementById('exam-subject').value = exam.subject;
    document.getElementById('exam-title').value = exam.title;
    document.getElementById('exam-date').value = exam.dateTime;
    document.getElementById('exam-grade').value = exam.targetGrade;
    document.getElementById('exam-modal-title').textContent = 'Edit Exam Details';
    openModal('exam-modal-overlay');
}

function deleteExam(id) {
    askConfirm("Are you sure you want to delete this exam entry?", () => {
        state.exams = state.exams.filter(e => e.id !== id);
        saveState();
    });
}

// ==================== VISUAL RENDERING ====================
function renderAll() {
    updateStatusInference();
    renderKPIs();
    renderDashboardLists();
    renderSessionsTable();
    renderExamsTable();
    renderAnalytics();
}

function updateStatusInference() {
    const now = new Date();
    state.sessions.forEach(s => {
        if (s.status === 'pending' && new Date(s.dateTime) < now) {
            s.status = 'missed';
        }
    });
}

function renderKPIs() {
    const totalMins = state.sessions.filter(s => s.status === 'completed').reduce((acc, curr) => acc + curr.duration, 0);
    document.getElementById('kpi-total-time').textContent = `${totalMins} mins`;

    document.getElementById('kpi-sessions-count').textContent = state.sessions.filter(s => s.status === 'completed').length;

    const now = new Date();
    document.getElementById('kpi-exams-count').textContent = state.exams.filter(e => new Date(e.dateTime) >= now).length;

    if (state.exams.length > 0) {
        const totalGrades = state.exams.reduce((acc, curr) => acc + curr.targetGrade, 0);
        document.getElementById('kpi-avg-grade').textContent = `${Math.round(totalGrades / state.exams.length)}%`;
    } else {
        document.getElementById('kpi-avg-grade').textContent = 'N/A';
    }
}

function renderDashboardLists() {
    const scheduleList = document.getElementById('dashboard-schedule-list');
    const distributionList = document.getElementById('dashboard-subject-distribution');
    
    const now = new Date();
    const limitDate = new Date();
    limitDate.setDate(now.getDate() + 3);

    let events = [];
    state.sessions.forEach(s => {
        let d = new Date(s.dateTime);
        if (d >= now && d <= limitDate) events.push({ label: `Study: ${s.subject}`, time: d });
    });
    state.exams.forEach(e => {
        let d = new Date(e.dateTime);
        if (d >= now && d <= limitDate) events.push({ label: `EXAM: ${e.subject}`, time: d });
    });

    events.sort((a,b) => a.time - b.time);

    if (events.length === 0) {
        scheduleList.innerHTML = '<p class="empty-state">No upcoming events found within 3 days.</p>';
    } else {
        scheduleList.innerHTML = events.map(e => `
            <div class="schedule-item">
                <span><strong>${e.label}</strong></span>
                <span>${e.time.toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'})}</span>
            </div>
        `).join('');
    }

    let subDist = {};
    state.sessions.forEach(s => { subDist[s.subject] = (subDist[s.subject] || 0) + 1; });
    const keys = Object.keys(subDist);

    if (keys.length === 0) {
        distributionList.innerHTML = '<p class="empty-state">No study history recorded.</p>';
    } else {
        distributionList.innerHTML = keys.map(k => `
            <div class="schedule-item">
                <span>${k}</span>
                <span><strong>${subDist[k]} session(s)</strong></span>
            </div>
        `).join('');
    }
}

function renderSessionsTable() {
    const body = document.getElementById('sessions-table-body');
    if (state.sessions.length === 0) {
        body.innerHTML = `<tr><td colspan="5" class="empty-state" style="text-align:center;">No scheduled study tracks yet.</td></tr>`;
        return;
    }

    body.innerHTML = state.sessions.map(s => {
        const formattedDate = new Date(s.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
        const checkText = s.status === 'completed' ? 'Undo Complete' : 'Mark Complete';

        return `
            <tr>
                <td><strong>${s.subject}</strong></td>
                <td>${formattedDate}</td>
                <td>${s.duration} mins</td>
                <td><span class="badge badge-${s.status}">${s.status}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="toggleSessionStatus('${s.id}')">${checkText}</button>
                    <button class="btn btn-secondary btn-sm" onclick="editSession('${s.id}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteSession('${s.id}')">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

function renderExamsTable() {
    const body = document.getElementById('exams-table-body');
    if (state.exams.length === 0) {
        body.innerHTML = `<tr><td colspan="6" class="empty-state" style="text-align:center;">No tests or exams added yet.</td></tr>`;
        return;
    }

    body.innerHTML = state.exams.map(e => {
        const formattedDate = new Date(e.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
        const isPast = new Date(e.dateTime) < new Date();
        const statusText = isPast ? 'Completed' : 'Upcoming';
        const badgeClass = isPast ? 'badge-completed' : 'badge-pending';

        return `
            <tr>
                <td><strong>${e.subject}</strong></td>
                <td>${e.title}</td>
                <td>${formattedDate}</td>
                <td>${e.targetGrade}%</td>
                <td><span class="badge ${badgeClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="editExam('${e.id}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteExam('${e.id}')">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

function renderAnalytics() {
    const container = document.getElementById('analytics-subject-bars');
    let timeDist = {};
    state.sessions.filter(s => s.status === 'completed').forEach(s => {
        timeDist[s.subject] = (timeDist[s.subject] || 0) + s.duration;
    });

    const subjects = Object.keys(timeDist);
    const totalMins = Object.values(timeDist).reduce((a,b)=>a+b, 0);

    if (subjects.length === 0) {
        container.innerHTML = '<p class="empty-state">Complete study sessions to generate graph tracks.</p>';
    } else {
        container.innerHTML = subjects.map(sub => {
            const pct = totalMins > 0 ? Math.round((timeDist[sub] / totalMins) * 100) : 0;
            return `
                <div class="chart-bar-row">
                    <span class="chart-label">${sub}</span>
                    <div class="chart-track"><div class="chart-fill" style="width: ${pct}%"></div></div>
                    <span class="chart-val">${timeDist[sub]}m (${pct}%)</span>
                </div>
            `;
        }).join('');
    }

    const totalSessions = state.sessions.length;
    if (totalSessions > 0) {
        const compPct = Math.round((state.sessions.filter(s=>s.status === 'completed').length / totalSessions) * 100);
        const missPct = Math.round((state.sessions.filter(s=>s.status === 'missed').length / totalSessions) * 100);
        document.getElementById('analytic-completed-pct').textContent = `${compPct}%`;
        document.getElementById('analytic-missed-pct').textContent = `${missPct}%`;
    } else {
        document.getElementById('analytic-completed-pct').textContent = `0%`;
        document.getElementById('analytic-missed-pct').textContent = `0%`;
    }
}

function checkUpcomingSessionReminders() {
    const now = new Date();
    state.sessions.forEach(s => {
        const sessionTime = new Date(s.dateTime);
        const diffMs = sessionTime - now;
        if (s.status === 'pending' && diffMs > 0 && diffMs <= 300000 && !s.alerted) {
            s.alerted = true;
            alert(`Reminder: Your scheduled study session for "${s.subject}" begins in less than 5 minutes!`);
        }
    });
}