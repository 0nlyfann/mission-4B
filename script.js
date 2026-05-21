
  let tasks = [];           // array of task objects
  let currentFilterDate = null;   // format "YYYY-MM-DD" atau null

  // ambil elemen DOM
  const taskInput = document.getElementById('taskInput');
  const prioritySelect = document.getElementById('prioritySelect');
  const addBtn = document.getElementById('addTaskBtn');
  const pendingListEl = document.getElementById('pendingList');
  const doneListEl = document.getElementById('doneList');
  const pendingCountSpan = document.getElementById('pendingCount');
  const doneCountSpan = document.getElementById('doneCount');
  const deleteAllBtn = document.getElementById('deleteAllBtn');

  // FUNGSI 
  // mendapatkan tanggal hari ini dalam format YYYY-MM-DD (tanpa waktu)
  function getTodayDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  // cek apakah suatu task overdue (tugas belum selesai & tanggal < hari ini)
  function isOverdue(taskDateStr, completed) {
    if (completed) return false; // tugas selesai tidak dianggap overdue
    const today = getTodayDate();
    return taskDateStr < today;   
  }

  // simpan ke localStorage
  function saveToLocalStorage() {
    localStorage.setItem('todo_app_data', JSON.stringify(tasks));
  }

  // load dari localStorage
  function loadFromLocalStorage() {
    const stored = localStorage.getItem('todo_app_data');
    if (stored) {
      tasks = JSON.parse(stored);
    } else {
      
      tasks = [];
    }
  }

  
  function render() {
    
    let filteredTasks = [...tasks];
    if (currentFilterDate) {
      filteredTasks = filteredTasks.filter(task => task.dateCreated === currentFilterDate);
    }

    //  pisahkan pending (completed false) dan completed (completed true)
    let pendingTasks = filteredTasks.filter(task => !task.completed);
    let completedTasks = filteredTasks.filter(task => task.completed);

    // update jumlah (angka di header kolom)
    pendingCountSpan.innerText = `(${pendingTasks.length})`;
    doneCountSpan.innerText = `(${completedTasks.length})`;

    //  render pending list (TO DO)
    if (pendingTasks.length === 0) {
      pendingListEl.innerHTML = '<li class="empty-message"> Tidak ada tugas untuk ditampilkan </li>';
    } else {
      pendingListEl.innerHTML = '';
      pendingTasks.forEach(task => {
        const overdueFlag = isOverdue(task.dateCreated, task.completed);
        const li = document.createElement('li');
        li.className = 'task-item';
        li.dataset.id = task.id;
        
        // format tanggal tampil : DD/MM/YYYY
        const formattedDate = formatDateReadable(task.dateCreated);
        
        // badge prioritas
        let priorityClass = '';
        let priorityLabel = '';
        if (task.priority === 'low') { priorityClass = 'priority-low'; priorityLabel = 'LOW'; }
        else if (task.priority === 'medium') { priorityClass = 'priority-medium'; priorityLabel = 'MEDIUM'; }
        else { priorityClass = 'priority-high'; priorityLabel = 'HIGH'; }
        
        // overdue badge jika perlu
        const overdueHtml = overdueFlag ? '<span class="overdue-badge">⚠️ Overdue / terlambat</span>' : '';
        
        li.innerHTML = `
          <div class="task-content">
            <div class="task-row">
              <input type="checkbox" class="task-check" data-id="${task.id}">
              <div class="task-text">${escapeHtml(task.text)}</div>
              <div class="task-actions">
                <button class="btn-icon delete-task" data-id="${task.id}" title="Hapus tugas">🗑️</button>
              </div>
            </div>
            <div class="task-meta">
              <span class="priority-badge ${priorityClass}">${priorityLabel}</span>
              <span class="task-date"> ${formattedDate}</span>
              ${overdueHtml}
            </div>
          </div>
        `;
        pendingListEl.appendChild(li);
      });
    }

    //  render completed list (DONE)
    if (completedTasks.length === 0) {
      doneListEl.innerHTML = '<li class="empty-message"> Belum ada tugas yang diselesaikan</li>';
    } else {
      doneListEl.innerHTML = '';
      completedTasks.forEach(task => {
        const formattedDate = formatDateReadable(task.dateCreated);
        let priorityClass = '';
        let priorityLabel = '';
        if (task.priority === 'low') { priorityClass = 'priority-low'; priorityLabel = 'LOW'; }
        else if (task.priority === 'medium') { priorityClass = 'priority-medium'; priorityLabel = 'MEDIUM'; }
        else { priorityClass = 'priority-high'; priorityLabel = 'HIGH'; }
        
        const li = document.createElement('li');
        li.className = 'task-item';
        li.dataset.id = task.id;
        li.innerHTML = `
          <div class="task-content">
            <div class="task-row">
              <div class="task-text" style="text-decoration: line-through; opacity:0.8;">${escapeHtml(task.text)}</div>
              <div class="task-actions">
                <button class="btn-icon delete-task" data-id="${task.id}" title="Hapus tugas">🗑️</button>
              </div>
            </div>
            <div class="task-meta">
              <span class="priority-badge ${priorityClass}">${priorityLabel}</span>
              <span class="task-date"> selesai • ${formattedDate}</span>
            </div>
          </div>
        `;
        doneListEl.appendChild(li);
      });
    }

    
    document.querySelectorAll('.task-check').forEach(checkbox => {
      checkbox.removeEventListener('change', handleCheckboxChange);
      checkbox.addEventListener('change', handleCheckboxChange);
    });
    // event delete task (hapus satuan)
    document.querySelectorAll('.delete-task').forEach(btn => {
      btn.removeEventListener('click', handleDeleteTask);
      btn.addEventListener('click', handleDeleteTask);
    });

  }

  
  function handleCheckboxChange(e) {
    const taskId = parseInt(e.target.dataset.id);
    const task = tasks.find(t => t.id === taskId);
    if (task && !task.completed) {
      task.completed = true;
      saveToLocalStorage();
      render();  // re-render, task pindah ke kolom Done
    }
  }

  function handleDeleteTask(e) {
    const btn = e.currentTarget;
    const taskId = parseInt(btn.dataset.id);
    tasks = tasks.filter(t => t.id !== taskId);
    saveToLocalStorage();
    render();
  }



  // fungsi menambah tugas baru
  function addNewTask() {
    const textRaw = taskInput.value.trim();
    if (textRaw === "") {
      alert("Silakan tulis agenda ");
      return;
    }
    const priority = prioritySelect.value;
    const todayDate = getTodayDate();   // otomatis hari & tanggal saat submit
    
    const newTask = {
      id: Date.now(),
      text: textRaw,
      priority: priority,
      dateCreated: todayDate,
      completed: false
    };
    tasks.push(newTask);
    saveToLocalStorage();
    // reset form
    taskInput.value = "";
    prioritySelect.value = "low";
    
    render();
  }

  // hapus semua to do list (semua task tanpa terkecuali)
  function deleteAllTasks() {
    if (tasks.length === 0) return;
    const confirmDelete = confirm(" Hapus semua agenda ? ");
    if (confirmDelete) {
      tasks = [];
      saveToLocalStorage();
      render();
    }
  }

 
  // helper format tanggal "YYYY-MM-DD" ke "DD/MM/YYYY"
  function formatDateReadable(dateStr) {
    if (!dateStr) return "Tanpa tanggal";
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  // escape HTML untuk mencegah XSS
  function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
      if (m === '&') return '&amp;';
      if (m === '<') return '&lt;';
      if (m === '>') return '&gt;';
      return m;
    }).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function(c) {
      return c;
    });
  }

  // INITIALISASI & EVENT 
  function init() {
    loadFromLocalStorage();
    // validasi: pastikan setiap task memiliki field yang diperlukan (migrasi jika data lama tidak ada priority)
    tasks = tasks.map(t => {
      return {
        id: t.id,
        text: t.text,
        priority: t.priority || 'medium',
        dateCreated: t.dateCreated || getTodayDate(),
        completed: t.completed || false
      };
    });
    render();
    
    // event listeners
    addBtn.addEventListener('click', addNewTask);
    deleteAllBtn.addEventListener('click', deleteAllTasks);
    
    
    // optional: tekan enter di textarea? tidak wajib, tapi nyaman
    taskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        addNewTask();
      }
    });
  }
  
  init();