const API_URL = 'http://localhost:8080/api';

const state = {
  token: localStorage.getItem('token'),
  currentUser: null,
  turmas: [],
  alunos: [],
  notas: []
};

const elements = {
  landingScreen: document.getElementById('landingScreen'),
  goToLoginButton: document.getElementById('goToLoginButton'),
  loginScreen: document.getElementById('loginScreen'),
  studentDashboard: document.getElementById('studentDashboard'),
  professorDashboard: document.getElementById('professorDashboard'),
  loginForm: document.getElementById('loginForm'),
  username: document.getElementById('username'),
  password: document.getElementById('password'),
  studentRoleInfo: document.getElementById('studentRoleInfo'),
  studentInfoList: document.getElementById('studentInfoList'),
  studentGradesTable: document.querySelector('#studentGradesTable tbody'),
  logoutButton: document.getElementById('logoutButton'),
  logoutButtonProfessor: document.getElementById('logoutButtonProfessor'),
  tabs: document.querySelectorAll('.tab-btn'),
  tabPanels: document.querySelectorAll('.tab-panel'),
  studentForm: document.getElementById('studentForm'),
  studentTurma: document.getElementById('studentTurma'),
  professorStudentTable: document.querySelector('#professorStudentTable tbody'),
  classForm: document.getElementById('classForm'),
  classList: document.getElementById('classList'),
  gradeForm: document.getElementById('gradeForm'),
  gradeStudent: document.getElementById('gradeStudent'),
  gradeTable: document.querySelector('#gradeTable tbody'),
  pdfStudent: document.getElementById('pdfStudent'),
  generatePdfButton: document.getElementById('generatePdfButton')
};

async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Erro na requisição.');
  }

  return data;
}

function showSection(section) {
  elements.landingScreen.classList.add('hidden');
  elements.loginScreen.classList.add('hidden');
  elements.studentDashboard.classList.add('hidden');
  elements.professorDashboard.classList.add('hidden');
  section.classList.remove('hidden');
}

function renderStudentDashboard(user) {
  showSection(elements.studentDashboard);
  elements.studentRoleInfo.textContent = `Bem-vindo, ${user.name}`;

  const info = [
    ['Nome', user.name],
    ['Email', user.email],
    ['Idade', user.age],
    ['Turma', user.turma || 'Não informada']
  ];

  elements.studentInfoList.innerHTML = '';
  info.forEach(([label, value]) => {
    const li = document.createElement('li');
    li.textContent = `${label}: ${value}`;
    elements.studentInfoList.appendChild(li);
  });

  elements.studentGradesTable.innerHTML = '';
  if (!Array.isArray(user.grades) || user.grades.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="2">Nenhuma nota registrada</td>';
    elements.studentGradesTable.appendChild(row);
    return;
  }

  user.grades.forEach((grade) => {
    const row = document.createElement('tr');
    row.innerHTML = `<td>${grade.subject}</td><td>${Number(grade.value).toFixed(1)}</td>`;
    elements.studentGradesTable.appendChild(row);
  });
}

function fillTurmaSelects() {
  const options = state.turmas
    .map((turma) => `<option value="${turma.id}">${turma.nome}</option>`)
    .join('');

  elements.studentTurma.innerHTML =
    '<option value="">Selecione uma turma</option>' + options;
}

function fillStudentSelects() {
  const options = state.alunos
    .map((aluno) => `<option value="${aluno.id}">${aluno.name}</option>`)
    .join('');

  elements.gradeStudent.innerHTML =
    '<option value="">Selecione um aluno</option>' + options;
  elements.pdfStudent.innerHTML =
    '<option value="">Selecione um aluno</option>' + options;
}

