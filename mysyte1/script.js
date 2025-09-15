
    // Основные переменные
    const groups = JSON.parse(localStorage.getItem("groups")) || {};
    const appSettings = JSON.parse(localStorage.getItem("appSettings")) || {
      theme: "default",
      language: "ru",
      autoSave: true,
      notifications: true
    };
    const months = [
      "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
      "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
    ];
    const daysOfWeek = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    let currentMonth = new Date().getMonth();
    let monitorMode = false;
    let searchQuery = '';
    let currentStudent = null;
    
    // Получить день недели для конкретной даты
    function getDayOfWeek(year, month, day) {
      const date = new Date(year, month, day);
      return daysOfWeek[date.getDay()];
    }
    
    // Проверить, является ли день выходным
    function isWeekend(year, month, day) {
      const date = new Date(year, month, day);
      return date.getDay() === 0 || date.getDay() === 6;
    }
    
    // Уведомления
    function showNotification(message, isError = false) {
      if (!appSettings.notifications) return;
      
      const notification = document.getElementById("notification");
      notification.textContent = message;
      notification.classList.add("show");
      if (isError) notification.classList.add("error");
      
      setTimeout(() => {
        notification.classList.remove("show");
        notification.classList.remove("error");
      }, 3000);
    }
    
    // Сохранение данных
    function saveData() {
      if (appSettings.autoSave) {
        localStorage.setItem("groups", JSON.stringify(groups));
      }
    }
    
    // Сохранение настроек
    function saveSettings() {
      appSettings.theme = document.getElementById("themeSelect").value;
      appSettings.language = document.getElementById("languageSelect").value;
      appSettings.autoSave = document.getElementById("autoSave").value === "true";
      appSettings.notifications = document.getElementById("notifications").value === "true";
      
      localStorage.setItem("appSettings", JSON.stringify(appSettings));
      applySettings();
      closeModal('settingsModal');
      showNotification("Настройки сохранены");
    }
    
    // Применение настроек
    function applySettings() {
      document.body.className = appSettings.theme;
    }
    
    // Открытие модального окна
    function openModal(id) {
      document.getElementById(id).classList.add("active");
    }
    
    // Закрытие модального окна
    function closeModal(id) {
      document.getElementById(id).classList.remove("active");
    }
    
    // Открытие настроек
    function openSettings() {
      // Заполняем текущие настройки
      document.getElementById("themeSelect").value = appSettings.theme;
      document.getElementById("languageSelect").value = appSettings.language;
      document.getElementById("autoSave").value = appSettings.autoSave.toString();
      document.getElementById("notifications").value = appSettings.notifications.toString();
      
      openModal('settingsModal');
    }
    
    // Добавление группы
    function addGroup() {
      const name = document.getElementById("groupName").value.trim();
      if (!name) return showNotification("Введите название группы", true);
      if (groups[name]) return showNotification("Такая группа уже существует", true);
      
      groups[name] = { students: [], monitors: [] };
      updateGroupSelect();
      saveData();
      document.getElementById("groupName").value = "";
      showNotification(`Группа "${name}" успешно добавлена`);
    }
    
    // Добавление студента
    function addStudent() {
      const groupName = document.getElementById("groupSelect").value;
      const studentName = document.getElementById("studentName").value.trim();
      
      if (!groupName) return showNotification("Сначала выберите группу", true);
      if (!studentName) return showNotification("Введите имя студента", true);
      
      // Автоматически присваиваем номер (порядковый номер + 1)
      const nextNumber = groups[groupName].students.length + 1;
      
      groups[groupName].students.push({ 
        name: studentName, 
        number: nextNumber,
        attendance: {},
        details: {
          phone: "",
          email: "",
          birthDate: "",
          address: "",
          notes: ""
        }
      });
      
      renderJournal();
      saveData();
      document.getElementById("studentName").value = "";
      showNotification(`Студент "${studentName}" добавлен в группу "${groupName}" под номером ${nextNumber}`);
    }
    
    // Удаление студента
    function deleteStudent() {
      const groupName = document.getElementById("groupSelect").value;
      const studentName = document.getElementById("studentName").value.trim();
      
      if (!groupName) return showNotification("Сначала выберите группу", true);
      if (!studentName) return showNotification("Введите имя студента для удаления", true);
      
      const group = groups[groupName];
      const studentIndex = group.students.findIndex(student => 
        student.name.toLowerCase() === studentName.toLowerCase()
      );
      
      if (studentIndex === -1) {
        return showNotification(`Студент "${studentName}" не найден в группе "${groupName}"`, true);
      }
      
      // Удаляем студента
      const deletedStudent = group.students.splice(studentIndex, 1)[0];
      
      // Удаляем из старост, если был старостой
      const monitorIndex = group.monitors.indexOf(deletedStudent.name);
      if (monitorIndex !== -1) {
        group.monitors.splice(monitorIndex, 1);
      }
      
      // Перенумеровываем оставшихся студентов
      group.students.forEach((student, index) => {
        student.number = index + 1;
      });
      
      renderJournal();
      saveData();
      document.getElementById("studentName").value = "";
      showNotification(`Студент "${studentName}" удален из группы "${groupName}"`);
    }
    
    // Обновление выбора групп
    function updateGroupSelect() {
      const select = document.getElementById("groupSelect");
      const currentValue = select.value;
      select.innerHTML = "";
      
      for (const groupName in groups) {
        const option = document.createElement("option");
        option.value = groupName;
        option.textContent = groupName;
        select.appendChild(option);
      }
      
      if (currentValue && groups[currentValue]) {
        select.value = currentValue;
      }
      
      renderJournal();
    }
    
    // Переключение посещаемости
    function toggleAttendance(group, studentIndex, day) {
      if (monitorMode) {
        toggleMonitor(group, studentIndex);
        return;
      }
      
      const student = groups[group].students[studentIndex];
      const monthKey = currentMonth;
      
      if (!student.attendance[monthKey]) {
        student.attendance[monthKey] = {};
      }
      
      if (student.attendance[monthKey][day] === "present") {
        student.attendance[monthKey][day] = "absent";
      } else if (student.attendance[monthKey][day] === "absent") {
        delete student.attendance[monthKey][day];
      } else {
        student.attendance[monthKey][day] = "present";
      }
      
      renderJournal();
      saveData();
    }
    
    // Назначение/снятие старосты
    function toggleMonitor(group, studentIndex) {
      const student = groups[group].students[studentIndex];
      const monitorIndex = groups[group].monitors.indexOf(student.name);
      
      if (monitorIndex === -1) {
        groups[group].monitors.push(student.name);
        showNotification(`Студент "${student.name}" назначен старостой`);
      } else {
        groups[group].monitors.splice(monitorIndex, 1);
        showNotification(`Студент "${student.name}" больше не староста`);
      }
      
      renderJournal();
      saveData();
    }
    
    // Просмотр данных студента
    function viewStudent(group, studentIndex) {
      const student = groups[group].students[studentIndex];
      currentStudent = { group, index: studentIndex };
      
      const details = student.details || {};
      
      let html = `
        <div class="student-info">
          <h3>Основная информация</h3>
          <div class="info-row">
            <div class="info-label">Имя:</div>
            <div>${student.name}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Номер в списке:</div>
            <div>${student.number}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Статус:</div>
            <div>${groups[group].monitors.includes(student.name) ? '⭐ Староста' : 'Студент'}</div>
          </div>
        </div>
        
        <div class="student-details">
          <div class="student-info">
            <h3>Контактная информация</h3>
            <div class="info-row">
              <div class="info-label">Телефон:</div>
              <div>${details.phone || 'не указан'}</div>
            </div>
            <div class="info-row">
              <div class="info-label">Email:</div>
              <div>${details.email || 'не указан'}</div>
            </div>
            <div class="info-row">
              <div class="info-label">Адрес:</div>
              <div>${details.address || 'не указан'}</div>
            </div>
          </div>
          
          <div class="student-info">
            <h3>Дополнительная информация</h3>
            <div class="info-row">
              <div class="info-label">Дата рождения:</div>
              <div>${details.birthDate || 'не указана'}</div>
            </div>
            <div class="info-row">
              <div class="info-label">Заметки:</div>
              <div>${details.notes || 'нет'}</div>
            </div>
          </div>
        </div>
        
        <div class="student-actions">
          <button onclick="editStudent()" class="secondary">✏️ Редактировать данные</button>
        </div>
      `;
      
      document.getElementById('studentDetails').innerHTML = html;
      openModal('studentModal');
    }
    
    // Редактирование данных студента
    function editStudent() {
      if (!currentStudent) return;
      
      const { group, index } = currentStudent;
      const student = groups[group].students[index];
      const details = student.details || {};
      
      let html = `
        <div class="form-group">
          <label for="editName">Имя студента</label>
          <input type="text" id="editName" value="${student.name}">
        </div>
        
        <div class="student-details">
          <div class="form-group">
            <label for="editPhone">Телефон</label>
            <input type="text" id="editPhone" value="${details.phone || ''}" placeholder="+7 (XXX) XXX-XX-XX">
          </div>
          
          <div class="form-group">
            <label for="editEmail">Email</label>
            <input type="email" id="editEmail" value="${details.email || ''}" placeholder="email@example.com">
          </div>
        </div>
        
        <div class="student-details">
          <div class="form-group">
            <label for="editBirthDate">Дата рождения</label>
            <input type="date" id="editBirthDate" value="${details.birthDate || ''}">
          </div>
          
          <div class="form-group">
            <label for="editAddress">Адрес</label>
            <input type="text" id="editAddress" value="${details.address || ''}" placeholder="Город, улица, дом">
          </div>
        </div>
        
        <div class="form-group">
          <label for="editNotes">Заметки</label>
          <textarea id="editNotes" rows="3" placeholder="Дополнительная информация о студенте">${details.notes || ''}</textarea>
        </div>
        
        <div class="student-actions">
          <button onclick="saveStudentData()" class="secondary">💾 Сохранить</button>
          <button onclick="viewStudent('${group}', ${index})">❌ Отмена</button>
        </div>
      `;
      
      document.getElementById('studentDetails').innerHTML = html;
    }
    
    // Сохранение данных студента
    function saveStudentData() {
      if (!currentStudent) return;
      
      const { group, index } = currentStudent;
      const student = groups[group].students[index];
      
      // Обновляем данные
      student.name = document.getElementById('editName').value.trim();
      student.details = {
        phone: document.getElementById('editPhone').value.trim(),
        email: document.getElementById('editEmail').value.trim(),
        birthDate: document.getElementById('editBirthDate').value.trim(),
        address: document.getElementById('editAddress').value.trim(),
        notes: document.getElementById('editNotes').value.trim()
      };
      
      // Если студент был старостой, обновляем имя в списке старост
      const monitorIndex = groups[group].monitors.indexOf(student.name);
      if (monitorIndex !== -1) {
        groups[group].monitors[monitorIndex] = student.name;
      }
      
      saveData();
      viewStudent(group, index);
      renderJournal();
      showNotification("Данные студента обновлены");
    }
    
    // Переключение режима назначения старост
    function toggleMonitorMode() {
      monitorMode = !monitorMode;
      const btn = document.getElementById("monitorModeBtn");
      
      if (monitorMode) {
        btn.classList.add("active");
        btn.textContent = "✅ Режим назначения старост (активен)";
        showNotification("Режим назначения старост активирован. Кликайте по студентам, чтобы назначить их старостами.");
      } else {
        btn.classList.remove("active");
        btn.textContent = "⭐ Режим назначения старост";
        showNotification("Режим назначения старост деактивирован.");
      }
    }
    
    // Поиск студентов
    function searchStudents() {
      searchQuery = document.getElementById("searchStudent").value.toLowerCase().trim();
      renderJournal();
    }
    
    // Очистка поиска
    function clearSearch() {
      document.getElementById("searchStudent").value = "";
      searchQuery = "";
      renderJournal();
      showNotification("Поиск очищен");
    }
    
    // Отрисовка журнала
    function renderJournal() {
      const container = document.getElementById("journalContainer");
      const groupName = document.getElementById("groupSelect").value;
      
      if (!groupName || !groups[groupName] || groups[groupName].students.length === 0) {
        container.innerHTML = "<p style='text-align: center; padding: 40px; color: #888;'>Выберите группу с студентами для отображения журнала</p>";
        renderStats();
        return;
      }
      
      const students = groups[groupName].students;
      const monitors = groups[groupName].monitors || [];
      const daysInMonth = new Date(2025, currentMonth + 1, 0).getDate();
      
      let tableHTML = `
        <table>
          <thead>
            <tr>
              <th>№</th>
              <th>Студент ${monitors.length > 0 ? '<span style="font-size: 0.8em; color: #ffdd59;">(⭐ - староста)</span>' : ''}</th>
      `;
      
      // Заголовки с днями месяца и днями недели
      for (let day = 1; day <= daysInMonth; day++) {
        const dayOfWeek = getDayOfWeek(2025, currentMonth, day);
        const isWeekendDay = isWeekend(2025, currentMonth, day);
        const weekendClass = isWeekendDay ? "weekend" : "";
        
        tableHTML += `
          <th class="${weekendClass}">
            <div class="day-header">
              <div class="day-number">${day}</div>
              <div class="day-name">${dayOfWeek}</div>
            </div>
          </th>
        `;
      }
      
      tableHTML += `</tr></thead><tbody>`;
      
      // Строки с студентами
      students.forEach((student, studentIndex) => {
        // Пропускаем студента, если он не соответствует поисковому запросу
        if (searchQuery && !student.name.toLowerCase().includes(searchQuery)) {
          return;
        }
        
        const isMonitor = monitors.includes(student.name);
        const rowClass = isMonitor ? "monitor" : "";
        
        tableHTML += `<tr class="${rowClass}" data-name="${student.name.toLowerCase()}">`;
        tableHTML += `<td>${student.number}</td>`;
        tableHTML += `<td>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span>${student.name} ${isMonitor ? '⭐' : ''}</span>
            <button class="view-student-btn" onclick="viewStudent('${groupName}', ${studentIndex})">👁️ Просмотр</button>
          </div>
        </td>`;
        
        for (let day = 1; day <= daysInMonth; day++) {
          const status = student.attendance?.[currentMonth]?.[day] || "";
          const statusClass = status ? status : "empty-cell";
          
          tableHTML += `
            <td class="${statusClass}" 
                onclick="toggleAttendance('${groupName}', ${studentIndex}, ${day})">
              ${status === "present" ? "✓" : status === "absent" ? "✗" : ""}
            </td>
          `;
        }
        
        tableHTML += `</tr>`;
      });
      
      tableHTML += `</tbody></table>`;
      
      // Если поиск не дал результатов
      if (tableHTML.indexOf('<tr class=') === -1) {
        tableHTML += `<tr><td colspan="${daysInMonth + 2}" style="text-align: center; padding: 20px; color: #888;">Студенты не найдены</td></tr>`;
      }
      
      container.innerHTML = tableHTML;
      renderStats();
    }
    
    // Отрисовка вкладок месяцев
    function renderMonthTabs() {
      const tabsContainer = document.getElementById("monthTabs");
      tabsContainer.innerHTML = "";
      
      months.forEach((month, index) => {
        const button = document.createElement("button");
        button.textContent = month;
        
        if (index === currentMonth) {
          button.classList.add("active");
        }
        
        button.addEventListener("click", () => {
          currentMonth = index;
          renderJournal();
          renderMonthTabs();
        });
        
        tabsContainer.appendChild(button);
      });
    }
    
    // Отрисовка статистики
    function renderStats() {
      const statsContainer = document.getElementById("statsContent");
      const groupName = document.getElementById("groupSelect").value;
      
      if (!groupName || !groups[groupName] || groups[groupName].students.length === 0) {
        statsContainer.innerHTML = "<p style='text-align: center; color: #888;'>Данные появятся после выбора группы с студентами</p>";
        return;
      }
      
      const students = groups[groupName].students;
      const monitors = groups[groupName].monitors || [];
      let statsHTML = `
        <table class="stats-table">
          <thead>
            <tr>
              <th>№</th>
              <th>Студент</th>
              <th>✔️ Присутствий</th>
              <th>❌ Отсутствий</th>
              <th>📊 Посещаемость</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
      `;
      
      students.forEach(student => {
        // Пропускаем студента, если он не соответствует поисковому запросу
        if (searchQuery && !student.name.toLowerCase().includes(searchQuery)) {
          return;
        }
        
        let presentCount = 0;
        let absentCount = 0;
        const records = student.attendance?.[currentMonth] || {};
        const isMonitor = monitors.includes(student.name);
        
        for (const day in records) {
          if (records[day] === "present") presentCount++;
          if (records[day] === "absent") absentCount++;
        }
        
        const total = presentCount + absentCount;
        const attendancePercentage = total > 0 ? Math.round((presentCount / total) * 100) : 0;
        
        statsHTML += `
          <tr class="${isMonitor ? 'monitor' : ''}">
            <td>${student.number}</td>
            <td>${student.name}</td>
            <td>${presentCount}</td>
            <td>${absentCount}</td>
            <td>${attendancePercentage}%</td>
            <td>${isMonitor ? '⭐ Староста' : 'Студент'}</td>
          </tr>
        `;
      });
      
      statsHTML += `</tbody></table>`;
      statsContainer.innerHTML = statsHTML;
    }
    
    // Экспорт в CSV
    function exportCSV() {
      const groupName = document.getElementById("groupSelect").value;
      
      if (!groupName || !groups[groupName]) {
        showNotification("Сначала выберите группу", true);
        return;
      }
      
      const students = groups[groupName].students;
      const monitors = groups[groupName].monitors || [];
      const daysInMonth = new Date(2025, currentMonth + 1, 0).getDate();
      const monthName = months[currentMonth];
      
      let csvContent = "№;Студент;Статус;";
      
      // Добавляем заголовки с днями
      for (let day = 1; day <= daysInMonth; day++) {
        const dayOfWeek = getDayOfWeek(2025, currentMonth, day);
        csvContent += `${day} (${dayOfWeek});`;
      }
      
      csvContent += "Присутствий;Отсутствий;Посещаемость%\n";
      
      // Добавляем данные студентов
      students.forEach(student => {
        let presentCount = 0;
        let absentCount = 0;
        const isMonitor = monitors.includes(student.name);
        
        csvContent += `${student.number};${student.name};${isMonitor ? "Староста" : "Студент"};`;
        
        for (let day = 1; day <= daysInMonth; day++) {
          const status = student.attendance?.[currentMonth]?.[day] || "";
          csvContent += `${status === "present" ? "✓" : status === "absent" ? "✗" : ""};`;
          
          if (status === "present") presentCount++;
          if (status === "absent") absentCount++;
        }
        
        const total = presentCount + absentCount;
        const attendancePercentage = total > 0 ? Math.round((presentCount / total) * 100) : 0;
        
        csvContent += `${presentCount};${absentCount};${attendancePercentage}\n`;
      });
      
      // Создаем и скачиваем файл
      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      
      link.setAttribute("href", url);
      link.setAttribute("download", `Посещаемость_${groupName}_${monthName}_2025.csv`);
      link.style.visibility = "hidden";
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      showNotification(`Данные экспортированы в CSV для группы "${groupName}"`);
    }
    
    // Экспорт всех данных
    function exportAllData() {
      const data = {
        groups: groups,
        settings: appSettings,
        exportDate: new Date().toISOString()
      };
      
      const dataStr = JSON.stringify(data, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      
      link.setAttribute("href", url);
      link.setAttribute("download", `journal_backup_${new Date().toISOString().slice(0, 10)}.json`);
      link.style.visibility = "hidden";
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      showNotification("Все данные экспортированы");
    }
    
    // Импорт данных
    function importData() {
      document.getElementById('importFile').click();
    }
    
    // Обработка импорта данных
    document.getElementById('importFile').addEventListener('change', function(event) {
      const file = event.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const data = JSON.parse(e.target.result);
          
          if (data.groups) {
            // Сохраняем группы
            for (const groupName in data.groups) {
              groups[groupName] = data.groups[groupName];
            }
          }
          
          if (data.settings) {
            // Сохраняем настройки
            for (const key in data.settings) {
              appSettings[key] = data.settings[key];
            }
            localStorage.setItem("appSettings", JSON.stringify(appSettings));
            applySettings();
          }
          
          saveData();
          updateGroupSelect();
          showNotification("Данные успешно импортированы");
        } catch (error) {
          showNotification("Ошибка при импорте данных", true);
          console.error(error);
        }
      };
      
      reader.readAsText(file);
      // Сбрасываем значение input, чтобы можно было загрузить тот же файл снова
      event.target.value = '';
    });
    
    // Очистка всех данных
    function clearAllData() {
      if (confirm("Вы уверены, что хотите удалить все данные? Это действие нельзя отменить.")) {
        localStorage.removeItem("groups");
        localStorage.removeItem("appSettings");
        
        // Очищаем текущие данные
        for (const groupName in groups) {
          delete groups[groupName];
        }
        
        // Сбрасываем настройки по умолчанию
        Object.assign(appSettings, {
          theme: "default",
          language: "ru",
          autoSave: true,
          notifications: true
        });
        
        updateGroupSelect();
        applySettings();
        showNotification("Все данные очищены");
      }
    }
    
    // Инициализация при загрузке
    function init() {
      updateGroupSelect();
      renderMonthTabs();
      renderJournal();
      applySettings();
      
      // Обработка импорта данных
      document.getElementById('importFile').addEventListener('change', function(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
          try {
            const data = JSON.parse(e.target.result);
            
            if (data.groups) {
              // Сохраняем группы
              for (const groupName in data.groups) {
                groups[groupName] = data.groups[groupName];
              }
            }
            
            if (data.settings) {
              // Сохраняем настройки
              for (const key in data.settings) {
                appSettings[key] = data.settings[key];
              }
              localStorage.setItem("appSettings", JSON.stringify(appSettings));
              applySettings();
            }
            
            saveData();
            updateGroupSelect();
            showNotification("Данные успешно импортированы");
          } catch (error) {
            showNotification("Ошибка при импорте данных", true);
            console.error(error);
          }
        };
        
        reader.readAsText(file);
      });
    }
    
    // Запуск инициализации при загрузке страницы
    window.onload = init;
