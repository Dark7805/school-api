const express = require("express");
const dotenv = require("dotenv");
const pool = require("./src/db");

dotenv.config();

const app = express();
app.use(express.json());

// Test route
app.get("/", (req, res) => {
  res.send("School API is running 🚀");
});
// List Schools API
app.get("/listSchools", (req, res) => {
  const { latitude, longitude } = req.query;

  // Validation
  if (!latitude || !longitude) {
    return res.status(400).json({ error: "Latitude and Longitude are required!" });
  }

  const userLat = parseFloat(latitude);
  const userLon = parseFloat(longitude);

  const sql = "SELECT * FROM schools";
  pool.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Error fetching schools:", err);
      return res.status(500).json({ error: "Database error" });
    }

    // Calculate distance for each school
    const schoolsWithDistance = results.map((school) => {
      const d = getDistance(userLat, userLon, school.latitude, school.longitude);
      return { ...school, distance: d };
    });

    // Sort by distance (ascending)
    schoolsWithDistance.sort((a, b) => a.distance - b.distance);

    res.json(schoolsWithDistance);
  });
});

// Haversine formula to calculate distance in KM
function getDistance(lat1, lon1, lat2, lon2) {
  function toRad(value) {
    return (value * Math.PI) / 180;
  }

  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // distance in KM
}


// Add School API
app.post("/addSchool", (req, res) => {
  const { name, address, latitude, longitude } = req.body;

  // Validation
  if (!name || !address || !latitude || !longitude) {
    return res.status(400).json({ error: "All fields are required!" });
  }

  const sql = "INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)";
  pool.query(sql, [name, address, latitude, longitude], (err, result) => {
    if (err) {
      console.error("❌ Error inserting school:", err);
      return res.status(500).json({ error: "Database error" });
    }
    res.status(201).json({ message: "School added successfully!", schoolId: result.insertId });
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