function renderProfessorStudents() {
  elements.professorStudentTable.innerHTML = '';

  if (state.alunos.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="5">Nenhum aluno cadastrado</td>';
    elements.professorStudentTable.appendChild(row);
    return;
  }

  state.alunos.forEach((aluno) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${aluno.name}</td>
      <td>${aluno.turma || '-'}</td>
      <td>${aluno.email}</td>
      <td>${aluno.totalNotas || 0}</td>
      <td><button class="action-btn" data-delete-aluno-id="${aluno.id}">Excluir</button></td>
    `;
    elements.professorStudentTable.appendChild(row);
  });
}

function renderTurmas() {
  elements.classList.innerHTML = '';

  if (state.turmas.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Nenhuma turma cadastrada';
    elements.classList.appendChild(li);
    return;
  }

  state.turmas.forEach((turma) => {
    const li = document.createElement('li');
    li.className = 'class-list-item';
    li.innerHTML = `
      <span>${turma.nome}${turma.descricao ? ` — ${turma.descricao}` : ''}</span>
      <button class="action-btn" data-delete-turma-id="${turma.id}">Excluir</button>
    `;
    elements.classList.appendChild(li);
  });
}

function renderGrades() {
  elements.gradeTable.innerHTML = '';

  if (state.notas.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = '<td colspan="3">Nenhuma nota registrada</td>';
    elements.gradeTable.appendChild(row);
    return;
  }

  state.notas.forEach((nota) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${nota.alunoNome}</td>
      <td>${nota.disciplina}</td>
      <td>${Number(nota.nota).toFixed(1)}</td>
    `;
    elements.gradeTable.appendChild(row);
  });
}

async function loadProfessorData() {
  const [turmas, alunos, notas] = await Promise.all([
    apiRequest('/turmas'),
    apiRequest('/alunos'),
    apiRequest('/notas')
  ]);

  state.turmas = turmas;
  state.alunos = alunos;
  state.notas = notas;

  fillTurmaSelects();
  fillStudentSelects();
  renderProfessorStudents();
  renderTurmas();
  renderGrades();
}

async function renderProfessorDashboard() {
  showSection(elements.professorDashboard);
  elements.tabs.forEach((tab, index) => {
    tab.classList.toggle('active', index === 0);
  });
  elements.tabPanels.forEach((panel, index) => {
    panel.classList.toggle('hidden', index !== 0);
  });

  await loadProfessorData();
}

async function login(event) {
  event.preventDefault();

  try {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: elements.username.value.trim(),
        password: elements.password.value.trim()
      })
    });

    state.token = data.token;
    state.currentUser = data.user;
    localStorage.setItem('token', data.token);

    if (data.user.role === 'aluno') {
      renderStudentDashboard(data.user);
    } else {
      await renderProfessorDashboard();
    }
  } catch (error) {
    alert(error.message);
  }
}

function logout() {
  state.token = null;
  state.currentUser = null;
  localStorage.removeItem('token');
  elements.username.value = '';
  elements.password.value = '';
  showSection(elements.landingScreen);
}

function switchTab(event) {
  const targetId = event.currentTarget.dataset.target;
  if (!targetId) return;

  elements.tabs.forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.target === targetId);
  });
  elements.tabPanels.forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== targetId);
  });
}

async function handleCreateStudent(event) {
  event.preventDefault();

  try {
    await apiRequest('/alunos', {
      method: 'POST',
      body: JSON.stringify({
        nome: document.getElementById('studentName').value.trim(),
        email: document.getElementById('studentEmail').value.trim(),
        idade: Number(document.getElementById('studentAge').value),
        turmaId: Number(elements.studentTurma.value),
        username: document.getElementById('studentUsername').value.trim(),
        senha: document.getElementById('studentPassword').value
      })
    });

    elements.studentForm.reset();
    await loadProfessorData();
    alert('Aluno cadastrado com sucesso.');
  } catch (error) {
    alert(error.message);
  }
}

async function handleCreateClass(event) {
  event.preventDefault();

  try {
    await apiRequest('/turmas', {
      method: 'POST',
      body: JSON.stringify({
        nome: document.getElementById('className').value.trim(),
        descricao: document.getElementById('classDescription').value.trim()
      })
    });

    elements.classForm.reset();
    await loadProfessorData();
    alert('Turma cadastrada com sucesso.');
  } catch (error) {
    alert(error.message);
  }
}

