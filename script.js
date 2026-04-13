const STORAGE_KEY = "ticketflow_bookings";

const seedEvents = [
  { id: "E101", name: "Rock Concert Night", date: "2026-05-03", venue: "City Arena", totalSeats: 120 },
  { id: "E102", name: "Tech Conference", date: "2026-05-11", venue: "Grand Hall", totalSeats: 200 },
  { id: "E103", name: "Stand-up Comedy", date: "2026-05-15", venue: "Laugh Club", totalSeats: 80 },
  { id: "E104", name: "Football Final", date: "2026-05-20", venue: "National Stadium", totalSeats: 300 }
];

let bookings = loadBookings();
let currentEvent = null;

const eventGrid = document.getElementById("event-grid");
const bookingList = document.getElementById("booking-list");
const manageWrap = document.getElementById("manage-table-wrap");
const statusFilter = document.getElementById("status-filter");
const searchInput = document.getElementById("search-input");

const modalRoot = document.getElementById("modal-root");
const bookingForm = document.getElementById("booking-form");
const eventIdInput = document.getElementById("event-id");
const closeModalBtn = document.getElementById("close-modal");

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

function saveBookings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function bookedSeatsForEvent(eventId) {
  return bookings
    .filter((b) => b.eventId === eventId && b.status !== "Cancelled")
    .reduce((sum, b) => sum + b.ticketCount, 0);
}

function availableSeats(eventId) {
  const event = seedEvents.find((e) => e.id === eventId);
  return event.totalSeats - bookedSeatsForEvent(eventId);
}

function switchTab(targetId) {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === targetId);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === targetId);
  });
}

function openModal(eventId) {
  currentEvent = seedEvents.find((e) => e.id === eventId);
  eventIdInput.value = eventId;
  document.getElementById("modal-title").textContent = `Book: ${currentEvent.name}`;
  modalRoot.classList.remove("hidden");
  modalRoot.setAttribute("aria-hidden", "false");
}

function closeModal() {
  bookingForm.reset();
  modalRoot.classList.add("hidden");
  modalRoot.setAttribute("aria-hidden", "true");
}

function renderEvents() {
  eventGrid.innerHTML = seedEvents
    .map((event) => {
      const left = availableSeats(event.id);
      const soldOut = left <= 0;
      return `
        <article class="card">
          <h3>${event.name}</h3>
          <p class="meta">${event.date} | ${event.venue}</p>
          <p class="meta">Total Seats: ${event.totalSeats}</p>
          <span class="status">${left} seats available</span>
          <div class="card-actions">
            <button class="btn btn-primary" ${soldOut ? "disabled" : ""} onclick="openModal('${event.id}')">
              ${soldOut ? "Sold Out" : "Book Ticket"}
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderMyBookings() {
  if (!bookings.length) {
    bookingList.innerHTML = `<div class="card"><p class="muted">No bookings yet. Book an event to get started.</p></div>`;
    return;
  }

  bookingList.innerHTML = bookings
    .slice()
    .reverse()
    .map((b) => {
      const event = seedEvents.find((e) => e.id === b.eventId);
      return `
        <article class="booking-item ${b.status === "Cancelled" ? "cancelled" : ""}">
          <strong>${b.bookingId}</strong> - ${event.name}<br />
          <span class="meta">${b.customerName} (${b.customerEmail})</span><br />
          <span class="meta">${b.ticketCount} tickets | ${b.createdAt}</span><br />
          <span class="status">${b.status}</span>
          ${
            b.status !== "Cancelled"
              ? `<div class="card-actions"><button class="btn btn-danger" onclick="cancelBooking('${b.bookingId}')">Cancel Booking</button></div>`
              : ""
          }
        </article>
      `;
    })
    .join("");
}

function renderManageTable() {
  let data = [...bookings].reverse();
  const q = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  if (q) {
    data = data.filter((b) => b.bookingId.toLowerCase().includes(q) || b.customerName.toLowerCase().includes(q));
  }
  if (selectedStatus !== "all") {
    data = data.filter((b) => b.status === selectedStatus);
  }

  if (!data.length) {
    manageWrap.innerHTML = `<div class="card"><p class="muted">No bookings match the current filters.</p></div>`;
    return;
  }

  const rows = data
    .map((b) => {
      const event = seedEvents.find((e) => e.id === b.eventId);
      return `
        <tr>
          <td>${b.bookingId}</td>
          <td>${event.name}</td>
          <td>${b.customerName}</td>
          <td>${b.ticketCount}</td>
          <td>${b.status}</td>
          <td>
            <select onchange="changeStatus('${b.bookingId}', this.value)">
              <option value="Confirmed" ${b.status === "Confirmed" ? "selected" : ""}>Confirmed</option>
              <option value="Pending" ${b.status === "Pending" ? "selected" : ""}>Pending</option>
              <option value="Cancelled" ${b.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
            </select>
          </td>
        </tr>
      `;
    })
    .join("");

  manageWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Booking ID</th>
          <th>Event</th>
          <th>Customer</th>
          <th>Tickets</th>
          <th>Status</th>
          <th>Update</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function addBooking(payload) {
  bookings.push(payload);
  saveBookings();
  renderAll();
}

function cancelBooking(bookingId) {
  bookings = bookings.map((b) => (b.bookingId === bookingId ? { ...b, status: "Cancelled" } : b));
  saveBookings();
  renderAll();
}

function changeStatus(bookingId, newStatus) {
  bookings = bookings.map((b) => (b.bookingId === bookingId ? { ...b, status: newStatus } : b));
  saveBookings();
  renderAll();
}

function renderAll() {
  renderEvents();
  renderMyBookings();
  renderManageTable();
}

bookingForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const customerName = document.getElementById("customer-name").value.trim();
  const customerEmail = document.getElementById("customer-email").value.trim();
  const ticketCount = Number(document.getElementById("ticket-count").value);
  const eventId = eventIdInput.value;

  if (!customerName || !customerEmail || ticketCount < 1) {
    return;
  }

  if (ticketCount > availableSeats(eventId)) {
    alert("Not enough seats available.");
    return;
  }

  addBooking({
    bookingId: `BKG-${Math.floor(Math.random() * 90000 + 10000)}`,
    eventId,
    customerName,
    customerEmail,
    ticketCount,
    status: "Confirmed",
    createdAt: new Date().toLocaleString()
  });

  closeModal();
});

closeModalBtn.addEventListener("click", closeModal);
modalRoot.addEventListener("click", (e) => {
  if (e.target === modalRoot) closeModal();
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

statusFilter.addEventListener("change", renderManageTable);
searchInput.addEventListener("input", renderManageTable);

window.openModal = openModal;
window.cancelBooking = cancelBooking;
window.changeStatus = changeStatus;

renderAll();
