const ROWS = 6;
const COLS = 5;
const TOTAL_SEATS = ROWS * COLS;
const DEFAULT_STUDENTS = [
  "장선호", "이종국", "지설혜", "전상욱", "홍다현",
  "박수빈", "반규리", "조성호", "김혜미", "이미리",
  "이주형", "이찬희", "김태인", "진주", "김세희",
  "이주현", "이원희", "임영훈", "김세현", "현동우",
  "최은신", "강윤정", "백주안", "조규성"
];

const seatGrid = document.getElementById("seatGrid");
const shuffleButton = document.getElementById("shuffleButton");
const currentSeatCount = document.getElementById("currentSeatCount");
const activeSeatCount = document.getElementById("activeSeatCount");
const studentCount = document.getElementById("studentCount");
const disabledSeats = new Set();

let students = [...DEFAULT_STUDENTS];
let seatAssignments = new Map();
let draggedSeatNumber = null;

function parseStudents(text) {
  return text
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

async function loadStudents() {
  try {
    const response = await fetch("./학생.txt");
    if (!response.ok) {
      throw new Error("학생 목록을 불러오지 못했습니다.");
    }

    const text = await response.text();
    const loadedStudents = parseStudents(text);
    if (loadedStudents.length > 0) {
      students = loadedStudents;
    }
  } catch (error) {
    students = [...DEFAULT_STUDENTS];
  }
}

function shuffle(list) {
  const copied = [...list];
  for (let i = copied.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copied[i], copied[j]] = [copied[j], copied[i]];
  }
  return copied;
}

function resetSeatAssignments() {
  const shuffledStudents = shuffle(students);
  const assignments = new Map();
  let studentIndex = 0;

  for (let seatNumber = 1; seatNumber <= TOTAL_SEATS; seatNumber += 1) {
    if (disabledSeats.has(seatNumber)) {
      assignments.set(seatNumber, "사용 안 함");
    } else {
      assignments.set(seatNumber, shuffledStudents[studentIndex] || "빈자리");
      studentIndex += 1;
    }
  }

  seatAssignments = assignments;
}

function ensureSeatAssignments() {
  if (seatAssignments.size === 0) {
    resetSeatAssignments();
  }
}

function getSeatAssignments() {
  ensureSeatAssignments();
  return seatAssignments;
}

function updateStats() {
  const activeSeats = TOTAL_SEATS - disabledSeats.size;
  currentSeatCount.textContent = String(TOTAL_SEATS);
  activeSeatCount.textContent = String(activeSeats);
  studentCount.textContent = String(students.length);
}

function swapSeatAssignments(sourceSeatNumber, targetSeatNumber) {
  const sourceName = seatAssignments.get(sourceSeatNumber);
  const targetName = seatAssignments.get(targetSeatNumber);

  if (sourceName === undefined || targetName === undefined) {
    return;
  }

  if (sourceName === "사용 안 함" || targetName === "사용 안 함") {
    return;
  }

  seatAssignments.set(sourceSeatNumber, targetName);
  seatAssignments.set(targetSeatNumber, sourceName);
}

function createSeatElement(seatNumber, name) {
  const seat = document.createElement("button");
  seat.type = "button";
  seat.className = "seat";
  seat.dataset.seatNumber = String(seatNumber);
  seat.draggable = !disabledSeats.has(seatNumber);

  const colIndex = (seatNumber - 1) % COLS;
  if (colIndex === 2) {
    seat.classList.add("seat--aisle");
  }

  if (disabledSeats.has(seatNumber)) {
    seat.classList.add("seat--disabled");
    name = "사용 안 함";
  } else if (name === "빈자리") {
    seat.classList.add("seat--empty");
  }

  seat.innerHTML = `
    <div class="seat__number">${seatNumber}번</div>
    <div class="seat__name">${name}</div>
  `;

  seat.addEventListener("click", () => {
    toggleSeat(seatNumber);
  });

  seat.addEventListener("dragstart", (event) => {
    if (disabledSeats.has(seatNumber) || name === "사용 안 함") {
      event.preventDefault();
      return;
    }

    draggedSeatNumber = seatNumber;
    seat.classList.add("seat--dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(seatNumber));
  });

  seat.addEventListener("dragend", () => {
    draggedSeatNumber = null;
    seat.classList.remove("seat--dragging");
  });

  seat.addEventListener("dragover", (event) => {
    if (disabledSeats.has(seatNumber)) {
      return;
    }

    event.preventDefault();
    seat.classList.add("seat--drop-target");
  });

  seat.addEventListener("dragleave", () => {
    seat.classList.remove("seat--drop-target");
  });

  seat.addEventListener("drop", (event) => {
    event.preventDefault();
    seat.classList.remove("seat--drop-target");

    if (draggedSeatNumber === null || draggedSeatNumber === seatNumber) {
      return;
    }

    if (disabledSeats.has(seatNumber)) {
      return;
    }

    swapSeatAssignments(draggedSeatNumber, seatNumber);
    draggedSeatNumber = null;
    renderSeats();
  });

  return seat;
}

function renderSeats() {
  const assignments = getSeatAssignments();
  seatGrid.innerHTML = "";

  for (let seatNumber = 1; seatNumber <= TOTAL_SEATS; seatNumber += 1) {
    const name = assignments.get(seatNumber) || "빈자리";
    const seat = createSeatElement(seatNumber, name);
    seatGrid.appendChild(seat);
  }

  updateStats();
}

function toggleSeat(seatNumber) {
  if (disabledSeats.has(seatNumber)) {
    disabledSeats.delete(seatNumber);
    const currentName = seatAssignments.get(seatNumber);
    if (currentName === "사용 안 함" || currentName === undefined) {
      seatAssignments.set(seatNumber, "빈자리");
    }
  } else {
    disabledSeats.add(seatNumber);
    seatAssignments.set(seatNumber, "사용 안 함");
  }

  renderSeats();
}

shuffleButton.addEventListener("click", () => {
  resetSeatAssignments();
  renderSeats();
});

loadStudents().finally(() => {
  renderSeats();
});