async function handleSaveGrade(event) {
  event.preventDefault();

  try {
    await apiRequest('/notas', {
      method: 'POST',
      body: JSON.stringify({
        alunoId: Number(elements.gradeStudent.value),
        disciplina: document.getElementById('gradeSubject').value.trim(),
        nota: Number(document.getElementById('gradeValue').value)
      })
    });

    elements.gradeForm.reset();
    await loadProfessorData();
    alert('Nota salva com sucesso.');
  } catch (error) {
    alert(error.message);
  }
}

async function handleGeneratePdf() {
  const alunoId = Number(elements.pdfStudent.value);

  if (!alunoId) {
    alert('Selecione um aluno.');
    return;
  }

  try {
    const data = await apiRequest(`/alunos/${alunoId}/notas`);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('Relatório de Notas', 14, 20);
    doc.setFontSize(12);
    doc.text(`Aluno: ${data.aluno.name}`, 14, 32);
    doc.text(`Email: ${data.aluno.email}`, 14, 40);
    doc.text(`Turma: ${data.aluno.turma || 'Não informada'}`, 14, 48);

    let y = 62;
    doc.text('Disciplina', 14, y);
    doc.text('Nota', 120, y);
    y += 8;

    if (data.notas.length === 0) {
      doc.text('Nenhuma nota registrada.', 14, y);
    } else {
      data.notas.forEach((nota) => {
        doc.text(nota.disciplina, 14, y);
        doc.text(String(nota.nota), 120, y);
        y += 8;
      });
    }

    doc.save(`notas-${data.aluno.name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
  } catch (error) {
    alert(error.message);
  }
}

async function handleDeleteAluno(event) {
  const alunoId = Number(event.target.dataset.deleteAlunoId);
  if (!alunoId) return;

  if (!confirm('Deseja realmente excluir este aluno?')) return;

  try {
    await apiRequest(`/alunos/${alunoId}`, { method: 'DELETE' });
    await loadProfessorData();
    alert('Aluno excluído com sucesso.');
  } catch (error) {
    alert(error.message);
  }
}

async function handleDeleteTurma(event) {
  const turmaId = Number(event.target.dataset.deleteTurmaId);
  if (!turmaId) return;

  if (!confirm('Deseja realmente excluir esta turma?')) return;

  try {
    await apiRequest(`/turmas/${turmaId}`, { method: 'DELETE' });
    await loadProfessorData();
    alert('Turma excluída com sucesso.');
  } catch (error) {
    alert(error.message);
  }
}

async function restoreSession() {
  if (!state.token) return;

  try {
    const user = await apiRequest('/alunos/me');
    state.currentUser = user;
    renderStudentDashboard(user);
  } catch {
    try {
      await renderProfessorDashboard();
    } catch {
      localStorage.removeItem('token');
      state.token = null;
    }
  }
}

function init() {
  const goToLogin = () => showSection(elements.loginScreen);

  elements.goToLoginButton.addEventListener('click', goToLogin);
  document.querySelectorAll('.js-go-login').forEach((btn) => {
    btn.addEventListener('click', goToLogin);
  });
  elements.loginForm.addEventListener('submit', login);
  elements.logoutButton.addEventListener('click', logout);
  elements.logoutButtonProfessor.addEventListener('click', logout);
  elements.tabs.forEach((tab) => tab.addEventListener('click', switchTab));
  elements.studentForm.addEventListener('submit', handleCreateStudent);
  elements.classForm.addEventListener('submit', handleCreateClass);
  elements.gradeForm.addEventListener('submit', handleSaveGrade);
  elements.generatePdfButton.addEventListener('click', handleGeneratePdf);
  elements.professorStudentTable.addEventListener('click', handleDeleteAluno);
  elements.classList.addEventListener('click', handleDeleteTurma);

  showSection(elements.landingScreen);
  restoreSession();
}

init();
