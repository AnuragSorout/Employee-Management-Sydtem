// =======================================================
// DATA SEEDING & CONSTANTS
// =======================================================
const COLORS = ['#2563eb','#7c3aed','#16a34a','#d97706','#dc2626','#0891b2','#c026d3'];
const gc = i => COLORS[i % COLORS.length];
const initials = n => n.split(' ').map(p=>p[0]).join('').toUpperCase().slice(0,2);

// Simple string hash utility for demonstration passwords
function hashPw(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return 'hpw_' + hash;
}

// Local Storage Core Helpers
const loadUsers = () => JSON.parse(localStorage.getItem('ems_users')) || [];
const saveUsers = (u) => localStorage.setItem('ems_users', JSON.stringify(u));
const loadEmployees = () => JSON.parse(localStorage.getItem('ems_employees')) || [];
const saveEmployees = (e) => localStorage.setItem('ems_employees', JSON.stringify(e));
const loadTasks = () => JSON.parse(localStorage.getItem('ems_tasks')) || [];
const saveTasks = (t) => localStorage.setItem('ems_tasks', JSON.stringify(t));

// Fallback Mock Mock Dataset Initialization
function seedDemoUsers() {
  let users = loadUsers();
  if (users.length === 0) {
    users = [
      { id: 'u1', name: 'System Admin', email: 'admin@acme.com', pw: hashPw('admin123'), role: 'Admin' },
      { id: 'u2', name: 'Operations Manager', email: 'manager@acme.com', pw: hashPw('manager123'), role: 'Manager' },
      { id: 'u3', name: 'Guest Observer', email: 'viewer@acme.com', pw: hashPw('viewer123'), role: 'Viewer' }
    ];
    saveUsers(users);
  }
  
  let employees = loadEmployees();
  if (employees.length === 0) {
    employees = [
      { id: 'e1', name: 'Alice Smith', email: 'alice@acme.com', dept: 'Engineering', role: 'Senior Engineer', salary: 115000, joinDate: '2022-03-15', phone: '+1-555-0142', location: 'New York', status: 'Active' },
      { id: 'e2', name: 'Bob Johnson', email: 'bob@acme.com', dept: 'Design', role: 'Product Designer', salary: 92000, joinDate: '2023-01-10', phone: '+1-555-0199', location: 'San Francisco', status: 'Active' },
      { id: 'e3', name: 'Charlie Brown', email: 'charlie@acme.com', dept: 'Marketing', role: 'Growth Specialist', salary: 78000, joinDate: '2023-06-01', phone: '+1-555-0123', location: 'Remote', status: 'On Leave' }
    ];
    saveEmployees(employees);
  }

  let tasks = loadTasks();
  if (tasks.length === 0) {
    tasks = [
      { id: 't1', title: 'Fix Auth Leak Vulnerability', desc: 'Resolve session retention token bugs.', assigneeId: 'e1', priority: 'High', due: '2026-07-10', status: 'In Progress', tags: 'security' },
      { id: 't2', title: 'Redesign Landing Hero Grid', desc: 'Revamp interactive view layouts.', assigneeId: 'e2', priority: 'Medium', due: '2026-07-22', status: 'To Do', tags: 'ui-core' }
    ];
    saveTasks(tasks);
  }
}

// Global Lifecycle Configurations
let currentUser = null;
let currentPage = 'dashboard';
let empSearch = '', empFilter = 'All', empPage = 1, empLimit = 5;
let taskSearch = '', taskFilter = 'All';
let selectedEmpId = null, selectedTaskId = null, activeSignupRole = 'Admin';

// =======================================================
// SYSTEM AUTHENTICATION ENGINE
// =======================================================
function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('show'));
  if(tab === 'signin') {
    document.querySelector('.auth-tab:nth-child(1)').classList.add('active');
    document.getElementById('form-signin').classList.add('show');
  } else {
    document.querySelector('.auth-tab:nth-child(2)').classList.add('active');
    document.getElementById('form-signup').classList.add('show');
  }
}

