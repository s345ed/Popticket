// Global State
let currentUser = null;
let currentMovie = '', currentHall = '', currentTime = '';
let modalSelectedSeats = [];

// DOM Elements
const els = {
    authButtons: document.getElementById('authButtons'),
    loginModal: document.getElementById('loginModal'),
    signupModal: document.getElementById('signupModal'),
    hallModal: document.getElementById('hallModal'),
    loginForm: document.getElementById('loginForm'),
    signupForm: document.getElementById('signupForm'),
    modalSeatsContainer: document.getElementById('modalSelectedSeats'),
    modalTotalPrice: document.getElementById('modalTotalPrice'),
    modalConfirmBtn: document.getElementById('modalConfirmBooking')
};

// --- API Helper ---
async function apiCall(url, formData) {
    try {
        const res = await fetch(url, { method: 'POST', body: formData });
        if (!res.ok) {
            throw new Error(`HTTP Error: ${res.status}`);
        }
        const text = await res.text();
        try {
            return JSON.parse(text);
        } catch (e) {
            console.error('Server Response:', text);
            throw new Error('Invalid JSON response from server');
        }
    } catch (e) {
        console.error('API Error:', e);
        alert(`Connection Error: ${e.message}\n\nMake sure you are using http://localhost/...`);
        return { success: false, message: e.message };
    }
}

// --- Auth Functions ---
async function checkSession() {
    const formData = new FormData();
    formData.append('action', 'check_session');
    const data = await apiCall('api/auth.php', formData);
    if (data.loggedIn) {
        currentUser = data.user;
    }
    updateUI();
}

function updateUI() {
    if (currentUser) {
        const initial = currentUser.fullName.charAt(0).toUpperCase();
        els.authButtons.innerHTML = `
            <div class="user-profile">
                <div class="user-avatar">${initial}</div>
                <span class="user-name">Hi, ${currentUser.fullName.split(' ')[0]}</span>
                <button class="btn btn-login" onclick="logout()">Logout</button>
            </div>`;
    } else {
        els.authButtons.innerHTML = `
            <button class="btn btn-login" onclick="openModal('loginModal')"><i class="fas fa-user"></i> LOG IN</button>
            <button class="btn btn-signup" onclick="openModal('signupModal')"><i class="fas fa-user-plus"></i> SIGN UP</button>`;
    }
}

async function logout() {
    const formData = new FormData();
    formData.append('action', 'logout');
    await apiCall('api/auth.php', formData);
    currentUser = null;
    updateUI();
    alert('Logged out successfully');
}

// --- Modal Functions ---
function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }

window.onclick = (e) => { if (e.target.classList.contains('modal')) e.target.style.display = 'none'; };
document.querySelectorAll('.close-modal').forEach(btn => btn.onclick = () => btn.closest('.modal').style.display = 'none');

document.getElementById('switchToSignup').onclick = (e) => { e.preventDefault(); closeModal('loginModal'); openModal('signupModal'); };
document.getElementById('switchToLogin').onclick = (e) => { e.preventDefault(); closeModal('signupModal'); openModal('loginModal'); };

// --- Form Handlers ---
els.loginForm.onsubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(els.loginForm);
    formData.append('action', 'login');
    const res = await apiCall('api/auth.php', formData);
    alert(res.message);
    if (res.success) {
        currentUser = res.user;
        updateUI();
        closeModal('loginModal');
        els.loginForm.reset();
    }
};

els.signupForm.onsubmit = async (e) => {
    e.preventDefault();
    if (document.getElementById('signupPassword').value !== document.getElementById('confirmPassword').value) return alert('Passwords mismatch!');

    const formData = new FormData(els.signupForm);
    formData.append('action', 'register');
    const res = await apiCall('api/auth.php', formData);
    alert(res.message);
    if (res.success) {
        // Auto login is handled by PHP session, just check session
        checkSession();
        closeModal('signupModal');
        els.signupForm.reset();
    }
};

// --- Booking Functions ---
document.querySelectorAll('.timing-btn').forEach(btn => {
    btn.onclick = async () => {
        if (!currentUser) return alert('Please login first!'), openModal('loginModal');

        currentMovie = btn.dataset.movie;
        currentHall = btn.dataset.hall;
        currentTime = btn.dataset.time;

        document.getElementById('modalMovieTitle').textContent = currentMovie;
        document.getElementById('modalTime').textContent = `TIME: ${currentTime}`;
        document.getElementById('modalHall').textContent = `HALL: ${currentHall}`;

        // Reset UI
        document.querySelectorAll('.seat').forEach(s => {
            s.classList.remove('selected', 'occupied');
            s.onclick = () => toggleSeat(s);
        });
        modalSelectedSeats = [];
        updateSummary();

        // Fetch occupied seats
        const formData = new FormData();
        formData.append('action', 'get_occupied');
        formData.append('movie', currentMovie);
        formData.append('hall', currentHall);
        formData.append('time', currentTime);

        const res = await apiCall('api/booking.php', formData);
        if (res.seats) {
            res.seats.forEach(seatId => {
                const s = document.querySelector(`.seat[data-seat="${seatId}"]`);
                if (s) s.classList.add('occupied');
            });
        }

        openModal('hallModal');
    };
});

function toggleSeat(seat) {
    if (seat.classList.contains('occupied')) return;
    seat.classList.toggle('selected');

    const id = seat.dataset.seat;
    const price = seat.classList.contains('vip') ? 15 : 12;

    if (seat.classList.contains('selected')) {
        modalSelectedSeats.push({ id, price, isVip: seat.classList.contains('vip') });
    } else {
        modalSelectedSeats = modalSelectedSeats.filter(s => s.id !== id);
    }
    updateSummary();
}

function updateSummary() {
    els.modalSeatsContainer.innerHTML = modalSelectedSeats.map(s =>
        `<div class="seat-badge">${s.id}${s.isVip ? ' (VIP)' : ''}</div>`
    ).join('') || '<span>No seats selected</span>';

    const total = modalSelectedSeats.reduce((sum, s) => sum + s.price, 0);
    els.modalTotalPrice.textContent = `Total: $${total.toFixed(2)}`;
    els.modalConfirmBtn.disabled = modalSelectedSeats.length === 0;
    els.modalConfirmBtn.style.opacity = modalSelectedSeats.length === 0 ? '0.6' : '1';
}

els.modalConfirmBtn.onclick = async () => {
    if (!modalSelectedSeats.length) return;

    const formData = new FormData();
    formData.append('action', 'book');
    formData.append('movie', currentMovie);
    formData.append('hall', currentHall);
    formData.append('time', currentTime);
    formData.append('seats', JSON.stringify(modalSelectedSeats));

    const res = await apiCall('api/booking.php', formData);
    alert(res.message);
    if (res.success) closeModal('hallModal');
};

document.querySelectorAll('.btn-book').forEach(btn => {
    btn.onclick = () => {
        const timingBtn = btn.closest('.movie-card').querySelector('.timing-btn');
        if (timingBtn) timingBtn.click();
    };
});

// Init
checkSession();
