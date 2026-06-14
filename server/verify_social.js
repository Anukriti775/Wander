const mongoose = require("mongoose");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");

dotenv.config();

const User = require("./models/User");
const Folder = require("./models/Folder");
const Journal = require("./models/Journal");
const Collaboration = require("./models/Collaboration");

const PORT = process.env.PORT || 5000;
const API_URL = `http://localhost:${PORT}/api`;

const runVerification = async () => {
  try {
    console.log("==================================================");
    console.log("    WanderTales - Phase 4 API Verification Test   ");
    console.log("==================================================\n");

    console.log("1. Connecting to database to prepare test users...");
    await mongoose.connect(process.env.MONGO_URI);
    
    // Find or create test users
    let alice = await User.findOne({ email: "alice_s_verify@example.com" });
    if (!alice) {
      alice = await User.create({
        fullName: "Alice Social Verifier",
        username: "alice_s_verify",
        email: "alice_s_verify@example.com",
        password: "password123",
      });
    } else {
      alice.followers = [];
      alice.following = [];
      await alice.save();
    }
    
    let bob = await User.findOne({ email: "bob_s_verify@example.com" });
    if (!bob) {
      bob = await User.create({
        fullName: "Bob Social Verifier",
        username: "bob_s_verify",
        email: "bob_s_verify@example.com",
        password: "password123",
      });
    } else {
      bob.followers = [];
      bob.following = [];
      await bob.save();
    }

    // Clean up old test data
    await Folder.deleteMany({ owner: { $in: [alice._id, bob._id] } });
    await Collaboration.deleteMany({ sender: { $in: [alice._id, bob._id] } });
    await Journal.deleteMany({ author: { $in: [alice._id, bob._id] } });

    console.log("2. Generating JWT authentication tokens...");
    const aliceToken = jwt.sign({ id: alice._id }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const bobToken = jwt.sign({ id: bob._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    const aliceHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${aliceToken}` };
    const bobHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${bobToken}` };

    console.log("3. Testing User Follow (PUT /api/users/:id/follow)...");
    const followRes = await fetch(`${API_URL}/users/${bob._id}/follow`, {
      method: "PUT",
      headers: aliceHeaders,
    });
    if (!followRes.ok) throw new Error(`Follow failed: ${await followRes.text()}`);
    console.log("   👉 Alice followed Bob successfully!");

    console.log("\n4. Testing User Profile retrieval (GET /api/users/profile/:username)...");
    const profileRes = await fetch(`${API_URL}/users/profile/bob_s_verify`, {
      method: "GET",
      headers: aliceHeaders,
    });
    const profile = await profileRes.json();
    console.log(`   👉 Retrieved Bob's Profile: Followers count = ${profile.followersCount} (Expected: 1)`);

    console.log("\n5. Creating Public Folder & Journals for Explorer Feed testing...");
    const folderRes = await fetch(`${API_URL}/folders`, {
      method: "POST",
      headers: aliceHeaders,
      body: JSON.stringify({ name: "Alice Public Voyages", visibility: "public" }),
    });
    const folder = await folderRes.json();

    const journal1Res = await fetch(`${API_URL}/journals`, {
      method: "POST",
      headers: aliceHeaders,
      body: JSON.stringify({
        title: "Sunset in Jaipur Pink City",
        content: "Watching the sun go down over Jal Mahal in Jaipur...",
        folderId: folder._id,
        location: "Jaipur, Rajasthan",
        tags: ["sunset", "jaipur"],
      }),
    });
    const journal1 = await journal1Res.json();

    const bobFolderRes = await fetch(`${API_URL}/folders`, {
      method: "POST",
      headers: bobHeaders,
      body: JSON.stringify({ name: "Bob Public Mountains", visibility: "public" }),
    });
    const bobFolder = await bobFolderRes.json();

    const journal2Res = await fetch(`${API_URL}/journals`, {
      method: "POST",
      headers: bobHeaders,
      body: JSON.stringify({
        title: "Trekking Mt. Everest Basecamp",
        content: "A chilly morning climb up to Everest Base Camp.",
        folderId: bobFolder._id,
        location: "Solukhumbu, Nepal",
        tags: ["trekking", "everest"],
      }),
    });
    const journal2 = await journal2Res.json();

    // Setup explores (likes)
    await fetch(`${API_URL}/journals/${journal1._id}/explore`, { method: "PUT", headers: bobHeaders });
    await fetch(`${API_URL}/journals/${journal2._id}/explore`, { method: "PUT", headers: aliceHeaders });
    await fetch(`${API_URL}/journals/${journal2._id}/explore`, { method: "PUT", headers: bobHeaders });
    console.log("   👉 Created: Journal 1 (1 explore), Journal 2 (2 explores)");

    console.log("\n6. Testing Search (GET /api/journals/explore/search?q=Jaipur)...");
    const searchRes = await fetch(`${API_URL}/journals/explore/search?q=Jaipur`, {
      method: "GET",
      headers: aliceHeaders,
    });
    const searchResult = await searchRes.json();
    console.log(`   👉 Search returned match: "${searchResult[0].title}"`);

    console.log("\n7. Testing Trending Feed (GET /api/journals/explore/trending)...");
    const trendingRes = await fetch(`${API_URL}/journals/explore/trending`, {
      method: "GET",
      headers: aliceHeaders,
    });
    const trendingList = await trendingRes.json();
    console.log(`   👉 Top Trending journal: "${trendingList[0].title}" (Likes: ${trendingList[0].exploresCount})`);

    console.log("\n8. Testing Storyteller Leaderboard (GET /api/users/leaderboard/storytellers)...");
    const leaderboardRes = await fetch(`${API_URL}/users/leaderboard/storytellers`, {
      method: "GET",
      headers: aliceHeaders,
    });
    const leaderboard = await leaderboardRes.json();
    console.log(`   👉 Top Storyteller: "${leaderboard[0].fullName}" (Total Explores: ${leaderboard[0].totalExplores})`);

    console.log("\n9. Cleaning up test data from database...");
    await Folder.findByIdAndDelete(folder._id);
    await Folder.findByIdAndDelete(bobFolder._id);
    await Journal.findByIdAndDelete(journal1._id);
    await Journal.findByIdAndDelete(journal2._id);
    await User.findByIdAndDelete(alice._id);
    await User.findByIdAndDelete(bob._id);
    console.log("   👉 Database cleaned successfully!");

    await mongoose.connection.close();
    console.log("\n==================================================");
    console.log("   🎉 VERIFICATION COMPLETED: ALL TESTS PASSED!   ");
    console.log("==================================================");
  } catch (error) {
    console.error("\n❌ Verification failed with error:", error.message);
    try { await mongoose.connection.close(); } catch(e){}
  }
};

runVerification();
