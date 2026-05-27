const API_URL = 'http://localhost:8080/api';

const state = {
  token: localStorage.getItem('token'),
  currentUser: null,
  turmas: [],
  alunos: [],
  notas: [],
  disciplinas: []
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
  disciplineForm: document.getElementById('disciplineForm'),
  disciplineList: document.getElementById('disciplineList'),
  gradeForm: document.getElementById('gradeForm'),
  gradeStudent: document.getElementById('gradeStudent'),
  gradeDisciplina: document.getElementById('gradeDisciplina'),
  gradeTurmaFilter: document.getElementById('gradeTurmaFilter'),
  gradeTableHead: document.getElementById('gradeTableHead'),
  gradeTableBody: document.getElementById('gradeTableBody'),
  pdfStudent: document.getElementById('pdfStudent'),
  pdfTurma: document.getElementById('pdfTurma'),
  generatePdfButton: document.getElementById('generatePdfButton'),
  generateTurmaPdfButton: document.getElementById('generateTurmaPdfButton')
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

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};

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

  elements.pdfTurma.innerHTML =
    '<option value="">Selecione uma turma</option>' + options;

  elements.gradeTurmaFilter.innerHTML =
    '<option value="">Selecione uma turma</option>' + options;
}

function fillStudentSelects() {
  const options = state.alunos
    .map((aluno) => `<option value="${aluno.id}">${aluno.name}</option>`)
    .join('');

  elements.pdfStudent.innerHTML =
    '<option value="">Selecione um aluno</option>' + options;
}

function fillGradeStudentsByTurma() {
  const turmaId = Number(elements.gradeTurmaFilter.value);

  elements.gradeStudent.innerHTML = '<option value="">Selecione um aluno</option>';

  if (!turmaId) {
    elements.gradeStudent.disabled = true;
    return;
  }

  elements.gradeStudent.disabled = false;

  const alunosDaTurma = state.alunos.filter((aluno) => aluno.turmaId === turmaId);

  if (alunosDaTurma.length === 0) {
    elements.gradeStudent.innerHTML =
      '<option value="">Nenhum aluno nesta turma</option>';
    elements.gradeStudent.disabled = true;
    return;
  }

  alunosDaTurma.forEach((aluno) => {
    const option = document.createElement('option');
    option.value = aluno.id;
    option.textContent = aluno.name;
    elements.gradeStudent.appendChild(option);
  });
}

function handleGradeTurmaChange() {
  fillGradeStudentsByTurma();
  renderGradesMatrix();
}

function fillDisciplinaSelects() {
  const options = state.disciplinas
    .map((disciplina) => `<option value="${disciplina.nome}">${disciplina.nome}</option>`)
    .join('');

  elements.gradeDisciplina.innerHTML =
    '<option value="">Selecione uma disciplina</option>' + options;
}

