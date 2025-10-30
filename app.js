require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");
const flash = require("connect-flash");

const User = require("./models/User");

const app = express();

// Middleware
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

// Session & Flash setup
app.use(session({
  secret: "secretkey123",
  resave: false,
  saveUninitialized: false
}));
app.use(flash());

// Make flash messages available in all templates
app.use((req, res, next) => {
  res.locals.success_msg = req.flash("success_msg");
  res.locals.error_msg = req.flash("error_msg");
  res.locals.user = req.session.user || null;
  next();
});

// MongoDB connection
const dbUrl=process.env.ATLAS_URI;
mongoose.connect(dbUrl)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// Routes
app.get("/", (req, res) => res.render("index"));
app.get("/register", (req, res) => res.render("reg"));

// Registration POST
app.post("/register", async (req, res) => {
  try {
    const { Username, email,password,DOB,Course } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      req.flash("error_msg", "Email already registered!");
      return res.redirect("/register");
    }

    // Save new user
    const user = new User({ Username, email,password,DOB,Course });
    await user.save();

    req.flash("success_msg", "Registration successful!");
     res.redirect("/register");

  } catch (err) {
    console.error(err);
    req.flash("error_msg", "Something went wrong. Try again.");
    return res.redirect("/register");
  }
});

// Login page
app.get("/login", (req, res) => {
  res.render("login");
});

// Handle login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      req.flash("error_msg", "No user found with this email.");
      return res.redirect("/login");
    }
    if (user.password !== password) {
      req.flash("error_msg", "Incorrect password!");
      return res.redirect("/login");
    }

    // Store user info in session
    req.session.user = {
      id: user._id,
      Username: user.Username,
      email: user.email,
      Course: user.Course
    };

    req.flash("success_msg", "Login successful!");
    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    req.flash("error_msg", "Something went wrong!");
    res.redirect("/login");
  }
});
// Dashboard route (protected)
function isAuthenticated(req, res, next) {
  if (req.session.user) return next();
  req.flash("error_msg", "Please login first!");
  res.redirect("/login");
}

app.get("/dashboard", isAuthenticated, (req, res) => {
  res.render("dashboard", { user: req.session.user });
});
app.get("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) console.log(err);
    res.redirect("/");
  });
});

// ===== ADMIN PHASE 3 =====
const ADMIN_EMAIL = "himavanth.s2006@gmail.com";
const ADMIN_PASSWORD = "himu";

// Admin login page
app.get("/admin", (req, res) => {
  res.render("adminLogin");
});

// Handle admin login
app.post("/admin", (req, res) => {
  const { email, password } = req.body;

  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    req.session.admin = true;
    return res.redirect("/admin/dashboard");
  } else {
    req.flash("error_msg", "Invalid admin credentials!");
    return res.redirect("/admin");
  }
});

// Admin authentication middleware
function isAdmin(req, res, next) {
  if (req.session.admin) return next();
  req.flash("error_msg", "Please login as admin first!");
  res.redirect("/admin");
}

// Admin dashboard — shows all registered students
app.get("/admin/dashboard", isAdmin, async (req, res) => {
  try {
    const { Course } = req.query;
    let students;

    if (Course && Course !== "All") {
      students = await User.find({ Course });
    } else {
      students = await User.find();
    }

    res.render("adminDashboard", { students, selectedCourse: Course || "All" });
  } catch (err) {
    console.error(err);
    req.flash("error_msg", "Unable to load students");
    res.redirect("/admin");
  }
});
app.post("/admin/delete/:id", isAdmin, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    req.flash("success_msg", "Student deleted successfully!");
    res.redirect("/admin/dashboard");
  } catch (err) {
    console.error(err);
    req.flash("error_msg", "Unable to delete student.");
    res.redirect("/admin/dashboard");
  }
});


// Admin logout
app.get("/admin/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) console.log(err);
    res.redirect("/admin");
  });
});
app.get("/placements", (req, res) => res.render("placements"));
app.get("/about", (req, res) => res.render("about"));
app.get("/gallery", (req, res) => res.render("gallery"));
app.get("/events", (req, res) => res.render("events"));
app.get("/administration", (req, res) => res.render("administration"));
app.get("/courses", (req, res) => res.render("courses"));



 


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));



