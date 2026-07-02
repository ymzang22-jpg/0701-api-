const firebaseConfig = {
  apiKey: "AIzaSyCS-6vLwwImd-RCC-A1DPN7Mk8kL3gLGac",
  authDomain: "ym-todo-2.firebaseapp.com",
  databaseURL: "https://ym-todo-2-default-rtdb.firebaseio.com",
  projectId: "ym-todo-2",
  storageBucket: "ym-todo-2.firebasestorage.app",
  messagingSenderId: "410570248878",
  appId: "1:410570248878:web:49590111da7e5e3f3d133f",
};

const addForm = document.getElementById("addForm");
const todoInput = document.getElementById("todoInput");
const addButton = addForm.querySelector('button[type="submit"]');
const todoList = document.getElementById("todoList");
const emptyMessage = document.getElementById("emptyMessage");
const todoCount = document.getElementById("todoCount");
const connectionStatus = document.getElementById("connectionStatus");
const errorDetail = document.getElementById("errorDetail");

let todos = [];
let editingId = null;
let isAdding = false;
let todosRef = null;

function setAddLoading(loading) {
  isAdding = loading;
  addButton.disabled = loading;
  todoInput.disabled = loading;
  addButton.textContent = loading ? "추가 중..." : "추가";
}

function setConnectionStatus(state, message) {
  connectionStatus.className = "connection-status " + state;
  connectionStatus.textContent = message;
}

function showStepError(step, message, detail) {
  console.error("[Firebase " + step + "]", message, detail || "");
  setConnectionStatus("error", "[" + step + "] " + message);
  if (detail) {
    errorDetail.classList.remove("hidden");
    errorDetail.textContent = detail;
  }
}

function showError(action, error) {
  var code = error.code || "unknown";
  var msg = error.message || String(error);
  var detail =
    "단계: " + action + "\n" +
    "오류 코드: " + code + "\n" +
    "메시지: " + msg;

  showStepError(action, code + " — " + msg, detail);
}

function updateStats() {
  var remaining = todos.filter(function (t) { return !t.completed; }).length;
  todoCount.textContent =
    todos.length === 0
      ? "0개의 할일"
      : remaining + "개 남음 (전체 " + todos.length + "개)";
  emptyMessage.classList.toggle("hidden", todos.length > 0);
}

function addTodo(text) {
  var trimmed = text.trim();
  if (!trimmed || isAdding) return;

  setAddLoading(true);

  todosRef
    .push({
      text: trimmed,
      completed: false,
      createdAt: firebase.database.ServerValue.TIMESTAMP,
    })
    .then(function () {
      todoInput.value = "";
      todoInput.focus();
    })
    .catch(function (error) {
      showError("할일 추가", error);
    })
    .finally(function () {
      setAddLoading(false);
    });
}

function deleteTodo(id) {
  if (editingId === id) editingId = null;

  todosRef
    .child(id)
    .remove()
    .catch(function (error) {
      showError("할일 삭제", error);
    });
}

function toggleComplete(id, completed) {
  todosRef
    .child(id)
    .update({ completed: !completed })
    .catch(function (error) {
      showError("완료 상태 변경", error);
    });
}

function startEdit(id) {
  editingId = id;
  render();
  var input = todoList.querySelector('[data-edit-id="' + id + '"]');
  if (input) {
    input.focus();
    input.select();
  }
}

function saveEdit(id, newText) {
  var trimmed = newText.trim();
  if (!trimmed) {
    deleteTodo(id);
    return;
  }

  todosRef
    .child(id)
    .update({ text: trimmed })
    .then(function () {
      editingId = null;
    })
    .catch(function (error) {
      showError("할일 수정", error);
    });
}

function cancelEdit() {
  editingId = null;
  render();
}

function createTodoElement(todo) {
  var li = document.createElement("li");
  li.className = "todo-item" + (todo.completed ? " completed" : "");
  li.dataset.id = todo.id;

  if (editingId === todo.id) {
    li.classList.add("editing");

    var editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = todo.text;
    editInput.dataset.editId = todo.id;
    editInput.maxLength = 200;

    var editActions = document.createElement("div");
    editActions.className = "edit-actions";

    var saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn btn-save";
    saveBtn.textContent = "저장";
    saveBtn.addEventListener("click", function () {
      saveEdit(todo.id, editInput.value);
    });

    var cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-cancel";
    cancelBtn.textContent = "취소";
    cancelBtn.addEventListener("click", cancelEdit);

    editInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") saveEdit(todo.id, editInput.value);
      if (e.key === "Escape") cancelEdit();
    });

    editActions.append(saveBtn, cancelBtn);
    li.append(editInput, editActions);
  } else {
    var checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.completed;
    checkbox.addEventListener("change", function () {
      toggleComplete(todo.id, todo.completed);
    });

    var text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    var actions = document.createElement("div");
    actions.className = "todo-actions";

    var editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-icon btn-edit";
    editBtn.textContent = "수정";
    editBtn.addEventListener("click", function () {
      startEdit(todo.id);
    });

    var deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-icon btn-delete";
    deleteBtn.textContent = "삭제";
    deleteBtn.addEventListener("click", function () {
      deleteTodo(todo.id);
    });

    actions.append(editBtn, deleteBtn);
    li.append(checkbox, text, actions);
  }

  return li;
}

function render() {
  todoList.innerHTML = "";
  todos.forEach(function (todo) {
    todoList.appendChild(createTodoElement(todo));
  });
  updateStats();
}

addForm.addEventListener("submit", function (e) {
  e.preventDefault();
  addTodo(todoInput.value);
});

function parseTodosFromSnapshot(snapshot) {
  var data = snapshot.val();
  var list = [];

  if (data) {
    Object.keys(data).forEach(function (key) {
      list.push(Object.assign({ id: key }, data[key]));
    });
    list.sort(function (a, b) {
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  return list;
}

function startRealtimeListener() {
  setConnectionStatus("loading", "Realtime Database 연결 중...");

  todosRef.on(
    "value",
    function (snapshot) {
      todos = parseTodosFromSnapshot(snapshot);
      render();
      errorDetail.classList.add("hidden");
      setConnectionStatus("connected", "Firebase 연결됨 (Realtime Database)");
    },
    function (error) {
      var hint =
        "\n\n해결 방법:\n" +
        "Firebase 콘솔 → Realtime Database → 규칙 탭에서\n" +
        '"todos": { ".read": true, ".write": true } 추가 후 게시';

      showStepError(
        "Realtime Database 연결",
        error.code + " — " + error.message,
        "프로젝트: " + firebaseConfig.projectId +
          "\n경로: /todos" +
          "\n오류 코드: " + error.code +
          "\n메시지: " + error.message + hint
      );
    }
  );
}

function initFirebase() {
  if (typeof firebase === "undefined") {
    showStepError(
      "SDK 로드",
      "Firebase SDK를 불러오지 못했습니다.",
      "인터넷 연결을 확인하고 페이지를 새로고침하세요."
    );
    return;
  }

  try {
    setConnectionStatus("loading", "Firebase 초기화 중...");
    firebase.initializeApp(firebaseConfig);
    todosRef = firebase.database().ref("todos");
    startRealtimeListener();
  } catch (error) {
    showStepError(
      "Firebase 초기화",
      error.message || String(error),
      "프로젝트 ID: " + firebaseConfig.projectId +
        "\ndatabaseURL: " + firebaseConfig.databaseURL
    );
  }
}

initFirebase();