function renderDisciplinas() {
  elements.disciplineList.innerHTML = '';

  if (state.disciplinas.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Nenhuma disciplina cadastrada';
    elements.disciplineList.appendChild(li);
    return;
  }

  state.disciplinas.forEach((disciplina) => {
    const li = document.createElement('li');
    li.className = 'class-list-item';
    li.innerHTML = `
      <span>${disciplina.nome}</span>
      <button class="action-btn" data-delete-disciplina-id="${disciplina.id}">Excluir</button>
    `;
    elements.disciplineList.appendChild(li);
  });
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

function renderGradesMatrix() {
  const turmaId = Number(elements.gradeTurmaFilter.value);
  elements.gradeTableHead.innerHTML = '';
  elements.gradeTableBody.innerHTML = '';

  if (!turmaId) {
    const row = document.createElement('tr');
    row.innerHTML = '<td>Selecione uma turma para visualizar a grade de notas.</td>';
    elements.gradeTableBody.appendChild(row);
    return;
  }

  const disciplinas = state.disciplinas
    .map((disciplina) => disciplina.nome)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));

  if (disciplinas.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = '<td>Cadastre disciplinas na aba Disciplinas.</td>';
    elements.gradeTableBody.appendChild(row);
    return;
  }

  const alunos = state.alunos.filter((aluno) => aluno.turmaId === turmaId);

  const headerRow = document.createElement('tr');
  headerRow.innerHTML = `
    <th>Aluno</th>
    ${disciplinas.map((disciplina) => `<th>${disciplina}</th>`).join('')}
    <th>Média</th>
  `;
  elements.gradeTableHead.appendChild(headerRow);

  if (alunos.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = `<td colspan="${disciplinas.length + 2}">Nenhum aluno nesta turma.</td>`;
    elements.gradeTableBody.appendChild(row);
    return;
  }

  const notasPorAluno = {};
  state.notas.forEach((nota) => {
    if (!notasPorAluno[nota.alunoId]) {
      notasPorAluno[nota.alunoId] = {};
    }
    notasPorAluno[nota.alunoId][nota.disciplina] = Number(nota.nota);
  });

  alunos.forEach((aluno) => {
    const notasAluno = disciplinas.map((disciplina) => notasPorAluno[aluno.id]?.[disciplina]);
    const notasValidas = notasAluno.filter(
      (nota) => nota !== null && nota !== undefined && !Number.isNaN(nota)
    );
    const media =
      notasValidas.length > 0
        ? (notasValidas.reduce((sum, nota) => sum + nota, 0) / notasValidas.length).toFixed(1)
        : '-';

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${aluno.name}</td>
      ${disciplinas
        .map((disciplina) => {
          const nota = notasPorAluno[aluno.id]?.[disciplina];
          const valor =
            nota !== null && nota !== undefined && !Number.isNaN(nota)
              ? Number(nota).toFixed(1)
              : '-';
          return `<td class="grade-cell">${valor}</td>`;
        })
        .join('')}
      <td class="grade-cell grade-media">${media}</td>
    `;
    elements.gradeTableBody.appendChild(row);
  });
}

async function loadProfessorData() {
  const [turmas, alunos, notas, disciplinas] = await Promise.all([
    apiRequest('/turmas'),
    apiRequest('/alunos'),
    apiRequest('/notas'),
    apiRequest('/disciplinas')
  ]);

  state.turmas = turmas;
  state.alunos = alunos;
  state.notas = notas;
  state.disciplinas = disciplinas;

  fillTurmaSelects();
  fillStudentSelects();
  fillDisciplinaSelects();

  if (!elements.gradeTurmaFilter.value && state.turmas.length > 0) {
    elements.gradeTurmaFilter.value = String(state.turmas[0].id);
  }

  fillGradeStudentsByTurma();
  renderProfessorStudents();
  renderTurmas();
  renderDisciplinas();
  renderGradesMatrix();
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

async function handleCreateDiscipline(event) {
  event.preventDefault();

  try {
    await apiRequest('/disciplinas', {
      method: 'POST',
      body: JSON.stringify({
        nome: document.getElementById('disciplineName').value.trim()
      })
    });

    elements.disciplineForm.reset();
    await loadProfessorData();
    alert('Disciplina cadastrada com sucesso.');
  } catch (error) {
    alert(error.message);
  }
}

async function handleSaveGrade(event) {
  event.preventDefault();

  const turmaId = Number(elements.gradeTurmaFilter.value);
  const alunoId = Number(elements.gradeStudent.value);

  if (!turmaId) {
    alert('Selecione uma turma.');
    return;
  }

  if (!alunoId) {
    alert('Selecione um aluno da turma.');
    return;
  }

  const aluno = state.alunos.find((item) => item.id === alunoId);
  if (!aluno || aluno.turmaId !== turmaId) {
    alert('O aluno selecionado não pertence a esta turma.');
    return;
  }

  if (!elements.gradeDisciplina.value) {
    alert('Selecione uma disciplina.');
    return;
  }

  try {
    await apiRequest('/notas', {
      method: 'POST',
      body: JSON.stringify({
        alunoId,
        disciplina: elements.gradeDisciplina.value,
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

function fitPdfText(doc, text, maxWidth) {
  if (doc.getTextWidth(text) <= maxWidth) return text;

  let value = text;
  while (value.length > 0 && doc.getTextWidth(`${value}...`) > maxWidth) {
    value = value.slice(0, -1);
  }

  return value ? `${value}...` : '';
}

function drawTurmaPdfTable(doc, data, startY) {
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const tableWidth = pageWidth - margin * 2;
  const nameColWidth = 52;
  const mediaColWidth = 18;
  const disciplinas = data.disciplinas;
  const gradeColWidth =
    disciplinas.length > 0
      ? (tableWidth - nameColWidth - mediaColWidth) / disciplinas.length
      : tableWidth - nameColWidth - mediaColWidth;
  const rowHeight = 9;
  const headerHeight = 10;
  let y = startY;

  const columns = [
    { label: 'Aluno', width: nameColWidth, align: 'left' },
    ...(disciplinas.length > 0
      ? disciplinas.map((disciplina) => ({
          label: disciplina,
          width: gradeColWidth,
          align: 'center'
        }))
      : [{ label: 'Disciplinas / Períodos', width: gradeColWidth, align: 'center' }]),
    { label: 'Média', width: mediaColWidth, align: 'center' }
  ];

  function drawHeader() {
    let x = margin;

    doc.setFillColor(37, 99, 235);
    doc.setDrawColor(30, 64, 175);
    doc.setLineWidth(0.3);
    doc.rect(x, y, tableWidth, headerHeight, 'FD');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);

    columns.forEach((column) => {
      const text = fitPdfText(doc, column.label, column.width - 4);
      const textX =
        column.align === 'center'
          ? x + column.width / 2 - doc.getTextWidth(text) / 2
          : x + 3;
      doc.text(text, textX, y + 6.5);
      x += column.width;
    });

    y += headerHeight;
  }

  function drawRow(aluno, index) {
    if (y + rowHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      drawHeader();
    }

    let x = margin;
    const fillColor = index % 2 === 0 ? [248, 250, 252] : [255, 255, 255];
    const notas = disciplinas
      .map((disciplina) => aluno.notas[disciplina])
      .filter((nota) => nota !== null && nota !== undefined);
    const media =
      notas.length > 0
        ? (notas.reduce((sum, nota) => sum + nota, 0) / notas.length).toFixed(1)
        : '-';

    doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
    doc.setDrawColor(203, 213, 225);
    doc.rect(x, y, tableWidth, rowHeight, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);

    const rowValues = [
      { value: aluno.nome, align: 'left' },
      ...(disciplinas.length > 0
        ? disciplinas.map((disciplina) => ({
            value:
              aluno.notas[disciplina] !== null && aluno.notas[disciplina] !== undefined
                ? Number(aluno.notas[disciplina]).toFixed(1)
                : '-',
            align: 'center'
          }))
        : [{ value: 'Sem notas', align: 'center' }]),
      { value: media, align: 'center' }
    ];

    rowValues.forEach((cell, cellIndex) => {
      const column = columns[cellIndex];
      const text = fitPdfText(doc, String(cell.value), column.width - 4);
      const textX =
        cell.align === 'center'
          ? x + column.width / 2 - doc.getTextWidth(text) / 2
          : x + 3;
      doc.text(text, textX, y + 6);
      x += column.width;
    });

    y += rowHeight;
  }

  drawHeader();

  if (data.alunos.length === 0) {
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.text('Nenhum aluno cadastrado nesta turma.', margin, y + 8);
    return;
  }

  data.alunos.forEach((aluno, index) => drawRow(aluno, index));
}

async function handleGenerateTurmaPdf() {
  const turmaId = Number(elements.pdfTurma.value);

  if (!turmaId) {
    alert('Selecione uma turma.');
    return;
  }

  try {
    const data = await apiRequest(`/turmas/${turmaId}/notas`);

    if (!data?.turma) {
      throw new Error('Não foi possível carregar os dados da turma.');
    }

    const { jsPDF } = window.jspdf;
    const useLandscape = data.disciplinas.length > 2;
    const doc = new jsPDF({
      orientation: useLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const generatedAt = new Date().toLocaleDateString('pt-BR');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text('Boletim da Turma', 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(51, 65, 85);
    doc.text(`Turma: ${data.turma.nome}`, 14, 26);

    if (data.turma.descricao) {
      doc.text(`Descrição: ${data.turma.descricao}`, 14, 32);
    }

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Gerado em: ${generatedAt}`, 14, data.turma.descricao ? 38 : 32);

    drawTurmaPdfTable(doc, data, data.turma.descricao ? 46 : 40);

    doc.save(`turma-${data.turma.nome.replace(/\s+/g, '-').toLowerCase()}.pdf`);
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

async function handleDeleteDisciplina(event) {
  const disciplinaId = Number(event.target.dataset.deleteDisciplinaId);
  if (!disciplinaId) return;

  if (!confirm('Deseja realmente excluir esta disciplina? As notas vinculadas também serão removidas.')) return;

  try {
    await apiRequest(`/disciplinas/${disciplinaId}`, { method: 'DELETE' });
    await loadProfessorData();
    alert('Disciplina excluída com sucesso.');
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
  elements.disciplineForm.addEventListener('submit', handleCreateDiscipline);
  elements.gradeForm.addEventListener('submit', handleSaveGrade);
  elements.gradeTurmaFilter.addEventListener('change', handleGradeTurmaChange);
  elements.generatePdfButton.addEventListener('click', handleGeneratePdf);
  elements.generateTurmaPdfButton.addEventListener('click', handleGenerateTurmaPdf);
  elements.professorStudentTable.addEventListener('click', handleDeleteAluno);
  elements.classList.addEventListener('click', handleDeleteTurma);
  elements.disciplineList.addEventListener('click', handleDeleteDisciplina);

  showSection(elements.landingScreen);
  restoreSession();
}

init();
