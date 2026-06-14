const mongoose = require("mongoose");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");

dotenv.config();

const User = require("./models/User");
const Folder = require("./models/Folder");
const Collaboration = require("./models/Collaboration");

const PORT = process.env.PORT || 5000;
const API_URL = `http://localhost:${PORT}/api`;

const runVerification = async () => {
  try {
    console.log("==================================================");
    console.log("   WanderTales - Phase 2 API Verification Test    ");
    console.log("==================================================\n");

    console.log("1. Connecting to database to prepare test users...");
    await mongoose.connect(process.env.MONGO_URI);
    
    // Find or create test users
    let alice = await User.findOne({ email: "alice_verify@example.com" });
    if (!alice) {
      alice = await User.create({
        fullName: "Alice Verifier",
        username: "alice_verify",
        email: "alice_verify@example.com",
        password: "password123",
      });
    }
    
    let bob = await User.findOne({ email: "bob_verify@example.com" });
    if (!bob) {
      bob = await User.create({
        fullName: "Bob Verifier",
        username: "bob_verify",
        email: "bob_verify@example.com",
        password: "password123",
      });
    }

    // Clean up any old test items from previous runs
    await Folder.deleteMany({ owner: { $in: [alice._id, bob._id] } });
    await Collaboration.deleteMany({ sender: { $in: [alice._id, bob._id] } });

    console.log("2. Generating JWT authentication tokens...");
    const aliceToken = jwt.sign({ id: alice._id }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const bobToken = jwt.sign({ id: bob._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    const aliceHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${aliceToken}`,
    };
    const bobHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${bobToken}`,
    };

    console.log("3. Testing Folder Creation (POST /api/folders)...");
    const folderRes = await fetch(`${API_URL}/folders`, {
      method: "POST",
      headers: aliceHeaders,
      body: JSON.stringify({
        name: "Verified Ladakh Expedition 2026",
        description: "Checking out folders and collaborations",
        visibility: "collaborative",
      }),
    });
    if (!folderRes.ok) throw new Error(`Folder creation failed: ${await folderRes.text()}`);
    const folder = await folderRes.json();
    console.log(`   👉 Created Folder: "${folder.name}" (ID: ${folder._id})`);

    console.log("\n4. Testing Collaboration Invite (POST /api/collaborations/invite)...");
    const inviteRes = await fetch(`${API_URL}/collaborations/invite`, {
      method: "POST",
      headers: aliceHeaders,
      body: JSON.stringify({
        folderId: folder._id,
        usernameOrEmail: "bob_verify",
      }),
    });
    if (!inviteRes.ok) throw new Error(`Invite failed: ${await inviteRes.text()}`);
    const inviteData = await inviteRes.json();
    const invite = inviteData.invite;
    console.log(`   👉 Invitation Sent! From: Alice, To: Bob, Invite ID: ${invite._id}, Status: ${invite.status}`);

    console.log("\n5. Testing Listing Pending Invites (GET /api/collaborations/invites)...");
    const bobInvitesRes = await fetch(`${API_URL}/collaborations/invites`, {
      method: "GET",
      headers: bobHeaders,
    });
    if (!bobInvitesRes.ok) throw new Error(`Listing invites failed: ${await bobInvitesRes.text()}`);
    const bobInvites = await bobInvitesRes.json();
    console.log(`   👉 Bob fetched invites. Found ${bobInvites.length} pending invitation from "${bobInvites[0].sender.fullName}"`);

    console.log("\n6. Testing Accepting Invitation (PUT /api/collaborations/invites/:id)...");
    const acceptRes = await fetch(`${API_URL}/collaborations/invites/${invite._id}`, {
      method: "PUT",
      headers: bobHeaders,
      body: JSON.stringify({ status: "accepted" }),
    });
    if (!acceptRes.ok) throw new Error(`Accept invite failed: ${await acceptRes.text()}`);
    const acceptData = await acceptRes.json();
    console.log(`   👉 Bob accepted. Invite Status updated to: ${acceptData.invite.status}`);

    console.log("\n7. Verifying Bob is added to Folder Collaborators (GET /api/folders/:id)...");
    const folderDetailRes = await fetch(`${API_URL}/folders/${folder._id}`, {
      method: "GET",
      headers: bobHeaders,
    });
    if (!folderDetailRes.ok) throw new Error(`Get folder failed: ${await folderDetailRes.text()}`);
    const folderDetail = await folderDetailRes.json();
    const isCollaborator = folderDetail.collaborators.some(c => c.username === "bob_verify");
    if (isCollaborator) {
      console.log(`   👉 Verified! Bob is now an active collaborator in: "${folderDetail.name}"`);
    } else {
      throw new Error("Bob was not added to the collaborators array.");
    }

    console.log("\n8. Testing Leaving Collaboration Folder (DELETE /api/folders/:id/leave)...");
    const leaveRes = await fetch(`${API_URL}/folders/${folder._id}/leave`, {
      method: "DELETE",
      headers: bobHeaders,
    });
    if (!leaveRes.ok) throw new Error(`Leave folder failed: ${await leaveRes.text()}`);
    const leaveData = await leaveRes.json();
    console.log(`   👉 Bob left folder successfully: "${leaveData.message}"`);

    // Verify Bob is removed
    const folderDetailAfterLeaveRes = await fetch(`${API_URL}/folders/${folder._id}`, {
      method: "GET",
      headers: aliceHeaders,
    });
    const folderDetailAfterLeave = await folderDetailAfterLeaveRes.json();
    const isCollaboratorStill = folderDetailAfterLeave.collaborators.some(c => c.username === "bob_verify");
    if (!isCollaboratorStill) {
      console.log("   👉 Verified! Bob is no longer in folder collaborators.");
    } else {
      throw new Error("Bob is still in collaborators list after leaving.");
    }

    console.log("\n9. Cleaning up test data from database...");
    await Folder.findByIdAndDelete(folder._id);
    await Collaboration.findByIdAndDelete(invite._id);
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