function togglePw(id, btn) {
  const input = document.getElementById(id);
  if(input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
  }
}

function pickRole(el, role) {
  document.querySelectorAll('.role-opt').forEach(o => o.classList.remove('chosen'));
  el.classList.add('chosen');
  activeSignupRole = role;
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}

function showAuthErr(el, txt) {
  el.textContent = txt;
  el.style.display = 'block';
}

function doSignIn() {
  const email = document.getElementById('si-email').value.trim();
  const pw = document.getElementById('si-pw').value;
  const err = document.getElementById('si-err');
  err.style.display = 'none';

  if(!email || !pw) return showAuthErr(err, 'Provide valid identifiers.');
  const users = loadUsers();
  const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.pw === hashPw(pw));
  
  if(!found) return showAuthErr(err, 'Invalid email or credentials matching recorded sets.');
  
  sessionStorage.setItem('ems_session', JSON.stringify(found));
  launchApplication(found);
}

function doSignUp() {
  const name = document.getElementById('su-name').value.trim();
  const email = document.getElementById('su-email').value.trim();
  const pw = document.getElementById('su-pw').value;
  const err = document.getElementById('su-err');
  err.style.display = 'none';

  if(!name || !email || !pw) return showAuthErr(err, 'Please complete required forms.');
  if(pw.length < 6) return showAuthErr(err, 'Password must hit minimum length bounds.');

  const users = loadUsers();
  if(users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return showAuthErr(err, 'Target registration namespace is allocated.');
  }

  const newUser = { id: 'u_' + Date.now(), name, email, pw: hashPw(pw), role: activeSignupRole };
  users.push(newUser);
  saveUsers(users);

  sessionStorage.setItem('ems_session', JSON.stringify(newUser));
  launchApplication(newUser);
  toast('🚀 Account successfully registered!');
}

function doSignOut() {
  sessionStorage.removeItem('ems_session');
  currentUser = null;
  document.getElementById('app-layout').style.display = 'none';
  document.getElementById('auth-screen').classList.add('visible');
}

// =======================================================
// SYSTEM CORE APPLICATION RUNTIME
// =======================================================
function launchApplication(user) {
  currentUser = user;
  document.getElementById('auth-screen').classList.remove('visible');
  document.getElementById('app-layout').style.display = 'flex';
  
  // Render User Context Profile Attributes
  document.getElementById('su-name').textContent = user.name;
  document.getElementById('su-role').textContent = user.role;
  
  const av = document.getElementById('su-av');
  av.textContent = initials(user.name);
  av.style.backgroundColor = gc(user.name.length);

  const pill = document.getElementById('role-pill');
  pill.textContent = user.role;
  pill.className = `role-pill stat-badge ${user.role === 'Admin' ? 'badge-red' : user.role === 'Manager' ? 'badge-blue' : 'badge-green'}`;

  // Enforce Functional Role Scopes Elements Visibilities
  if(['Admin', 'Manager'].includes(currentUser.role)) {
    document.getElementById('add-emp-btn').classList.remove('hidden');
    document.getElementById('add-task-btn').classList.remove('hidden');
  } else {
    document.getElementById('add-emp-btn').classList.add('hidden');
    document.getElementById('add-task-btn').classList.add('hidden');
  }

  navigate(currentPage);
}

// Modular UI Router Navigation Engine Flow
function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(i => {
    i.classList.toggle('active', i.getAttribute('data-page') === page);
  });
  
  document.getElementById('header-title').textContent = page.charAt(0).toUpperCase() + page.slice(1);
  const container = document.getElementById('content');

  if(page === 'dashboard') renderDashboard(container);
  else if(page === 'employees') renderEmployees(container);
  else if(page === 'tasks') renderTasks(container);
  else if(page === 'departments') renderDepartments(container);
}

