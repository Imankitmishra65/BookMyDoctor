const API_URL = 'https://bookmydoctor-dot4.onrender.com';

const container = document.getElementById('doctorContainer');
let allDoctors = [];
function checkLoginStatus() {
    const savedUser = localStorage.getItem('userName');
    if (savedUser) {
        updateLoginButton(savedUser);
    }
}

function updateLoginButton(name) {
    const btn = document.querySelector('#loginBtn');
    if (btn) {
        btn.innerText = `Hi, ${name}`;
        btn.style.background = "#10b981";
        btn.onclick = () => {
            window.location.href = "patient.html";
        };
    }
}

// --- 2. LOAD & DISPLAY DOCTORS ---
async function loadDoctors() {
    try {
        const response = await fetch(`${API_URL}/api/doctors`);
        if (!response.ok) throw new Error("Failed to fetch doctors");

        allDoctors = await response.json();
        displayDoctors(allDoctors);
    } catch (error) {
        console.error(error);
        if (container) {
            container.innerHTML = '<p style="text-align:center; color:red;">Connection Failed. Server may be waking up—please refresh in 30 seconds.</p>';
        }
    }
}

function displayDoctors(doctorsList) {
    if (!container) return;
    container.innerHTML = '';

    if (doctorsList.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding:20px;">No doctors found.</p>';
        return;
    }

    doctorsList.forEach(doc => {
        const badge = doc.rating > 4.8
            ? `<span class="badge-success"><i class="fa-solid fa-check-circle"></i> Top Rated</span>`
            : `<span class="badge-info">Available Today</span>`;

        const card = `
            <div class="doctor-business-card">
                <div class="doc-left">
                    <img src="${doc.image}" alt="${doc.name}" class="doc-avatar" onerror="this.src='https://cdn-icons-png.flaticon.com/512/3774/3774299.png'">
                </div>
                <div class="doc-center">
                    <h3 class="doc-name">${doc.name} ${badge}</h3>
                    <p class="doc-spec">${doc.specialty}</p>
                    <p class="doc-exp">${doc.experience}</p>
                    <div class="doc-loc">
                        <span><i class="fa-solid fa-location-dot"></i> ${doc.hospital || 'City Clinic'}</span>
                    </div>
                    <div style="margin-top: 10px; display: flex; gap: 10px;">
                        <button class="btn-book-app" onclick="bookAppointment('${doc.name}')">Book Now</button>
                        <a href="profile.html?id=${doc.id}" class="btn-outline" style="padding: 10px; text-decoration: none; border: 1px solid #246bfd; background: white; color: #246bfd; border-radius: 8px; display: inline-block;">View Profile</a>
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += card;
    });
}

// --- 3. BOOKING & RAZORPAY PAYMENT ---
async function bookAppointment(doctorName) {
    const patientName = localStorage.getItem('userName');

    if (!patientName) {
        Swal.fire({
            title: 'Login Required',
            text: "You must login to book an appointment.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Login Now'
        }).then((result) => {
            if (result.isConfirmed) {
                openModal();
                showLogin();
            }
        });
        return;
    }

    const result = await Swal.fire({
        title: 'Confirm Booking?',
        text: `Book appointment with ${doctorName} for ${patientName}?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#246bfd',
        confirmButtonText: 'Yes, Pay ₹500'
    });

    if (result.isConfirmed) {
        processPayment(patientName, doctorName);
    }
}

function processPayment(patientName, doctorName) {
    const options = {
        key: "rzp_test_1DP5mmOlF5G5ag", // Razorpay Test Key
        amount: 50000, // ₹500 in paise
        currency: "INR",
        name: "BookMyDoctor",
        description: `Consultation with ${doctorName}`,
        image: "https://cdn-icons-png.flaticon.com/512/3774/3774299.png",
        handler: async function (response) {
            Swal.fire({ title: 'Saving Booking...', didOpen: () => Swal.showLoading() });

            try {
                const res = await fetch(`${API_URL}/api/book`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        patientName,
                        doctor: doctorName,
                        paymentId: response.razorpay_payment_id
                    })
                });
                if (!res.ok) throw new Error("Failed to save booking");

                Swal.fire('Booking Confirmed!', `Appointment with ${doctorName} is successful.`, 'success');
            } catch (err) {
                Swal.fire('Error', 'Payment succeeded, but booking failed to save.', 'error');
            }
        },
        theme: { color: "#246bfd" }
    };

    const rzp1 = new Razorpay(options);
    rzp1.open();
}

// --- 4. AUTHENTICATION ---
async function loginUser() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPass').value;

    try {
        const res = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (data.success) {
            localStorage.setItem('userName', data.name);
            updateLoginButton(data.name);
            closeModal();
            Swal.fire({ icon: 'success', title: `Welcome back, ${data.name}!`, timer: 2000, showConfirmButton: false });
        } else {
            Swal.fire('Login Failed', data.message, 'error');
        }
    } catch (err) {
        Swal.fire('Error', 'Could not connect to server.', 'error');
    }
}

async function signupUser() {
    const name = document.getElementById('signName').value;
    const email = document.getElementById('signEmail').value;
    const password = document.getElementById('signPass').value;

    try {
        const res = await fetch(`${API_URL}/api/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        const data = await res.json();

        if (data.success) {
            Swal.fire('Account Created', 'Please login now.', 'success');
            showLogin();
        } else {
            Swal.fire('Oops', data.message, 'warning');
        }
    } catch (err) {
        Swal.fire('Error', 'Could not connect to server.', 'error');
    }
}

function logoutUser() {
    Swal.fire({
        title: 'Logout?',
        text: "You will need to login again.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, Logout'
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('userName');
            window.location.href = 'index.html?action=login';
        }
    });
}

// --- 5. MODAL & SEARCH HELPERS ---
function openModal() { document.getElementById('authModal').style.display = 'flex'; }
function closeModal() { document.getElementById('authModal').style.display = 'none'; }
function showSignup() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('signupForm').style.display = 'block';
}
function showLogin() {
    document.getElementById('signupForm').style.display = 'none';
    document.getElementById('loginForm').style.display = 'block';
}

function filterDoctors() {
    const query = document.getElementById('searchInput').value.toLowerCase();
    const filtered = allDoctors.filter(doc =>
        doc.name.toLowerCase().includes(query) ||
        doc.specialty.toLowerCase().includes(query)
    );
    displayDoctors(filtered);
}

function filterByCategory(category) {
    document.getElementById('searchInput').value = category;
    filterDoctors();
}

// --- 6. AUTO-OPEN LOGIN AFTER LOGOUT ---
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('action') === 'login') {
    openModal();
    showLogin();
    window.history.replaceState({}, document.title, window.location.pathname);
}

// Initialize App
loadDoctors();
checkLoginStatus();
