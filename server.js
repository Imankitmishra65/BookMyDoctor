const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// --- 1. DATABASE CONNECTION ---
const MONGO_URI = "mongodb+srv://hardikmi2002_db_user:Ankit%40123@cluster0.rswhkef.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ Connected to MongoDB Cloud"))
    .catch(err => console.error("❌ MongoDB Connection Error:", err));

// --- 2. DATABASE SCHEMAS & MODELS ---
const BookingSchema = new mongoose.Schema({
    patientName: String,
    doctor: String,
    date: String,
    paymentId: String
});
const Booking = mongoose.model('Booking', BookingSchema);

const UserSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String
});
const User = mongoose.model('User', UserSchema);

// --- 3. IN-MEMORY DOCTOR DATA ---
const doctors = [
    {
        id: 1,
        name: "Dr. Vinita Das",
        specialty: "Gynecology",
        experience: "45+ Years",
        degree: "MBBS, MD",
        time: "11:00 AM - 03:00 PM",
        hospital: "Apollo Hospitals",
        rating: 4.9,
        image: "https://img.freepik.com/free-photo/woman-doctor-wearing-lab-coat-with-stethoscope-isolated_1303-29791.jpg",
        about: "Senior specialist in women's health.",
        reviews: []
    },
    {
        id: 2,
        name: "Dr. Amit Gupta",
        specialty: "Nephrologist",
        experience: "42+ Years",
        degree: "MD, DNB",
        time: "09:00 AM - 05:00 PM",
        hospital: "Medanta Hospital",
        rating: 4.7,
        image: "https://img.freepik.com/free-photo/doctor-with-his-arms-crossed-white-background_1368-5790.jpg",
        about: "Expert in kidney transplant.",
        reviews: []
    },
    {
        id: 11,
        name: "Dr. Ananya Pathak",
        specialty: "Dentist",
        experience: "10+ Years",
        degree: "BDS",
        time: "10:00 AM - 05:00 PM",
        hospital: "City Care Clinic",
        rating: 4.5,
        image: "https://cdn-icons-png.flaticon.com/512/3774/3774299.png",
        about: "Specialist in cosmetic dentistry.",
        reviews: []
    }
];

// ==========================================
// 4. API ROUTES
// ==========================================

// Health & Version Check
app.get('/api/version', (req, res) => {
    res.json({ status: "Working", version: "2.0" });
});

// Get All Doctors
app.get('/api/doctors', (req, res) => {
    res.json(doctors);
});

// Add a Review to a Doctor
app.post('/api/doctors/review', (req, res) => {
    const { doctorId, user, stars, text } = req.body;
    const doc = doctors.find(d => d.id === parseInt(doctorId));

    if (!doc) {
        return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    if (!doc.reviews) doc.reviews = [];
    doc.reviews.push({ user, text, stars: parseInt(stars) });

    // Recalculate average rating
    const totalStars = doc.reviews.reduce((sum, r) => sum + r.stars, 0);
    doc.rating = (totalStars / doc.reviews.length).toFixed(1);

    res.json({ success: true, newRating: doc.rating, reviews: doc.reviews });
});

// Create a New Booking
app.post('/api/book', async (req, res) => {
    try {
        const newBooking = new Booking({
            patientName: req.body.patientName,
            doctor: req.body.doctor,
            date: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
            paymentId: req.body.paymentId || "Paid Cash"
        });
        await newBooking.save();
        res.json({ success: true, message: "Booking Confirmed!" });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error saving booking" });
    }
});

// Get Patient's Booking History
app.get('/api/my-bookings', async (req, res) => {
    const { name } = req.query;
    if (!name) return res.status(400).json({ message: "Patient name required" });

    try {
        const myBookings = await Booking.find({ patientName: name });
        res.json(myBookings);
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
});

// Get Doctor's Assigned Appointments
app.get('/api/doctor-bookings', async (req, res) => {
    const { doctorName } = req.query;
    if (!doctorName) return res.status(400).json({ message: "Doctor name required" });

    try {
        const appointments = await Booking.find({ doctor: doctorName });
        res.json(appointments);
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
});

// Patient Signup
app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const exists = await User.findOne({ email });
        if (exists) {
            return res.status(400).json({ success: false, message: "Email already registered!" });
        }

        const newUser = new User({ name, email, password });
        await newUser.save();
        res.json({ success: true, message: "Account created!" });
    } catch (err) {
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// Patient Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email, password });
        if (user) {
            res.json({ success: true, name: user.name });
        } else {
            res.status(401).json({ success: false, message: "Invalid email or password" });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// Doctor Login (Test Account)
app.post('/api/doctor-login', (req, res) => {
    const { email, password } = req.body;

    if (email === "doctor@gmail.com" && password === "12345") {
        res.json({ success: true, doctorName: "Dr. Vinita Das" });
    } else {
        res.status(401).json({ success: false, message: "Invalid Doctor Credentials" });
    }
});

// --- 5. START SERVER ---
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
});

doctor-login.html