function toggleUserMenu(e) {
  e.stopPropagation();
  const m = document.getElementById('user-menu');
  const arr = document.getElementById('su-arrow');
  m.classList.toggle('show');
  arr.classList.toggle('open');
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// Close overlay lists if clicking out of containers bounds
window.onclick = function(e) {
  document.getElementById('user-menu').classList.remove('show');
  document.getElementById('su-arrow').classList.remove('open');
}

// Change Password System Logic
function openChangePw(){
  ['chpw-old','chpw-new','chpw-confirm'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('chpw-err').style.display='none';
  openModal('chpw-modal');
}

function doChangePw(){
  const old = document.getElementById('chpw-old').value;
  const nw = document.getElementById('chpw-new').value;
  const conf = document.getElementById('chpw-confirm').value;
  const errEl = document.getElementById('chpw-err');
  errEl.style.display='none';

  if(!old||!nw||!conf){ showAuthErr(errEl,'Please fill in all fields.'); return; }

  const users = loadUsers();
  const idx = users.findIndex(u=>u.id===currentUser.id);
  if(idx===-1 || users[idx].pw!==hashPw(old)){
    showAuthErr(errEl,'Current password is incorrect.'); return;
  }
  if(nw.length<6){ showAuthErr(errEl,'New password must be at least 6 characters.'); return; }
  if(nw!==conf){ showAuthErr(errEl,'New passwords do not match.'); return; }

  users[idx].pw = hashPw(nw);
  saveUsers(users);
  closeModal('chpw-modal');
  toast('🔑 Password updated successfully!');
}

// =======================================================
// RENDERERS (DASHBOARD & VIEWS)
// =======================================================
function renderDashboard(target) {
  const employees = loadEmployees();
  const tasks = loadTasks();

  const totalSal = employees.reduce((acc, c) => acc + Number(c.salary || 0), 0);
  const doneTasks = tasks.filter(t => t.status === 'Done').length;

  target.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Total Staff headcount</div>
        <div class="stat-value">${employees.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Active Overhead Runrate</div>
        <div class="stat-value">$${totalSal.toLocaleString()}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Assigned Core Tasks</div>
        <div class="stat-value">${tasks.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Completed Delivery Rate</div>
        <div class="stat-value">${tasks.length ? Math.round((doneTasks/tasks.length)*100) : 0}%</div>
      </div>
    </div>
    <div class="two-col">
       <div class="card">
         <div class="card-header"><span class="card-title">Operational Segments Spread</span></div>
         <div style="padding:20px" id="dash-dept-breakdown"></div>
       </div>
       <div class="card">
         <div class="card-header"><span class="card-title">Recent Delivery Milestones</span></div>
         <div id="dash-recent-tasks"></div>
       </div>
    </div>
  `;

  // Compute Active Aggregate Counts per Department Allocation
  const depts = ['Engineering','Design','Marketing','HR','Finance','Sales'];
  const deptWrap = document.getElementById('dash-dept-breakdown');
  depts.forEach((d, i) => {
    const count = employees.filter(e => e.dept === d).length;
    const pct = employees.length ? (count / employees.length) * 100 : 0;
    deptWrap.innerHTML += `
      <div style="margin-bottom:12px">
        <div style="display:flex;justify-content:between;font-size:12.5px">
          <strong>${d}</strong><span>${count} active</span>
        </div>
        <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:${gc(i)}"></div></div>
      </div>
    `;
  });
}

function renderEmployees(target) {
  // Functional implementation logic for employee search, sorting, or pagination templates goes here.
  target.innerHTML = `<div class="card"><div class="toolbar">Employees Management View Active</div></div>`;
}

function renderTasks(target) {
  target.innerHTML = `<div class="card"><div class="toolbar">Tasks Delivery Roadmap Overview</div></div>`;
}

function renderDepartments(target) {
  target.innerHTML = `<div class="card"><div class="toolbar">Department Workspace Distributions</div></div>`;
}

// Initialize Lifecycle Bootstrap Flow Execution
(function init(){
  seedDemoUsers();
  const session = sessionStorage.getItem('ems_session');
  if(session) {
    launchApplication(JSON.parse(session));
  } else {
    document.getElementById('auth-screen').classList.add('visible');
  }
})();